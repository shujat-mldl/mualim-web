import type {
  CareerErrorGenomeId,
  CareerLoopFormId,
  CareerLoopStaminaTelemetry,
  CareerRecallIntervalDays,
  CareerRecallQueueItem,
  CareerRecallVaultMetrics,
} from '../../types/career.ts';

/**
 * Pure, zero-corpus, client-safe Spaced Career Error-Genome Scheduler (C8-M1)
 * + Full-Loop Early-vs-Late Cognitive Stamina Telemetry helper.
 * Implements the expanding 1d -> 3d -> 7d -> 14d retention ladder with
 * immediate 1d reset on miss and deterministic FNV-1a answer permutation.
 */

export const CAREER_SPACED_INTERVALS_DAYS = [1, 3, 7, 14] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export const CAREER_CANONICAL_ERROR_GENOME_IDS: readonly CareerErrorGenomeId[] =
  [
    'eg_car_01_collective_we_masking',
    'eg_car_02_result_metric_amputation',
    'eg_car_03_chronological_backstory_bloat',
    'eg_car_04_hypothetical_generalization_drift',
    'eg_car_05_rehearsed_script_probe_collapse',
    'eg_car_06_honorific_apology_overdeference',
    'eg_car_07_indirect_pushback_offer_folding',
    'eg_car_08_passive_accountability_evasion',
    'eg_car_09_unchunked_monotone_monologue',
    'eg_car_10_burst_freeze_rate_dysfluency',
    'eg_car_11_cold_camera_lead_burying',
    'eg_car_12_non_bluf_standup_escalation',
  ] as const;

const CANONICAL_SET = new Set<string>(CAREER_CANONICAL_ERROR_GENOME_IDS);

const CODE_TO_GENOME_ID: Readonly<Record<string, CareerErrorGenomeId>> = {
  'eg-car-01': 'eg_car_01_collective_we_masking',
  'eg-car-02': 'eg_car_02_result_metric_amputation',
  'eg-car-03': 'eg_car_03_chronological_backstory_bloat',
  'eg-car-04': 'eg_car_04_hypothetical_generalization_drift',
  'eg-car-05': 'eg_car_05_rehearsed_script_probe_collapse',
  'eg-car-06': 'eg_car_06_honorific_apology_overdeference',
  'eg-car-07': 'eg_car_07_indirect_pushback_offer_folding',
  'eg-car-08': 'eg_car_08_passive_accountability_evasion',
  'eg-car-09': 'eg_car_09_unchunked_monotone_monologue',
  'eg-car-10': 'eg_car_10_burst_freeze_rate_dysfluency',
  'eg-car-11': 'eg_car_11_cold_camera_lead_burying',
  'eg-car-12': 'eg_car_12_non_bluf_standup_escalation',
};

export function normalizeCareerErrorGenomeId(
  rawTag: string
): CareerErrorGenomeId {
  const cleaned = rawTag.trim().toLowerCase();
  if (CANONICAL_SET.has(cleaned)) {
    return cleaned as CareerErrorGenomeId;
  }

  const hyphenated = cleaned.replace(/_/g, '-');
  const codeMatch = hyphenated.match(/eg-car-(0[1-9]|1[0-2])/);
  if (codeMatch) {
    const mapped = CODE_TO_GENOME_ID[codeMatch[0]];
    if (mapped) return mapped;
  }

  if (cleaned.includes('collective') || cleaned.includes('masking')) {
    return 'eg_car_01_collective_we_masking';
  }
  if (cleaned.includes('metric') || cleaned.includes('amputation')) {
    return 'eg_car_02_result_metric_amputation';
  }
  if (cleaned.includes('backstory') || cleaned.includes('chronological')) {
    return 'eg_car_03_chronological_backstory_bloat';
  }
  if (cleaned.includes('hypothetical') || cleaned.includes('drift')) {
    return 'eg_car_04_hypothetical_generalization_drift';
  }
  if (cleaned.includes('probe') || cleaned.includes('script')) {
    return 'eg_car_05_rehearsed_script_probe_collapse';
  }
  if (cleaned.includes('honorific') || cleaned.includes('deference')) {
    return 'eg_car_06_honorific_apology_overdeference';
  }
  if (cleaned.includes('folding') || cleaned.includes('pushback')) {
    return 'eg_car_07_indirect_pushback_offer_folding';
  }
  if (cleaned.includes('passive') || cleaned.includes('evasion')) {
    return 'eg_car_08_passive_accountability_evasion';
  }
  if (cleaned.includes('monologue') || cleaned.includes('unchunked')) {
    return 'eg_car_09_unchunked_monotone_monologue';
  }
  if (cleaned.includes('dysfluency') || cleaned.includes('burst')) {
    return 'eg_car_10_burst_freeze_rate_dysfluency';
  }
  if (cleaned.includes('cold_camera') || cleaned.includes('burying')) {
    return 'eg_car_11_cold_camera_lead_burying';
  }
  if (cleaned.includes('bluf') || cleaned.includes('standup')) {
    return 'eg_car_12_non_bluf_standup_escalation';
  }

  return 'eg_car_01_collective_we_masking';
}

export interface NextCareerRecallState {
  nextIntervalIndex: 0 | 1 | 2 | 3;
  nextIntervalDays: CareerRecallIntervalDays;
  nextDueAt: string;
  mastered: boolean;
}

export function computeNextCareerRecallState(params: {
  currentIntervalIndex: number;
  wasCorrect: boolean;
  nowMs?: number;
}): NextCareerRecallState {
  const nowMs =
    typeof params.nowMs === 'number' && Number.isFinite(params.nowMs)
      ? params.nowMs
      : Date.now();

  if (!params.wasCorrect) {
    return {
      nextIntervalIndex: 0,
      nextIntervalDays: 1,
      nextDueAt: new Date(nowMs + 1 * DAY_MS).toISOString(),
      mastered: false,
    };
  }

  const safeCurrent = Number.isFinite(params.currentIntervalIndex)
    ? Math.max(0, Math.floor(params.currentIntervalIndex))
    : 0;

  if (safeCurrent >= 3) {
    return {
      nextIntervalIndex: 3,
      nextIntervalDays: 14,
      nextDueAt: new Date(nowMs + 14 * DAY_MS).toISOString(),
      mastered: true,
    };
  }

  const nextIndex = (safeCurrent + 1) as 0 | 1 | 2 | 3;
  const nextDays = CAREER_SPACED_INTERVALS_DAYS[nextIndex];
  return {
    nextIntervalIndex: nextIndex,
    nextIntervalDays: nextDays,
    nextDueAt: new Date(nowMs + nextDays * DAY_MS).toISOString(),
    mastered: false,
  };
}

function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function permuteCareerRecallOptions(
  options: readonly [string, string, string, string],
  seedKey: string
): [string, string, string, string] {
  const copy: [string, string, string, string] = [
    options[0],
    options[1],
    options[2],
    options[3],
  ];
  let state = fnv1a32(seedKey || 'career-recall-seed');
  if (state === 0) state = 0x9e3779b9;

  for (let i = copy.length - 1; i > 0; i -= 1) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const j = (state >>> 0) % (i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }

  return copy;
}

export function summarizeCareerRecallVaultMetrics(
  items: readonly CareerRecallQueueItem[]
): CareerRecallVaultMetrics {
  const byFamilyCount: Record<CareerErrorGenomeId, number> = {
    eg_car_01_collective_we_masking: 0,
    eg_car_02_result_metric_amputation: 0,
    eg_car_03_chronological_backstory_bloat: 0,
    eg_car_04_hypothetical_generalization_drift: 0,
    eg_car_05_rehearsed_script_probe_collapse: 0,
    eg_car_06_honorific_apology_overdeference: 0,
    eg_car_07_indirect_pushback_offer_folding: 0,
    eg_car_08_passive_accountability_evasion: 0,
    eg_car_09_unchunked_monotone_monologue: 0,
    eg_car_10_burst_freeze_rate_dysfluency: 0,
    eg_car_11_cold_camera_lead_burying: 0,
    eg_car_12_non_bluf_standup_escalation: 0,
  };

  const activeByFamily: Record<CareerErrorGenomeId, number> = {
    ...byFamilyCount,
  };

  let dueNowCount = 0;
  let activeLearningCount = 0;
  let masteredCount = 0;

  for (const item of items) {
    const fam = normalizeCareerErrorGenomeId(item.errorGenomeTag);
    byFamilyCount[fam] += 1;
    if (item.mastered) {
      masteredCount += 1;
    } else {
      activeLearningCount += 1;
      activeByFamily[fam] += 1;
      if (item.isDueNow) {
        dueNowCount += 1;
      }
    }
  }

  let topWeakFamilyId: CareerErrorGenomeId | null = null;
  let bestActive = 0;
  for (const fam of CAREER_CANONICAL_ERROR_GENOME_IDS) {
    if (activeByFamily[fam] > bestActive) {
      bestActive = activeByFamily[fam];
      topWeakFamilyId = fam;
    }
  }
  if (!topWeakFamilyId && items.length > 0) {
    let bestTotal = 0;
    for (const fam of CAREER_CANONICAL_ERROR_GENOME_IDS) {
      if (byFamilyCount[fam] > bestTotal) {
        bestTotal = byFamilyCount[fam];
        topWeakFamilyId = fam;
      }
    }
  }

  return {
    totalQueued: items.length,
    dueNowCount,
    activeLearningCount,
    masteredCount,
    byFamilyCount,
    topWeakFamilyId,
  };
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * Computes Early-Loop (Rounds 1–2) vs. Late-Loop (Rounds 3–4) Cognitive Stamina
 * Telemetry on full 45-minute hiring loops (c8-m2 Form A & c8-m3 Form B).
 * Flags late-loop fatigue when late mean BARS drops >= 0.55 below early mean BARS.
 */
export function computeCareerLoopStaminaTelemetry(params: {
  loopForm: CareerLoopFormId;
  earlyRoundBars: readonly number[];
  lateRoundBars: readonly number[];
}): CareerLoopStaminaTelemetry {
  const earlyMean =
    params.earlyRoundBars.length > 0
      ? round2(
          params.earlyRoundBars.reduce((sum, n) => sum + n, 0) /
            params.earlyRoundBars.length
        )
      : 0;
  const lateMean =
    params.lateRoundBars.length > 0
      ? round2(
          params.lateRoundBars.reduce((sum, n) => sum + n, 0) /
            params.lateRoundBars.length
        )
      : earlyMean;

  const dropOffBars = round2(earlyMean - lateMean);
  const fatigueDropDetected = dropOffBars >= 0.55;

  const staminaVerdictHeadline = fatigueDropDetected
    ? `Late-Loop Stamina Drop Detected (-${dropOffBars.toFixed(2)} BARS in Rounds 3–4)`
    : dropOffBars <= -0.15
      ? `Strong Closing Surge (+${Math.abs(dropOffBars).toFixed(2)} BARS in Rounds 3–4)`
      : 'Steady Full-Loop Executive Stamina Across All 4 Rounds';

  const coachingRecommendation = fatigueDropDetected
    ? 'Your opening pitch and behavioral rounds started strong, but precision slipped under Round 3 trade-off scoping and Round 4 pushback. Take a deliberate 3-second breath before Rounds 3–4 and rehearse Form B back-to-back.'
    : 'You sustained crisp ownership, trade-off rigor, and peer composure across the full 45-minute hiring loop. Switch between Form A and Form B to stay sharp on unseen cases.';

  return {
    loopForm: params.loopForm,
    earlyRoundsMeanBars: earlyMean,
    lateRoundsMeanBars: lateMean,
    dropOffBars,
    fatigueDropDetected,
    staminaVerdictHeadline,
    coachingRecommendation,
  };
}
