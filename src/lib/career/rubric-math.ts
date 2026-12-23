import type {
  CareerBarsDimensionId,
  CareerBarsDimensionScores,
  CareerDimensionVerdict,
  CareerEmployerBarId,
  CareerEmployerBarProfile,
  CareerErrorGenomeId,
  CareerHireReadinessVerdict,
  CareerHireVerdict,
  CareerStoryArchetypeSlot,
  CareerTranscriptSignalAnalysis,
} from '../../types/career.ts';

/**
 * Pure, zero-corpus, client-safe Career & Interviews I-O psychometric engine:
 * - 5 verified 2026 employer hiring-bar profiles (Amazon Bar-Raiser, McKinsey PEI,
 *   UK NHS 0–3 Values Panel, Global Remote HireVue AVI, Scholarship/Fellowship)
 * - Deterministic BARS (1.0–5.0) & NHS (0.0–3.0) hire-readiness verdict engine
 * - First-Person "I"-to-"We" Agency Ratio, quantified metrics, honorific/apology
 *   over-deference, passive evasion, hypothetical drift & 125–155 WPM prosody analyzer
 */

export interface CareerStageMeta {
  index: 0 | 1 | 2 | 3 | 4;
  key:
    | 'hiringBriefing'
    | 'pragmaticContrast'
    | 'signalTriage'
    | 'committeeStudio'
    | 'genomeRecall';
  label: string;
  shortLabel: string;
  durationLabel: string;
  description: string;
}

export const CAREER_FIVE_STAGES: readonly CareerStageMeta[] = [
  {
    index: 0,
    key: 'hiringBriefing',
    label: 'Hiring Bar Briefing',
    shortLabel: 'Briefing',
    durationLabel: '4m',
    description: 'I-O rubric signal, Lean-No trap & Bar-Raiser clinical shift',
  },
  {
    index: 1,
    key: 'pragmaticContrast',
    label: 'Pragmatic Contrast',
    shortLabel: 'Contrast',
    durationLabel: '6m',
    description: 'Deferential/vague habit vs. executive Strong-Hire model',
  },
  {
    index: 2,
    key: 'signalTriage',
    label: 'Signal Triage',
    shortLabel: 'Triage',
    durationLabel: '7m',
    description: 'Rapid hiring-signal classification & noticing sprint',
  },
  {
    index: 3,
    key: 'committeeStudio',
    label: 'Committee Studio',
    shortLabel: 'Studio',
    durationLabel: '14m',
    description: 'Applied hiring-committee rubric & response simulator',
  },
  {
    index: 4,
    key: 'genomeRecall',
    label: 'Genome Recall',
    shortLabel: 'Recall',
    durationLabel: '5m',
    description: '90-second closed-book retrieval & +45 Fluency XP milestone',
  },
] as const;

export const CAREER_STORY_ARCHETYPE_META: Readonly<
  Record<
    CareerStoryArchetypeSlot,
    { label: string; shortTag: string; interviewAngles: string }
  >
> = {
  ownership_delivery: {
    label: '1. End-to-End Ownership & High-Stakes Delivery',
    shortTag: 'Ownership',
    interviewAngles: 'Deliver Results, Bias for Action, Taking Initiative',
  },
  hard_tradeoff: {
    label: '2. High-Stakes Technical, Product or Resource Trade-Off',
    shortTag: 'Trade-Off',
    interviewAngles: 'Dive Deep, Analytical Rigor, System/Case Constraints',
  },
  stakeholder_conflict: {
    label: '3. Disagreement, Pushback & Stakeholder Alignment',
    shortTag: 'Conflict',
    interviewAngles: 'Have Backbone, McKinsey Connection, NHS Working Together',
  },
  honest_failure: {
    label: '4. Honest Failure, Mistake Recovery & System Change',
    shortTag: 'Failure & Growth',
    interviewAngles: 'Earn Trust, McKinsey Growth, NHS Duty of Candour',
  },
  ambiguity_pivot: {
    label: '5. Navigating Ambiguity & Shifting Requirements',
    shortTag: 'Ambiguity',
    interviewAngles: 'Google G&L, Remote Async Pivots, Incomplete Data',
  },
  leadership_without_authority: {
    label: '6. Influencing Peers or Seniors Without Formal Authority',
    shortTag: 'Influence',
    interviewAngles: 'McKinsey Leadership, Chevening Networking, Cross-Team Lead',
  },
};

export const CAREER_STORY_ARCHETYPE_ORDER: readonly CareerStoryArchetypeSlot[] =
  [
    'ownership_delivery',
    'hard_tradeoff',
    'stakeholder_conflict',
    'honest_failure',
    'ambiguity_pivot',
    'leadership_without_authority',
  ];

export const CAREER_BARS_DIMENSION_LABELS: Readonly<
  Record<CareerBarsDimensionId, string>
> = {
  ownership_agency: 'Ownership & Individual "I" Agency',
  structure_concision: 'Structure & 20/60/20 Concision',
  tradeoff_rigor: 'Trade-Off & Probe Depth',
  impact_quantification: 'Quantified Outcome & Delta',
  executive_pragmatics: 'Executive Tone & 125–155 WPM Prosody',
};

export const CAREER_BARS_DIMENSION_KEYS: readonly CareerBarsDimensionId[] = [
  'ownership_agency',
  'structure_concision',
  'tradeoff_rigor',
  'impact_quantification',
  'executive_pragmatics',
];

export const CAREER_EMPLOYER_BAR_PROFILES: Readonly<
  Record<CareerEmployerBarId, CareerEmployerBarProfile>
> = {
  big_tech_bar_raiser: {
    id: 'big_tech_bar_raiser',
    shortLabel: 'Big Tech Bar-Raiser · BARS >= 3.80',
    fullName: 'Big Tech Bar-Raiser (Amazon 16-LP & Google G&L)',
    organizationFocus: 'Software, AI, Data & Big Tech Product Teams',
    targetOverallBars: 3.8,
    dimensionWeights: {
      ownership_agency: 0.25,
      structure_concision: 0.15,
      tradeoff_rigor: 0.25,
      impact_quantification: 0.2,
      executive_pragmatics: 0.15,
    },
    mandatoryFloors: {
      ownership_agency: 4.0,
      tradeoff_rigor: 3.8,
      impact_quantification: 3.5,
    },
    usesNhsZeroToThreeScale: false,
    idealTimeWindowLabel: '150–240s live STAR + 3-layer probes',
    prepFormatRule:
      'Zero "we"-dominant answers; single-story answers must survive 3 follow-up depth probes on alternatives rejected and exact personal decisions.',
    summaryRule:
      'Requires overall BARS >= 3.80/5.0 with non-compensatory floors of Ownership >= 4.0 and Trade-Off Rigor >= 3.8; collective "we" masking triggers a Bar-Raiser veto.',
  },
  mckinsey_pei_consulting: {
    id: 'mckinsey_pei_consulting',
    shortLabel: 'McKinsey 4-Pillar PEI · BARS >= 4.00',
    fullName: 'McKinsey 4-Dimension PEI & Strategy Consulting Panel',
    organizationFocus: 'MBB Consulting, Strategy & Corporate Finance',
    targetOverallBars: 4.0,
    dimensionWeights: {
      ownership_agency: 0.25,
      structure_concision: 0.2,
      tradeoff_rigor: 0.25,
      impact_quantification: 0.15,
      executive_pragmatics: 0.15,
    },
    mandatoryFloors: {
      ownership_agency: 4.0,
      structure_concision: 3.8,
      tradeoff_rigor: 4.0,
    },
    usesNhsZeroToThreeScale: false,
    idealTimeWindowLabel: '90–120s SCORE opener + 10–15m single-story grill',
    prepFormatRule:
      'Setup capped <= 45s across the 4 updated PEI pillars (Connection, Drive, Leadership, Growth); interviewer interrupts repeatedly to inspect thoughts, dialogue, and pivots.',
    summaryRule:
      'Requires overall BARS >= 4.00/5.0 with Ownership >= 4.0, Trade-Off Rigor >= 4.0, and tight <= 45s setup before diving into personal decision mechanics.',
  },
  uk_nhs_values_panel: {
    id: 'uk_nhs_values_panel',
    shortLabel: 'UK NHS Values Panel · >= 2.4 / 3.0 (80%)',
    fullName: 'UK NHS Values-Based Recruitment (0–3 Person-Spec & MMI)',
    organizationFocus: 'NHS Doctors, Nurses, Allied Health & Clinical Leadership',
    targetOverallBars: 3.7,
    dimensionWeights: {
      ownership_agency: 0.2,
      structure_concision: 0.2,
      tradeoff_rigor: 0.2,
      impact_quantification: 0.15,
      executive_pragmatics: 0.25,
    },
    mandatoryFloors: {
      ownership_agency: 3.5,
      executive_pragmatics: 3.8,
      structure_concision: 3.5,
    },
    usesNhsZeroToThreeScale: true,
    nhsMinPassScore: 2.4,
    idealTimeWindowLabel: '120–180s STARR + ABCDE/SBAR acute stations',
    prepFormatRule:
      'Scored strictly 0–3 per Essential Person-Specification criterion (0 = No evidence, 1 = Partial, 2 = Competent, 3 = Exceeds with reflective learning & patient safety).',
    summaryRule:
      'Maps BARS onto the official NHS 0–3 Person-Spec matrix requiring >= 2.4/3.0 (80%), explicit STARR reflection on past cases, and structured ABCDE+SBAR on acute governance scenarios.',
  },
  global_remote_async_avi: {
    id: 'global_remote_async_avi',
    shortLabel: 'HireVue Cold-Camera AVI · BARS >= 3.60',
    fullName: 'Global Remote Async & HireVue Cold-Camera Screening',
    organizationFocus: 'Remote SaaS, Operations, Customer Success & Distributed Teams',
    targetOverallBars: 3.6,
    dimensionWeights: {
      ownership_agency: 0.2,
      structure_concision: 0.3,
      tradeoff_rigor: 0.1,
      impact_quantification: 0.2,
      executive_pragmatics: 0.2,
    },
    mandatoryFloors: {
      structure_concision: 3.8,
      executive_pragmatics: 3.5,
    },
    usesNhsZeroToThreeScale: false,
    idealTimeWindowLabel: '30s prep -> 60–100s answer (120s hard cut)',
    prepFormatRule:
      'Answer-First thesis within the first 15 seconds, 125–155 WPM intelligible cadence, zero teleprompter script reading, stopping cleanly 10–15 seconds before the 120s hard cutoff.',
    summaryRule:
      'Requires overall BARS >= 3.60/5.0 with Structure/Concision >= 3.8, Answer-First opening inside 15s, and crisp executive prosody without cutoff clipping.',
  },
  scholarship_fellowship_panel: {
    id: 'scholarship_fellowship_panel',
    shortLabel: 'Chevening / Fulbright Panel · BARS >= 3.80',
    fullName: 'Chevening, Fulbright, Rhodes & Graduate Admissions Panel',
    organizationFocus: 'International Scholarships, Fellowships & Graduate Programs',
    targetOverallBars: 3.8,
    dimensionWeights: {
      ownership_agency: 0.25,
      structure_concision: 0.2,
      tradeoff_rigor: 0.25,
      impact_quantification: 0.15,
      executive_pragmatics: 0.15,
    },
    mandatoryFloors: {
      ownership_agency: 3.8,
      tradeoff_rigor: 3.6,
      structure_concision: 3.6,
    },
    usesNhsZeroToThreeScale: false,
    idealTimeWindowLabel: '90–120s thesis + Socratic counter-argument defense',
    prepFormatRule:
      'Connects verified grassroots leadership to specific degree modules and 5-year home-country impact with intellectual humility — zero memorized essay recitation.',
    summaryRule:
      'Requires overall BARS >= 3.80/5.0 with authentic personal leadership ownership (>= 3.8), Socratic counter-argument poise, and coherent study-to-impact thesis.',
  },
};

export const CAREER_EMPLOYER_BAR_ORDER: readonly CareerEmployerBarId[] = [
  'big_tech_bar_raiser',
  'mckinsey_pei_consulting',
  'uk_nhs_values_panel',
  'global_remote_async_avi',
  'scholarship_fellowship_panel',
];

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Maps a 1.0..5.0 BARS score onto the UK NHS 0.0..3.0 Person-Specification scale:
 * 1.0 -> 0.0, 2.0 -> 0.75, 3.0 -> 1.50, 4.0 -> 2.40, 4.5 -> 2.75, 5.0 -> 3.00.
 */
export function mapBarsToNhsZeroToThree(barsScore: number): number {
  const safe = clamp(barsScore, 1, 5);
  if (safe <= 3.0) {
    return round2(((safe - 1.0) / 2.0) * 1.5);
  }
  return round2(1.5 + ((safe - 3.0) / 2.0) * 1.5);
}

/**
 * Maps a percentage accuracy score (0..100%) on structured studio simulations
 * to an estimated BARS rating (1.00..5.00).
 */
export function mapAccuracyPctToBars(scorePct: number): number {
  const safe = clamp(scorePct, 0, 100);
  return round2(1.0 + (safe / 100) * 4.0);
}

const HONORIFIC_APOLOGY_PATTERNS: readonly RegExp[] = [
  /\brespected\s+(?:sir|madam|panel|interviewer|mam)\b/gi,
  /\bdear\s+(?:sir|madam)\b/gi,
  /\bhonou?rable\s+(?:panel|sir|madam|members?)\b/gi,
  /\bsorry\s+to\s+bother\b/gi,
  /\bi\s+beg\s+your\s+pardon\b/gi,
  /\bhumbly\s+(?:request|submit|beg|state)\b/gi,
  /\bkindly\s+do\s+the\s+needful\b/gi,
  /\bwith\s+due\s+respect,?\s+sir\b/gi,
];

const PASSIVE_EVASION_PATTERNS: readonly RegExp[] = [
  /\bmistakes?\s+were\s+made\b/gi,
  /\b(?:the\s+)?deadline\s+was\s+missed\b/gi,
  /\bit\s+got\s+delayed\b/gi,
  /\b(?:things|issues?)\s+(?:went|got)\s+wrong\b/gi,
  /\bwas\s+broken\s+by\b/gi,
  /\bfell\s+through\s+the\s+cracks\b/gi,
];

const HYPOTHETICAL_DRIFT_PATTERNS: readonly RegExp[] = [
  /\busually\s+i\s+(?:would|try\s+to|always)\b/gi,
  /\bnormally\s+(?:i\s+would|one\s+should|we\s+would)\b/gi,
  /\bin\s+general,?\s+i\s+would\b/gi,
  /\bif\s+that\s+happens,?\s+i\s+will\b/gi,
  /\bi\s+always\s+believe\s+in\b/gi,
];

const QUANTIFIED_METRIC_PATTERNS: readonly RegExp[] = [
  /\b\d+(?:\.\d+)?\s*(?:%|percent|x|ms|seconds?|mins?|minutes?|hours?|days?|weeks?|months?|users?|customers?|patients?|tickets?|engineers?|teams?|million|thousand|k\b|m\b)/gi,
  /(?:\$|£|€|PKR|USD|GBP)\s*\d+(?:,\d{3})*(?:\.\d+)?/gi,
  /\b(?:reduced|cut|saved|increased|boosted|improved|grew|accelerated|eliminated)\b[^.?!]{0,40}\b\d+/gi,
];

const STRUCTURE_SIGNPOST_PATTERNS: readonly RegExp[] = [
  /\b(?:first|firstly|second|secondly|third|finally)\b/gi,
  /\b(?:specifically|the\s+trade-?off|as\s+a\s+result|the\s+bottom\s+line|bottom\s+line)\b/gi,
  /\b(?:my\s+specific\s+role|what\s+i\s+decided|looking\s+back|going\s+forward)\b/gi,
];

function collectRegexMatches(
  text: string,
  patterns: readonly RegExp[]
): string[] {
  const found = new Set<string>();
  for (const re of patterns) {
    const flags = re.flags.includes('g') ? re.flags : `${re.flags}g`;
    const clone = new RegExp(re.source, flags);
    let m: RegExpExecArray | null;
    while ((m = clone.exec(text)) !== null) {
      const token = m[0]?.trim();
      if (token) found.add(token);
      if (clone.lastIndex === m.index) clone.lastIndex += 1;
    }
  }
  return Array.from(found);
}

/**
 * Pure deterministic transcript signal analyzer auditing I-O hiring-committee
 * markers: First-Person "I"-to-"We" Agency Ratio, quantified metrics,
 * honorific/apology over-deference, passive evasion, hypothetical drift,
 * structural signposts, and accent-neutral 125–155 WPM comprehensibility pace.
 */
export function analyzeCareerTranscriptSignals(
  transcript: string,
  durationSec?: number
): CareerTranscriptSignalAnalysis {
  const trimmed = transcript.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const firstPersonMatches =
    trimmed.match(/\b(?:I|I'm|I've|I'd|I'll|my|myself)\b/gi) ?? [];
  const collectiveWeMatches =
    trimmed.match(/\b(?:we|we're|we've|we'd|we'll|our|ours|us)\b/gi) ?? [];

  const firstPersonSingularCount = firstPersonMatches.length;
  const collectiveWeCount = collectiveWeMatches.length;
  const agencyRatio = round2(
    firstPersonSingularCount / Math.max(1, collectiveWeCount)
  );
  const hasCollectiveWeMasking =
    collectiveWeCount >= 3 && agencyRatio < 1.2;

  const quantifiedMetricMatches = collectRegexMatches(
    trimmed,
    QUANTIFIED_METRIC_PATTERNS
  );
  const missingQuantifiedResult =
    wordCount >= 35 && quantifiedMetricMatches.length === 0;

  const honorificOrApologyMatches = collectRegexMatches(
    trimmed,
    HONORIFIC_APOLOGY_PATTERNS
  );
  const passiveEvasionMatches = collectRegexMatches(
    trimmed,
    PASSIVE_EVASION_PATTERNS
  );
  const hypotheticalDriftMatches = collectRegexMatches(
    trimmed,
    HYPOTHETICAL_DRIFT_PATTERNS
  );
  const structureSignpostMatches = collectRegexMatches(
    trimmed,
    STRUCTURE_SIGNPOST_PATTERNS
  );

  let estimatedWpm: number | null = null;
  let wpmStatus: CareerTranscriptSignalAnalysis['wpmStatus'] = 'unknown';
  if (
    typeof durationSec === 'number' &&
    Number.isFinite(durationSec) &&
    durationSec > 0 &&
    wordCount > 0
  ) {
    estimatedWpm = Math.round((wordCount / durationSec) * 60);
    if (estimatedWpm < 115) {
      wpmStatus = 'too_slow';
    } else if (estimatedWpm > 165) {
      wpmStatus = 'too_fast';
    } else {
      wpmStatus = 'optimal_125_155';
    }
  }

  // Estimate setup share by locating first personal action verb anchor
  let setupShareEstimatePct: number | null = null;
  if (wordCount >= 30) {
    const actionAnchor = trimmed.search(
      /\bI\s+(?:decided|built|led|redesigned|proposed|escalated|audited|negotiated|refactored|created|implemented|drove|changed|resolved)\b/i
    );
    if (actionAnchor >= 0) {
      const prefixWords = trimmed
        .slice(0, actionAnchor)
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;
      setupShareEstimatePct = Math.round((prefixWords / wordCount) * 100);
    }
  }

  const genomeSet = new Set<CareerErrorGenomeId>();
  const coachingFlags: string[] = [];

  if (hasCollectiveWeMasking) {
    genomeSet.add('eg_car_01_collective_we_masking');
    coachingFlags.push(
      `Collective "We"-Masking detected ("I": ${firstPersonSingularCount} vs "We": ${collectiveWeCount}, ratio ${agencyRatio}). Isolate your individual decisions using "I".`
    );
  }
  if (missingQuantifiedResult) {
    genomeSet.add('eg_car_02_result_metric_amputation');
    coachingFlags.push(
      'Missing quantified outcome delta — state a before/after number, time saved, volume, or measurable stakeholder result.'
    );
  }
  if (setupShareEstimatePct !== null && setupShareEstimatePct > 35) {
    genomeSet.add('eg_car_03_chronological_backstory_bloat');
    coachingFlags.push(
      `Chronological setup bloat (~${setupShareEstimatePct}% before first personal "I" action). Trim Situation to <= 20% so Action + Result lead.`
    );
  }
  if (hypotheticalDriftMatches.length > 0) {
    genomeSet.add('eg_car_04_hypothetical_generalization_drift');
    coachingFlags.push(
      `Hypothetical generalization drift ("${hypotheticalDriftMatches[0]}") — anchor behavioral questions in ONE dated past episode.`
    );
  }
  if (honorificOrApologyMatches.length > 0) {
    genomeSet.add('eg_car_06_honorific_apology_overdeference');
    coachingFlags.push(
      `Deferential honorific/apology marker ("${honorificOrApologyMatches[0]}") — global hiring panels reward calm peer-level executive parity.`
    );
  }
  if (passiveEvasionMatches.length > 0) {
    genomeSet.add('eg_car_08_passive_accountability_evasion');
    coachingFlags.push(
      `Passive accountability evasion ("${passiveEvasionMatches[0]}") — own your exact miss directly, then highlight the system fix you installed.`
    );
  }
  if (wpmStatus === 'too_slow' || wpmStatus === 'too_fast') {
    genomeSet.add('eg_car_10_burst_freeze_rate_dysfluency');
    coachingFlags.push(
      wpmStatus === 'too_fast'
        ? `Speaking pace (${estimatedWpm} WPM) exceeds the 125–155 WPM intelligibility sweet spot — add 0.5s deliberate pauses after key metrics.`
        : `Speaking pace (${estimatedWpm} WPM) drags below 125 WPM — keep core transitions brisk and rehearsed via 3-bullet mental anchors.`
    );
  }
  if (wordCount >= 70 && structureSignpostMatches.length === 0) {
    genomeSet.add('eg_car_09_unchunked_monotone_monologue');
    coachingFlags.push(
      'No structural signposts detected across a long response — add crisp anchors ("First...", "The trade-off was...", "As a result...").'
    );
  }

  return {
    wordCount,
    firstPersonSingularCount,
    collectiveWeCount,
    agencyRatio,
    hasCollectiveWeMasking,
    quantifiedMetricMatches,
    missingQuantifiedResult,
    honorificOrApologyMatches,
    passiveEvasionMatches,
    hypotheticalDriftMatches,
    structureSignpostMatches,
    estimatedWpm,
    wpmStatus,
    setupShareEstimatePct,
    triggeredErrorGenomeIds: Array.from(genomeSet),
    coachingFlags,
  };
}

/**
 * Evaluates BARS (1.0–5.0) dimension ratings against a target 2026 employer
 * hiring bar, enforcing non-compensatory Bar-Raiser floors, NHS 0–3 conversion,
 * and teleprompter conversational-fracture advisories.
 */
export function evaluateCareerHireReadiness(params: {
  employerBar: CareerEmployerBarId;
  dimensions: CareerBarsDimensionScores;
  prepMode?: 'standard' | 'cold_camera_30s';
  usedTeleprompterNotes?: boolean;
}): CareerHireReadinessVerdict {
  const profile = CAREER_EMPLOYER_BAR_PROFILES[params.employerBar];
  const prepMode = params.prepMode ?? 'standard';
  const usedTeleprompter = Boolean(params.usedTeleprompterNotes);

  let weightedSum = 0;
  let weightTotal = 0;
  const reasons: string[] = [];
  const upgradeActions: string[] = [];

  const dimensionVerdicts: CareerDimensionVerdict[] =
    CAREER_BARS_DIMENSION_KEYS.map((dim) => {
      const achieved = round2(clamp(params.dimensions[dim], 1, 5));
      const weight = profile.dimensionWeights[dim];
      weightedSum += achieved * weight;
      weightTotal += weight;

      const floorRequired = profile.mandatoryFloors[dim] ?? null;
      const floorBreached =
        floorRequired !== null && achieved < floorRequired;

      if (floorBreached) {
        reasons.push(
          `${CAREER_BARS_DIMENSION_LABELS[dim]} (${achieved.toFixed(1)}) breached ${profile.fullName}'s non-compensatory floor of ${floorRequired.toFixed(1)}.`
        );
        upgradeActions.push(
          `Raise ${CAREER_BARS_DIMENSION_LABELS[dim]} to >= ${floorRequired.toFixed(1)} before booking your live loop.`
        );
      }

      return {
        dimension: dim,
        label: CAREER_BARS_DIMENSION_LABELS[dim],
        achievedBars: achieved,
        floorRequired,
        floorBreached,
      };
    });

  const rawOverall = weightTotal > 0 ? weightedSum / weightTotal : 1;
  // Teleprompter note reading creates conversational-fracture risk on live panels
  const adjustedOverall = round2(
    clamp(usedTeleprompter ? rawOverall - 0.35 : rawOverall, 1, 5)
  );
  const nhsEquivalentOutOf3 = profile.usesNhsZeroToThreeScale
    ? mapBarsToNhsZeroToThree(adjustedOverall)
    : null;

  if (usedTeleprompter) {
    reasons.push(
      'Scripted/teleprompter reading detected — live interviewers penalize gaze drift and probe collapse when candidates read verbatim notes (-0.35 BARS).'
    );
    upgradeActions.push(
      'Switch to a 3-bullet mental scratchpad (Context -> Personal "I" Decision -> Metric) instead of full scripts.'
    );
  }

  if (
    prepMode === 'cold_camera_30s' &&
    params.dimensions.structure_concision < 3.6
  ) {
    reasons.push(
      'Under 30-second HireVue cold-camera prep, Structure & Concision below 3.6 risks burying the thesis past 15 seconds or hitting the 120-second hard cutoff.'
    );
  }

  const vetoTriggered = dimensionVerdicts.some((d) => d.floorBreached);
  const meetsBarTarget =
    profile.usesNhsZeroToThreeScale &&
    nhsEquivalentOutOf3 !== null &&
    typeof profile.nhsMinPassScore === 'number'
      ? nhsEquivalentOutOf3 >= profile.nhsMinPassScore
      : adjustedOverall >= profile.targetOverallBars;

  if (!meetsBarTarget) {
    reasons.push(
      profile.usesNhsZeroToThreeScale && nhsEquivalentOutOf3 !== null
        ? `Estimated NHS Person-Spec score (${nhsEquivalentOutOf3.toFixed(2)}/3.00) is below the ${profile.nhsMinPassScore?.toFixed(1)}/3.0 pass threshold.`
        : `Weighted BARS (${adjustedOverall.toFixed(2)}/5.00) is below ${profile.fullName}'s ${profile.targetOverallBars.toFixed(2)} hiring cutoff.`
    );
  }

  const passed = meetsBarTarget && !vetoTriggered;

  let verdict: CareerHireVerdict;
  let verdictLabel: string;
  if (passed && adjustedOverall >= 4.4) {
    verdict = 'strong_hire_bar_raiser';
    verdictLabel = 'Strong Hire (Bar-Raiser Signal)';
  } else if (passed) {
    verdict = 'hire';
    verdictLabel = 'Hire (Meets Employer Bar)';
  } else if (adjustedOverall >= 3.1 && !vetoTriggered) {
    verdict = 'borderline_lean_no';
    verdictLabel = 'Borderline / Lean No';
  } else if (adjustedOverall >= 3.3 && vetoTriggered) {
    verdict = 'borderline_lean_no';
    verdictLabel = 'Bar-Raiser Floor Veto (Lean No)';
  } else {
    verdict = 'no_hire';
    verdictLabel = 'No Hire (Foundation Rebuild Required)';
  }

  if (upgradeActions.length === 0) {
    upgradeActions.push(
      'Lock in 6 quantified personal stories and drill 3-layer skeptical follow-up probes to hold Strong Hire consistency under pressure.'
    );
  }

  const headline = passed
    ? `${verdictLabel} — Ready for ${profile.fullName}`
    : vetoTriggered
      ? `Non-Compensatory Floor Veto — Below ${profile.fullName} Bar`
      : `${verdictLabel} — Targeted Signal Repair Needed`;

  return {
    employerBarId: profile.id,
    employerBarName: profile.fullName,
    overallBars: adjustedOverall,
    targetOverallBars: profile.targetOverallBars,
    nhsEquivalentOutOf3,
    passed,
    verdict,
    verdictLabel,
    vetoTriggered,
    headline,
    reasons,
    upgradeActions,
    dimensionVerdicts,
  };
}

export function normalizeCareerCompletedStages(
  stages: readonly number[]
): number[] {
  const valid = new Set<number>();
  for (const s of stages) {
    if (Number.isInteger(s) && s >= 0 && s <= 4) {
      valid.add(s);
    }
  }
  return Array.from(valid).sort((a, b) => a - b);
}

export function computeCareerLessonCompletionPct(
  completedStages: readonly number[]
): number {
  const normalized = normalizeCareerCompletedStages(completedStages);
  return Math.round((normalized.length / 5) * 100);
}
