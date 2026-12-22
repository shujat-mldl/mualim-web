import type {
  OetErrorGenomeId,
  OetRecallIntervalDays,
  OetRecallQueueItem,
  OetRecallVaultMetrics,
} from '../../types/oet.ts';

/**
 * Pure, zero-corpus, client-safe Spaced Clinical Error-Genome Scheduler (O8-M1).
 * Implements the expanding 1d -> 3d -> 7d -> 14d clinical retention ladder with
 * immediate 1d reset on miss and deterministic FNV-1a answer permutation.
 */

export const OET_SPACED_INTERVALS_DAYS = [1, 3, 7, 14] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export const OET_CANONICAL_ERROR_GENOME_IDS: readonly OetErrorGenomeId[] = [
  'eg_oet_01_jargon_leakage',
  'eg_oet_02_chronological_case_dump',
  'eg_oet_03_buried_letter_purpose',
  'eg_oet_04_direct_imperative_advice',
  'eg_oet_05_compound_leading_questions',
  'eg_oet_06_robotic_empathy_template',
  'eg_oet_07_info_dump_no_chunk_check',
  'eg_oet_08_tense_shift_timeline',
  'eg_oet_09_drug_dosage_si_orthography',
  'eg_oet_10_part_a_overreading_pace',
  'eg_oet_11_listening_distractor_latch',
  'eg_oet_12_stance_reference_trap',
] as const;

const CANONICAL_SET = new Set<string>(OET_CANONICAL_ERROR_GENOME_IDS);

const CODE_TO_GENOME_ID: Readonly<Record<string, OetErrorGenomeId>> = {
  'eg-oet-01': 'eg_oet_01_jargon_leakage',
  'eg-oet-02': 'eg_oet_02_chronological_case_dump',
  'eg-oet-03': 'eg_oet_03_buried_letter_purpose',
  'eg-oet-04': 'eg_oet_04_direct_imperative_advice',
  'eg-oet-05': 'eg_oet_05_compound_leading_questions',
  'eg-oet-06': 'eg_oet_06_robotic_empathy_template',
  'eg-oet-07': 'eg_oet_07_info_dump_no_chunk_check',
  'eg-oet-08': 'eg_oet_08_tense_shift_timeline',
  'eg-oet-09': 'eg_oet_09_drug_dosage_si_orthography',
  'eg-oet-10': 'eg_oet_10_part_a_overreading_pace',
  'eg-oet-11': 'eg_oet_11_listening_distractor_latch',
  'eg-oet-12': 'eg_oet_12_stance_reference_trap',
};

/**
 * Safely normalizes any stored `error_genome_tag` string (canonical ID,
 * EG-OET-XX code, or keyword fragment) into one of the 12 canonical
 * OetErrorGenomeId values.
 */
export function normalizeOetErrorGenomeId(rawTag: string): OetErrorGenomeId {
  const cleaned = rawTag.trim().toLowerCase();
  if (CANONICAL_SET.has(cleaned)) {
    return cleaned as OetErrorGenomeId;
  }

  const hyphenated = cleaned.replace(/_/g, '-');
  const codeMatch = hyphenated.match(/eg-oet-(0[1-9]|1[0-2])/);
  if (codeMatch) {
    const mapped = CODE_TO_GENOME_ID[codeMatch[0]];
    if (mapped) return mapped;
  }

  if (cleaned.includes('jargon')) return 'eg_oet_01_jargon_leakage';
  if (cleaned.includes('chronological') || cleaned.includes('dump')) {
    return 'eg_oet_02_chronological_case_dump';
  }
  if (cleaned.includes('purpose')) return 'eg_oet_03_buried_letter_purpose';
  if (cleaned.includes('imperative')) return 'eg_oet_04_direct_imperative_advice';
  if (cleaned.includes('compound') || cleaned.includes('leading')) {
    return 'eg_oet_05_compound_leading_questions';
  }
  if (cleaned.includes('empathy') || cleaned.includes('robotic')) {
    return 'eg_oet_06_robotic_empathy_template';
  }
  if (cleaned.includes('chunk') || cleaned.includes('info')) {
    return 'eg_oet_07_info_dump_no_chunk_check';
  }
  if (cleaned.includes('tense') || cleaned.includes('timeline')) {
    return 'eg_oet_08_tense_shift_timeline';
  }
  if (
    cleaned.includes('dosage') ||
    cleaned.includes('drug') ||
    cleaned.includes('orthography') ||
    cleaned.includes('si')
  ) {
    return 'eg_oet_09_drug_dosage_si_orthography';
  }
  if (cleaned.includes('part_a') || cleaned.includes('pace') || cleaned.includes('overreading')) {
    return 'eg_oet_10_part_a_overreading_pace';
  }
  if (cleaned.includes('listening') || cleaned.includes('distractor') || cleaned.includes('latch')) {
    return 'eg_oet_11_listening_distractor_latch';
  }
  if (cleaned.includes('stance') || cleaned.includes('reference')) {
    return 'eg_oet_12_stance_reference_trap';
  }

  return 'eg_oet_01_jargon_leakage';
}

export interface NextOetRecallState {
  nextIntervalIndex: 0 | 1 | 2 | 3;
  nextIntervalDays: OetRecallIntervalDays;
  nextDueAt: string;
  mastered: boolean;
}

/**
 * Computes the next spaced-repetition interval on the 1d -> 3d -> 7d -> 14d
 * retention ladder:
 * - Correct at index 0 -> index 1 (3d)
 * - Correct at index 1 -> index 2 (7d)
 * - Correct at index 2 -> index 3 (14d)
 * - Correct at index 3 -> mastered: true (remains 14d)
 * - Incorrect at any step -> immediate reset to index 0 (1d), mastered: false
 */
export function computeNextOetRecallState(params: {
  currentIntervalIndex: number;
  wasCorrect: boolean;
  nowMs?: number;
}): NextOetRecallState {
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
  const nextDays = OET_SPACED_INTERVALS_DAYS[nextIndex];
  return {
    nextIntervalIndex: nextIndex,
    nextIntervalDays: nextDays,
    nextDueAt: new Date(nowMs + nextDays * DAY_MS).toISOString(),
    mastered: false,
  };
}

/**
 * Deterministic 32-bit FNV-1a hash helper.
 */
function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Deterministically permutes a 4-option recall answer set using FNV-1a hashing
 * so repeat reviews prevent positional button memorization while remaining
 * 100% reproducible in tests and SSR hydration.
 */
export function permuteOetRecallOptions(
  options: readonly [string, string, string, string],
  seedKey: string
): [string, string, string, string] {
  const copy: [string, string, string, string] = [
    options[0],
    options[1],
    options[2],
    options[3],
  ];
  let state = fnv1a32(seedKey || 'oet-recall-seed');
  if (state === 0) state = 0x9e3779b9;

  for (let i = copy.length - 1; i > 0; i -= 1) {
    // xorshift32 derived from FNV-1a seed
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

/**
 * Computes clinical retention KPIs and per-family frequency counts across
 * all 12 canonical South Asian Clinical Error-Genome families.
 */
export function summarizeOetRecallVaultMetrics(
  items: readonly OetRecallQueueItem[]
): OetRecallVaultMetrics {
  const byFamilyCount: Record<OetErrorGenomeId, number> = {
    eg_oet_01_jargon_leakage: 0,
    eg_oet_02_chronological_case_dump: 0,
    eg_oet_03_buried_letter_purpose: 0,
    eg_oet_04_direct_imperative_advice: 0,
    eg_oet_05_compound_leading_questions: 0,
    eg_oet_06_robotic_empathy_template: 0,
    eg_oet_07_info_dump_no_chunk_check: 0,
    eg_oet_08_tense_shift_timeline: 0,
    eg_oet_09_drug_dosage_si_orthography: 0,
    eg_oet_10_part_a_overreading_pace: 0,
    eg_oet_11_listening_distractor_latch: 0,
    eg_oet_12_stance_reference_trap: 0,
  };

  const activeByFamily: Record<OetErrorGenomeId, number> = { ...byFamilyCount };

  let dueNowCount = 0;
  let activeLearningCount = 0;
  let masteredCount = 0;

  for (const item of items) {
    const fam = normalizeOetErrorGenomeId(item.errorGenomeTag);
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

  let topWeakFamilyId: OetErrorGenomeId | null = null;
  let bestActive = 0;
  for (const fam of OET_CANONICAL_ERROR_GENOME_IDS) {
    if (activeByFamily[fam] > bestActive) {
      bestActive = activeByFamily[fam];
      topWeakFamilyId = fam;
    }
  }
  if (!topWeakFamilyId && items.length > 0) {
    let bestTotal = 0;
    for (const fam of OET_CANONICAL_ERROR_GENOME_IDS) {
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
