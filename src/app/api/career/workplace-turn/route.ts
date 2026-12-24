import { NextResponse } from 'next/server';
import { z } from 'zod';
import { CAREER_AUTHORED_LESSONS_BY_ID } from '@/lib/career/blueprint';
import {
  buildDeterministicConstraintShock,
  buildDeterministicWorkplaceTurn2Pushback,
} from '@/lib/career/executive-corporate-depth';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { authenticateSpeakingApi } from '@/lib/speaking/api-auth';
import type { CareerWorkplaceGenre } from '@/types/career';

const MAX_WORKPLACE_TURNS_PER_HOUR = 90;
const HOUR_MS = 60 * 60 * 1000;

const workplaceTurnRequestSchema = z.object({
  mode: z.enum(['c5_constraint_shock', 'c6_adaptive_pushback']),
  track: z.enum([
    'software_engineering',
    'business_consulting',
    'healthcare_nhs',
    'global_remote_ops',
    'grad_fellowships',
  ]),
  lessonId: z.string().trim().min(1).max(40),
  candidateTranscript: z.string().trim().min(1).max(4000),
  genre: z
    .enum([
      'bluf_daily_standup_75s',
      'minto_executive_update',
      'early_blocker_escalation',
      'scope_pushback_tradeoff',
      'critical_feedback_response',
      'cross_functional_disagreement',
      'salary_offer_negotiation',
    ])
    .optional(),
  packetTitle: z.string().trim().max(180).optional(),
  stakeholderName: z.string().trim().max(80).optional(),
  fallbackPushback: z.string().trim().max(600).optional(),
});

const groqAdaptiveLineSchema = z.object({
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
    `career-workplace-turn:${auth.userId}`,
    MAX_WORKPLACE_TURNS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `You have reached the hourly workplace turn limit. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} before continuing.`,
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

  const parsed = workplaceTurnRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Invalid Career workplace turn payload.',
      },
      { status: 400 }
    );
  }

  const {
    mode,
    track,
    lessonId,
    candidateTranscript,
    genre,
    packetTitle,
    stakeholderName,
    fallbackPushback,
  } = parsed.data;

  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonId];

  if (mode === 'c5_constraint_shock') {
    const studioPacketTitle =
      authored?.content.committeeStudio.kind === 'technical_tradeoff_studio'
        ? authored.content.committeeStudio.tracks[track]?.roleScenarioTitle
        : undefined;
    const deterministicShock = buildDeterministicConstraintShock({
      track,
      packetTitle: packetTitle || studioPacketTitle || 'Design & Case Trade-Off',
      phase2Transcript: candidateTranscript,
    });

    if (!process.env.GROQ_API_KEY?.trim()) {
      return NextResponse.json(
        {
          shock: deterministicShock,
          source: 'deterministic_engine' as const,
        },
        { status: 200 }
      );
    }

    try {
      const groq = getGroqClient();
      const { result: completion } = await withGroqLlmFailover(
        '/api/career/workplace-turn',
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
                    'You are a Bar-Raiser technical/case interviewer injecting a realistic mid-design constraint shock. Refine the baseline curveball into 1 to 2 crisp, realistic sentences anchored directly to what the candidate just proposed while keeping the exact same constraint severity. Never use exam-board labels or robotic jargon. Return ONLY valid JSON: {"line": "..."}',
                },
                {
                  role: 'user',
                  content: JSON.stringify({
                    track,
                    baselineShock: deterministicShock.shockPrompt,
                    candidateProposal: candidateTranscript.slice(0, 1200),
                  }),
                },
              ],
            },
            { signal }
          ),
        GROQ_TIMEOUTS_MS.llm
      );

      const raw = completion.choices[0]?.message?.content;
      if (!raw) throw new Error('Empty Groq shock completion.');
      const validated = groqAdaptiveLineSchema.safeParse(JSON.parse(raw));
      if (!validated.success) throw new Error('Malformed Groq shock JSON.');

      return NextResponse.json(
        {
          shock: {
            ...deterministicShock,
            shockPrompt: capToTwoSentences(validated.data.line),
          },
          source: 'groq_adaptive' as const,
        },
        { status: 200 }
      );
    } catch (error) {
      logSanitizedGroqError('/api/career/workplace-turn', error);
      return NextResponse.json(
        {
          shock: deterministicShock,
          source: 'deterministic_engine' as const,
        },
        { status: 200 }
      );
    }
  }

  // Mode: c6_adaptive_pushback
  const studioGenre: CareerWorkplaceGenre =
    genre ??
    (authored?.content.committeeStudio.kind === 'workplace_authority_studio'
      ? authored.content.committeeStudio.genre
      : 'scope_pushback_tradeoff');

  const studioFallback =
    authored?.content.committeeStudio.kind === 'workplace_authority_studio'
      ? authored.content.committeeStudio.tracks[track]
          ?.stakeholderPushbackFollowUp
      : undefined;

  const deterministicPushback = buildDeterministicWorkplaceTurn2Pushback({
    genre: studioGenre,
    track,
    stakeholderName,
    turn1Transcript: candidateTranscript,
    fallbackPushback: fallbackPushback ?? studioFallback,
  });

  if (!process.env.GROQ_API_KEY?.trim()) {
    return NextResponse.json(
      {
        pushback: deterministicPushback,
        source: 'deterministic_engine' as const,
      },
      { status: 200 }
    );
  }

  try {
    const groq = getGroqClient();
    const { result: completion } = await withGroqLlmFailover(
      '/api/career/workplace-turn',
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
                  'You are a busy senior executive, hiring manager, or recruiter responding in Turn 2 of a workplace negotiation or status update. Refine the baseline Turn-2 pushback into 1 to 2 crisp, realistic sentences tailored directly to the candidate’s Turn-1 words while keeping the exact pushback category intent. Never insult the candidate or cite exam grades. Return ONLY valid JSON: {"line": "..."}',
              },
              {
                role: 'user',
                content: JSON.stringify({
                  genre: studioGenre,
                  track,
                  stakeholderName: stakeholderName ?? 'Executive Stakeholder',
                  triggerCategory: deterministicPushback.triggerCategory,
                  baselineLine: deterministicPushback.stakeholderLine,
                  candidateTurn1: candidateTranscript.slice(0, 1200),
                }),
              },
            ],
          },
          { signal }
        ),
      GROQ_TIMEOUTS_MS.llm
    );

    const raw = completion.choices[0]?.message?.content;
    if (!raw) throw new Error('Empty Groq workplace pushback completion.');
    const validated = groqAdaptiveLineSchema.safeParse(JSON.parse(raw));
    if (!validated.success)
      throw new Error('Malformed Groq workplace pushback JSON.');

    return NextResponse.json(
      {
        pushback: {
          ...deterministicPushback,
          stakeholderLine: capToTwoSentences(validated.data.line),
        },
        source: 'groq_adaptive' as const,
      },
      { status: 200 }
    );
  } catch (error) {
    logSanitizedGroqError('/api/career/workplace-turn', error);
    return NextResponse.json(
      {
        pushback: deterministicPushback,
        source: 'deterministic_engine' as const,
      },
      { status: 200 }
    );
  }
}
