import type {
  CareerAcousticProsodyInput,
  CareerBarsDimensionId,
  CareerBarsDimensionScores,
  CareerConstraintShockEvaluation,
  CareerEmployerBarId,
  CareerErrorGenomeId,
  CareerExperienceTier,
  CareerHireVerdict,
  CareerTechnicalTradeoffEvaluationResult,
  CareerTechnicalTradeoffTrackPacket,
  CareerWorkplaceAuthorityEvaluationResult,
  CareerWorkplaceGenre,
  CareerWorkplaceTrackPacket,
} from '../../types/career.ts';
import { evaluateConstraintShockPivot } from './executive-corporate-depth.ts';
import {
  analyzeCareerTranscriptSignals,
  applyCareerDepthPolicyCeilings,
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_EMPLOYER_BAR_PROFILES,
  computeSignalConceptCoverage,
  mapBarsToNhsZeroToThree,
} from './rubric-math.ts';

/**
 * Pure, deterministic (<2ms), client-safe evaluators for Wave CAR-4:
 * - Module C5: Technical / Case Scope-Clarifier Gate, Explicit Option-A-vs-B
 *   Trade-Off Comparison, 10x Failure-Mode / Flip-Trigger & Buzzword-Without-Why detector
 * - Module C6: 75s BLUF Standup / Minto Pyramid Answer-First opening, Edmondson
 *   Early Blocker Escalation, Scope Pushback & Salary Offer Anti-Folding Anchor Hold
 */

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

const EXPLICIT_TRADEOFF_RE =
  /\b(?:versus|\bvs\.?\b|compared\s+(?:to|with)|trade-?off|downside|upside|cost\s+of|whereas|instead\s+of|rather\s+than|option\s+[ab12]|reject(?:ed|ing)?|weigh(?:ed|ing)|accept(?:ing)?\s+(?:a|the|slight|some)|sacrific(?:e|ing)|over\s+(?:option|synchronous|asynchronous|full|blanket|manual|immediate))\b/gi;

const FAILURE_OR_FLIP_RE =
  /\b(?:breaks?\s+first|bottleneck|10x|5x|3x|at\s+scale|fallback|flip(?:s|ping)?\s+(?:my|the|this)\s+(?:decision|choice|recommendation)|revisit|switch\s+to|if\s+(?:latency|traffic|volume|load|demand|cost|error|wait|dropout|outage|budget|risk|throughput|claims|admissions|response)|mitigat(?:e|ed|ing|ion)|degrad(?:e|ed|ing)|circuit\s+breaker|backpressure|fail-?over|guardrail|failure\s+mode|outage|contingency|audit\s+trigger|threshold|escalat(?:e|ed|ing|ion)|rollback)\b/i;

const BLUF_STATUS_OPENING_RE =
  /\b(?:on\s+track|at\s+risk|blocked|blocker|amber|red|green|bottom\s+line|headline|status|recommend(?:ation)?|decision\s+needed|shipped|completed|priority|summary|update|proposal|goal|three\s+(?:pillars|priorities|updates|risks)|target(?:ing)?|impact|escalat(?:ing|ion)|flagging|urgent|slipping|slippage)\b/i;

const YESTERDAY_DIARY_BLOAT_RE =
  /\b(?:yesterday\s+(?:morning|afternoon|evening|i\s+(?:spent|opened|worked|looked|checked|read|attended))|first\s+thing\s+yesterday|so\s+yesterday\s+i\s+started|spent\s+(?:four|three|five|several)\s+hours\s+(?:reading|checking|looking))\b/i;

const ESCALATION_OPENING_RE =
  /\b(?:flagging|escalat(?:ing|ion)|risk|blocked|blocker|slip(?:page|ping)?|incident|delay|amber|red|safety|urgent|gap|issue|alert|breach|miss(?:ing)?|behind\s+schedule|early\s+warning)\b/i;

const EXECUTIVE_ANCHOR_OPENING_RE =
  /\b(?:excited|appreciate|thank(?:s|\s+you)|glad|happy|good\s+catch|fair\s+point|valid|aligned|helpful|clear|agree|looking\s+at|based\s+on|to\s+hit|to\s+protect|can\s+(?:deliver|support|add|ship)|before\s+we\s+add|i\s+want\s+to\s+make\s+this\s+work|benchmark|market|scope|priority|trade-?off|feedback|data)\b/i;

const OPTIONS_OR_COUNTER_RE =
  /\b(?:option\s+[ab12]|two\s+options|recommend|propos(?:e|ing|al)|if\s+we\s+add|shifts?\s+to|moves?\s+to|which\s+priority|unblock|approve|decision\s+by|counter|range|benchmark|sign-?on|equity|review\s+(?:in|at)\s+\d+|stipend|pay\s+step|band|how\s+close\s+can\s+we\s+get|instead|tested|mitigat(?:e|ed|ing|ion)|action\s+plan|next\s+step|by\s+(?:today|tomorrow|friday|thursday|wednesday|monday|tuesday|eod|\d{1,2}:\d{2}))\b/i;

const FOLDING_APOLOGY_PATTERNS: readonly RegExp[] = [
  /\bwhatever\s+you\s+(?:think|decide|prefer|want)\s+is\s+fine\b/gi,
  /\bi\s+accept\s+whatever\b/gi,
  /\bbudget\s+is\s+tight\s+so\s+i\s+(?:will\s+)?accept\b/gi,
  /\bsorry\s+(?:for\s+asking|to\s+ask|to\s+bother|for\s+the\s+trouble|to\s+trouble\s+you)\b/gi,
  /\bno\s+worries\s+i\s+will\s+just\s+do\s+both\b/gi,
  /\bi\s+will\s+work\s+(?:all\s+)?weekends?\s+to\s+squeeze\b/gi,
  /\bdon'?t\s+worry\s+about\s+the\s+(?:salary|compensation|pay)\b/gi,
  /\bany\s+(?:amount|salary|number)\s+is\s+fine\b/gi,
  /\bplease\s+forgive\s+me\s+for\s+mentioning\b/gi,
  /\bi\s+don'?t\s+want\s+to\s+sound\s+greedy\s+so\s+i\s+accept\b/gi,
];

function collectMatches(text: string, patterns: readonly RegExp[]): string[] {
  const found: string[] = [];
  for (const pat of patterns) {
    pat.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = pat.exec(text)) !== null) {
      if (m[0]) found.push(m[0].trim());
    }
  }
  return Array.from(new Set(found));
}

function firstNWords(text: string, n: number): string {
  return text
    .trim()
    .split(/\s+/)
    .slice(0, n)
    .join(' ');
}

function computeWeightedBars(
  dimensionScores: CareerBarsDimensionScores,
  employerBar: CareerEmployerBarId,
  overallCeiling: number,
  overallPenalty = 0
): {
  overallBars: number;
  nhsEquivalentOutOf3: number | null;
  mandatoryFloorBreached: boolean;
  meetsTarget: boolean;
} {
  const profile = CAREER_EMPLOYER_BAR_PROFILES[employerBar];
  let weightedSum = 0;
  let weightTotal = 0;
  for (const dim of CAREER_BARS_DIMENSION_KEYS) {
    weightedSum += dimensionScores[dim] * profile.dimensionWeights[dim];
    weightTotal += profile.dimensionWeights[dim];
  }
  const rawWeighted =
    (weightTotal > 0 ? weightedSum / weightTotal : 1) - overallPenalty;
  const overallBars = round2(
    clamp(Math.min(rawWeighted, overallCeiling), 1, 5)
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
      : overallBars >= profile.targetOverallBars;

  return {
    overallBars,
    nhsEquivalentOutOf3,
    mandatoryFloorBreached,
    meetsTarget,
  };
}

function resolveVerdict(
  passed: boolean,
  overallBars: number
): CareerHireVerdict {
  if (passed && overallBars >= 4.4) return 'strong_hire_bar_raiser';
  if (passed) return 'hire';
  if (overallBars >= 3.1) return 'borderline_lean_no';
  return 'no_hire';
}

/* ============================================================================
 * Module C5 — Technical / Case Scope-Clarifier & Trade-Off Evaluator
 * ========================================================================== */

export interface EvaluateCareerTechnicalTradeoffInput {
  packet: CareerTechnicalTradeoffTrackPacket;
  employerBar: CareerEmployerBarId;
  selectedClarifierIds: readonly string[];
  transcript: string;
  durationSec?: number;
  passBarsScore?: number;
  experienceTier?: CareerExperienceTier;
  acousticTelemetry?: CareerAcousticProsodyInput;
  constraintShockPrompt?: string;
  constraintShockPivotTranscript?: string;
  constraintShockDurationSec?: number;
}

export function evaluateCareerTechnicalTradeoff(
  input: EvaluateCareerTechnicalTradeoffInput
): CareerTechnicalTradeoffEvaluationResult {
  const { packet, employerBar, selectedClarifierIds, transcript, durationSec } =
    input;
  const profile = CAREER_EMPLOYER_BAR_PROFILES[employerBar];
  const passBarsScore = input.passBarsScore ?? profile.targetOverallBars;
  const clean = transcript.trim();
  const lower = clean.toLowerCase();

  const signals = analyzeCareerTranscriptSignals(
    clean,
    durationSec,
    input.acousticTelemetry
  );

  // 1. Scope-Clarifier Gate scoring
  const selectedSet = new Set(selectedClarifierIds);
  const highLeverageOptions = packet.clarifyingOptions.filter(
    (opt) => opt.isHighLeverage
  );
  const highLeverageTotal = highLeverageOptions.length;
  const highLeverageSelected = highLeverageOptions.filter((opt) =>
    selectedSet.has(opt.id)
  ).length;
  const lowSignalTrapsSelected = packet.clarifyingOptions.filter(
    (opt) => !opt.isHighLeverage && selectedSet.has(opt.id)
  ).length;
  const jumpedWithoutClarifying =
    selectedClarifierIds.length === 0 || highLeverageSelected === 0;

  // 2. Trade-off comparison, 10x failure/flip trigger & ungrounded buzzwords
  EXPLICIT_TRADEOFF_RE.lastIndex = 0;
  const tradeoffMatches = clean.match(EXPLICIT_TRADEOFF_RE) ?? [];
  const keywordHits = packet.requiredTradeoffKeywords.filter(
    (kw) => computeSignalConceptCoverage(lower, [kw]) >= 1.0
  );
  const namedExplicitTradeoff =
    tradeoffMatches.length >= 2 ||
    (tradeoffMatches.length >= 1 && keywordHits.length >= 2);

  const addressedFailureOrFlipTrigger = FAILURE_OR_FLIP_RE.test(clean);

  const ungroundedBuzzwords: string[] = [];
  for (const token of packet.buzzwordTrapTokens) {
    const cleanTok = token.trim().toLowerCase();
    if (!cleanTok) continue;
    if (lower.includes(cleanTok) && !namedExplicitTradeoff) {
      ungroundedBuzzwords.push(token);
    }
  }

  // 3. Dimension Scoring
  const strongPersonalAgency =
    !signals.hasCollectiveWeMasking &&
    (signals.agencyRatio >= 1.25 ||
      signals.firstPersonSingularCount >= 2 ||
      (signals.firstPersonSingularCount >= 1 &&
        signals.collectiveWeCount === 0));

  let ownership = 3.1 + (strongPersonalAgency ? 1.15 : 0.25);
  if (signals.firstPersonSingularCount >= 3) ownership += 0.35;

  let structure = 2.8;
  if (!jumpedWithoutClarifying) {
    structure += 0.9 + (highLeverageSelected >= 2 ? 0.55 : 0.2);
  }
  if (lowSignalTrapsSelected === 0 && highLeverageSelected >= 2) {
    structure += 0.2;
  }
  if (signals.structureSignpostMatches.length >= 2) structure += 0.45;
  else if (signals.structureSignpostMatches.length === 1) structure += 0.2;

  let tradeoff = 2.4;
  if (namedExplicitTradeoff) tradeoff += 1.35;
  if (addressedFailureOrFlipTrigger) tradeoff += 0.8;
  if (keywordHits.length >= 3) tradeoff += 0.3;

  const hasVerifyTag = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(clean);
  let impact = 2.9;
  if (signals.quantifiedMetricMatches.length >= 2 || hasVerifyTag) {
    impact += 1.45;
  } else if (signals.quantifiedMetricMatches.length === 1) {
    impact += 0.95;
  }

  let pragmatics = 3.6;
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
    pragmatics -= 0.4;
  }

  // 4. Non-compensatory Ceilings & Error-Genome Tags
  const ceilingAlerts: string[] = [];
  const genomeSet = new Set<CareerErrorGenomeId>(
    signals.triggeredErrorGenomeIds
  );
  let overallCeiling = 5.0;

  if (signals.wordCount < 25) {
    ownership = 1.3;
    structure = 1.3;
    tradeoff = 1.3;
    impact = 1.3;
    pragmatics = 1.3;
    overallCeiling = 1.3;
    ceilingAlerts.push(
      'Response under 25 words cannot demonstrate structured trade-off reasoning.'
    );
    genomeSet.add('eg_car_05_rehearsed_script_probe_collapse');
  }

  if (jumpedWithoutClarifying) {
    structure = Math.min(structure, 3.0);
    tradeoff = Math.min(tradeoff, 3.1);
    overallCeiling = Math.min(overallCeiling, 3.35);
    genomeSet.add('eg_car_09_unchunked_monotone_monologue');
    ceilingAlerts.push(
      'Scope-Clarifier Gate Missed: Jumped straight into solution design without clarifying ambiguous scope constraints first (BARS capped <= 3.35).'
    );
  }

  if (!namedExplicitTradeoff) {
    tradeoff = Math.min(tradeoff, 2.9);
    overallCeiling = Math.min(overallCeiling, 3.45);
    genomeSet.add('eg_car_05_rehearsed_script_probe_collapse');
    ceilingAlerts.push(
      'Missing Explicit Option-A-vs-Option-B Trade-Off: Name the downside of your chosen approach and why you rejected the alternative (Trade-Off capped <= 2.9).'
    );
  }

  if (!addressedFailureOrFlipTrigger) {
    tradeoff = Math.min(tradeoff, 3.4);
    ceilingAlerts.push(
      'Missing 10x Failure Mode / Flip Trigger: State what breaks first at scale and what concrete metric would flip your choice.'
    );
  }

  if (ungroundedBuzzwords.length > 0) {
    tradeoff = Math.min(tradeoff, 3.1);
    ceilingAlerts.push(
      `Buzzword-Without-Why Detected (${ungroundedBuzzwords.join(', ')}): Justify technical/business terms with explicit cost-latency-risk trade-offs.`
    );
  }

  if (signals.hasCollectiveWeMasking) {
    ownership = Math.min(ownership, 2.8);
    overallCeiling = Math.min(overallCeiling, 3.3);
    genomeSet.add('eg_car_01_collective_we_masking');
    ceilingAlerts.push(
      'Collective "We"-Masking detected — claim your personal recommendation directly ("I would choose...").'
    );
  }

  if (
    signals.honorificOrApologyMatches.length > 0 ||
    signals.passiveEvasionMatches.length > 0
  ) {
    pragmatics = Math.min(pragmatics, 2.8);
    ceilingAlerts.push(
      'Over-deferential or passive phrasing weakened peer-level design authority.'
    );
  }

  const rawDimensionScores: CareerBarsDimensionScores = {
    ownership_agency: round2(clamp(ownership, 1, 5)),
    structure_concision: round2(clamp(structure, 1, 5)),
    tradeoff_rigor: round2(clamp(tradeoff, 1, 5)),
    impact_quantification: round2(clamp(impact, 1, 5)),
    executive_pragmatics: round2(clamp(pragmatics, 1, 5)),
  };

  let constraintShockEvaluation: CareerConstraintShockEvaluation | undefined;
  if (
    input.constraintShockPrompt?.trim() &&
    input.constraintShockPivotTranscript?.trim()
  ) {
    constraintShockEvaluation = evaluateConstraintShockPivot({
      shockPrompt: input.constraintShockPrompt,
      pivotTranscript: input.constraintShockPivotTranscript,
      durationSec: input.constraintShockDurationSec,
    });
    // Blend mid-design constraint shock adaptation into tradeoff_rigor cleanly
    rawDimensionScores.tradeoff_rigor = round2(
      clamp(
        rawDimensionScores.tradeoff_rigor * 0.72 +
          constraintShockEvaluation.pivotBars * 0.28,
        1,
        5
      )
    );
    if (constraintShockEvaluation.panicOrApologyCollapse) {
      rawDimensionScores.executive_pragmatics = Math.min(
        rawDimensionScores.executive_pragmatics,
        3.0
      );
      ceilingAlerts.push(
        'Mid-Design Constraint Shock Collapse: Stay calm under curveballs and name the first architectural or priority flip.'
      );
    }
  }

  const depthPolicy = applyCareerDepthPolicyCeilings({
    scores: rawDimensionScores,
    signals,
    experienceTier: input.experienceTier,
    basePassBars: passBarsScore,
    overallCeiling,
    ceilingAlerts,
    genomeSet,
  });

  const dimensionScores = depthPolicy.scores;

  const { overallBars, nhsEquivalentOutOf3, mandatoryFloorBreached } =
    computeWeightedBars(
      dimensionScores,
      employerBar,
      depthPolicy.overallCeiling,
      depthPolicy.overallPenalty
    );

  const meetsTarget =
    profile.usesNhsZeroToThreeScale &&
    nhsEquivalentOutOf3 !== null &&
    typeof profile.nhsMinPassScore === 'number'
      ? nhsEquivalentOutOf3 >= profile.nhsMinPassScore
      : overallBars >= depthPolicy.effectivePassBars;

  const passed =
    meetsTarget &&
    !mandatoryFloorBreached &&
    !jumpedWithoutClarifying &&
    namedExplicitTradeoff &&
    !depthPolicy.downLevelScopeAlert &&
    signals.wordCount >= 25;

  const hireVerdict = resolveVerdict(passed, overallBars);

  const dimensionNotes: Record<CareerBarsDimensionId, string> = {
    ownership_agency: strongPersonalAgency
      ? 'Owned the recommendation decisively in first-person active voice.'
      : 'Use direct ownership verbs ("I recommend...", "I would reject...") instead of vague collective phrasing.',
    structure_concision: !jumpedWithoutClarifying
      ? `Clarified ${highLeverageSelected}/${highLeverageTotal} high-leverage scope constraints before comparing options.`
      : 'Always ask 2–3 high-leverage scope questions before pitching tools or solutions.',
    tradeoff_rigor:
      namedExplicitTradeoff && addressedFailureOrFlipTrigger
        ? 'Articulated explicit Option A vs. Option B downsides and named the 10x scale failure mode.'
        : 'Compare both options explicitly and state what breaks first at scale plus your flip trigger.',
    impact_quantification:
      signals.quantifiedMetricMatches.length >= 1 || hasVerifyTag
        ? 'Anchored design constraints and SLAs in concrete numeric thresholds.'
        : 'Tie your recommendation to concrete SLA, cost, latency, or outcome numbers.',
    executive_pragmatics:
      dimensionScores.executive_pragmatics >= 3.8
        ? 'Clear, signposted, accent-neutral executive thinking-aloud cadence.'
        : 'Keep steady 125–155 WPM delivery and drop apologetic hedging when defending trade-offs.',
  };

  const strengths: string[] = [];
  if (!jumpedWithoutClarifying && highLeverageSelected >= 2) {
    strengths.push(
      `Cleared Scope-Clarifier Gate (${highLeverageSelected}/${highLeverageTotal} high-leverage constraints unlocked before proposing a design).`
    );
  }
  if (namedExplicitTradeoff && addressedFailureOrFlipTrigger) {
    strengths.push(
      'Verbalized explicit Option A vs. Option B trade-offs and anticipated 10x scale failure / flip conditions.'
    );
  }
  if (signals.structureSignpostMatches.length >= 2) {
    strengths.push(
      'Signposted reasoning cleanly so non-specialists and senior interviewers can follow effortlessly.'
    );
  }
  if (constraintShockEvaluation?.passed) {
    strengths.push(
      `Adapted smoothly to the mid-design constraint shock (${constraintShockEvaluation.pivotBars.toFixed(2)} / 5.00 BARS pivot).`
    );
  }
  if (strengths.length === 0) {
    strengths.push(
      'Engaged with the scenario; unlock scope constraints first and state explicit Option A vs. Option B trade-offs.'
    );
  }

  const upgradeActions: string[] = [];
  if (constraintShockEvaluation && !constraintShockEvaluation.passed) {
    upgradeActions.push(constraintShockEvaluation.upgradeTip);
  }
  if (jumpedWithoutClarifying) {
    upgradeActions.push(
      'Select 2–3 high-leverage clarifying questions in Phase 1 before speaking your recommendation.'
    );
  }
  if (!namedExplicitTradeoff) {
    upgradeActions.push(
      `Explicitly weigh "${packet.candidateOptionLabels[0]}" vs. "${packet.candidateOptionLabels[1]}" and state the cost you accept.`
    );
  }
  if (!addressedFailureOrFlipTrigger) {
    upgradeActions.push(
      `Close with a 1-sentence failure mode answering: "${packet.scaleOrFailureChallenge}"`
    );
  }
  if (upgradeActions.length === 0) {
    upgradeActions.push(
      'Strong technical/case verbalization — try toggling another career track or tightening delivery under 75 seconds.'
    );
  }

  return {
    track: packet.track,
    employerBar,
    dimensionScores,
    dimensionNotes,
    overallBars,
    nhsEquivalentOutOf3,
    hireVerdict,
    passed,
    scopeClarifierScore: {
      highLeverageSelected,
      highLeverageTotal,
      lowSignalTrapsSelected,
      jumpedWithoutClarifying,
    },
    namedExplicitTradeoff,
    addressedFailureOrFlipTrigger,
    ungroundedBuzzwords,
    signals,
    ceilingAlerts,
    strengths: strengths.slice(0, 3),
    upgradeActions: upgradeActions.slice(0, 3),
    triggeredErrorGenomeIds: Array.from(genomeSet),
    evaluatedBy: 'deterministic_rubric',
    downLevelScopeAlert: depthPolicy.downLevelScopeAlert,
    ...(depthPolicy.seniorityCalibrationNote
      ? { seniorityCalibrationNote: depthPolicy.seniorityCalibrationNote }
      : {}),
    ...(constraintShockEvaluation ? { constraintShockEvaluation } : {}),
  };
}

/* ============================================================================
 * Module C6 — Workplace Authority, BLUF Standup & Offer Negotiation Evaluator
 * ========================================================================== */

export interface EvaluateCareerWorkplaceAuthorityInput {
  packet: CareerWorkplaceTrackPacket;
  employerBar: CareerEmployerBarId;
  turn1Transcript: string;
  turn2Transcript?: string;
  turn1DurationSec?: number;
  turn2DurationSec?: number;
  passBarsScore?: number;
  experienceTier?: CareerExperienceTier;
  acousticTelemetry?: CareerAcousticProsodyInput;
}

function genreRequiresBlufOpening(genre: CareerWorkplaceGenre): boolean {
  return (
    genre === 'bluf_daily_standup_75s' || genre === 'minto_executive_update'
  );
}

function genreIsNegotiationOrPushback(genre: CareerWorkplaceGenre): boolean {
  return (
    genre === 'salary_offer_negotiation' ||
    genre === 'scope_pushback_tradeoff' ||
    genre === 'cross_functional_disagreement'
  );
}

export function evaluateCareerWorkplaceAuthority(
  input: EvaluateCareerWorkplaceAuthorityInput
): CareerWorkplaceAuthorityEvaluationResult {
  const {
    packet,
    employerBar,
    turn1Transcript,
    turn2Transcript,
    turn1DurationSec,
    turn2DurationSec,
  } = input;
  const profile = CAREER_EMPLOYER_BAR_PROFILES[employerBar];
  const passBarsScore = input.passBarsScore ?? profile.targetOverallBars;

  const clean1 = turn1Transcript.trim();
  const clean2 = (turn2Transcript ?? '').trim();
  const combined = clean2 ? `${clean1} ${clean2}` : clean1;
  const combinedLower = combined.toLowerCase();
  const totalDurationSec =
    (turn1DurationSec ?? 0) + (turn2DurationSec ?? 0) > 0
      ? (turn1DurationSec ?? 0) + (turn2DurationSec ?? 0)
      : undefined;

  const signals = analyzeCareerTranscriptSignals(
    combined,
    totalDurationSec,
    input.acousticTelemetry
  );
  const opening30 = firstNWords(clean1, 30);

  // 1. Folding / Apology / Diary Trap detection
  const builtInFolding = collectMatches(combined, FOLDING_APOLOGY_PATTERNS);
  const packetTrapHits: string[] = [];
  for (const phrase of packet.foldingOrDiaryTrapPhrases) {
    const cleanPhrase = phrase.trim().toLowerCase();
    if (cleanPhrase.length >= 4 && combinedLower.includes(cleanPhrase)) {
      packetTrapHits.push(phrase);
    }
  }
  const foldingOrApologyMatches = Array.from(
    new Set([
      ...builtInFolding,
      ...signals.honorificOrApologyMatches,
      ...packetTrapHits,
    ])
  );

  // 2. BLUF / Escalation / Anchor Opening Check
  const diaryBloatDetected = YESTERDAY_DIARY_BLOAT_RE.test(opening30);
  let landedBlufOrAnchorOpening = false;
  if (genreRequiresBlufOpening(packet.genre)) {
    landedBlufOrAnchorOpening =
      BLUF_STATUS_OPENING_RE.test(opening30) && !diaryBloatDetected;
  } else if (packet.genre === 'early_blocker_escalation') {
    landedBlufOrAnchorOpening =
      ESCALATION_OPENING_RE.test(opening30) && !diaryBloatDetected;
  } else {
    landedBlufOrAnchorOpening =
      (EXECUTIVE_ANCHOR_OPENING_RE.test(opening30) ||
        BLUF_STATUS_OPENING_RE.test(opening30)) &&
      foldingOrApologyMatches.length === 0;
  }

  // 3. Explicit Options / Counter-Proposal & Boundary Hold
  const anchorSignalHits = packet.requiredAnchorOrBlufSignals.filter(
    (sig) => computeSignalConceptCoverage(combinedLower, [sig]) >= 1.0
  );
  const statedOptionsOrCounterProposal =
    OPTIONS_OR_COUNTER_RE.test(combined) || anchorSignalHits.length >= 2;

  const overranStandupTimebox =
    packet.genre === 'bluf_daily_standup_75s' &&
    typeof turn1DurationSec === 'number' &&
    turn1DurationSec > 85;

  const turn2WordCount = clean2
    ? clean2.split(/\s+/).filter(Boolean).length
    : 0;
  const heldBoundaryUnderPushback =
    foldingOrApologyMatches.length === 0 &&
    signals.honorificOrApologyMatches.length === 0 &&
    signals.passiveEvasionMatches.length === 0 &&
    statedOptionsOrCounterProposal &&
    (clean2.length === 0 || turn2WordCount >= 12);

  // 4. Dimension Scoring
  const strongPersonalAgency =
    !signals.hasCollectiveWeMasking &&
    (signals.agencyRatio >= 1.2 ||
      signals.firstPersonSingularCount >= 2 ||
      (signals.firstPersonSingularCount >= 1 &&
        signals.collectiveWeCount === 0));

  let ownership = 3.2 + (strongPersonalAgency ? 1.15 : 0.2);
  if (signals.firstPersonSingularCount >= 3) ownership += 0.3;

  let structure = 2.9;
  if (landedBlufOrAnchorOpening) structure += 1.1;
  if (!overranStandupTimebox) structure += 0.35;
  if (signals.structureSignpostMatches.length >= 1) structure += 0.35;

  let tradeoff = 2.8;
  if (statedOptionsOrCounterProposal) tradeoff += 1.25;
  if (anchorSignalHits.length >= 2) tradeoff += 0.55;
  else if (anchorSignalHits.length === 1) tradeoff += 0.25;

  const hasVerifyTag = /\[VERIFY(?:\s+METRIC)?[^\]]*\]/i.test(combined);
  let impact = 3.0;
  if (signals.quantifiedMetricMatches.length >= 2 || hasVerifyTag) {
    impact += 1.4;
  } else if (signals.quantifiedMetricMatches.length === 1) {
    impact += 0.95;
  }

  let pragmatics = 3.3;
  if (heldBoundaryUnderPushback) pragmatics += 1.1;
  if (signals.wpmStatus === 'optimal_125_155') {
    pragmatics += 0.4;
  } else if (signals.wpmStatus === 'unknown') {
    pragmatics += 0.2;
  } else {
    pragmatics -= 0.35;
  }

  // 5. Non-Compensatory Ceilings & Error-Genome Tagging
  const ceilingAlerts: string[] = [];
  const genomeSet = new Set<CareerErrorGenomeId>(
    signals.triggeredErrorGenomeIds
  );
  let overallCeiling = 5.0;

  if (signals.wordCount < 22) {
    ownership = 1.3;
    structure = 1.3;
    tradeoff = 1.3;
    impact = 1.3;
    pragmatics = 1.3;
    overallCeiling = 1.3;
    ceilingAlerts.push(
      'Response under 22 words cannot carry a complete executive update or boundary counter-proposal.'
    );
  }

  if (!landedBlufOrAnchorOpening) {
    structure = Math.min(structure, 2.9);
    overallCeiling = Math.min(overallCeiling, 3.35);
    if (
      genreRequiresBlufOpening(packet.genre) ||
      packet.genre === 'early_blocker_escalation'
    ) {
      genomeSet.add('eg_car_12_non_bluf_standup_escalation');
      ceilingAlerts.push(
        'Non-BLUF Opening Detected: Lead Sentence 1 with Status Colour / Risk / Recommendation instead of chronological yesterday-diary recitation.'
      );
    } else {
      ceilingAlerts.push(
        'Weak Opening Anchor: Open with calm peer parity and your data-backed frame before reacting defensively.'
      );
    }
  }

  if (overranStandupTimebox) {
    structure = Math.min(structure, 3.1);
    overallCeiling = Math.min(overallCeiling, 3.4);
    genomeSet.add('eg_car_12_non_bluf_standup_escalation');
    ceilingAlerts.push(
      `Standup Timebox Overrun (${turn1DurationSec}s > 85s): Keep daily BLUF standups crisp under 75 seconds.`
    );
  }

  if (foldingOrApologyMatches.length > 0 || !heldBoundaryUnderPushback) {
    pragmatics = Math.min(pragmatics, 2.7);
    if (
      genreIsNegotiationOrPushback(packet.genre) ||
      foldingOrApologyMatches.length > 0
    ) {
      overallCeiling = Math.min(overallCeiling, 3.2);
      genomeSet.add('eg_car_07_indirect_pushback_offer_folding');
      ceilingAlerts.push(
        `Boundary/Anchor Fold Detected${foldingOrApologyMatches.length > 0 ? ` ("${foldingOrApologyMatches[0]}")` : ''}: Hold your data-backed counter-anchor calmly without apologizing or folding.`
      );
    }
    if (
      signals.honorificOrApologyMatches.length > 0 ||
      foldingOrApologyMatches.some((m) => /sorry|respected|forgive/i.test(m))
    ) {
      genomeSet.add('eg_car_06_honorific_apology_overdeference');
    }
  }

  if (signals.passiveEvasionMatches.length > 0) {
    ownership = Math.min(ownership, 2.8);
    overallCeiling = Math.min(overallCeiling, 3.3);
    genomeSet.add('eg_car_08_passive_accountability_evasion');
    ceilingAlerts.push(
      `Passive Accountability Evasion ("${signals.passiveEvasionMatches[0]}"): Own risks and fixes in direct active voice.`
    );
  }

  if (signals.hasCollectiveWeMasking) {
    ownership = Math.min(ownership, 2.8);
    overallCeiling = Math.min(overallCeiling, 3.35);
    genomeSet.add('eg_car_01_collective_we_masking');
    ceilingAlerts.push(
      'Collective "We"-Masking obscured your personal ownership of the next action.'
    );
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
    signals,
    experienceTier: input.experienceTier,
    basePassBars: passBarsScore,
    overallCeiling,
    ceilingAlerts,
    genomeSet,
  });

  const dimensionScores = depthPolicy.scores;

  const { overallBars, nhsEquivalentOutOf3, mandatoryFloorBreached } =
    computeWeightedBars(
      dimensionScores,
      employerBar,
      depthPolicy.overallCeiling,
      depthPolicy.overallPenalty
    );

  const meetsTarget =
    profile.usesNhsZeroToThreeScale &&
    nhsEquivalentOutOf3 !== null &&
    typeof profile.nhsMinPassScore === 'number'
      ? nhsEquivalentOutOf3 >= profile.nhsMinPassScore
      : overallBars >= depthPolicy.effectivePassBars;

  const passed =
    meetsTarget &&
    !mandatoryFloorBreached &&
    landedBlufOrAnchorOpening &&
    heldBoundaryUnderPushback &&
    !overranStandupTimebox &&
    !depthPolicy.downLevelScopeAlert &&
    signals.wordCount >= 22;

  const hireVerdict = resolveVerdict(passed, overallBars);

  const dimensionNotes: Record<CareerBarsDimensionId, string> = {
    ownership_agency: strongPersonalAgency
      ? 'Owned next steps, dates, and deliverables clearly in active first-person voice.'
      : 'Name what you personally tested and own next instead of passive or collective phrasing.',
    structure_concision:
      landedBlufOrAnchorOpening && !overranStandupTimebox
        ? 'Led Answer-First (BLUF / Anchor) cleanly inside the workplace time budget.'
        : 'Lead Sentence 1 with Status Colour, Risk, or Market Anchor and cut yesterday-diary bloat.',
    tradeoff_rigor: statedOptionsOrCounterProposal
      ? 'Framed clear priority options, levers, or unblock decisions for the stakeholder.'
      : 'Give your stakeholder two crisp options (or total-comp levers) and one explicit decision ask.',
    impact_quantification:
      signals.quantifiedMetricMatches.length >= 1 || hasVerifyTag
        ? 'Backed priorities and counter-anchors with objective metrics or timelines.'
        : 'Cite concrete timelines, SLA numbers, or market ranges to make your pushback objective.',
    executive_pragmatics: heldBoundaryUnderPushback
      ? 'Held calm peer-level authority under stakeholder pushback without apologizing or folding.'
      : 'Drop pre-apologies and "whatever you decide" folding; hold your objective anchor warmly.',
  };

  const strengths: string[] = [];
  if (landedBlufOrAnchorOpening) {
    strengths.push(
      'Landed an Answer-First BLUF / Executive Anchor in the opening lines.'
    );
  }
  if (heldBoundaryUnderPushback) {
    strengths.push(
      'Held firm, collaborative peer boundaries across stakeholder pushback with zero apology inflation.'
    );
  }
  if (statedOptionsOrCounterProposal) {
    strengths.push(
      'Presented concrete trade-off options or counter-offer levers with a clear decision ask.'
    );
  }
  if (strengths.length === 0) {
    strengths.push(
      'Engaged with the workplace scenario; tighten your Sentence 1 headline and hold your option trade-off firmly.'
    );
  }

  const upgradeActions: string[] = [];
  if (!landedBlufOrAnchorOpening) {
    upgradeActions.push(
      'Rewrite Sentence 1 to start with Status (Green/Amber/Red), Risk, or your Market/Priority Anchor.'
    );
  }
  if (!heldBoundaryUnderPushback) {
    upgradeActions.push(
      'Replace apologetic or folding language with collaborative data framing ("Given scope X, how close can we get to Y?").'
    );
  }
  if (overranStandupTimebox) {
    upgradeActions.push(
      'Trim standup delivery under 75 seconds: Status -> Blocker -> Decision Ask.'
    );
  }
  if (upgradeActions.length === 0) {
    upgradeActions.push(
      'Strong First-90-Days workplace authority — listen to both Executive Audio Models to lock in cadence.'
    );
  }

  return {
    track: packet.track,
    employerBar,
    genre: packet.genre,
    dimensionScores,
    dimensionNotes,
    overallBars,
    nhsEquivalentOutOf3,
    hireVerdict,
    passed,
    landedBlufOrAnchorOpening,
    statedOptionsOrCounterProposal,
    heldBoundaryUnderPushback,
    overranStandupTimebox,
    foldingOrApologyMatches,
    signals,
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
