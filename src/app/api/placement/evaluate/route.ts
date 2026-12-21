import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getUnitById } from '@/lib/curriculum/queries';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import { buildSpokenPlacementSystemPrompt } from '@/lib/groq/prompts';
import {
  placedStageSchema,
  placementEvaluateRequestSchema,
  placementEvaluateResponseSchema,
} from '@/lib/groq/schemas';
import {
  computePlacementRecommendation,
  getDevPreviewPlacementState,
  getPlacementStageDisplayLabel,
  getUnlockedUnitIdForPlacement,
  PLACEMENT_PROMPTS,
  PLACEMENT_XP_BONUS,
  setDevPreviewPlacementState,
  type PlacementLlmScoresInput,
} from '@/lib/placement/evaluator';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  authenticateSpeakingApi,
  recordDailyStreak,
} from '@/lib/speaking/api-auth';
import { createSupabaseServiceRoleClient } from '@/lib/supabase/server';
import type { PlacedStageDb } from '@/types/database';

const MAX_PLACEMENT_EVALS_PER_HOUR = 10;
const HOUR_MS = 60 * 60 * 1000;

const rawLlmPlacementSchema = z.object({
  fluencyScore: z.number().min(0).max(100),
  grammarScore: z.number().min(0).max(100),
  vocabularyScore: z.number().min(0).max(100),
  strengthSummary: z.string().trim().min(5).max(320).optional(),
  focusNextTip: z.string().trim().min(5).max(320).optional(),
});

const placementRpcResultSchema = z.object({
  alreadyCompleted: z.boolean(),
  placedStage: placedStageSchema,
  currentStage: z.string().optional(),
  xpAwarded: z.number().int().min(0).max(50),
  newTotalXp: z.number().int().min(0).optional(),
});

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  const limit = await checkDistributedRateLimit(
    `placement-evaluate:${auth.userId}`,
    MAX_PLACEMENT_EVALS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `Too many placement checks recently. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and try again.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = placementEvaluateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Please complete at least one spoken question before finishing.',
      },
      { status: 400 }
    );
  }

  const { responses } = parsed.data;

  // Optional Groq LLM semantic evaluation (blended 60/40 with hard deterministic speech floors)
  let llmScores: PlacementLlmScoresInput | null = null;

  if (process.env.GROQ_API_KEY) {
    try {
      const groq = getGroqClient();
      const promptLookup = new Map<string, string>(
        PLACEMENT_PROMPTS.map((p) => [p.id, `${p.title}: "${p.prompt}"`])
      );
      const formattedResponses = responses
        .map((item, idx) => {
          const promptDesc = promptLookup.get(item.promptId) ?? item.promptId;
          return `Prompt ${idx + 1} (${promptDesc})\nVerified duration: ${item.verifiedDurationSec}s\nStudent transcript: ${item.transcript}`;
        })
        .join('\n\n');

      const { result: completion } = await withGroqLlmFailover(
        '/api/placement/evaluate',
        (model, signal) =>
          groq.chat.completions.create(
            {
              model,
              temperature: 0.25,
              response_format: { type: 'json_object' },
              messages: [
                { role: 'system', content: buildSpokenPlacementSystemPrompt() },
                { role: 'user', content: formattedResponses },
              ],
            },
            { signal }
          ),
        GROQ_TIMEOUTS_MS.llm
      );

      const rawContent = completion.choices[0]?.message?.content;
      if (rawContent) {
        const rawJson: unknown = JSON.parse(rawContent);
        const parsedLlm = rawLlmPlacementSchema.safeParse(rawJson);
        if (parsedLlm.success) {
          llmScores = parsedLlm.data;
        }
      }
    } catch (error) {
      // Gracefully fall back to deterministic speech-output evaluation on transient Wi-Fi/LLM issues
      logSanitizedGroqError('/api/placement/evaluate', error);
    }
  }

  const recommendation = computePlacementRecommendation({
    responses,
    llmScores,
  });

  let persistedStage: PlacedStageDb = recommendation.recommendedStage;
  let xpAwarded = 0;
  let newTotalXp: number | undefined;
  let alreadyCompleted = false;

  if (auth.mode === 'dev_preview') {
    const existing = getDevPreviewPlacementState();
    if (existing.completed) {
      alreadyCompleted = true;
      persistedStage = existing.placedStageDb ?? recommendation.recommendedStage;
      xpAwarded = 0;
      newTotalXp = existing.xpBonusAwarded;
    } else {
      setDevPreviewPlacementState({
        completed: true,
        placedStageDb: recommendation.recommendedStage,
        xpBonusAwarded: PLACEMENT_XP_BONUS,
      });
      alreadyCompleted = false;
      persistedStage = recommendation.recommendedStage;
      xpAwarded = PLACEMENT_XP_BONUS;
      newTotalXp = PLACEMENT_XP_BONUS;
    }
  } else {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          error:
            'Placement service is not fully configured. Please notify your school lab administrator.',
        },
        { status: 503 }
      );
    }

    const serviceClient = createSupabaseServiceRoleClient();
    const { data: rpcData, error: rpcError } = await serviceClient.rpc(
      'complete_spoken_placement',
      {
        p_user_id: auth.userId,
        p_recommended_stage: recommendation.recommendedStage,
        p_xp_bonus: PLACEMENT_XP_BONUS,
      }
    );

    if (rpcError) {
      console.error('[placement-evaluate-rpc-error]', {
        route: '/api/placement/evaluate',
        code: rpcError.code,
        message: rpcError.message.slice(0, 200),
      });
      return NextResponse.json(
        {
          error:
            'Could not save your placement recommendation right now. Please try again.',
        },
        { status: 500 }
      );
    }

    const parsedRpc = placementRpcResultSchema.safeParse(rpcData);
    if (parsedRpc.success) {
      alreadyCompleted = parsedRpc.data.alreadyCompleted;
      persistedStage = parsedRpc.data.placedStage;
      xpAwarded = parsedRpc.data.xpAwarded;
      newTotalXp = parsedRpc.data.newTotalXp;
    } else {
      xpAwarded = PLACEMENT_XP_BONUS;
    }

    if (!alreadyCompleted) {
      await recordDailyStreak(auth.userId);
    }
  }

  const unlockedUnitId = getUnlockedUnitIdForPlacement(persistedStage);
  const stageDisplayLabel = getPlacementStageDisplayLabel(persistedStage);
  const unlockedUnit = await getUnitById(unlockedUnitId);
  const unlockedUnitTitle = unlockedUnit
    ? `Unit ${unlockedUnit.orderIndex} · ${unlockedUnit.title}`
    : unlockedUnitId === 'u4'
      ? 'Unit 13 · Intermediate'
      : unlockedUnitId === 'u2'
        ? 'Unit 7 · Developing'
        : 'Unit 1 · Foundation';

  const payload = placementEvaluateResponseSchema.parse({
    recommendedStage: persistedStage,
    stageDisplayLabel,
    unlockedUnitId,
    unlockedUnitTitle,
    overallScore: recommendation.overallScore,
    fluencyScore: recommendation.fluencyScore,
    grammarScore: recommendation.grammarScore,
    vocabularyScore: recommendation.vocabularyScore,
    totalVerifiedSec: recommendation.totalVerifiedSec,
    totalWords: recommendation.totalWords,
    strengthSummary: recommendation.strengthSummary,
    focusNextTip: recommendation.focusNextTip,
    xpAwarded,
    ...(newTotalXp !== undefined ? { newTotalXp } : {}),
    alreadyCompleted,
  });

  return NextResponse.json(payload, { status: 200 });
}
