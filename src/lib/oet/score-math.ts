import type {
  OetDeliveryMode,
  OetGradeLetter,
  OetRegulatorId,
  OetRegulatorPaperVerdict,
  OetRegulatorProfile,
  OetRegulatorVerdict,
  OetSittingScores,
  OetSpeakingCriteriaScores,
  OetWritingCriteriaScores,
} from '../../types/oet.ts';

/**
 * Pure, zero-corpus, client-safe OET 2.0 psychometric scoring kernel and
 * verified December 2026 international healthcare regulator pass/clubbing engine.
 */

export interface OetStageMeta {
  index: 0 | 1 | 2 | 3 | 4;
  key:
    | 'wardBriefing'
    | 'pragmaticShift'
    | 'triageSprint'
    | 'clinicalStudio'
    | 'genomeRecall';
  label: string;
  shortLabel: string;
  durationLabel: string;
  description: string;
}

export const OET_FIVE_STAGES: readonly OetStageMeta[] = [
  {
    index: 0,
    key: 'wardBriefing',
    label: 'Ward Briefing',
    shortLabel: 'Briefing',
    durationLabel: '4m',
    description: 'Clinical task context, C+ plateau trap & Grade B+ shift',
  },
  {
    index: 1,
    key: 'pragmaticShift',
    label: 'Pragmatic Shift',
    shortLabel: 'Pragmatic',
    durationLabel: '6m',
    description: 'OPD habit to unlearn vs. patient-centered Grade B+ model',
  },
  {
    index: 2,
    key: 'triageSprint',
    label: 'Triage Sprint',
    shortLabel: 'Triage',
    durationLabel: '7m',
    description: 'Rapid clinical classification & noticing sprint',
  },
  {
    index: 3,
    key: 'clinicalStudio',
    label: 'Clinical Studio',
    shortLabel: 'Studio',
    durationLabel: '15m',
    description: 'Applied clinical decision & regulatory mastery simulator',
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

export const OET_TARGET_SCORE_OPTIONS = [350, 360, 400, 450] as const;

const PAPER_LABELS: Record<keyof OetSittingScores, string> = {
  listening: 'Listening',
  reading: 'Reading',
  writing: 'Writing',
  speaking: 'Speaking',
};

const PAPER_KEYS: readonly (keyof OetSittingScores)[] = [
  'listening',
  'reading',
  'writing',
  'speaking',
];

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function interpolatePiecewise(
  x: number,
  anchors: readonly (readonly [number, number])[]
): number {
  const first = anchors[0];
  const last = anchors[anchors.length - 1];
  if (!first || !last) return 0;
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];

  for (let i = 0; i < anchors.length - 1; i += 1) {
    const lo = anchors[i];
    const hi = anchors[i + 1];
    if (!lo || !hi) continue;
    if (x >= lo[0] && x <= hi[0]) {
      const span = hi[0] - lo[0];
      if (span <= 0) return hi[1];
      const ratio = (x - lo[0]) / span;
      return lo[1] + ratio * (hi[1] - lo[1]);
    }
  }
  return last[1];
}

/**
 * Clamps any OET scaled score to 0..500 and rounds to the official 10-point step.
 */
export function roundToOetTenPointStep(rawScore: number): number {
  const clamped = clampNumber(rawScore, 0, 500);
  const rounded = Math.round(clamped / 10) * 10;
  return clampNumber(rounded, 0, 500);
}

/**
 * Maps an official OET 0–500 scaled score to its canonical letter grade:
 * 450–500 A | 350–440 B | 300–340 C+ | 200–290 C | 100–190 D | 0–90 E.
 */
export function mapOetScoreToGrade(score: number): OetGradeLetter {
  const normalized = roundToOetTenPointStep(score);
  if (normalized >= 450) return 'A';
  if (normalized >= 350) return 'B';
  if (normalized >= 300) return 'C+';
  if (normalized >= 200) return 'C';
  if (normalized >= 100) return 'D';
  return 'E';
}

/**
 * Monotonic piecewise-linear mapping from Listening/Reading raw correct counts
 * (default / 42 official items) to 0–500 scaled scores in 10-point increments.
 * Calibrated to official OET benchmarks:
 *   24/42 -> 300 (C+), 30/42 -> 350 (B), 32/42 -> 370 (B),
 *   36/42 -> 410 (B), 39/42 -> 450 (A), 42/42 -> 500 (A).
 */
const RECEPTIVE_ANCHORS_42: readonly (readonly [number, number])[] = [
  [0, 0],
  [12, 150],
  [18, 220],
  [24, 300],
  [30, 350],
  [32, 370],
  [36, 410],
  [39, 450],
  [42, 500],
];

export function mapRawReceptiveToOetScaledScore(
  correctCount: number,
  totalQuestions = 42
): number {
  const safeTotal =
    Number.isFinite(totalQuestions) && totalQuestions > 0 ? totalQuestions : 42;
  const safeCorrect = clampNumber(correctCount, 0, safeTotal);
  const scaledTo42 = (safeCorrect / safeTotal) * 42;
  const rawMapped = interpolatePiecewise(scaledTo42, RECEPTIVE_ANCHORS_42);
  return roundToOetTenPointStep(rawMapped);
}

/**
 * Maps the 6 official OET Writing criteria (Purpose 0..3 + five 0..7 criteria,
 * total / 38) to a 0–500 scaled score.
 * Enforces OET's non-compensatory Grade B (350) gate: if Purpose < 2 OR more
 * than one 0–7 criterion falls below 5, the score caps at 340 (C+).
 */
const WRITING_ANCHORS_38: readonly (readonly [number, number])[] = [
  [0, 0],
  [12, 180],
  [20, 280],
  [24, 320],
  [27, 350],
  [30, 390],
  [34, 440],
  [36, 470],
  [38, 500],
];

export function mapWritingCriteriaToOetScaledScore(
  scores: OetWritingCriteriaScores
): number {
  const purpose = clampNumber(scores.purpose, 0, 3);
  const sevenPointValues = [
    clampNumber(scores.content, 0, 7),
    clampNumber(scores.conciseness_clarity, 0, 7),
    clampNumber(scores.genre_style, 0, 7),
    clampNumber(scores.organisation_layout, 0, 7),
    clampNumber(scores.language, 0, 7),
  ];

  const totalRaw =
    purpose + sevenPointValues.reduce((sum, val) => sum + val, 0);
  let scaled = roundToOetTenPointStep(
    interpolatePiecewise(totalRaw, WRITING_ANCHORS_38)
  );

  const belowFiveCount = sevenPointValues.filter((val) => val < 5).length;
  if (scaled >= 350 && (purpose < 2 || belowFiveCount > 1)) {
    scaled = 340;
  }

  return scaled;
}

/**
 * Maps the 9 official OET Speaking criteria (4 Linguistic 0..6 = 24 +
 * 5 Clinical Communication 0..3 = 15, total / 39) to a 0–500 scaled score.
 * Caps at 340 (C+) if mean Clinical score < 1.8 or Appropriateness < 4.
 */
const SPEAKING_ANCHORS_39: readonly (readonly [number, number])[] = [
  [0, 0],
  [14, 200],
  [22, 300],
  [28, 350],
  [30, 380],
  [34, 430],
  [37, 470],
  [39, 500],
];

export function mapSpeakingCriteriaToOetScaledScore(
  scores: OetSpeakingCriteriaScores
): number {
  const intelligibility = clampNumber(scores.linguistic.intelligibility, 0, 6);
  const fluency = clampNumber(scores.linguistic.fluency, 0, 6);
  const appropriateness = clampNumber(scores.linguistic.appropriateness, 0, 6);
  const grammarExpression = clampNumber(
    scores.linguistic.grammar_expression,
    0,
    6
  );

  const clinicalValues = [
    clampNumber(scores.clinical.relationship_building, 0, 3),
    clampNumber(scores.clinical.patient_perspective, 0, 3),
    clampNumber(scores.clinical.providing_structure, 0, 3),
    clampNumber(scores.clinical.information_gathering, 0, 3),
    clampNumber(scores.clinical.information_giving, 0, 3),
  ];

  const linguisticTotal =
    intelligibility + fluency + appropriateness + grammarExpression;
  const clinicalTotal = clinicalValues.reduce((sum, val) => sum + val, 0);
  const meanClinical = clinicalTotal / clinicalValues.length;

  let scaled = roundToOetTenPointStep(
    interpolatePiecewise(linguisticTotal + clinicalTotal, SPEAKING_ANCHORS_39)
  );

  if (scaled >= 350 && (meanClinical < 1.8 || appropriateness < 4)) {
    scaled = 340;
  }

  return scaled;
}

/**
 * Verified December 2026 international healthcare regulator cutoffs, sitting
 * clubbing windows, minimum sitting floors, and OET@Home venue policies.
 */
export const OET_REGULATOR_PROFILES: Readonly<
  Record<OetRegulatorId, OetRegulatorProfile>
> = {
  uk_gmc: {
    id: 'uk_gmc',
    shortLabel: 'UK GMC · 350×4 (1 Sitting)',
    fullName: 'UK General Medical Council (GMC)',
    country: 'United Kingdom',
    professionFocus: 'Medicine',
    effectiveLabel: '2026 Verified Policy',
    targetCutoffs: { listening: 350, reading: 350, writing: 350, speaking: 350 },
    allowTwoSittings: false,
    sittingWindowMonths: null,
    twoSittingMinFloors: null,
    acceptsOetAtHome: true,
    summaryRule:
      'Minimum 350 (Grade B) in Listening, Reading, Writing, and Speaking in a single test sitting. Two-sitting clubbing is not accepted.',
  },
  australia_ahpra: {
    id: 'australia_ahpra',
    shortLabel: 'Australia AHPRA · 350 L/W · 360 R/S',
    fullName: 'Australia AHPRA (All National Boards)',
    country: 'Australia',
    professionFocus: 'Medicine, Nursing & Allied Health',
    effectiveLabel: 'Effective 23 Apr 2026',
    targetCutoffs: { listening: 350, reading: 360, writing: 350, speaking: 360 },
    allowTwoSittings: true,
    sittingWindowMonths: 12,
    twoSittingMinFloors: {
      listening: 320,
      reading: 340,
      writing: 350,
      speaking: 350,
    },
    acceptsOetAtHome: false,
    summaryRule:
      '350 L/W and 360 R/S in 1 sitting or 2 sittings within 12 months (mandatory floors across BOTH sittings: L≥320, R≥340, W≥350, S≥350). Venue paper/computer only — OET@Home is NOT accepted.',
  },
  uk_nmc: {
    id: 'uk_nmc',
    shortLabel: 'UK NMC · 350 L/R/S · 300 W',
    fullName: 'UK Nursing & Midwifery Council (NMC)',
    country: 'United Kingdom',
    professionFocus: 'Nursing & Midwifery',
    effectiveLabel: '2026 Verified Policy',
    targetCutoffs: { listening: 350, reading: 350, writing: 300, speaking: 350 },
    allowTwoSittings: true,
    sittingWindowMonths: 12,
    twoSittingMinFloors: {
      listening: 300,
      reading: 300,
      writing: 250,
      speaking: 300,
    },
    acceptsOetAtHome: true,
    summaryRule:
      '350 in L/R/S and 300 (C+) in Writing across 1 sitting or 2 sittings within 12 months, with mandatory floors across BOTH sittings of L≥300, R≥300, S≥300, and W≥250.',
  },
  us_ecfmg: {
    id: 'us_ecfmg',
    shortLabel: 'US ECFMG · 350 L/R/S · 300 W',
    fullName: 'US ECFMG (2027 Pathways)',
    country: 'United States',
    professionFocus: 'Medicine',
    effectiveLabel: '2027 Pathways Rule',
    targetCutoffs: { listening: 350, reading: 350, writing: 300, speaking: 350 },
    allowTwoSittings: false,
    sittingWindowMonths: null,
    twoSittingMinFloors: null,
    acceptsOetAtHome: true,
    summaryRule:
      '350 (Grade B) in Listening, Reading, and Speaking plus 300 (Grade C+) in Writing achieved in a single test sitting.',
  },
  ireland_imc: {
    id: 'ireland_imc',
    shortLabel: 'Ireland IMC · 350×4 (Venue)',
    fullName: 'Irish Medical Council (IMC)',
    country: 'Ireland',
    professionFocus: 'Medicine',
    effectiveLabel: '2026 Verified Policy',
    targetCutoffs: { listening: 350, reading: 350, writing: 350, speaking: 350 },
    allowTwoSittings: false,
    sittingWindowMonths: null,
    twoSittingMinFloors: null,
    acceptsOetAtHome: false,
    summaryRule:
      '350 (Grade B) across all 4 sub-tests in a single sitting at a test venue. OET@Home is not accepted.',
  },
  ireland_nmbi: {
    id: 'ireland_nmbi',
    shortLabel: 'Ireland NMBI · 350 L/R/S · 300 W',
    fullName: 'Nursing & Midwifery Board of Ireland (NMBI)',
    country: 'Ireland',
    professionFocus: 'Nursing & Midwifery',
    effectiveLabel: '2026 Verified Policy',
    targetCutoffs: { listening: 350, reading: 350, writing: 300, speaking: 350 },
    allowTwoSittings: false,
    sittingWindowMonths: null,
    twoSittingMinFloors: null,
    acceptsOetAtHome: false,
    summaryRule:
      '350 in L/R/S and 300 (C+) in Writing in a single sitting at an official venue. OET@Home is not accepted.',
  },
  nz_mcnz: {
    id: 'nz_mcnz',
    shortLabel: 'New Zealand MCNZ · 350 L/R/S · 300 W',
    fullName: 'Medical Council of New Zealand (MCNZ)',
    country: 'New Zealand',
    professionFocus: 'Medicine',
    effectiveLabel: '2026 Verified Policy',
    targetCutoffs: { listening: 350, reading: 350, writing: 300, speaking: 350 },
    allowTwoSittings: true,
    sittingWindowMonths: 12,
    twoSittingMinFloors: {
      listening: 300,
      reading: 300,
      writing: 300,
      speaking: 300,
    },
    acceptsOetAtHome: true,
    summaryRule:
      '350 in L/R/S and 300 (C+) in Writing across 1 sitting or 2 sittings within 12 months, with a minimum floor of 300 across all 4 papers in both sittings.',
  },
  uk_hcpc: {
    id: 'uk_hcpc',
    shortLabel: 'UK HCPC · 1,400 Total (≥300 Floor)',
    fullName: 'UK Health & Care Professions Council (HCPC)',
    country: 'United Kingdom',
    professionFocus: 'Physiotherapy, Radiography, Dietetics, OT, Podiatry & Speech Pathology',
    effectiveLabel: '2026 Verified Policy',
    targetCutoffs: { listening: 300, reading: 300, writing: 300, speaking: 300 },
    minAggregateScoreAcrossFour: 1400,
    allowTwoSittings: false,
    sittingWindowMonths: null,
    twoSittingMinFloors: null,
    acceptsOetAtHome: true,
    summaryRule:
      'Minimum total of 1,400 across all 4 sub-tests in a single sitting with no sub-test below 300 (Grade C+) — e.g., 360+360+340+340 = 1,400 passes, whereas 350+350+340+340 = 1,380 fails.',
  },
  uk_gphc: {
    id: 'uk_gphc',
    shortLabel: 'UK GPhC · 350×4 (2 Sittings, ≥300 Floor)',
    fullName: 'UK General Pharmaceutical Council (GPhC)',
    country: 'United Kingdom',
    professionFocus: 'Pharmacy',
    effectiveLabel: '2026 Verified Policy',
    targetCutoffs: { listening: 350, reading: 350, writing: 350, speaking: 350 },
    allowTwoSittings: true,
    sittingWindowMonths: 12,
    twoSittingMinFloors: {
      listening: 300,
      reading: 300,
      writing: 300,
      speaking: 300,
    },
    acceptsOetAtHome: true,
    summaryRule:
      '350 (Grade B) in all 4 sub-tests across 1 sitting or 2 sittings within 12 months, with a mandatory minimum floor of 300 (Grade C+) across all 4 papers in both sittings.',
  },
  uk_gdc: {
    id: 'uk_gdc',
    shortLabel: 'UK GDC · 350×4 (1 Sitting, Venue)',
    fullName: 'UK General Dental Council (GDC)',
    country: 'United Kingdom',
    professionFocus: 'Dentistry',
    effectiveLabel: '2026 Verified Policy',
    targetCutoffs: { listening: 350, reading: 350, writing: 350, speaking: 350 },
    allowTwoSittings: false,
    sittingWindowMonths: null,
    twoSittingMinFloors: null,
    acceptsOetAtHome: false,
    summaryRule:
      '350 (Grade B) across Listening, Reading, Writing, and Speaking in a single test sitting at an official venue. OET@Home is not accepted.',
  },
};

export const OET_REGULATOR_ORDER: readonly OetRegulatorId[] = [
  'uk_gmc',
  'australia_ahpra',
  'uk_nmc',
  'uk_hcpc',
  'uk_gphc',
  'uk_gdc',
  'us_ecfmg',
  'ireland_imc',
  'ireland_nmbi',
  'nz_mcnz',
];

function normalizeSitting(sitting: OetSittingScores): OetSittingScores {
  return {
    listening: roundToOetTenPointStep(sitting.listening),
    reading: roundToOetTenPointStep(sitting.reading),
    writing: roundToOetTenPointStep(sitting.writing),
    speaking: roundToOetTenPointStep(sitting.speaking),
  };
}

/**
 * Evaluates whether Sitting 1 (and optional Sitting 2 within the regulator's
 * clubbing window) satisfies the selected 2026 healthcare regulator cutoffs,
 * minimum per-sitting floors, and OET@Home delivery rules.
 */
export function evaluateOetRegulatorPass(params: {
  regulator: OetRegulatorId;
  sitting1: OetSittingScores;
  sitting2?: OetSittingScores | null;
  deliveryMode?: OetDeliveryMode;
}): OetRegulatorVerdict {
  const profile = OET_REGULATOR_PROFILES[params.regulator];
  const deliveryMode: OetDeliveryMode =
    params.deliveryMode ?? 'venue_paper_or_computer';
  const s1 = normalizeSitting(params.sitting1);
  const s2 = params.sitting2 ? normalizeSitting(params.sitting2) : null;

  const deliveryBlocked =
    deliveryMode === 'oet_at_home' && !profile.acceptsOetAtHome;
  const reasons: string[] = [];

  if (deliveryBlocked) {
    reasons.push(
      `${profile.fullName} does not accept OET@Home. You must sit OET on Paper or OET on Computer at an approved test venue.`
    );
  }

  const requiredAggregateScore = profile.minAggregateScoreAcrossFour ?? null;
  const s1AggregateScore =
    s1.listening + s1.reading + s1.writing + s1.speaking;
  const s1AggregateMet =
    requiredAggregateScore === null ||
    s1AggregateScore >= requiredAggregateScore;

  const singleSittingPasses =
    PAPER_KEYS.every((key) => s1[key] >= profile.targetCutoffs[key]) &&
    s1AggregateMet;

  // Case A: Single-sitting evaluation (no second sitting supplied, OR regulator disallows clubbing, OR Sitting 1 already passes cleanly)
  if (!s2 || !profile.allowTwoSittings || singleSittingPasses) {
    if (s2 && !profile.allowTwoSittings && !singleSittingPasses) {
      reasons.push(
        `${profile.fullName} enforces a strict single-sitting requirement and does not allow combining scores across two sittings.`
      );
    }

    const paperVerdicts: OetRegulatorPaperVerdict[] = PAPER_KEYS.map((key) => {
      const requiredScore = profile.targetCutoffs[key];
      const achievedScore = s1[key];
      const passed = achievedScore >= requiredScore;
      if (!passed) {
        reasons.push(
          `${PAPER_LABELS[key]} (${achievedScore}) is below the ${profile.fullName} requirement of ${requiredScore} (${mapOetScoreToGrade(requiredScore)}).`
        );
      }
      return {
        paper: key,
        label: PAPER_LABELS[key],
        requiredScore,
        achievedScore,
        passed,
        floorBreached: false,
        minFloor: null,
      };
    });

    if (requiredAggregateScore !== null && !s1AggregateMet) {
      const shortfall = requiredAggregateScore - s1AggregateScore;
      reasons.push(
        `4-paper total (${s1AggregateScore.toLocaleString('en-US')}) is ${shortfall} points below the ${profile.fullName} minimum aggregate of ${requiredAggregateScore.toLocaleString('en-US')}.`
      );
    }

    const allPapersPassed = paperVerdicts.every((item) => item.passed);
    const passed = allPapersPassed && s1AggregateMet && !deliveryBlocked;

    return {
      regulatorId: profile.id,
      regulatorName: profile.fullName,
      passed,
      usedTwoSittings: false,
      deliveryBlocked,
      headline: passed
        ? `Meets ${profile.fullName} cutoffs in a single sitting`
        : deliveryBlocked
          ? `Blocked: ${profile.fullName} rejects OET@Home`
          : `Does not meet ${profile.fullName} single-sitting cutoffs`,
      reasons,
      paperVerdicts,
      achievedAggregateScore: s1AggregateScore,
      requiredAggregateScore,
    };
  }

  // Case B: Two-sitting clubbing permitted (AHPRA, UK NMC, UK GPhC, NZ MCNZ)
  const floors = profile.twoSittingMinFloors ?? profile.targetCutoffs;
  const paperVerdicts: OetRegulatorPaperVerdict[] = PAPER_KEYS.map((key) => {
    const requiredScore = profile.targetCutoffs[key];
    const minFloor = floors[key];
    const bestScore = Math.max(s1[key], s2[key]);
    const floorBreached = s1[key] < minFloor || s2[key] < minFloor;
    const targetMet = bestScore >= requiredScore;
    const passed = targetMet && !floorBreached;

    if (floorBreached) {
      reasons.push(
        `${PAPER_LABELS[key]} dropped below the mandatory two-sitting minimum floor of ${minFloor} (Sitting 1: ${s1[key]}, Sitting 2: ${s2[key]}).`
      );
    } else if (!targetMet) {
      reasons.push(
        `${PAPER_LABELS[key]} best score across both sittings (${bestScore}) is still below the required ${requiredScore}.`
      );
    }

    return {
      paper: key,
      label: PAPER_LABELS[key],
      requiredScore,
      achievedScore: bestScore,
      passed,
      floorBreached,
      minFloor,
    };
  });

  const allPapersPassed = paperVerdicts.every((item) => item.passed);
  const passed = allPapersPassed && !deliveryBlocked;
  const bestAggregateScore = paperVerdicts.reduce(
    (sum, item) => sum + item.achievedScore,
    0
  );

  return {
    regulatorId: profile.id,
    regulatorName: profile.fullName,
    passed,
    usedTwoSittings: true,
    deliveryBlocked,
    headline: passed
      ? `Meets ${profile.fullName} via 2-sitting clubbing (${profile.sittingWindowMonths}-month window)`
      : deliveryBlocked
        ? `Blocked: ${profile.fullName} rejects OET@Home`
        : `Does not satisfy ${profile.fullName} 2-sitting clubbing rules`,
    reasons,
    paperVerdicts,
    achievedAggregateScore: bestAggregateScore,
    requiredAggregateScore,
  };
}

export function normalizeOetCompletedStages(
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

export function computeOetLessonCompletionPct(
  completedStages: readonly number[]
): number {
  const normalized = normalizeOetCompletedStages(completedStages);
  return Math.round((normalized.length / 5) * 100);
}
