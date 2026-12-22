import { scanOetSpeakingConsultation } from './speaking-evaluator.ts';
import type {
  OetGatedIceSecret,
  OetProfessionRolePlayCard,
  OetVirtualPatientEmotionTag,
  OetVirtualPatientSessionState,
  OetVirtualPatientTurnDelta,
} from '../../types/oet.ts';

/**
 * Pure, client-safe, zero-DB, zero-LLM Closed-Loop Trust-Gated Virtual
 * Standardized Patient (VSP) controller.
 *
 * Enforces Stanford VirtualSP asymmetric trust/frustration dynamics,
 * monotonic hidden ICE disclosure authorization (0% closed-gate leakage),
 * closed-gate interception with non-denying guarded hesitations, and
 * SOPHIE 3-strike early escalation termination.
 */

const SINGLE_STEM_OPEN_QUESTION_RE =
  /\b(?:what(?:'s| is| are| were| has| have| worries| concerns| brings)|how (?:are|have|do|did|does|would|has|is)|could you (?:tell me|share|walk me through|describe|explain)|can you (?:tell me|share|describe)|tell me (?:more |a bit )?about|what else|anything else on your mind)\b[^.?!]{0,120}\?/i;

const WARM_OPENING_AGENDA_RE =
  /\b(?:hello|good (?:morning|afternoon|evening)|welcome|my name is|i(?:'m| am) (?:dr|doctor|nurse)|thanks? for coming|thank you for (?:coming|waiting)|how can i help|first,? let(?:'s| us)|today (?:we|i(?:'d| would) like to))\b/i;

const GENERIC_CONCERN_PROBE_RE =
  /\b(?:worry|worries|worried|concern|concerns|concerned|scared|afraid|fear|frightened|anxious|nervous|bothering|on your mind|holding back|honest|really|tablets|pills|medication|medicine|dose|doses|taking|stopping|stopped|cost|side effect|family|work|driving)\b/i;

const CHECKIN_QUESTION_RE =
  /\b(?:does that|how does|is that clear|any questions|would you like|shall we|how (?:do|would) you feel|make sense|walk me through|in your own words|before i go on|before we move on|what are your thoughts)\b[^.?!]{0,80}\?/i;

const BROAD_NURSE_EMPATHY_RE =
  /\b(?:i can hear|understandable|completely natural|that sounds (?:really |very |so )?(?:hard|tough|scary|frightening|exhausting|frustrating|worrying|overwhelming|upsetting|stressful|painful)|i(?:'m| am) (?:really |truly |very |so )?sorry|thank you for (?:sharing|telling me|being honest|letting me know)|i hear (?:how|your)|makes complete sense|anyone in your (?:shoes|position)|i appreciate how)\b/i;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter((t) => /[a-zA-Z0-9]/.test(t)).length;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesProbeKeyword(lowerText: string, keyword: string): boolean {
  const norm = keyword.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!norm) return false;
  if (norm.length <= 3 && /^[a-z0-9]+$/i.test(norm)) {
    const re = new RegExp(`(?<![a-z0-9])${escapeRegExp(norm)}(?![a-z0-9])`, 'i');
    return re.test(lowerText);
  }
  return lowerText.includes(norm);
}

function deriveEmotionTag(params: {
  trust: number;
  frustration: number;
  encounterTerminatedEarly: boolean;
  negativePenaltiesCount: number;
}): OetVirtualPatientEmotionTag {
  const { trust, frustration, encounterTerminatedEarly, negativePenaltiesCount } =
    params;
  if (encounterTerminatedEarly) return 'clammed_up';
  if (frustration >= 0.68 || (negativePenaltiesCount >= 2 && trust < 0.35)) {
    return 'frustrated_escalating';
  }
  if (trust >= 0.68 && frustration <= 0.42) return 'collaborative_trust';
  if (trust >= 0.54 && frustration <= 0.58) return 'warming_up';
  if (frustration >= 0.5) return 'anxious';
  return 'guarded';
}

/**
 * Initializes the Virtual Standardized Patient's rapport (trust tau),
 * tension (frustration phi), and monotonic locked-ICE ledger.
 */
export function createInitialVirtualPatientState(
  card: OetProfessionRolePlayCard
): OetVirtualPatientSessionState {
  const trust = round2(clamp01(card.initialPatientState?.trust ?? 0.42));
  const frustration = round2(
    clamp01(card.initialPatientState?.frustration ?? 0.38)
  );
  return {
    trust,
    frustration,
    emotionTag: 'guarded',
    unlockedSecretIds: [],
    consecutiveEmpathyFailures: 0,
    encounterTerminatedEarly: false,
    trajectory: [],
  };
}

export interface AdvanceVirtualPatientParams {
  card: OetProfessionRolePlayCard;
  state: OetVirtualPatientSessionState;
  clinicianTranscript: string;
  durationSec: number;
  interruptedPatientAudio?: boolean;
}

export interface AdvanceVirtualPatientResult {
  nextState: OetVirtualPatientSessionState;
  delta: OetVirtualPatientTurnDelta;
  newlyUnlockedSecrets: OetGatedIceSecret[];
  interceptedLockedSecret: OetGatedIceSecret | null;
}

/**
 * Deterministic < 2ms closed-loop clinical state controller.
 * Applies asymmetric VirtualSP trust/frustration shifts, monotonically
 * unlocks hidden ICE secrets once trust >= threshold and frustration <= 0.58,
 * intercepts probes against still-locked secrets, and enforces SOPHIE
 * 3-strike early escalation termination.
 */
export function advanceVirtualPatientState(
  params: AdvanceVirtualPatientParams
): AdvanceVirtualPatientResult {
  const {
    card,
    state,
    clinicianTranscript,
    durationSec,
    interruptedPatientAudio = false,
  } = params;

  const trimmed = clinicianTranscript.trim();
  const lower = trimmed.toLowerCase();
  const words = countWords(trimmed);
  const turnIndex = state.trajectory.length + 1;

  const syntheticExchangeId = card.exchanges[0]?.id ?? 'vsp-turn-1';
  const turnScan = scanOetSpeakingConsultation(card, [
    {
      exchangeId: syntheticExchangeId,
      transcript: trimmed,
      durationSec,
      inputMode: 'voice',
      phonationRatio: 0.72,
      interruptedPatientAudio,
    },
  ]);

  const positiveDrivers: string[] = [];
  const negativePenalties: string[] = [];
  let deltaTrust = 0;
  let deltaFrustration = 0;

  // --- Positive Calgary-Cambridge Trust Builders ---
  const hasEmpathy =
    turnScan.empathyValidationCount > 0 || BROAD_NURSE_EMPATHY_RE.test(trimmed);
  if (hasEmpathy && turnScan.roboticEmpathyMatches.length === 0) {
    deltaTrust += 0.14;
    deltaFrustration -= 0.12;
    positiveDrivers.push('NURSE cue empathy (+0.14)');
  }

  const hasSingleStemOpenQ =
    SINGLE_STEM_OPEN_QUESTION_RE.test(trimmed) &&
    turnScan.compoundOrLeadingQuestions.length === 0;
  if (hasSingleStemOpenQ) {
    deltaTrust += 0.09;
    deltaFrustration -= 0.04;
    positiveDrivers.push('Single-stem open question (+0.09)');
  }

  const hasChunkCheck =
    (turnScan.chunkAndCheckCount > 0 || CHECKIN_QUESTION_RE.test(trimmed)) &&
    turnScan.unexplainedJargonMatches.length === 0;
  if (hasChunkCheck) {
    deltaTrust += 0.08;
    deltaFrustration -= 0.05;
    positiveDrivers.push('Plain-lay chunk-and-check (+0.08)');
  }

  if (
    turnScan.gradedModalCount > 0 &&
    turnScan.authoritarianImperativeMatches.length === 0
  ) {
    deltaTrust += 0.06;
    deltaFrustration -= 0.04;
    positiveDrivers.push('Collaborative graded modal (+0.06)');
  }

  if (turnIndex === 1 && WARM_OPENING_AGENDA_RE.test(trimmed)) {
    deltaTrust += 0.06;
    deltaFrustration -= 0.03;
    positiveDrivers.push('Warm name & agenda opening (+0.06)');
  }

  // --- Asymmetric Negative Penalties (outweigh single positive gains) ---
  if (interruptedPatientAudio) {
    deltaTrust -= 0.22;
    deltaFrustration += 0.24;
    negativePenalties.push('Interrupted patient audio (-0.22)');
  }

  if (turnScan.unexplainedJargonMatches.length > 0) {
    deltaTrust -= 0.16;
    deltaFrustration += 0.18;
    negativePenalties.push(
      `Unexplained biomedical jargon: ${turnScan.unexplainedJargonMatches.slice(0, 2).join(', ')} (-0.16)`
    );
  }

  if (turnScan.compoundOrLeadingQuestions.length > 0) {
    deltaTrust -= 0.15;
    deltaFrustration += 0.15;
    negativePenalties.push('D3 compound or leading question (-0.15)');
  }

  if (
    turnScan.authoritarianImperativeMatches.length > 0 ||
    turnScan.roboticEmpathyMatches.length > 0
  ) {
    deltaTrust -= 0.18;
    deltaFrustration += 0.22;
    negativePenalties.push(
      'Authoritarian directive or dismissive cliché (-0.18)'
    );
  }

  const isUnchunkedMonologue =
    (durationSec > 28 || words > 65) &&
    turnScan.chunkAndCheckCount === 0 &&
    !CHECKIN_QUESTION_RE.test(trimmed);
  if (isUnchunkedMonologue) {
    deltaTrust -= 0.1;
    deltaFrustration += 0.12;
    negativePenalties.push('Unchunked lecturing monologue (-0.10)');
  }

  // Cap single-turn positive rapport gain so Tier-1 and Tier-2 ICE cues unlock progressively across turns
  const cappedDeltaTrust = deltaTrust > 0 ? Math.min(0.18, deltaTrust) : deltaTrust;

  const trustBefore = round2(clamp01(state.trust));
  const frustrationBefore = round2(clamp01(state.frustration));
  const trustAfter = round2(clamp01(trustBefore + cappedDeltaTrust));
  const frustrationAfter = round2(clamp01(frustrationBefore + deltaFrustration));

  // SOPHIE 3-strike escalation counter
  const isHostileOrFailureTurn =
    negativePenalties.length > 0 &&
    (positiveDrivers.length === 0 || deltaTrust <= -0.12);
  const consecutiveEmpathyFailures = isHostileOrFailureTurn
    ? state.consecutiveEmpathyFailures + 1
    : positiveDrivers.length > 0 && negativePenalties.length === 0
      ? 0
      : state.consecutiveEmpathyFailures;

  const encounterTerminatedEarly =
    state.encounterTerminatedEarly ||
    (consecutiveEmpathyFailures >= 3 && frustrationAfter >= 0.85);

  const emotionTag = deriveEmotionTag({
    trust: trustAfter,
    frustration: frustrationAfter,
    encounterTerminatedEarly,
    negativePenaltiesCount: negativePenalties.length,
  });

  // Monotonic hidden ICE secret authorization
  const unlockedSecretIds = [...state.unlockedSecretIds];
  const newlyUnlockedSecrets: OetGatedIceSecret[] = [];
  const allSecrets = card.gatedIceSecrets ?? [];

  for (const secret of allSecrets) {
    if (unlockedSecretIds.includes(secret.id)) continue;
    if (
      !encounterTerminatedEarly &&
      trustAfter >= secret.trustThreshold &&
      frustrationAfter <= 0.58
    ) {
      unlockedSecretIds.push(secret.id);
      newlyUnlockedSecrets.push(secret);
    }
  }

  // Closed-gate interception when clinician probes a STILL-LOCKED secret
  const stillLockedSecrets = allSecrets.filter(
    (s) => !unlockedSecretIds.includes(s.id)
  );
  let interceptedLockedSecret: OetGatedIceSecret | null = null;

  if (stillLockedSecrets.length > 0 && newlyUnlockedSecrets.length === 0) {
    // Pass 1: Direct topicProbeKeywords hit on a locked secret
    for (const secret of stillLockedSecrets) {
      const hitTopic = secret.topicProbeKeywords.some((kw) =>
        matchesProbeKeyword(lower, kw)
      );
      if (hitTopic) {
        interceptedLockedSecret = secret;
        break;
      }
    }
    // Pass 2: Generic concern probe while trust remains below threshold
    if (!interceptedLockedSecret && GENERIC_CONCERN_PROBE_RE.test(lower)) {
      const nextLocked = stillLockedSecrets[0];
      if (
        nextLocked &&
        (trustAfter < nextLocked.trustThreshold || frustrationAfter > 0.58)
      ) {
        interceptedLockedSecret = nextLocked;
      }
    }
  }

  const clinicianExcerpt =
    trimmed.length > 110 ? `${trimmed.slice(0, 107)}...` : trimmed;

  const delta: OetVirtualPatientTurnDelta = {
    turnIndex,
    clinicianExcerpt,
    trustBefore,
    trustAfter,
    frustrationBefore,
    frustrationAfter,
    emotionTag,
    positiveDrivers,
    negativePenalties,
    newlyUnlockedSecretIds: newlyUnlockedSecrets.map((s) => s.id),
    interceptedLockedSecretId: interceptedLockedSecret?.id ?? null,
  };

  const nextState: OetVirtualPatientSessionState = {
    trust: trustAfter,
    frustration: frustrationAfter,
    emotionTag,
    unlockedSecretIds,
    consecutiveEmpathyFailures,
    encounterTerminatedEarly,
    trajectory: [...state.trajectory, delta],
  };

  return {
    nextState,
    delta,
    newlyUnlockedSecrets,
    interceptedLockedSecret,
  };
}

export interface SanitizedPatientActorSpec {
  systemInstruction: string;
  authorizedFacts: string[];
  newlyUnlockedDisclosures: string[];
  lockedSecretCount: number;
}

/**
 * Physically strips every still-locked OetGatedIceSecret (and never injects
 * the raw Co-Op interlocutorSecretBrief) so even an overly cooperative LLM
 * has ZERO access to locked hidden ICE disclosures (0% closed-gate leakage).
 */
export function buildSanitizedPatientActorSpec(params: {
  card: OetProfessionRolePlayCard;
  state: OetVirtualPatientSessionState;
  newlyUnlockedSecrets?: readonly OetGatedIceSecret[];
}): SanitizedPatientActorSpec {
  const { card, state, newlyUnlockedSecrets = [] } = params;
  const allSecrets = card.gatedIceSecrets ?? [];
  const unlockedSecrets = allSecrets.filter((s) =>
    state.unlockedSecretIds.includes(s.id)
  );
  const lockedSecretCount = allSecrets.length - unlockedSecrets.length;

  const publicOpeningCue =
    card.exchanges[0]?.patientCueText ??
    'I am a bit unsure about what is going on and would appreciate your help.';

  const authorizedFacts: string[] = [
    `Patient persona: ${card.patientPersonaName} in ${card.clinicalSetting}.`,
    `Public opening symptom/context: ${publicOpeningCue}`,
    ...unlockedSecrets.map(
      (secret) => `Authorized disclosure (${secret.cueLabel}): ${secret.unlockedDisclosureText}`
    ),
  ];

  const newlyUnlockedDisclosures = newlyUnlockedSecrets.map(
    (s) => s.unlockedDisclosureText
  );

  const emotionDirectiveMap: Record<OetVirtualPatientEmotionTag, string> = {
    guarded:
      'Speak briefly and cautiously; answer only surface questions without volunteering deeper private worries.',
    anxious:
      'Sound tense and worried; seek clear plain-English reassurance and ask short clarifying questions.',
    warming_up:
      'Sound noticeably more comfortable and receptive; begin opening up honestly because the clinician listened well.',
    collaborative_trust:
      'Sound calm, trusting, and collaborative; engage openly in shared decision-making.',
    frustrated_escalating:
      'Sound frustrated and defensive because you feel rushed, lectured, or confused by medical jargon; keep answers curt.',
    clammed_up:
      'You feel unheard and shut down; politely ask to pause the consultation.',
  };

  const systemInstruction = [
    `You are role-playing the standardized OET patient ${card.patientPersonaName} in a ${card.clinicalSetting} consultation.`,
    `Current emotional demeanor: ${state.emotionTag.replace('_', ' ')} (rapport ${Math.round(state.trust * 100)}%, tension ${Math.round(state.frustration * 100)}%).`,
    emotionDirectiveMap[state.emotionTag],
    'Reply in 2 to 3 natural, everyday spoken lay sentences ONLY. Never use medical examiner commentary or break character.',
    'STRICT SAFETY BOUNDARY: Only reference the authorized facts listed below. Never invent extra hidden worries or medical history.',
    `AUTHORIZED PATIENT FACTS:\n- ${authorizedFacts.join('\n- ')}`,
    newlyUnlockedDisclosures.length > 0
      ? `IMPORTANT FOR THIS TURN: Because the clinician just earned your trust, naturally voice this disclosure now in your own words: ${newlyUnlockedDisclosures.join(' ')}`
      : 'Respond directly to what the clinician just asked or explained, keeping the consultation realistic.',
  ].join('\n\n');

  return {
    systemInstruction,
    authorizedFacts,
    newlyUnlockedDisclosures,
    lockedSecretCount,
  };
}

export interface DeterministicPatientReplyResult {
  patientReply: string;
  nonverbalCue: string;
  shouldWrapUp: boolean;
  disclosedSecretIds: string[];
}

/**
 * Deterministic patient reply engine used for:
 * 1. Closed-gate interception (physically bypassing the LLM when a locked ICE cue is probed prematurely)
 * 2. SOPHIE early termination at 3 consecutive rapport failures
 * 3. Instant offline / no-API-key fallback and automated verification.
 */
export function buildDeterministicVirtualPatientReply(params: {
  card: OetProfessionRolePlayCard;
  state: OetVirtualPatientSessionState;
  newlyUnlockedSecrets: readonly OetGatedIceSecret[];
  interceptedLockedSecret: OetGatedIceSecret | null;
}): DeterministicPatientReplyResult {
  const { card, state, newlyUnlockedSecrets, interceptedLockedSecret } = params;
  const turnCount = state.trajectory.length;

  // 1. SOPHIE 3-strike early termination
  if (state.encounterTerminatedEarly) {
    return {
      nonverbalCue: '[Steps back and looks down, closing off the consultation]',
      patientReply:
        'I honestly feel like I am not being heard at all right now. I would rather pause this appointment and speak with someone else when we have time to talk calmly.',
      shouldWrapUp: true,
      disclosedSecretIds: [],
    };
  }

  // 2. Newly unlocked ICE secret disclosure
  if (newlyUnlockedSecrets.length > 0) {
    const primary = newlyUnlockedSecrets[0]!;
    const secondary = newlyUnlockedSecrets[1];
    const combinedDisclosure = secondary
      ? `${primary.unlockedDisclosureText} And to be completely honest, ${secondary.unlockedDisclosureText.charAt(0).toLowerCase()}${secondary.unlockedDisclosureText.slice(1)}`
      : primary.unlockedDisclosureText;

    return {
      nonverbalCue: '[Exhales slowly, looking visibly relieved and more open]',
      patientReply: `${combinedDisclosure} Thank you for asking so kindly — what do you think we should do next?`,
      shouldWrapUp: turnCount >= 6,
      disclosedSecretIds: newlyUnlockedSecrets.map((s) => s.id),
    };
  }

  // 3. Closed-gate interception — return fixed non-denying guarded hesitation
  if (interceptedLockedSecret) {
    return {
      nonverbalCue: '[Hesitates, glancing down and shifting uncomfortably]',
      patientReply: interceptedLockedSecret.guardedHesitationReply,
      shouldWrapUp: turnCount >= 7,
      disclosedSecretIds: [],
    };
  }

  // 4. Frustrated / escalating demeanor
  if (state.emotionTag === 'frustrated_escalating') {
    return {
      nonverbalCue: '[Frowns tensely and crosses arms]',
      patientReply:
        'Hold on — that was a lot of medical words all at once and I feel a bit rushed. Could you slow down and explain in plain English what actually matters for me today?',
      shouldWrapUp: turnCount >= 7,
      disclosedSecretIds: [],
    };
  }

  // 5. Natural wrap-up at turn 6+
  if (turnCount >= 6) {
    return {
      nonverbalCue: '[Nods steadily, looking reassured]',
      patientReply:
        'That makes much more sense now, thank you for taking the time to explain it step by step. I feel clear on what to do at home and when to get back in touch.',
      shouldWrapUp: true,
      disclosedSecretIds: [],
    };
  }

  // 6. Progressive continuation from card exchange cues without leaking any locked secret
  const nextExchange =
    card.exchanges[Math.min(turnCount, card.exchanges.length - 1)];
  const nonverbalCue =
    state.emotionTag === 'collaborative_trust'
      ? '[Leans forward attentively, nodding]'
      : state.emotionTag === 'warming_up'
        ? '[Relaxes shoulders slightly and listens closely]'
        : '[Listens cautiously, waiting to see if the clinician checks in]';

  const fallbackContinuation =
    nextExchange && turnCount < card.exchanges.length
      ? nextExchange.patientCueText
      : state.trust >= 0.55
        ? 'That helps clarify things — what practical steps should I focus on first, and what warning signs should I watch out for?'
        : 'Right, I hear what you are saying... could you explain how that actually affects my day-to-day routine?';

  return {
    nonverbalCue,
    patientReply: fallbackContinuation,
    shouldWrapUp: false,
    disclosedSecretIds: [],
  };
}
