import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import {
  advanceOlevelOralExaminerState,
  buildDeterministicOlevelOralFollowUp,
  createInitialOlevelOralState,
} from '@/lib/olevel/board-oral-evaluator';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { authenticateSpeakingApi } from '@/lib/speaking/api-auth';
import type { OlevelOralExaminerState } from '@/types/olevel';

const MAX_OLEVEL_EXAMINER_TURNS_PER_HOUR = 90;
const HOUR_MS = 60 * 60 * 1000;

const oralMoveSchema = z.enum([
  'STRUCTURED_OPENING_CLAIM',
  'CONCRETE_EXAMPLE_OR_CAUSAL_MECHANISM',
  'NUANCED_CONCESSION_OR_COUNTER_PERSPECTIVE',
]);

const oralTurnDeltaSchema = z.object({
  turnIndex: z.number().int().min(1).max(12),
  candidateExcerpt: z.string().max(300),
  newlyUnlockedMoves: z.array(oralMoveSchema).max(3),
  wordCount: z.number().int().min(0).max(1000),
  unexpandedRisk: z.boolean(),
  monotoneOrScriptRisk: z.boolean(),
});

const oralExaminerStateSchema = z.object({
  unlockedMoves: z.array(oralMoveSchema).max(3),
  turnCount: z.number().int().min(0).max(12),
  unexpandedTurnCount: z.number().int().min(0).max(12),
  monotoneRiskCount: z.number().int().min(0).max(12),
  grade1HighReady: z.boolean(),
  trajectory: z.array(oralTurnDeltaSchema).max(12),
});

const olevelExaminerTurnRequestSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  topicTitle: z.string().trim().min(2).max(220),
  candidateTranscript: z.string().trim().min(1).max(3500),
  durationSec: z.number().min(0).max(300).optional(),
  currentState: oralExaminerStateSchema.optional(),
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(['examiner', 'candidate']),
        text: z.string().trim().min(1).max(1200),
      })
    )
    .max(10)
    .optional(),
});

const groqExaminerLineSchema = z.object({
  line: z.string().trim().min(18).max(420),
});

function capToTwoSentences(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  const sentences = cleaned.match(/[^.!?]+[.!?]+/g);
  if (!sentences || sentences.length <= 2) return cleaned;
  return sentences.slice(0, 2).join(' ').trim();
}

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return NextResponse.json(
      { error: 'Expected application/json request body.' },
      { status: 415 }
    );
  }

  const limit = await checkDistributedRateLimit(
    `olevel-examiner-turn:${auth.userId}`,
    MAX_OLEVEL_EXAMINER_TURNS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `You have reached the hourly O-Level / IGCSE oral examiner turn limit. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} before continuing.`,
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

  const parsed = olevelExaminerTurnRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Invalid O-Level / IGCSE examiner turn payload.',
      },
      { status: 400 }
    );
  }

  const {
    topicTitle,
    candidateTranscript,
    durationSec,
    currentState,
    conversationHistory,
  } = parsed.data;

  const prevState: OlevelOralExaminerState =
    currentState ?? createInitialOlevelOralState();

  const { nextState, delta } = advanceOlevelOralExaminerState({
    prevState,
    candidateTranscript,
    durationSec,
  });

  const deterministicFollowUp = buildDeterministicOlevelOralFollowUp({
    state: nextState,
    lastDelta: delta,
    topicTitle,
  });

  if (
    !process.env.GROQ_API_KEY?.trim() ||
    nextState.grade1HighReady ||
    deterministicFollowUp.shouldWrapUp
  ) {
    return NextResponse.json(
      {
        examinerLine: deterministicFollowUp.examinerLine,
        nextState,
        delta,
        shouldWrapUp: deterministicFollowUp.shouldWrapUp,
        source: 'deterministic_fallback' as const,
      },
      { status: 200 }
    );
  }

  try {
    const groq = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/api/olevel/examiner-turn',
      (model, signal) =>
        groq.chat.completions.create(
          {
            model,
            temperature: 0.25,
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'system',
                content:
                  'You are a Cambridge IGCSE Oral Endorsement and O-Level Spoken Viva Examiner conducting a calm, Socratic two-way academic discussion. Refine the baseline follow-up into 1 to 2 crisp, polite British-English sentences anchored directly to what the candidate just said while probing the exact target move (clear stance, concrete real-world example, or nuanced counter-argument/concession). Never mention grade bands, rubrics, or coaching jargon. Return ONLY valid JSON: {"line": "..."}',
              },
              {
                role: 'user',
                content: JSON.stringify({
                  topicTitle,
                  targetMove: deterministicFollowUp.targetMove,
                  unexpandedRisk: delta.unexpandedRisk,
                  monotoneOrScriptRisk: delta.monotoneOrScriptRisk,
                  baselineExaminerLine: deterministicFollowUp.examinerLine,
                  recentTurns: (conversationHistory ?? []).slice(-4),
                  candidateLatestTurn: candidateTranscript.slice(0, 1200),
                }),
              },
            ],
          },
          { signal }
        ),
      GROQ_TIMEOUTS_MS.llm
    );

    const rawText = completion.choices[0]?.message?.content ?? '';
    const jsonParsed = groqExaminerLineSchema.safeParse(JSON.parse(rawText));
    if (!jsonParsed.success) {
      return NextResponse.json(
        {
          examinerLine: deterministicFollowUp.examinerLine,
          nextState,
          delta,
          shouldWrapUp: deterministicFollowUp.shouldWrapUp,
          source: 'deterministic_fallback' as const,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        examinerLine: capToTwoSentences(jsonParsed.data.line),
        nextState,
        delta,
        shouldWrapUp: deterministicFollowUp.shouldWrapUp,
        source: 'groq' as const,
      },
      { status: 200 }
    );
  } catch (err) {
    logSanitizedGroqError('/api/olevel/examiner-turn', err);
    return NextResponse.json(
      {
        examinerLine: deterministicFollowUp.examinerLine,
        nextState,
        delta,
        shouldWrapUp: deterministicFollowUp.shouldWrapUp,
        source: 'deterministic_fallback' as const,
      },
      { status: 200 }
    );
  }
}
