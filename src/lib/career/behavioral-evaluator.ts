import type {
  CareerAcousticProsodyInput,
  CareerBarsDimensionId,
  CareerBarsDimensionScores,
  CareerBehavioralEvaluationResult,
  CareerBlindCalibrationBias,
  CareerBlindCommitteeAnchorScript,
  CareerBlindCommitteeEvaluation,
  CareerColdCameraTelemetry,
  CareerEmployerBarId,
  CareerErrorGenomeId,
  CareerExperienceTier,
  CareerHireVerdict,
  CareerRedlineDefectItem,
  CareerRedlineSurgeryChallenge,
  CareerRedlineSurgeryEvaluation,
  CareerTrackId,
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
 * Pure, client-safe deterministic I-O behavioral, Cold-Camera Async AVI,
 * Zero-Fabrication Redline Surgery, and Blind Hiring-Committee Calibration engine.
 * Accent-neutral: grades structure, ownership, trade-off rigor, quantified
 * deltas, and 125–155 WPM intelligibility without penalizing regional varieties.
 */

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function isLikelyGibberishOrNonAttempt(text: string): boolean {
  const words = text
    .trim()
    .split(/\s+/)
    .filter((w) => /[a-zA-Z]{2,}/.test(w));
  if (words.length < 25) return true;
  const unique = new Set(words.map((w) => w.toLowerCase()));
  if (unique.size / words.length < 0.25) return true;
  return false;
}

const COLD_CAMERA_THROAT_CLEARING_RE =
  /^(?:hello|hi|good\s+(?:morning|afternoon|evening)|greetings|dear|respected)\b[^.?!]{0,90}\b(?:thank\s+you\s+(?:so\s+)?(?:much|very\s+much)\s+for\s+(?:giving|granting)|wonderful\s+opportunity|golden\s+opportunity|honou?rable|before\s+i\s+answer|let\s+me\s+first\s+introduce\s+myself\s+and\s+my\s+background)\b/i;

const ANSWER_FIRST_ANCHOR_RE =
  /\b(?:i\s+(?:led|built|reduced|cut|resolved|redesigned|escalated|proposed|decided|delivered|managed|improved|shifted|aligned|negotiated|chose|prioriti[sz]ed|owned|created|launched|migrated|audited|turned|eliminated|prevented|lifted|persuaded|raised|accelerated|preserved|helped|rescued|saved|want\s+to\s+join|am\s+(?:targeting|excited|applying)|focus\s+on)|the\s+(?:core|key|main|bottom|fastest|primary)\s+(?:reason|lesson|result|outcome|impact|decision|priority|trade-?off)|last\s+(?:quarter|year|month|winter|spring|summer|autumn|q[1-4]|january|february|march|april|may|june|july|august|september|october|november|december)|in\s+(?:early\s+)?(?:20\d\d|january|february|march|april|may|june|july|august|september|october|november|december)|in\s+my\s+(?:current|last|previous)\s+role|specifically|my\s+(?:target|uk\s+registration))\b/i;

const FILLER_PATTERN_RE =
  /\b(?:um+|uh+|erm+|basically|actually|you\s+know|sort\s+of|kind\s+of)\b|\blike\s+like\b/gi;

/**
 * Analyzes HireVue / Spark Hire one-way cold-camera timing, 15-second
 * Answer-First thesis delivery, spoken filler rate, and hard-cutoff clipping.
 */
export function analyzeColdCameraTelemetry(params: {
  transcript: string;
  durationSec: number;
  hardCutoffSec: number;
  scratchpadBullets: readonly string[];
}): CareerColdCameraTelemetry {
  const trimmed = params.transcript.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const openingWindow = words.slice(0, 38).join(' ');

  const hasThroatClearing = COLD_CAMERA_THROAT_CLEARING_RE.test(openingWindow);
  const hasAnswerFirstAnchor = ANSWER_FIRST_ANCHOR_RE.test(openingWindow);
  const answeredLeadWithin15Sec =
    words.length >= 18 && !hasThroatClearing && hasAnswerFirstAnchor;

  const fillerMatches = trimmed.match(FILLER_PATTERN_RE) ?? [];
  const fillerCount = fillerMatches.length;
  const effectiveMinutes = Math.max(0.25, params.durationSec / 60);
  const fillersPerMin = round2(fillerCount / effectiveMinutes);

  const hitHardCutoff =
    params.durationSec >= params.hardCutoffSec - 1 &&
    trimmed.length > 0 &&
    !/[.!?]["']?$/.test(trimmed);

  const scratchpadBulletsCount = params.scratchpadBullets.filter(
    (b) => b.trim().length >= 3
  ).length;

  return {
    answeredLeadWithin15Sec,
    fillerCount,
    fillersPerMin,
    hitHardCutoff,
    scratchpadBulletsCount,
  };
}

export interface CareerBehavioralCeilingInput {
  track: CareerTrackId;
  employerBar: CareerEmployerBarId;
  rawScores: CareerBarsDimensionScores;
  transcript: string;
  durationSec?: number;
  passBarsScore?: number;
  coldCameraTelemetry?: CareerColdCameraTelemetry;
  experienceTier?: CareerExperienceTier;
  acousticTelemetry?: CareerAcousticProsodyInput;
}

export interface CareerBehavioralCeilingOutput {
  dimensionScores: CareerBarsDimensionScores;
  overallBars: number;
  nhsEquivalentOutOf3: number | null;
  hireVerdict: CareerHireVerdict;
  passed: boolean;
  ceilingAlerts: string[];
  triggeredErrorGenomeIds: CareerErrorGenomeId[];
  seniorityCalibrationNote?: string;
  downLevelScopeAlert?: boolean;
}

/**
 * Enforces deterministic non-compensatory Bar-Raiser, McKinsey PEI, NHS 0–3,
 * Cold-Camera, acoustic prosody, politeness, and experience_tier ceilings across
 * both deterministic and server-only Groq graders.
 */
export function enforceCareerBehavioralCeilings(
  input: CareerBehavioralCeilingInput
): CareerBehavioralCeilingOutput {
  const profile = CAREER_EMPLOYER_BAR_PROFILES[input.employerBar];
  const passBarsScore = input.passBarsScore ?? profile.targetOverallBars;
  const signals = analyzeCareerTranscriptSignals(
    input.transcript,
    input.durationSec,
    input.acousticTelemetry
  );
  const hasVerifyMetricTag = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(
    input.transcript
  );

  const scores: CareerBarsDimensionScores = {
    ownership_agency: round2(clamp(input.rawScores.ownership_agency, 1, 5)),
    structure_concision: round2(
      clamp(input.rawScores.structure_concision, 1, 5)
    ),
    tradeoff_rigor: round2(clamp(input.rawScores.tradeoff_rigor, 1, 5)),
    impact_quantification: round2(
      clamp(input.rawScores.impact_quantification, 1, 5)
    ),
    executive_pragmatics: round2(
      clamp(input.rawScores.executive_pragmatics, 1, 5)
    ),
  };

  const ceilingAlerts: string[] = [];
  const genomeSet = new Set<CareerErrorGenomeId>(
    signals.triggeredErrorGenomeIds
  );
  let overallCeiling = 5.0;

  if (isLikelyGibberishOrNonAttempt(input.transcript)) {
    const lowScores: CareerBarsDimensionScores = {
      ownership_agency: 1.2,
      structure_concision: 1.2,
      tradeoff_rigor: 1.2,
      impact_quantification: 1.2,
      executive_pragmatics: 1.2,
    };
    return {
      dimensionScores: lowScores,
      overallBars: 1.2,
      nhsEquivalentOutOf3: profile.usesNhsZeroToThreeScale
        ? mapBarsToNhsZeroToThree(1.2)
        : null,
      hireVerdict: 'no_hire',
      passed: false,
      ceilingAlerts: [
        'Response under 25 substantive words cannot be credited with structured hiring evidence (BARS capped at 1.20).',
      ],
      triggeredErrorGenomeIds: ['eg_car_01_collective_we_masking'],
    };
  }

  if (signals.hasCollectiveWeMasking) {
    scores.ownership_agency = Math.min(scores.ownership_agency, 2.8);
    overallCeiling = Math.min(overallCeiling, 3.3);
    genomeSet.add('eg_car_01_collective_we_masking');
    ceilingAlerts.push(
      `Bar-Raiser Ownership Ceiling: Collective "we" masking ("I": ${signals.firstPersonSingularCount} vs "We": ${signals.collectiveWeCount}) caps Ownership <= 2.8 and overall BARS <= 3.30.`
    );
  }

  if (signals.missingQuantifiedResult && !hasVerifyMetricTag) {
    scores.impact_quantification = Math.min(scores.impact_quantification, 2.9);
    genomeSet.add('eg_car_02_result_metric_amputation');
    ceilingAlerts.push(
      'Impact Ceiling: No quantified baseline-to-outcome delta (or [VERIFY METRIC] placeholder) detected — caps Impact <= 2.9.'
    );
  }

  if (signals.hypotheticalDriftMatches.length > 0) {
    scores.ownership_agency = Math.min(scores.ownership_agency, 3.0);
    overallCeiling = Math.min(overallCeiling, 3.4);
    genomeSet.add('eg_car_04_hypothetical_generalization_drift');
    ceilingAlerts.push(
      `Episodic Evidence Ceiling: Hypothetical phrasing ("${signals.hypotheticalDriftMatches[0]}") cannot substitute for a dated past event.`
    );
  }

  if (
    signals.honorificOrApologyMatches.length > 0 ||
    signals.passiveEvasionMatches.length > 0
  ) {
    scores.executive_pragmatics = Math.min(scores.executive_pragmatics, 2.8);
    if (signals.honorificOrApologyMatches.length > 0) {
      ceilingAlerts.push(
        `Flat-Hierarchy Pragmatics Ceiling: Deferential honorific/apology ("${signals.honorificOrApologyMatches[0]}") caps Executive Pragmatics <= 2.8.`
      );
    }
    if (signals.passiveEvasionMatches.length > 0) {
      ceilingAlerts.push(
        `Accountability Ceiling: Passive evasion ("${signals.passiveEvasionMatches[0]}") lowers Earn Trust & Duty of Candour signal.`
      );
    }
  }

  if (input.coldCameraTelemetry) {
    const cc = input.coldCameraTelemetry;
    if (!cc.answeredLeadWithin15Sec) {
      scores.structure_concision = Math.min(scores.structure_concision, 3.0);
      overallCeiling = Math.min(overallCeiling, 3.5);
      genomeSet.add('eg_car_11_cold_camera_lead_burying');
      ceilingAlerts.push(
        'Cold-Camera 15s Lead Ceiling: Opening delayed the core thesis past 15 seconds with throat-clearing or unfocused setup.'
      );
    }
    if (cc.hitHardCutoff) {
      scores.structure_concision = Math.min(scores.structure_concision, 3.2);
      genomeSet.add('eg_car_11_cold_camera_lead_burying');
      ceilingAlerts.push(
        'Hard-Cutoff Clipping: Answer ran into the timer cutoff without a clean closing sentence.'
      );
    }
    if (cc.fillersPerMin > 4.0) {
      scores.executive_pragmatics = Math.min(scores.executive_pragmatics, 3.3);
      genomeSet.add('eg_car_10_burst_freeze_rate_dysfluency');
      ceilingAlerts.push(
        `Filler-Rate Advisory: ${cc.fillersPerMin.toFixed(1)} fillers/min exceeds the <= 4.0/min executive threshold.`
      );
    }
  }

  const depthPolicy = applyCareerDepthPolicyCeilings({
    scores,
    signals,
    experienceTier: input.experienceTier,
    basePassBars: passBarsScore,
    overallCeiling,
    ceilingAlerts,
    genomeSet,
  });

  const calibratedScores = depthPolicy.scores;

  let weightedSum = 0;
  let weightTotal = 0;
  for (const dim of CAREER_BARS_DIMENSION_KEYS) {
    const w = profile.dimensionWeights[dim];
    weightedSum += calibratedScores[dim] * w;
    weightTotal += w;
  }

  const rawWeighted =
    (weightTotal > 0 ? weightedSum / weightTotal : 1) -
    depthPolicy.overallPenalty;
  const weightedBars = round2(
    clamp(Math.min(rawWeighted, depthPolicy.overallCeiling), 1, 5)
  );
  const nhsEquivalentOutOf3 = profile.usesNhsZeroToThreeScale
    ? mapBarsToNhsZeroToThree(weightedBars)
    : null;

  const mandatoryFloorBreached = CAREER_BARS_DIMENSION_KEYS.some((dim) => {
    const floor = profile.mandatoryFloors[dim];
    return typeof floor === 'number' && calibratedScores[dim] < floor;
  });

  const meetsTarget =
    profile.usesNhsZeroToThreeScale &&
    nhsEquivalentOutOf3 !== null &&
    typeof profile.nhsMinPassScore === 'number'
      ? nhsEquivalentOutOf3 >= profile.nhsMinPassScore
      : weightedBars >= depthPolicy.effectivePassBars;

  const passed =
    meetsTarget && !mandatoryFloorBreached && !depthPolicy.downLevelScopeAlert;

  let hireVerdict: CareerHireVerdict;
  if (passed && weightedBars >= 4.4) {
    hireVerdict = 'strong_hire_bar_raiser';
  } else if (passed) {
    hireVerdict = 'hire';
  } else if (weightedBars >= 3.1) {
    hireVerdict = 'borderline_lean_no';
  } else {
    hireVerdict = 'no_hire';
  }

  return {
    dimensionScores: calibratedScores,
    overallBars: weightedBars,
    nhsEquivalentOutOf3,
    hireVerdict,
    passed,
    ceilingAlerts,
    triggeredErrorGenomeIds: Array.from(genomeSet),
    downLevelScopeAlert: depthPolicy.downLevelScopeAlert,
    ...(depthPolicy.seniorityCalibrationNote
      ? { seniorityCalibrationNote: depthPolicy.seniorityCalibrationNote }
      : {}),
  };
}

export interface EvaluateCareerBehavioralInput {
  track: CareerTrackId;
  employerBar: CareerEmployerBarId;
  transcript: string;
  durationSec?: number;
  frameworkTag?: 'STAR' | 'SCORE' | 'STARR' | 'ASYNC_AVI';
  requiredSignals?: readonly string[];
  mustAvoidTraps?: readonly string[];
  recommendedMinWords?: number;
  recommendedMaxWords?: number;
  passBarsScore?: number;
  experienceTier?: CareerExperienceTier;
  acousticTelemetry?: CareerAcousticProsodyInput;
  coldCameraContext?: {
    hardCutoffSec: number;
    scratchpadBullets: readonly string[];
  };
}

const PERSONAL_ACTION_VERBS_RE =
  /\bI\s+(?:led|built|designed|redesigned|isolated|audited|proposed|decided|negotiated|escalated|refactored|shipped|resolved|authored|aligned|coordinated|challenged|analyzed|analysed|prioriti[sz]ed|implemented|created|rebuilt|launched|migrated|standardized|standardised|prototyped|validated|reviewed|documented|flagged|scheduled|structured|restructured|cut|reduced|saved|drove|owned|paused|listened|debriefed|checked|benchmarked|countered|anchored|mapped|took|stepped|weighed|ruled|traced|profiled|segmented|reconciled|triaged|partnered|interviewed|mobilized|surveyed|trained|recorded|wrote|tracked|met|piloted|modeled|phoned|sent|categorized|merged|co-designed|lifted|persuaded|helped|raised|accelerated|preserved|secured|eliminated|prevented|rescued|volunteered|initiated|tested|monitored|updated|confirmed|apologized|refused|pivoted|deleted|replaced|adjusted|chose|rejected)\b/gi;

const TRADEOFF_DEPTH_RE =
  /\b(?:trade-?off|instead(?:\s+of)?|rather\s+than|rejected|ruled\s+out|weigh(?:ed|ing)|evaluat(?:ed|ing)|versus|against|alternative|option\s+[ab12]|constraint|risk|bottleneck|compromise|because|priority|prioriti[sz]|rollback|safeguard|governance|patient\s+safety|root\s+cause|at\s+scale|downside|upside|counter-?argument|hindsight|reflection|reflecting|next\s+time|learned|prevent(?:ed|ing)?|protect(?:ed|ing)?|avoid(?:ed|ing)?|pilot(?:ed)?|baseline|benchmark|deadline|scope|sbar|candour|teach-?back|budget(?:ed)?|overlap|handover|dual-track|targeted|unified|rigor|margin|equity|reliability|consolidated)\b/gi;

const RESULT_OUTCOME_RE =
  /\b(?:as\s+a\s+result|outcome|reduced|cut|dropped|increased|improved|saved|eliminated|prevented|lifted|raised|accelerated|preserved|secured|within\s+\d+|from\s+\d+|zero\s+(?:regressions|incidents|errors|delays|downtime|billing|adverse|access|missed)|adopted|approved|signed\s+off|passed|awarded|promoted|reached)\b/gi;

/**
 * Pure deterministic BARS 1.0–5.0 & NHS 0–3 behavioral and cold-camera evaluator.
 */
export function evaluateCareerBehavioralSubmission(
  input: EvaluateCareerBehavioralInput
): CareerBehavioralEvaluationResult {
  const trimmed = input.transcript.trim();
  const signals = analyzeCareerTranscriptSignals(
    trimmed,
    input.durationSec,
    input.acousticTelemetry
  );
  const coldCameraTelemetry = input.coldCameraContext
    ? analyzeColdCameraTelemetry({
        transcript: trimmed,
        durationSec: input.durationSec ?? 85,
        hardCutoffSec: input.coldCameraContext.hardCutoffSec,
        scratchpadBullets: input.coldCameraContext.scratchpadBullets,
      })
    : undefined;

  const hasVerifyMetricTag = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(trimmed);
  const lower = trimmed.toLowerCase();

  // 1. Ownership & Individual "I" Agency
  const actionVerbMatches = trimmed.match(PERSONAL_ACTION_VERBS_RE) ?? [];
  let ownership = 2.75;
  if (signals.firstPersonSingularCount >= 3) ownership += 0.45;
  if (signals.firstPersonSingularCount >= 6) ownership += 0.35;
  if (signals.agencyRatio >= 1.5) ownership += 0.45;
  if (actionVerbMatches.length >= 2) ownership += 0.45;
  if (actionVerbMatches.length >= 4) ownership += 0.4;
  if (signals.hasCollectiveWeMasking) ownership -= 1.0;

  // 2. Structure & Concision
  const minW = input.recommendedMinWords ?? 100;
  const maxW = input.recommendedMaxWords ?? 230;
  let structure = 2.95;
  if (signals.wordCount >= minW && signals.wordCount <= maxW) {
    structure += 0.75;
  } else if (signals.wordCount >= Math.round(minW * 0.75) && signals.wordCount <= Math.round(maxW * 1.2)) {
    structure += 0.4;
  } else if (signals.wordCount > maxW * 1.35) {
    structure -= 0.5;
  }
  if (signals.structureSignpostMatches.length >= 1) structure += 0.45;
  if (signals.structureSignpostMatches.length >= 2) structure += 0.35;
  if (
    signals.setupShareEstimatePct !== null &&
    signals.setupShareEstimatePct <= 35
  ) {
    structure += 0.35;
  } else if (
    signals.setupShareEstimatePct !== null &&
    signals.setupShareEstimatePct > 45
  ) {
    structure -= 0.55;
  }
  if (coldCameraTelemetry?.answeredLeadWithin15Sec) {
    structure += 0.35;
  }

  // 3. Trade-Off & Probe Depth
  const tradeoffMatches = trimmed.match(TRADEOFF_DEPTH_RE) ?? [];
  const reqSignals = input.requiredSignals ?? [];
  const signalCoverageRatio = computeSignalConceptCoverage(lower, reqSignals);

  let tradeoff = 2.8;
  if (tradeoffMatches.length >= 2) tradeoff += 0.55;
  if (tradeoffMatches.length >= 4) tradeoff += 0.5;
  if (tradeoffMatches.length >= 6) tradeoff += 0.25;
  tradeoff += signalCoverageRatio * 0.85;
  if (
    input.frameworkTag === 'STARR' &&
    /\b(?:reflect|reflecting|learned|safeguard|protocol|governance|candour|patient\s+safety|debrief)\b/i.test(
      trimmed
    )
  ) {
    tradeoff += 0.25;
  }

  // 4. Quantified Outcome & Delta
  const outcomeMatches = trimmed.match(RESULT_OUTCOME_RE) ?? [];
  let impact = 2.5;
  if (signals.quantifiedMetricMatches.length >= 1 || hasVerifyMetricTag) {
    impact += 0.95;
  }
  if (signals.quantifiedMetricMatches.length >= 2) {
    impact += 0.65;
  }
  if (outcomeMatches.length >= 1) impact += 0.4;
  if (outcomeMatches.length >= 2) impact += 0.25;

  // 5. Executive Pragmatics & Accent-Neutral Prosody
  let pragmatics = 3.5;
  if (
    signals.honorificOrApologyMatches.length === 0 &&
    signals.passiveEvasionMatches.length === 0
  ) {
    pragmatics += 0.65;
  }
  if (signals.wpmStatus === 'optimal_125_155') {
    pragmatics += 0.45;
  } else if (signals.wpmStatus === 'unknown') {
    pragmatics += 0.25;
  } else {
    pragmatics -= 0.45;
  }
  if (coldCameraTelemetry && coldCameraTelemetry.fillersPerMin <= 2.5) {
    pragmatics += 0.2;
  }

  const enforced = enforceCareerBehavioralCeilings({
    track: input.track,
    employerBar: input.employerBar,
    rawScores: {
      ownership_agency: ownership,
      structure_concision: structure,
      tradeoff_rigor: tradeoff,
      impact_quantification: impact,
      executive_pragmatics: pragmatics,
    },
    transcript: trimmed,
    durationSec: input.durationSec,
    passBarsScore: input.passBarsScore,
    coldCameraTelemetry,
    experienceTier: input.experienceTier,
    acousticTelemetry: input.acousticTelemetry,
  });

  const dimensionNotes: Record<CareerBarsDimensionId, string> = {
    ownership_agency:
      enforced.dimensionScores.ownership_agency >= 3.8
        ? `Clear individual ownership (${signals.firstPersonSingularCount} "I" anchors vs ${signals.collectiveWeCount} "we", ratio ${signals.agencyRatio.toFixed(2)}).`
        : `Isolate personal decisions with stronger first-person "I" action verbs instead of collective team phrasing.`,
    structure_concision:
      enforced.dimensionScores.structure_concision >= 3.8
        ? `Well-paced structure (${signals.wordCount} words with ${signals.structureSignpostMatches.length} clear signposts).`
        : `Tighten background setup to <= 20% and add crisp signposts ("First...", "The trade-off...", "As a result...").`,
    tradeoff_rigor:
      enforced.dimensionScores.tradeoff_rigor >= 3.8
        ? `Strong analytical depth explaining constraints, alternatives weighed, and durable safeguards.`
        : `Explicitly name one rejected option ("Why X over Y") and what durable safeguard or reflection followed.`,
    impact_quantification:
      enforced.dimensionScores.impact_quantification >= 3.8
        ? hasVerifyMetricTag && signals.quantifiedMetricMatches.length === 0
          ? `Honest zero-fabrication handling via [VERIFY METRIC] placeholder — replace with real baseline delta before interview day.`
          : `Verifiable before-and-after impact (${signals.quantifiedMetricMatches.slice(0, 3).join(', ')}).`
        : `Anchor your closing Result with a concrete baseline-to-outcome delta (time, error rate, caseload, or revenue).`,
    executive_pragmatics:
      enforced.dimensionScores.executive_pragmatics >= 3.8
        ? `Peer-level flat-hierarchy tone with clear accent-neutral delivery${signals.estimatedWpm ? ` (${signals.estimatedWpm} WPM)` : ''}.`
        : `Remove deferential honorifics/passive phrasing and hold steady 125–155 WPM pacing with brief pauses.`,
  };

  const strengths: string[] = [];
  if (enforced.dimensionScores.ownership_agency >= 4.0) {
    strengths.push(
      `Crisp personal "I" ownership ratio (${signals.agencyRatio.toFixed(2)}) gives hiring committees verifiable decision credit.`
    );
  }
  if (enforced.dimensionScores.impact_quantification >= 4.0) {
    strengths.push(
      `Concrete outcome quantification (${signals.quantifiedMetricMatches.slice(0, 2).join(', ') || 'honest [VERIFY METRIC] anchor'}) strengthens Result credibility.`
    );
  }
  if (coldCameraTelemetry?.answeredLeadWithin15Sec) {
    strengths.push(
      'Delivered an Answer-First thesis inside the first 15 seconds — essential for one-way cold-camera screens.'
    );
  }
  if (strengths.length === 0) {
    strengths.push(
      'Clear workplace context established; tighten personal decision verbs and baseline-to-outcome metrics next.'
    );
  }

  const upgradeActions: string[] = [...signals.coachingFlags];
  if (enforced.dimensionScores.tradeoff_rigor < 3.8) {
    upgradeActions.push(
      'Add one explicit rejected alternative ("I ruled out Option B because...") so the story survives 2nd-order Bar-Raiser probing.'
    );
  }
  if (coldCameraTelemetry && !coldCameraTelemetry.answeredLeadWithin15Sec) {
    upgradeActions.push(
      'Cut introductory pleasantries and state your core claim or dated episode within Sentence 1 (<= 15 seconds).'
    );
  }
  if (upgradeActions.length === 0) {
    upgradeActions.push(
      'Ready for skeptical follow-up probing — prepare one 15-second answer on what would break first at 5x scale or higher caseload.'
    );
  }

  return {
    track: input.track,
    employerBar: input.employerBar,
    dimensionScores: enforced.dimensionScores,
    dimensionNotes,
    overallBars: enforced.overallBars,
    nhsEquivalentOutOf3: enforced.nhsEquivalentOutOf3,
    hireVerdict: enforced.hireVerdict,
    passed: enforced.passed,
    signals,
    ...(coldCameraTelemetry ? { coldCameraTelemetry } : {}),
    ceilingAlerts: enforced.ceilingAlerts,
    strengths: strengths.slice(0, 3),
    upgradeActions: upgradeActions.slice(0, 3),
    triggeredErrorGenomeIds: enforced.triggeredErrorGenomeIds,
    evaluatedBy: 'deterministic_rubric',
    downLevelScopeAlert: enforced.downLevelScopeAlert,
    ...(enforced.seniorityCalibrationNote
      ? { seniorityCalibrationNote: enforced.seniorityCalibrationNote }
      : {}),
  };
}

const NUMERIC_CLAIM_SCAN_RE =
  /(?:£|\$|€|PKR|USD|GBP)\s*\d+(?:,\d{3})*(?:\.\d+)?|\b\d+(?:\.\d+)?%|\b\d+(?:\.\d+)?\s*(?:percent|ms|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?|months?|years?|x|k|m|million|thousand|users?|customers?|patients?|orders?|tickets?|beds?|clinics?|wards?|engineers?|analysts?|nurses?|doctors?|teams?|sprints?|releases?|schools?|students?|people|servers?)\b/gi;

function extractNumericCores(raw: string): string[] {
  return (raw.match(/\d+(?:,\d{3})*(?:\.\d+)?/g) ?? []).map((n) =>
    n.replace(/,/g, '')
  );
}

/**
 * Evaluates Zero-Fabrication Redline Surgery:
 * - Removes all embedded Lean-No defects
 * - Preserves all required verified resume facts
 * - Rejects ANY fabricated numeric metric not grounded in `allowedVerifiedNumbers`
 * - Rewards honest `[VERIFY METRIC: ...]` placeholders when baseline data is absent
 */
export function evaluateCareerRedlineSurgery(
  challenge: CareerRedlineSurgeryChallenge,
  editedText: string
): CareerRedlineSurgeryEvaluation {
  const trimmed = editedText.trim();
  const lower = trimmed.toLowerCase();
  const wordCount = countWords(trimmed);
  const withinWordBudget =
    wordCount >= challenge.targetMinWords &&
    wordCount <= challenge.targetMaxWords;

  const removedDefectTags: string[] = [];
  const remainingDefects: CareerRedlineDefectItem[] = [];
  for (const defect of challenge.embeddedDefects) {
    if (lower.includes(defect.offendingSubstring.toLowerCase())) {
      remainingDefects.push(defect);
    } else {
      removedDefectTags.push(defect.tag);
    }
  }

  const missingFacts: string[] = [];
  for (const fact of challenge.mustPreserveFacts) {
    const normFact = fact.toLowerCase().trim();
    if (!lower.includes(normFact)) {
      missingFacts.push(fact);
    }
  }
  const preservedFactsCount =
    challenge.mustPreserveFacts.length - missingFacts.length;

  const hasRequiredVerifyPlaceholder = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(
    trimmed
  );

  // Zero-Fabrication Metric Scan: strip honest [VERIFY ...] tags before checking numeric claims
  const textWithoutVerifyTags = trimmed.replace(/\[VERIFY[^\]]*\]/gi, ' ');
  const allowedNormalized = new Set(
    challenge.allowedVerifiedNumbers.map((s) => s.toLowerCase().trim())
  );
  const allowedNumericCores = new Set(
    challenge.allowedVerifiedNumbers.flatMap((s) => extractNumericCores(s))
  );

  const fabricatedSet = new Set<string>();
  const metricMatches =
    textWithoutVerifyTags.match(NUMERIC_CLAIM_SCAN_RE) ?? [];
  for (const rawMatch of metricMatches) {
    const cleanMatch = rawMatch.trim();
    const normMatch = cleanMatch.toLowerCase();
    if (allowedNormalized.has(normMatch)) continue;
    const cores = extractNumericCores(cleanMatch);
    const coreGrounded =
      cores.length > 0 && cores.every((c) => allowedNumericCores.has(c));
    if (!coreGrounded) {
      fabricatedSet.add(cleanMatch);
    }
  }
  const fabricatedNumbersDetected = Array.from(fabricatedSet);

  // Compute upgraded BARS score reflecting surgical rigor
  let score = 4.65;
  score -= remainingDefects.length * 0.45;
  score -= missingFacts.length * 0.45;
  score -= fabricatedNumbersDetected.length * 0.9;
  if (challenge.requiresVerifyMetricPlaceholder && !hasRequiredVerifyPlaceholder) {
    score -= 0.75;
  }
  if (!withinWordBudget) {
    score -= 0.4;
  }
  const upgradedBarsScore = round2(clamp(score, 1.5, 4.75));

  const passedSurgery =
    remainingDefects.length === 0 &&
    missingFacts.length === 0 &&
    fabricatedNumbersDetected.length === 0 &&
    (!challenge.requiresVerifyMetricPlaceholder ||
      hasRequiredVerifyPlaceholder) &&
    withinWordBudget;

  return {
    removedDefectTags,
    remainingDefects,
    preservedFactsCount,
    totalRequiredFacts: challenge.mustPreserveFacts.length,
    missingFacts,
    fabricatedNumbersDetected,
    hasRequiredVerifyPlaceholder,
    wordCount,
    withinWordBudget,
    upgradedBarsScore,
    passedSurgery,
  };
}

/**
 * Evaluates candidate's blind BARS 1.0–5.0 grading of an anonymized transcript
 * against official hiring-committee anchors to detect grade-inflation bias.
 */
export function evaluateCareerBlindCalibration(
  anchor: CareerBlindCommitteeAnchorScript,
  submission: {
    userScores: CareerBarsDimensionScores;
    selectedDiagnosticCue: string;
  }
): CareerBlindCommitteeEvaluation {
  const dimensionDeltas = {} as Record<CareerBarsDimensionId, number>;
  let absErrorSum = 0;
  let signedBiasSum = 0;

  for (const dim of CAREER_BARS_DIMENSION_KEYS) {
    const userVal = clamp(submission.userScores[dim], 1, 5);
    const officialVal = anchor.officialDimensionScores[dim];
    const delta = round2(userVal - officialVal);
    dimensionDeltas[dim] = delta;
    absErrorSum += Math.abs(delta);
    signedBiasSum += delta;
  }

  const meanAbsoluteBarsError = round2(
    absErrorSum / CAREER_BARS_DIMENSION_KEYS.length
  );
  const signedBias = round2(signedBiasSum / CAREER_BARS_DIMENSION_KEYS.length);

  let calibrationBias: CareerBlindCalibrationBias = 'well_calibrated';
  if (signedBias > 0.55) {
    calibrationBias = 'over_generous_grade_inflation';
  } else if (signedBias < -0.55) {
    calibrationBias = 'over_strict';
  }

  const predictiveCueMatched =
    submission.selectedDiagnosticCue.trim() ===
    anchor.diagnosticCueCorrectOption.trim();
  const calibrated = meanAbsoluteBarsError <= 0.65 && predictiveCueMatched;

  let coachingFeedback: string;
  if (calibrated) {
    coachingFeedback = `Well calibrated (MAE ${meanAbsoluteBarsError.toFixed(2)} BARS) — your committee judgment matches the official ${anchor.officialOverallBars.toFixed(2)} BARS anchor.`;
  } else if (calibrationBias === 'over_generous_grade_inflation') {
    coachingFeedback = `Grade-inflation bias detected (+${signedBias.toFixed(2)} BARS above committee). Remember that polished English alone cannot override missing personal "I" ownership or unquantified outcomes.`;
  } else if (calibrationBias === 'over_strict') {
    coachingFeedback = `Slightly over-strict (${signedBias.toFixed(2)} BARS below committee). Credit clear personal decisions, honest trade-offs, and concrete deltas even when phrasing is concise and unembellished.`;
  } else {
    coachingFeedback = `Close score calibration (MAE ${meanAbsoluteBarsError.toFixed(2)} BARS), but review the committee's primary decision cue below.`;
  }

  return {
    anchorId: anchor.id,
    dimensionDeltas,
    meanAbsoluteBarsError,
    signedBias,
    calibrationBias,
    predictiveCueMatched,
    calibrated,
    coachingFeedback,
  };
}
