import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getGroqClient,
  GROQ_TIMEOUTS_MS,
  logSanitizedGroqError,
  withGroqLlmFailover,
} from '@/lib/groq/client';
import {
  OET_ARENA_PAPER_SETS_BY_SLOT_ID,
  OET_AUTHORED_LESSONS_BY_ID,
} from '@/lib/oet/blueprint';
import {
  advanceVirtualPatientState,
  buildDeterministicVirtualPatientReply,
  buildSanitizedPatientActorSpec,
  createInitialVirtualPatientState,
} from '@/lib/oet/virtual-patient-engine';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { authenticateSpeakingApi } from '@/lib/speaking/api-auth';
import type {
  OetActiveProfession,
  OetProfessionRolePlayCard,
  OetVirtualPatientSessionState,
} from '@/types/oet';

const MAX_OET_ROLEPLAY_TURNS_PER_HOUR = 80;
const HOUR_MS = 60 * 60 * 1000;

const emotionTagSchema = z.enum([
  'guarded',
  'anxious',
  'warming_up',
  'collaborative_trust',
  'frustrated_escalating',
  'clammed_up',
]);

const turnDeltaSchema = z.object({
  turnIndex: z.number().int().min(1).max(20),
  clinicianExcerpt: z.string().max(300),
  trustBefore: z.number().min(0).max(1),
  trustAfter: z.number().min(0).max(1),
  frustrationBefore: z.number().min(0).max(1),
  frustrationAfter: z.number().min(0).max(1),
  emotionTag: emotionTagSchema,
  positiveDrivers: z.array(z.string().max(140)).max(10),
  negativePenalties: z.array(z.string().max(140)).max(10),
  newlyUnlockedSecretIds: z.array(z.string().max(80)).max(4),
  interceptedLockedSecretId: z.string().max(80).nullable(),
});

const vspStateSchema = z.object({
  trust: z.number().min(0).max(1),
  frustration: z.number().min(0).max(1),
  emotionTag: emotionTagSchema,
  unlockedSecretIds: z.array(z.string().max(80)).max(6),
  consecutiveEmpathyFailures: z.number().int().min(0).max(10),
  encounterTerminatedEarly: z.boolean(),
  trajectory: z.array(turnDeltaSchema).max(12),
});

const roleplayTurnRequestSchema = z.object({
  lessonOrSlotId: z.string().trim().min(1).max(40),
  cardIndex: z.union([z.literal(0), z.literal(1)]).optional(),
  professionTrack: z.enum([
    'medicine',
    'nursing',
    'pharmacy',
    'dentistry',
    'physiotherapy',
  ]),
  currentState: vspStateSchema.optional(),
  conversationHistory: z
    .array(
      z.object({
        speaker: z.enum(['patient', 'clinician']),
        text: z.string().max(2000),
      })
    )
    .max(14)
    .default([]),
  clinicianTranscript: z.string().trim().min(1).max(1800),
  durationSec: z.number().min(0).max(300),
  interruptedPatientAudio: z.boolean().optional(),
});

const groqPatientActorResponseSchema = z.object({
  nonverbalCue: z.string().trim().min(2).max(140),
  patientReply: z.string().trim().min(12).max(650),
  shouldWrapUp: z.boolean().optional(),
});

function resolveAuthoritativeRolePlayCard(params: {
  lessonOrSlotId: string;
  professionTrack: OetActiveProfession;
  cardIndex?: 0 | 1;
}): OetProfessionRolePlayCard | null {
  const { lessonOrSlotId, professionTrack, cardIndex = 0 } = params;

  const authoredLesson = OET_AUTHORED_LESSONS_BY_ID[lessonOrSlotId];
  if (
    authoredLesson &&
    authoredLesson.content.clinicalStudio.kind === 'speaking_roleplay'
  ) {
    return (
      authoredLesson.content.clinicalStudio.tracks[professionTrack] ??
      authoredLesson.content.clinicalStudio.tracks.medicine
    );
  }

  const arenaPaperSet = OET_ARENA_PAPER_SETS_BY_SLOT_ID[lessonOrSlotId];
  if (arenaPaperSet?.speakingCardsByProfession) {
    const pair =
      arenaPaperSet.speakingCardsByProfession[professionTrack] ??
      arenaPaperSet.speakingCardsByProfession.medicine;
    return pair[cardIndex] ?? pair[0] ?? null;
  }

  return null;
}

function capToNaturalLaySentences(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  const sentences = cleaned.match(/[^.!?]+[.!?]+/g);
  if (!sentences || sentences.length <= 3) return cleaned;
  return sentences.slice(0, 3).join(' ').trim();
}

export async function POST(request: Request) {
  const auth = await authenticateSpeakingApi();
  if (!auth.ok) {
    return auth.response;
  }

  const limit = await checkDistributedRateLimit(
    `oet-roleplay-turn:${auth.userId}`,
    MAX_OET_ROLEPLAY_TURNS_PER_HOUR,
    HOUR_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `You have reached the hourly virtual patient turn limit. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} before continuing.`,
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

  const parsed = roleplayTurnRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Invalid OET virtual patient turn payload.',
      },
      { status: 400 }
    );
  }

  const {
    lessonOrSlotId,
    cardIndex,
    professionTrack,
    currentState,
    conversationHistory,
    clinicianTranscript,
    durationSec,
    interruptedPatientAudio,
  } = parsed.data;

  const card = resolveAuthoritativeRolePlayCard({
    lessonOrSlotId,
    professionTrack,
    cardIndex,
  });
  if (!card) {
    return NextResponse.json(
      { error: 'OET OSCE role-play card not found.' },
      { status: 404 }
    );
  }

  const stateBefore: OetVirtualPatientSessionState =
    currentState ?? createInitialVirtualPatientState(card);

  // Step 1: Deterministic < 2ms closed-loop trust/frustration & gate authorization
  const {
    nextState,
    delta,
    newlyUnlockedSecrets,
    interceptedLockedSecret,
  } = advanceVirtualPatientState({
    card,
    state: stateBefore,
    clinicianTranscript,
    durationSec,
    interruptedPatientAudio,
  });

  const deterministicFallback = buildDeterministicVirtualPatientReply({
    card,
    state: nextState,
    newlyUnlockedSecrets,
    interceptedLockedSecret,
  });

  const unlockedCueSummaries = (card.gatedIceSecrets ?? [])
    .filter((s) => nextState.unlockedSecretIds.includes(s.id))
    .map((s) => ({
      id: s.id,
      cueLabel: s.cueLabel,
      targetIndicatorCode: s.targetIndicatorCode,
    }));

  // Step 2: Closed-gate interception, SOPHIE termination, or offline mode bypass LLM completely
  if (
    interceptedLockedSecret ||
    nextState.encounterTerminatedEarly ||
    !process.env.GROQ_API_KEY?.trim()
  ) {
    return NextResponse.json(
      {
        patientReply: deterministicFallback.patientReply,
        nonverbalCue: deterministicFallback.nonverbalCue,
        shouldWrapUp: deterministicFallback.shouldWrapUp,
        nextState,
        delta,
        unlockedCueSummaries,
        source: 'deterministic_gate' as const,
      },
      { status: 200 }
    );
  }

  // Step 3: Build context-stripped actor spec (0% locked secret substrings injected!)
  const actorSpec = buildSanitizedPatientActorSpec({
    card,
    state: nextState,
    newlyUnlockedSecrets,
  });

  const stillLockedSecrets = (card.gatedIceSecrets ?? []).filter(
    (s) => !nextState.unlockedSecretIds.includes(s.id)
  );

  try {
    const groq = getGroqClient();
    const recentHistory = conversationHistory.slice(-10).map((turn) => ({
      role:
        turn.speaker === 'patient' ? ('assistant' as const) : ('user' as const),
      content: turn.text,
    }));

    const { result: completion } = await withGroqLlmFailover(
      '/api/oet/roleplay-turn',
      (model, signal) =>
        groq.chat.completions.create(
          {
            model,
            temperature: 0.35,
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'system',
                content: `${actorSpec.systemInstruction}\n\nReturn ONLY valid JSON: {"nonverbalCue": "[short bracketed body language cue]", "patientReply": "2 to 3 natural spoken lay patient sentences", "shouldWrapUp": boolean}`,
              },
              ...recentHistory,
              {
                role: 'user',
                content: `Clinician (Turn ${delta.turnIndex}): ${clinicianTranscript}`,
              },
            ],
          },
          { signal }
        ),
      GROQ_TIMEOUTS_MS.llm
    );

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) {
      throw new Error('Empty Groq actor completion.');
    }

    const parsedJson: unknown = JSON.parse(rawContent);
    const validated = groqPatientActorResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new Error('Malformed Groq actor JSON.');
    }

    const candidateReply = capToNaturalLaySentences(
      validated.data.patientReply
    );
    const lowerCandidate = candidateReply.toLowerCase();

    // Post-check: verify zero accidental overlap with any still-locked secret disclosure
    const leakedLockedSecret = stillLockedSecrets.some((secret) => {
      const snippet = secret.unlockedDisclosureText
        .trim()
        .toLowerCase()
        .slice(0, 32);
      return snippet.length >= 16 && lowerCandidate.includes(snippet);
    });

    if (leakedLockedSecret) {
      return NextResponse.json(
        {
          patientReply: deterministicFallback.patientReply,
          nonverbalCue: deterministicFallback.nonverbalCue,
          shouldWrapUp: deterministicFallback.shouldWrapUp,
          nextState,
          delta,
          unlockedCueSummaries,
          source: 'deterministic_gate' as const,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        patientReply: candidateReply,
        nonverbalCue: validated.data.nonverbalCue,
        shouldWrapUp:
          Boolean(validated.data.shouldWrapUp) ||
          nextState.trajectory.length >= 6,
        nextState,
        delta,
        unlockedCueSummaries,
        source: 'groq_vsp_actor' as const,
      },
      { status: 200 }
    );
  } catch (error) {
    logSanitizedGroqError('/api/oet/roleplay-turn', error);
    return NextResponse.json(
      {
        patientReply: deterministicFallback.patientReply,
        nonverbalCue: deterministicFallback.nonverbalCue,
        shouldWrapUp: deterministicFallback.shouldWrapUp,
        nextState,
        delta,
        unlockedCueSummaries,
        source: 'deterministic_gate' as const,
      },
      { status: 200 }
    );
  }
}
