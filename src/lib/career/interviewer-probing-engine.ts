import type {
  CareerAcousticProsodyInput,
  CareerBarsDimensionId,
  CareerBarsDimensionScores,
  CareerEmployerBarId,
  CareerErrorGenomeId,
  CareerEvidenceSlotId,
  CareerEvidenceSlotSpec,
  CareerExperienceTier,
  CareerHireVerdict,
  CareerPanelEvaluationResult,
  CareerPanelTrackCard,
  CareerPanelTurnSubmission,
  CareerProbingSessionState,
  CareerProbingTurnDelta,
} from '../../types/career.ts';
import {
  analyzeCareerTranscriptSignals,
  applyCareerDepthPolicyCeilings,
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_EMPLOYER_BAR_PROFILES,
  computeSignalConceptCoverage,
  mapBarsToNhsZeroToThree,
} from './rubric-math.ts';

/**
 * Pure, deterministic (<2ms), client-safe 3-Layer Slot-Gated Skeptical Panel
 * Probing Engine:
 * - Tracks 4 concrete hiring evidence slots per panel card
 * - Prioritizes collective-"we" interruptions & 2nd/3rd-order trade-off probes
 * - Enforces Early-Saturation Exit (4/4 slots & credibility >= 0.72)
 * - Enforces 3-Strike Skeptical Wrap-Up on consecutive evasive turns
 * - Enforces UK NHS Dual-Branch Router (STARR Past vs. ABCDE+SBAR Acute)
 */

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

const PERSONAL_DECISION_VERB_RE =
  /\bI\s+(?:personally\s+)?(?:led|built|decided|designed|redesigned|isolated|audited|proposed|negotiated|escalated|refactored|shipped|resolved|authored|aligned|coordinated|challenged|analyzed|analysed|prioriti[sz]ed|implemented|created|rebuilt|launched|migrated|validated|reviewed|documented|flagged|structured|cut|reduced|saved|drove|owned|paused|listened|checked|benchmarked|mapped|took|stepped|weighed|ruled|traced|profiled|triaged|partnered|interviewed|mobilized|trained|wrote|tracked|met|piloted|modeled|phoned|sent|co-designed|lifted|persuaded|raised|accelerated|preserved|eliminated|prevented|chose|rejected|avoided|embedded|would\s+(?:immediately|first|start|assess|escalate|align|scope|verify|check|triage|own|audit|consult|publish|transition|preserve|launch|co-design|reject|convene)|immediately|first)\b/i;

const TRADEOFF_CONTRAST_RE =
  /\b(?:trade-?off|instead(?:\s+of)?|rather\s+than|rejected|ruled\s+out|weigh(?:ed|ing)|evaluat(?:ed|ing)|versus|\bvs\.?\b|alternative|option\s+[ab12]|downside|upside|constraint|bottleneck|risk|rollback|compromise|at\s+\d+x|at\s+scale|breaks?\s+first|abcde|sbar|airway|breathing|circulation|escalat(?:e|ed|ing|ion)|triage|prioriti[sz])\b/i;

const FRICTION_REFLECTION_RE =
  /\b(?:learned|reflect(?:ed|ing|ion)?|pushback|disagreed|objection|skeptic|aligned|safeguard|audit|candour|escalat(?:e|ed|ing|ion)|conced(?:e|ed|ing)|limitation|hindsight|next\s+time|checklist|governance|stakeholder|counter-?argument|steelman|debrief|teach-?back|pilot|co-?design|reassur(?:e|ed|ing)|transparent|honest|humility|blind\s+spot|assumption|mitigat(?:e|ed|ion)|prevent(?:ed|ing)?|datix|registrar|monitor(?:ed|ing)?)\b/i;

const ACUTE_ABCDE_SBAR_RE =
  /\b(?:abcde|airway|breathing|circulation|disability|exposure|sbar|registrar|senior|on-?call|escalat(?:e|ed|ing|ion)|news2|sepsis|vital\s+signs?|observations?|oxygen|spo2|blood\s+pressure|lactate|antibiotic|iv\s+access|fluid|urgent|immediate(?:ly)?|crash|resus|bedside|stabilis|stabiliz)\b/gi;

const ACUTE_CLINICAL_METRIC_RE =
  /\b(?:news2|spo2|egfr|lactate|within\s+\d+|<\s*\d+|\d+\s*(?:mg|ml|mmol|mmhg|l\/min|minutes?|mins?|hours?|percent|%)|sepsis\s+six|bundle|baseline|0\s+errors|zero\s+incidents)\b/i;

const DATED_EPISODE_ANCHOR_RE =
  /\b(?:last\s+(?:week|month|year|quarter|winter|spring|summer|autumn|january|february|march|april|may|june|july|august|september|october|november|december)|in\s+20\d\d|\d+\s+(?:months?|weeks?|years?)\s+ago|during\s+(?:my|a\s+busy|a\s+winter|a\s+friday|a\s+sunday|an\s+afternoon|a\s+saturday)|on\s+ward\s+\d+|one\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|evening|morning|shift))\b/i;

function matchesSlotKeywords(lower: string, slot: CareerEvidenceSlotSpec): boolean {
  return slot.triggerKeywords.some((kw) => {
    const clean = kw.trim().toLowerCase();
    return clean.length >= 3 && computeSignalConceptCoverage(lower, [clean]) >= 1.0;
  });
}

export function createInitialCareerProbingState(
  card: CareerPanelTrackCard
): CareerProbingSessionState {
  return {
    credibility: 0.45,
    skepticism: 0.3,
    satisfiedSlotIds: [],
    activeTargetSlotId: card.evidenceSlots[0]?.slotId ?? 'personal_i_ownership',
    consecutiveEvasiveTurns: 0,
    earlySaturated: false,
    terminatedBySkepticism: false,
    nhsBranchViolationDetected: false,
    trajectory: [],
  };
}

export interface AdvanceCareerInterviewerInput {
  card: CareerPanelTrackCard;
  prevState: CareerProbingSessionState;
  candidateTranscript: string;
  durationSec: number;
}

export interface AdvanceCareerInterviewerOutput {
  nextState: CareerProbingSessionState;
  delta: CareerProbingTurnDelta;
  targetSlot: CareerEvidenceSlotSpec | null;
}

/**
 * Deterministic <2ms turn processor updating Evidence Slots, Credibility,
 * Skepticism, Early-Saturation Exit, 3-Strike Wrap-Up, and NHS Dual-Branch Router.
 */
export function advanceCareerInterviewerState(
  input: AdvanceCareerInterviewerInput
): AdvanceCareerInterviewerOutput {
  const { card, prevState, candidateTranscript, durationSec } = input;
  const trimmed = candidateTranscript.trim();
  const lower = trimmed.toLowerCase();
  const signals = analyzeCareerTranscriptSignals(trimmed, durationSec);
  const hasVerifyMetricTag = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(trimmed);

  const positiveSignals: string[] = [];
  const skepticismTriggers: string[] = [];

  const isHypotheticalAllowed =
    card.panelArchetype === 'google_hypothetical_alignment' ||
    card.panelArchetype === 'nhs_acute_abcde_sbar' ||
    card.panelArchetype === 'socratic_fellowship_steelman';

  // NHS Dual-Branch Router validation
  let turnNhsViolation = false;
  let nextNhsBranchViolation = prevState.nhsBranchViolationDetected;

  if (card.nhsExpectedBranch === 'abcde_sbar_acute_escalation') {
    const acuteMatches = trimmed.match(ACUTE_ABCDE_SBAR_RE) ?? [];
    const uniqueAcute = new Set(acuteMatches.map((m) => m.toLowerCase()));
    if (uniqueAcute.size >= 3) {
      nextNhsBranchViolation = false;
      positiveSignals.push('Acute ABCDE / SBAR clinical escalation sequence');
    } else if (uniqueAcute.size < 2) {
      turnNhsViolation = true;
      nextNhsBranchViolation = true;
      skepticismTriggers.push(
        'NHS Acute Branch Violation: Missing immediate ABCDE / SBAR senior escalation'
      );
    }
  } else if (card.nhsExpectedBranch === 'starr_past_competency') {
    const hasPastAnchor = DATED_EPISODE_ANCHOR_RE.test(trimmed);
    if (signals.hypotheticalDriftMatches.length > 0 && !hasPastAnchor) {
      turnNhsViolation = true;
      nextNhsBranchViolation = true;
      skepticismTriggers.push(
        'NHS STARR Branch Violation: Hypothetical generalization instead of dated episode'
      );
    } else if (hasPastAnchor && signals.hypotheticalDriftMatches.length === 0) {
      nextNhsBranchViolation = false;
      positiveSignals.push('Dated episodic STARR clinical anchor');
    }
  }

  // Evaluate unsatisfied evidence slots
  const alreadySatisfied = new Set<CareerEvidenceSlotId>(
    prevState.satisfiedSlotIds
  );
  const newlySatisfiedSlotIds: CareerEvidenceSlotId[] = [];
  let unlockedUnanchoredMetricOnly = false;
  const isUnanchoredMetricOnly =
    signals.unanchoredRelativeMetricOnly &&
    !hasVerifyMetricTag &&
    !(
      card.nhsExpectedBranch === 'abcde_sbar_acute_escalation' &&
      ACUTE_CLINICAL_METRIC_RE.test(trimmed)
    );

  for (const slot of card.evidenceSlots) {
    if (alreadySatisfied.has(slot.slotId)) continue;
    const kwHit = matchesSlotKeywords(lower, slot);

    if (slot.slotId === 'personal_i_ownership') {
      const strongPersonalAgency =
        !signals.hasCollectiveWeMasking &&
        (signals.agencyRatio >= 1.25 ||
          signals.firstPersonSingularCount >= 2 ||
          (signals.firstPersonSingularCount >= 1 &&
            signals.collectiveWeCount === 0));
      const hasDecisionVerb = PERSONAL_DECISION_VERB_RE.test(trimmed);
      const hypoBlocked =
        !isHypotheticalAllowed &&
        signals.hypotheticalDriftMatches.length > 0 &&
        !DATED_EPISODE_ANCHOR_RE.test(trimmed);

      if (
        strongPersonalAgency &&
        (hasDecisionVerb || kwHit) &&
        !hypoBlocked &&
        signals.wordCount >= 16
      ) {
        newlySatisfiedSlotIds.push(slot.slotId);
        alreadySatisfied.add(slot.slotId);
        positiveSignals.push('Slot Unlocked: Personal "I" Ownership');
      }
    } else if (slot.slotId === 'rejected_alternative_tradeoff') {
      const hasTradeoff = TRADEOFF_CONTRAST_RE.test(trimmed);
      if (
        (hasTradeoff || kwHit) &&
        signals.wordCount >= 18 &&
        !turnNhsViolation
      ) {
        newlySatisfiedSlotIds.push(slot.slotId);
        alreadySatisfied.add(slot.slotId);
        positiveSignals.push('Slot Unlocked: Trade-Off / Escalation Rigor');
      }
    } else if (slot.slotId === 'quantified_baseline_delta') {
      const hasMetric =
        signals.quantifiedMetricMatches.length >= 1 ||
        hasVerifyMetricTag ||
        (card.nhsExpectedBranch === 'abcde_sbar_acute_escalation' &&
          ACUTE_CLINICAL_METRIC_RE.test(trimmed));
      if (hasMetric && (signals.wordCount >= 16 || kwHit)) {
        newlySatisfiedSlotIds.push(slot.slotId);
        alreadySatisfied.add(slot.slotId);
        if (isUnanchoredMetricOnly) {
          unlockedUnanchoredMetricOnly = true;
          positiveSignals.push(
            'Slot Unlocked (Partial Credibility): Relative percentage noted — anchor the exact starting baseline or denominator'
          );
        } else {
          positiveSignals.push('Slot Unlocked: Quantified Impact / Metric');
        }
      }
    } else if (slot.slotId === 'stakeholder_friction_or_reflection') {
      const hasReflection = FRICTION_REFLECTION_RE.test(trimmed);
      if (
        (hasReflection || kwHit) &&
        signals.wordCount >= 18 &&
        !signals.passiveEvasionMatches.length
      ) {
        newlySatisfiedSlotIds.push(slot.slotId);
        alreadySatisfied.add(slot.slotId);
        positiveSignals.push('Slot Unlocked: Friction / Reflection Depth');
      }
    }
  }

  // Skepticism triggers
  if (signals.hasCollectiveWeMasking) {
    skepticismTriggers.push(
      `Collective "We"-Masking ("I": ${signals.firstPersonSingularCount} vs "We": ${signals.collectiveWeCount})`
    );
  }
  if (signals.wordCount < 18) {
    skepticismTriggers.push('Thin response (<18 words) under probing');
  }
  if (signals.honorificOrApologyMatches.length > 0) {
    skepticismTriggers.push(
      `Over-deference ("${signals.honorificOrApologyMatches[0]}")`
    );
  }
  if (signals.passiveEvasionMatches.length > 0) {
    skepticismTriggers.push(
      `Passive accountability evasion ("${signals.passiveEvasionMatches[0]}")`
    );
  }

  const strongAgencyBonus =
    !signals.hasCollectiveWeMasking &&
    signals.firstPersonSingularCount >= 2 &&
    signals.agencyRatio >= 1.5;
  const goodDepthBonus = signals.wordCount >= 32;

  const positiveDelta =
    newlySatisfiedSlotIds.length * 0.16 -
    (unlockedUnanchoredMetricOnly ? 0.08 : 0) +
    (strongAgencyBonus ? 0.08 : 0) +
    (goodDepthBonus ? 0.04 : 0);

  const isEvasiveOrThin =
    newlySatisfiedSlotIds.length === 0 &&
    (signals.wordCount < 20 ||
      signals.hasCollectiveWeMasking ||
      signals.passiveEvasionMatches.length > 0 ||
      signals.honorificOrApologyMatches.length > 0 ||
      turnNhsViolation ||
      signals.hypotheticalDriftMatches.length > 0);

  const negativeDelta =
    (signals.hasCollectiveWeMasking ? 0.18 : 0) +
    (isEvasiveOrThin ? 0.15 : 0) +
    (signals.honorificOrApologyMatches.length > 0 ||
    signals.passiveEvasionMatches.length > 0
      ? 0.12
      : 0) +
    (turnNhsViolation ? 0.16 : 0);

  const credibilityBefore = prevState.credibility;
  const skepticismBefore = prevState.skepticism;
  const credibilityAfter = round2(
    clamp(credibilityBefore + positiveDelta - negativeDelta, 0, 1)
  );
  const skepticismAfter = round2(
    clamp(
      skepticismBefore +
        negativeDelta * 1.15 -
        newlySatisfiedSlotIds.length * 0.11,
      0,
      1
    )
  );

  const consecutiveEvasiveTurns =
    newlySatisfiedSlotIds.length > 0 &&
    !signals.hasCollectiveWeMasking &&
    !turnNhsViolation
      ? 0
      : isEvasiveOrThin || newlySatisfiedSlotIds.length === 0
        ? prevState.consecutiveEvasiveTurns + 1
        : prevState.consecutiveEvasiveTurns;

  const satisfiedSlotIds = Array.from(alreadySatisfied);
  const terminatedBySkepticism =
    prevState.terminatedBySkepticism || consecutiveEvasiveTurns >= 3;
  const earlySaturated =
    !terminatedBySkepticism &&
    satisfiedSlotIds.length === 4 &&
    credibilityAfter >= 0.72;

  // Choose next unsatisfied target slot (prioritize personal_i_ownership on "we"-masking)
  let nextTargetSlot: CareerEvidenceSlotSpec | null = null;
  if (!terminatedBySkepticism && !earlySaturated) {
    if (
      signals.hasCollectiveWeMasking &&
      !alreadySatisfied.has('personal_i_ownership')
    ) {
      nextTargetSlot =
        card.evidenceSlots.find((s) => s.slotId === 'personal_i_ownership') ??
        null;
    }
    if (!nextTargetSlot) {
      nextTargetSlot =
        card.evidenceSlots.find((s) => !alreadySatisfied.has(s.slotId)) ?? null;
    }
  }

  const turnIndex = prevState.trajectory.length + 1;
  const delta: CareerProbingTurnDelta = {
    turnIndex,
    candidateExcerpt: trimmed.slice(0, 180),
    credibilityBefore,
    credibilityAfter,
    skepticismBefore,
    skepticismAfter,
    newlySatisfiedSlotIds,
    probedSlotId: nextTargetSlot?.slotId ?? null,
    positiveSignals,
    skepticismTriggers,
  };

  const nextState: CareerProbingSessionState = {
    credibility: credibilityAfter,
    skepticism: skepticismAfter,
    satisfiedSlotIds,
    activeTargetSlotId: nextTargetSlot?.slotId ?? null,
    consecutiveEvasiveTurns,
    earlySaturated,
    terminatedBySkepticism,
    nhsBranchViolationDetected: nextNhsBranchViolation,
    trajectory: [...prevState.trajectory, delta],
  };

  return {
    nextState,
    delta,
    targetSlot: nextTargetSlot,
  };
}

/**
 * Deterministic respectful skeptical follow-up generator used offline, on
 * Early-Saturation / 3-Strike Wrap-Up, or whenever Groq is unavailable.
 */
export function buildDeterministicInterviewerFollowUp(params: {
  card: CareerPanelTrackCard;
  nextState: CareerProbingSessionState;
  lastCandidateTranscript: string;
  targetSlot: CareerEvidenceSlotSpec | null;
}): {
  interviewerReply: string;
  panelCue: string;
  shouldWrapUp: boolean;
} {
  const { card, nextState, lastCandidateTranscript, targetSlot } = params;
  const signals = analyzeCareerTranscriptSignals(lastCandidateTranscript);

  if (nextState.terminatedBySkepticism) {
    return {
      interviewerReply:
        'Thank you — let’s pause there so we stay on schedule. We weren’t quite able to isolate your individual decisions and concrete trade-offs today, so let’s review your Hiring-Committee Debrief.',
      panelCue: '[Closes notebook politely · 3-Strike Wrap-Up]',
      shouldWrapUp: true,
    };
  }

  if (nextState.earlySaturated) {
    return {
      interviewerReply:
        'That hits every evidence point I needed — clear personal ownership, explicit trade-off reasoning, measurable impact, and reflective depth. We can wrap early and inspect your committee scorecard.',
      panelCue: '[Nods with Strong-Hire signal · Early Saturation Exit]',
      shouldWrapUp: true,
    };
  }

  if (
    nextState.nhsBranchViolationDetected &&
    card.nhsExpectedBranch === 'abcde_sbar_acute_escalation'
  ) {
    return {
      interviewerReply:
        'Pause for a moment — this is an acute patient-safety station rather than a past-tense reflection. Walk me through your immediate ABCDE assessment and exact SBAR escalation to the senior registrar right now.',
      panelCue: '[Leans forward · Redirects to Acute ABCDE + SBAR]',
      shouldWrapUp: false,
    };
  }

  if (
    nextState.nhsBranchViolationDetected &&
    card.nhsExpectedBranch === 'starr_past_competency'
  ) {
    return {
      interviewerReply:
        'I hear your general clinical values, but our NHS rubric requires one concrete dated shift. Take me back to a real incident — what happened, what did you personally do, and what changed afterward?',
      panelCue: '[Checks NHS 0–3 scorecard · Requests dated STARR episode]',
      shouldWrapUp: false,
    };
  }

  if (signals.hasCollectiveWeMasking && targetSlot) {
    return {
      interviewerReply: `Hold on — you used "we" several times there. Stripping out the rest of the squad, ${targetSlot.skepticalProbeQuestion.charAt(0).toLowerCase()}${targetSlot.skepticalProbeQuestion.slice(1)}`,
      panelCue: '[Interrupts collective "we" · Probing individual ownership]',
      shouldWrapUp: false,
    };
  }

  if (targetSlot) {
    const previouslyProbed = nextState.trajectory
      .slice(0, -1)
      .some((t) => t.probedSlotId === targetSlot.slotId);
    const hasVerifyTag = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(
      lastCandidateTranscript
    );
    const baseProbe = previouslyProbed
      ? targetSlot.deeperFollowUpProbe
      : targetSlot.skepticalProbeQuestion;
    const baselineProbeSuffix =
      signals.unanchoredRelativeMetricOnly && !hasVerifyTag
        ? ' Also, what was the exact starting baseline or sample volume behind that percentage?'
        : '';
    return {
      interviewerReply: `${baseProbe}${baselineProbeSuffix}`,
      panelCue: `[Probing missing slot: ${targetSlot.slotLabel}]`,
      shouldWrapUp: nextState.trajectory.length >= 5,
    };
  }

  return {
    interviewerReply:
      'Thank you — we have covered the core follow-up angles cleanly. Let’s close this panel loop and inspect your BARS debrief.',
    panelCue: '[Concludes panel interview]',
    shouldWrapUp: true,
  };
}

/**
 * Builds the focused, context-anchored system specification for the single-call
 * Groq skeptical interviewer turn generator.
 */
export function buildCareerInterviewerActorSpec(params: {
  card: CareerPanelTrackCard;
  nextState: CareerProbingSessionState;
  targetSlot: CareerEvidenceSlotSpec | null;
}): { systemInstruction: string } {
  const { card, nextState, targetSlot } = params;
  const satisfiedList =
    nextState.satisfiedSlotIds.length > 0
      ? nextState.satisfiedSlotIds.join(', ')
      : 'none yet';

  return {
    systemInstruction: [
      `You are ${card.interviewerName}, ${card.interviewerRoleTitle}, running a rigorous yet respectful ${card.panelArchetype.replace(/_/g, ' ')} interview.`,
      `Already verified evidence slots: [${satisfiedList}].`,
      targetSlot
        ? `Your ONLY goal for this turn is to ask 1 to 2 crisp, pointed, non-generic follow-up sentences targeting the missing slot "${targetSlot.slotLabel}" (reference probe: "${targetSlot.skepticalProbeQuestion}").`
        : 'Wrap up the interview concisely in 1 to 2 warm, professional sentences.',
      'Rules: Never praise excessively, never ask generic "Tell me more" filler, never lecture or give away the model answer, stay accent-neutral and respectful, and keep replies strictly <= 2 sentences.',
    ].join(' '),
  };
}

export interface EvaluateCareerPanelLoopInput {
  card: CareerPanelTrackCard;
  employerBar: CareerEmployerBarId;
  turns: readonly CareerPanelTurnSubmission[];
  passBarsScore?: number;
  experienceTier?: CareerExperienceTier;
  acousticTelemetry?: CareerAcousticProsodyInput;
}

/**
 * Replays all submitted candidate turns deterministically from scratch (never
 * trusting client-modified state) and computes the full 5-dimension BARS /
 * UK NHS 0–3 Multi-Turn Panel Evaluation.
 */
export function evaluateCareerPanelProbingLoop(
  input: EvaluateCareerPanelLoopInput
): CareerPanelEvaluationResult {
  const { card, employerBar, turns } = input;
  const profile = CAREER_EMPLOYER_BAR_PROFILES[employerBar];
  const passBarsScore = input.passBarsScore ?? profile.targetOverallBars;

  let state = createInitialCareerProbingState(card);
  const combinedParts: string[] = [];
  let totalDurationSec = 0;

  for (const turn of turns) {
    const clean = turn.transcript.trim();
    if (!clean) continue;
    combinedParts.push(clean);
    totalDurationSec += Math.max(1, turn.durationSec || 25);
    const step = advanceCareerInterviewerState({
      card,
      prevState: state,
      candidateTranscript: clean,
      durationSec: Math.max(1, turn.durationSec || 25),
    });
    state = step.nextState;
  }

  const combinedTranscript = combinedParts.join(' ');
  const aggregateSignals = analyzeCareerTranscriptSignals(
    combinedTranscript,
    totalDurationSec > 0 ? totalDurationSec : undefined,
    input.acousticTelemetry
  );

  const satisfiedSlotIds = state.satisfiedSlotIds;
  const missedSlotIds = card.evidenceSlots
    .map((s) => s.slotId)
    .filter((id) => !satisfiedSlotIds.includes(id));

  const slotCount = satisfiedSlotIds.length;
  const hasVerifyMetricTag = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(
    combinedTranscript
  );

  // Dimension scores grounded in evidence-slot saturation + aggregate signals
  let ownership = 2.6 + (satisfiedSlotIds.includes('personal_i_ownership') ? 1.55 : 0);
  if (aggregateSignals.agencyRatio >= 1.6 && !aggregateSignals.hasCollectiveWeMasking) {
    ownership += 0.5;
  }
  if (aggregateSignals.firstPersonSingularCount >= 5) ownership += 0.2;

  let structure = 2.9 + (slotCount >= 3 ? 1.0 : slotCount * 0.3);
  if (aggregateSignals.structureSignpostMatches.length >= 2) structure += 0.55;
  if (state.earlySaturated) structure += 0.3;

  let tradeoff =
    2.5 +
    (satisfiedSlotIds.includes('rejected_alternative_tradeoff') ? 1.35 : 0) +
    (satisfiedSlotIds.includes('stakeholder_friction_or_reflection')
      ? 0.85
      : 0);
  if (slotCount === 4) tradeoff += 0.2;

  let impact =
    2.5 + (satisfiedSlotIds.includes('quantified_baseline_delta') ? 1.55 : 0);
  if (aggregateSignals.quantifiedMetricMatches.length >= 2 || hasVerifyMetricTag) {
    impact += 0.55;
  }

  let pragmatics = 3.5;
  if (
    aggregateSignals.honorificOrApologyMatches.length === 0 &&
    aggregateSignals.passiveEvasionMatches.length === 0
  ) {
    pragmatics += 0.7;
  }
  if (aggregateSignals.wpmStatus === 'optimal_125_155') {
    pragmatics += 0.45;
  } else if (aggregateSignals.wpmStatus === 'unknown') {
    pragmatics += 0.25;
  } else {
    pragmatics -= 0.4;
  }

  const ceilingAlerts: string[] = [];
  const genomeSet = new Set<CareerErrorGenomeId>(
    aggregateSignals.triggeredErrorGenomeIds
  );
  let overallCeiling = 5.0;

  if (aggregateSignals.wordCount < 30 || turns.length === 0) {
    ownership = 1.3;
    structure = 1.3;
    tradeoff = 1.3;
    impact = 1.3;
    pragmatics = 1.3;
    overallCeiling = 1.3;
    ceilingAlerts.push(
      'Panel loop under 30 substantive words cannot be credited with structured hiring evidence.'
    );
    genomeSet.add('eg_car_05_rehearsed_script_probe_collapse');
  }

  if (state.terminatedBySkepticism) {
    ownership = Math.min(ownership, 2.5);
    tradeoff = Math.min(tradeoff, 2.5);
    overallCeiling = Math.min(overallCeiling, 2.7);
    genomeSet.add('eg_car_05_rehearsed_script_probe_collapse');
    ceilingAlerts.push(
      '3-Strike Skeptical Wrap-Up: Three consecutive evasive or ungrounded turns triggered an early panel stop (BARS capped <= 2.70).'
    );
  }

  if (slotCount < 2) {
    tradeoff = Math.min(tradeoff, 2.8);
    overallCeiling = Math.min(overallCeiling, 3.1);
    genomeSet.add('eg_car_05_rehearsed_script_probe_collapse');
    ceilingAlerts.push(
      `Insufficient Evidence Saturation (${slotCount}/4 slots verified): Trade-Off Rigor capped <= 2.8.`
    );
  }

  if (aggregateSignals.hasCollectiveWeMasking) {
    ownership = Math.min(ownership, 2.8);
    overallCeiling = Math.min(overallCeiling, 3.3);
    genomeSet.add('eg_car_01_collective_we_masking');
    ceilingAlerts.push(
      'Collective "We"-Masking persisted across panel turns — Ownership capped <= 2.8.'
    );
  }

  if (state.nhsBranchViolationDetected) {
    structure = Math.min(structure, 2.6);
    tradeoff = Math.min(tradeoff, 2.7);
    overallCeiling = Math.min(overallCeiling, 2.95);
    if (card.nhsExpectedBranch === 'abcde_sbar_acute_escalation') {
      genomeSet.add('eg_car_12_non_bluf_standup_escalation');
      ceilingAlerts.push(
        'NHS Acute Branch Violation: Failed to execute immediate ABCDE assessment + SBAR senior escalation (capped <= 1.5/3.0 NHS).'
      );
    } else {
      genomeSet.add('eg_car_04_hypothetical_generalization_drift');
      ceilingAlerts.push(
        'NHS STARR Branch Violation: Drifted into hypothetical theory instead of a concrete dated clinical episode (capped <= 1.5/3.0 NHS).'
      );
    }
  }

  const rawDimensionScores: CareerBarsDimensionScores = {
    ownership_agency: round2(clamp(ownership, 1, 5)),
    structure_concision: round2(clamp(structure, 1, 5)),
    tradeoff_rigor: round2(clamp(tradeoff, 1, 5)),
    impact_quantification: round2(clamp(impact, 1, 5)),
    executive_pragmatics: round2(clamp(pragmatics, 1, 5)),
  };

  const depthPolicy = applyCareerDepthPolicyCeilings({
    scores: rawDimensionScores,
    signals: aggregateSignals,
    experienceTier: input.experienceTier,
    basePassBars: passBarsScore,
    overallCeiling,
    ceilingAlerts,
    genomeSet,
  });

  const dimensionScores = depthPolicy.scores;

  let weightedSum = 0;
  let weightTotal = 0;
  for (const dim of CAREER_BARS_DIMENSION_KEYS) {
    weightedSum += dimensionScores[dim] * profile.dimensionWeights[dim];
    weightTotal += profile.dimensionWeights[dim];
  }

  const rawWeighted =
    (weightTotal > 0 ? weightedSum / weightTotal : 1) -
    depthPolicy.overallPenalty;
  const overallBars = round2(
    clamp(Math.min(rawWeighted, depthPolicy.overallCeiling), 1, 5)
  );
  const nhsEquivalentOutOf3 = profile.usesNhsZeroToThreeScale
    ? mapBarsToNhsZeroToThree(overallBars)
    : null;

  const mandatoryFloorBreached = CAREER_BARS_DIMENSION_KEYS.some((dim) => {
    const floor = profile.mandatoryFloors[dim];
    return typeof floor === 'number' && dimensionScores[dim] < floor;
  });

  const meetsTarget =
    profile.usesNhsZeroToThreeScale &&
    nhsEquivalentOutOf3 !== null &&
    typeof profile.nhsMinPassScore === 'number'
      ? nhsEquivalentOutOf3 >= profile.nhsMinPassScore
      : overallBars >= depthPolicy.effectivePassBars;

  const passed =
    meetsTarget &&
    !mandatoryFloorBreached &&
    !state.terminatedBySkepticism &&
    !state.nhsBranchViolationDetected &&
    !depthPolicy.downLevelScopeAlert &&
    slotCount >= 3;

  let hireVerdict: CareerHireVerdict;
  if (passed && overallBars >= 4.4) {
    hireVerdict = 'strong_hire_bar_raiser';
  } else if (passed) {
    hireVerdict = 'hire';
  } else if (overallBars >= 3.1 && !state.terminatedBySkepticism) {
    hireVerdict = 'borderline_lean_no';
  } else {
    hireVerdict = 'no_hire';
  }

  const dimensionNotes: Record<CareerBarsDimensionId, string> = {
    ownership_agency: satisfiedSlotIds.includes('personal_i_ownership')
      ? `Sustained clear personal "I" ownership under skeptical probing (agency ratio ${aggregateSignals.agencyRatio.toFixed(2)}).`
      : 'Failed to isolate personal decisions from collective "we" actions under Bar-Raiser follow-up.',
    structure_concision:
      dimensionScores.structure_concision >= 3.8
        ? `Crisp multi-turn pacing (${slotCount}/4 evidence slots satisfied${state.earlySaturated ? ', early-saturation achieved' : ''}).`
        : 'Tighten follow-up answers around the exact question probed instead of repeating setup.',
    tradeoff_rigor: satisfiedSlotIds.includes('rejected_alternative_tradeoff')
      ? 'Defended explicit rejected alternatives, constraints, and escalation trade-offs smoothly.'
      : 'Name the rejected option and exact breaking threshold when probed on "Why X over Y?"',
    impact_quantification: satisfiedSlotIds.includes('quantified_baseline_delta')
      ? 'Anchored follow-up claims in verifiable baseline-to-outcome metrics.'
      : 'Quantify your closing impact delta or mark [VERIFY METRIC] cleanly when questioned.',
    executive_pragmatics:
      dimensionScores.executive_pragmatics >= 3.8
        ? 'Maintained calm, peer-level poise and clear accent-neutral delivery under interruption.'
        : 'Drop deferential/passive phrasing and hold steady 125–155 WPM pacing under probing.',
  };

  const strengths: string[] = [];
  if (state.earlySaturated) {
    strengths.push(
      'Satisfied all 4 hiring-committee evidence slots with >= 72% credibility, triggering an Early-Saturation Strong-Hire exit.'
    );
  } else if (slotCount >= 3) {
    strengths.push(
      `Verified ${slotCount}/4 high-weight evidence slots across live skeptical follow-ups.`
    );
  }
  if (dimensionScores.ownership_agency >= 4.0) {
    strengths.push(
      `Held strong personal "I" ownership (${aggregateSignals.firstPersonSingularCount} first-person anchors) without hiding behind "we".`
    );
  }
  if (strengths.length === 0) {
    strengths.push(
      'Engaged with live panel turns; isolate personal decisions and rejected alternatives earlier on your retry.'
    );
  }

  const upgradeActions: string[] = [];
  for (const missedId of missedSlotIds) {
    const spec = card.evidenceSlots.find((s) => s.slotId === missedId);
    if (spec) {
      upgradeActions.push(
        `Close missing slot "${spec.slotLabel}" directly: ${spec.skepticalProbeQuestion}`
      );
    }
  }
  if (aggregateSignals.unanchoredRelativeMetricOnly && !hasVerifyMetricTag) {
    upgradeActions.push(
      'Anchor your relative percentage in a concrete starting baseline or sample volume (e.g., "from 500ms to 300ms across 1.2M daily requests") so skeptical panels trust the scale.'
    );
  }
  if (upgradeActions.length === 0) {
    upgradeActions.push(
      'All 4 committee evidence slots cleared — drill 2-Up Peer Co-Op to hold this precision with a live classmate.'
    );
  }

  return {
    track: card.track,
    employerBar,
    panelArchetype: card.panelArchetype,
    dimensionScores,
    dimensionNotes,
    overallBars,
    nhsEquivalentOutOf3,
    hireVerdict,
    passed,
    satisfiedSlotIds,
    missedSlotIds,
    earlySaturated: state.earlySaturated,
    terminatedBySkepticism: state.terminatedBySkepticism,
    nhsBranchViolationDetected: state.nhsBranchViolationDetected,
    finalCredibility: state.credibility,
    replayedState: state,
    aggregateSignals,
    ceilingAlerts,
    strengths: strengths.slice(0, 3),
    upgradeActions: upgradeActions.slice(0, 3),
    triggeredErrorGenomeIds: Array.from(genomeSet),
    evaluatedBy: 'deterministic_rubric',
    downLevelScopeAlert: depthPolicy.downLevelScopeAlert,
    ...(depthPolicy.seniorityCalibrationNote
      ? { seniorityCalibrationNote: depthPolicy.seniorityCalibrationNote }
      : {}),
  };
}
