import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import {
  advanceIeltsPart3ExaminerState,
  buildDeterministicPart3FollowUp,
  createInitialPart3ExaminerState,
} from '@/lib/ielts/v2-rigor-engine';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { authenticateSpeakingApi } from '@/lib/speaking/api-auth';
import type { IeltsPart3ExaminerState } from '@/types/ielts';

const MAX_EXAMINER_TURNS_PER_HOUR = 90;
const HOUR_MS = 60 * 60 * 1000;

const discourseMoveSchema = z.enum([
  'SOCIETAL_GENERALIZATION',
  'CAUSAL_MECHANISM_OR_COMPARISON',
  'CONCESSION_OR_FUTURE_IMPLICATION',
]);

const part3DeltaSchema = z.object({
  turnIndex: z.number().int().min(1).max(12),
  candidateExcerpt: z.string().max(300),
  newlyUnlockedMoves: z.array(discourseMoveSchema).max(3),
  personalAnecdoteDrift: z.boolean(),
  cannedIdiomsFlagged: z.array(z.string().max(80)).max(6),
  oneSidedAbsoluteFlagged: z.boolean(),
});

const part3StateSchema = z.object({
  unlockedMoves: z.array(discourseMoveSchema).max(3),
  turnCount: z.number().int().min(0).max(12),
  personalDriftCount: z.number().int().min(0).max(12),
  cannedIdiomCount: z.number().int().min(0).max(24),
  saturatedBand8Ready: z.boolean(),
  trajectory: z.array(part3DeltaSchema).max(12),
});

const examinerTurnRequestSchema = z.object({
  lessonId: z.string().trim().min(1).max(40),
  topicLabel: z.string().trim().min(2).max(220),
  candidateTranscript: z.string().trim().min(1).max(3500),
  durationSec: z.number().min(0).max(300).optional(),
  currentState: part3StateSchema.optional(),
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(['examiner', 'candidate']),
        text: z.string().trim().min(1).max(1200),
      })
    )
    .max(12)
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
    `ielts-examiner-turn:${auth.userId}`,
    MAX_EXAMINER_TURNS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `You have reached the hourly IELTS examiner turn limit. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} before continuing.`,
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

  const parsed = examinerTurnRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Invalid IELTS Part-3 examiner turn payload.',
      },
      { status: 400 }
    );
  }

  const {
    topicLabel,
    candidateTranscript,
    durationSec,
    currentState,
    conversationHistory,
  } = parsed.data;

  const prevState: IeltsPart3ExaminerState =
    currentState ?? createInitialPart3ExaminerState();

  const { nextState, delta } = advanceIeltsPart3ExaminerState({
    prevState,
    candidateTranscript,
    durationSec,
  });

  const deterministicFollowUp = buildDeterministicPart3FollowUp({
    state: nextState,
    lastDelta: delta,
    topicLabel,
  });

  if (
    !process.env.GROQ_API_KEY?.trim() ||
    nextState.saturatedBand8Ready ||
    deterministicFollowUp.shouldWrapUp
  ) {
    return NextResponse.json(
      {
        state: nextState,
        delta,
        followUp: deterministicFollowUp,
        source: 'deterministic_engine' as const,
      },
      { status: 200 }
    );
  }

  try {
    const groq = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/api/ielts/examiner-turn',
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
                  'You are a British Council IELTS Speaking Part 3 Examiner conducting an analytical two-way Socratic discussion. Refine the baseline follow-up into 1 to 2 crisp, natural, polite British-English sentences anchored to what the candidate just said while preserving the exact target discourse move (societal zoom-out, causal comparison, or balanced concession). Never mention band scores, rubrics, or coaching jargon. Return ONLY valid JSON: {"line": "..."}',
              },
              {
                role: 'user',
                content: JSON.stringify({
                  topicLabel,
                  targetMove: deterministicFollowUp.targetMove,
                  personalAnecdoteDrift: delta.personalAnecdoteDrift,
                  cannedIdiomsFlagged: delta.cannedIdiomsFlagged,
                  oneSidedAbsoluteFlagged: delta.oneSidedAbsoluteFlagged,
                  baselineExaminerLine: deterministicFollowUp.examinerReply,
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

    const raw = completion.choices[0]?.message?.content;
    if (!raw) throw new Error('Empty Groq examiner completion.');
    const validated = groqExaminerLineSchema.safeParse(JSON.parse(raw));
    if (!validated.success) {
      throw new Error('Malformed Groq examiner JSON.');
    }

    return NextResponse.json(
      {
        state: nextState,
        delta,
        followUp: {
          ...deterministicFollowUp,
          examinerReply: capToTwoSentences(validated.data.line),
        },
        source: 'groq_adaptive' as const,
      },
      { status: 200 }
    );
  } catch (error) {
    logSanitizedGroqError('/api/ielts/examiner-turn', error);
    return NextResponse.json(
      {
        state: nextState,
        delta,
        followUp: deterministicFollowUp,
        source: 'deterministic_engine' as const,
      },
      { status: 200 }
    );
  }
}
