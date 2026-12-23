import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  CAREER_ARENA_LOOP_SETS_BY_SLOT_ID,
  CAREER_AUTHORED_LESSONS_BY_ID,
} from '@/lib/career/blueprint';
import {
  advanceCareerInterviewerState,
  buildCareerInterviewerActorSpec,
  buildDeterministicInterviewerFollowUp,
  createInitialCareerProbingState,
} from '@/lib/career/interviewer-probing-engine';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { authenticateSpeakingApi } from '@/lib/speaking/api-auth';
import type {
  CareerLoopFormId,
  CareerPanelTrackCard,
  CareerProbingSessionState,
  CareerTrackId,
} from '@/types/career';

const MAX_CAREER_PANEL_TURNS_PER_HOUR = 90;
const HOUR_MS = 60 * 60 * 1000;

const evidenceSlotIdSchema = z.enum([
  'personal_i_ownership',
  'rejected_alternative_tradeoff',
  'quantified_baseline_delta',
  'stakeholder_friction_or_reflection',
]);

const probingTurnDeltaSchema = z.object({
  turnIndex: z.number().int().min(1).max(20),
  candidateExcerpt: z.string().max(300),
  credibilityBefore: z.number().min(0).max(1),
  credibilityAfter: z.number().min(0).max(1),
  skepticismBefore: z.number().min(0).max(1),
  skepticismAfter: z.number().min(0).max(1),
  newlySatisfiedSlotIds: z.array(evidenceSlotIdSchema).max(4),
  probedSlotId: evidenceSlotIdSchema.nullable(),
  positiveSignals: z.array(z.string().max(180)).max(10),
  skepticismTriggers: z.array(z.string().max(180)).max(10),
});

const probingStateSchema = z.object({
  credibility: z.number().min(0).max(1),
  skepticism: z.number().min(0).max(1),
  satisfiedSlotIds: z.array(evidenceSlotIdSchema).max(4),
  activeTargetSlotId: evidenceSlotIdSchema.nullable(),
  consecutiveEvasiveTurns: z.number().int().min(0).max(10),
  earlySaturated: z.boolean(),
  terminatedBySkepticism: z.boolean(),
  nhsBranchViolationDetected: z.boolean(),
  trajectory: z.array(probingTurnDeltaSchema).max(12),
});

const interviewerTurnRequestSchema = z.object({
  lessonOrSlotId: z.string().trim().min(1).max(40),
  track: z.enum([
    'software_engineering',
    'business_consulting',
    'healthcare_nhs',
    'global_remote_ops',
    'grad_fellowships',
  ]),
  loopForm: z.enum(['form_a', 'form_b']).optional(),
  currentState: probingStateSchema.optional(),
  conversationHistory: z
    .array(
      z.object({
        speaker: z.enum(['interviewer', 'candidate']),
        text: z.string().max(2000),
      })
    )
    .max(14)
    .default([]),
  candidateTranscript: z.string().trim().min(1).max(2000),
  durationSec: z.number().min(0).max(300),
});

const groqInterviewerResponseSchema = z.object({
  panelCue: z.string().trim().min(2).max(140),
  interviewerReply: z.string().trim().min(12).max(500),
  shouldWrapUp: z.boolean().optional(),
});

function resolveAuthoritativePanelCard(
  lessonOrSlotId: string,
  track: CareerTrackId,
  loopForm?: CareerLoopFormId
): CareerPanelTrackCard | null {
  const authored = CAREER_AUTHORED_LESSONS_BY_ID[lessonOrSlotId];
  if (
    authored &&
    authored.content.committeeStudio.kind === 'live_panel_probing_studio'
  ) {
    return (
      authored.content.committeeStudio.tracks[track] ??
      authored.content.committeeStudio.tracks.software_engineering
    );
  }

  const arenaSet = CAREER_ARENA_LOOP_SETS_BY_SLOT_ID[lessonOrSlotId];
  if (arenaSet) {
    if (arenaSet.loopForms) {
      const activeForm: CareerLoopFormId =
        loopForm ?? arenaSet.defaultLoopForm ?? 'form_a';
      const bank = arenaSet.loopForms[activeForm];
      return (
        bank.tracks[track]?.round2PanelProbing ??
        bank.tracks.software_engineering.round2PanelProbing
      );
    }
    if (arenaSet.peiGrillByTrack) {
      return (
        arenaSet.peiGrillByTrack[track] ??
        arenaSet.peiGrillByTrack.software_engineering
      );
    }
  }

  return null;
}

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
    `career-panel-turn:${auth.userId}`,
    MAX_CAREER_PANEL_TURNS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `You have reached the hourly panel turn limit. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} before continuing.`,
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

  const parsed = interviewerTurnRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Invalid Career panel interviewer turn payload.',
      },
      { status: 400 }
    );
  }

  const {
    lessonOrSlotId,
    track,
    loopForm,
    currentState,
    conversationHistory,
    candidateTranscript,
    durationSec,
  } = parsed.data;

  const card = resolveAuthoritativePanelCard(lessonOrSlotId, track, loopForm);
  if (!card) {
    return NextResponse.json(
      { error: 'Career live panel probing card not found.' },
      { status: 404 }
    );
  }

  const stateBefore: CareerProbingSessionState =
    currentState ?? createInitialCareerProbingState(card);

  // Step 1: Deterministic <2ms slot-saturation & NHS dual-branch state transition
  const { nextState, delta, targetSlot } = advanceCareerInterviewerState({
    card,
    prevState: stateBefore,
    candidateTranscript,
    durationSec,
  });

  const deterministicFollowUp = buildDeterministicInterviewerFollowUp({
    card,
    nextState,
    lastCandidateTranscript: candidateTranscript,
    targetSlot,
  });

  // Step 2: Early Saturation, 3-Strike Wrap-Up, NHS Branch Violation, or offline bypass LLM cleanly
  if (
    nextState.earlySaturated ||
    nextState.terminatedBySkepticism ||
    nextState.nhsBranchViolationDetected ||
    !process.env.GROQ_API_KEY?.trim()
  ) {
    return NextResponse.json(
      {
        interviewerReply: deterministicFollowUp.interviewerReply,
        panelCue: deterministicFollowUp.panelCue,
        shouldWrapUp: deterministicFollowUp.shouldWrapUp,
        nextState,
        delta,
        source: 'deterministic_prober' as const,
      },
      { status: 200 }
    );
  }

  // Step 3: Low-latency Groq 1–2 sentence context-anchored skeptical follow-up
  const actorSpec = buildCareerInterviewerActorSpec({
    card,
    nextState,
    targetSlot,
  });

  try {
    const groq = getGroqClient();
    const recentHistory = conversationHistory.slice(-8).map((turn) => ({
      role:
        turn.speaker === 'interviewer'
          ? ('assistant' as const)
          : ('user' as const),
      content: turn.text,
    }));

    const { result: completion } = await withGroqLlmFailover(
      '/api/career/interviewer-turn',
      (model, signal) =>
        groq.chat.completions.create(
          {
            model,
            temperature: 0.25,
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'system',
                content: `${actorSpec.systemInstruction}\n\nReturn ONLY valid JSON: {"panelCue": "[short bracketed panel note]", "interviewerReply": "1 to 2 crisp skeptical follow-up sentences", "shouldWrapUp": boolean}`,
              },
              ...recentHistory,
              {
                role: 'user',
                content: `Candidate (Turn ${delta.turnIndex}): ${candidateTranscript}`,
              },
            ],
          },
          { signal }
        ),
      GROQ_TIMEOUTS_MS.llm
    );

    const raw = completion.choices[0]?.message?.content;
    if (!raw) throw new Error('Empty Groq panelist completion.');

    const validated = groqInterviewerResponseSchema.safeParse(JSON.parse(raw));
    if (!validated.success) throw new Error('Malformed Groq panelist JSON.');

    return NextResponse.json(
      {
        interviewerReply: capToTwoSentences(validated.data.interviewerReply),
        panelCue: validated.data.panelCue,
        shouldWrapUp:
          Boolean(validated.data.shouldWrapUp) ||
          nextState.trajectory.length >= 5,
        nextState,
        delta,
        source: 'groq_panelist' as const,
      },
      { status: 200 }
    );
  } catch (error) {
    logSanitizedGroqError('/api/career/interviewer-turn', error);
    return NextResponse.json(
      {
        interviewerReply: deterministicFollowUp.interviewerReply,
        panelCue: deterministicFollowUp.panelCue,
        shouldWrapUp: deterministicFollowUp.shouldWrapUp,
        nextState,
        delta,
        source: 'deterministic_prober' as const,
      },
      { status: 200 }
    );
  }
}
