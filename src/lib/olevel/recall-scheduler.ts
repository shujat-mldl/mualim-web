import type {
  OlevelCognitiveStaminaTelemetry,
  OlevelErrorGenomeId,
  OlevelRecallIntervalDays,
  OlevelRecallQueueItem,
  OlevelRecallVaultMetrics,
} from '../../types/olevel.ts';

/**
 * Pure, zero-corpus, client-safe Spaced O-Level / IGCSE / Board Error-Genome
 * Scheduler (OB8-M1) + Early-vs-Late Cognitive Stamina Telemetry helper.
 * Implements the expanding 1d -> 3d -> 7d -> 14d retention ladder with
 * immediate 1d reset on miss and deterministic FNV-1a option shuffling.
 */

export const OLEVEL_SPACED_INTERVALS_DAYS = [1, 3, 7, 14] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export const OLEVEL_CANONICAL_ERROR_GENOME_IDS: readonly OlevelErrorGenomeId[] =
  [
    'EG-OB-01',
    'EG-OB-02',
    'EG-OB-03',
    'EG-OB-04',
    'EG-OB-05',
    'EG-OB-06',
    'EG-OB-07',
    'EG-OB-08',
    'EG-OB-09',
    'EG-OB-10',
    'EG-OB-11',
    'EG-OB-12',
  ] as const;

const CANONICAL_SET = new Set<string>(OLEVEL_CANONICAL_ERROR_GENOME_IDS);

export function normalizeOlevelErrorGenomeId(
  rawTag: string
): OlevelErrorGenomeId {
  const trimmed = rawTag.trim();
  const upper = trimmed.toUpperCase().replace(/_/g, '-');
  if (CANONICAL_SET.has(upper)) {
    return upper as OlevelErrorGenomeId;
  }

  const codeMatch = upper.match(/EG-OB-(0[1-9]|1[0-2])/);
  if (codeMatch) {
    return `EG-OB-${codeMatch[1]}` as OlevelErrorGenomeId;
  }

  const lower = trimmed.toLowerCase();
  if (lower.includes('lift') || lower.includes('copy') || lower.includes('verbatim')) {
    return 'EG-OB-01';
  }
  if (lower.includes('summary') || lower.includes('overflow') || lower.includes('bullet')) {
    return 'EG-OB-02';
  }
  if (lower.includes('effect') || lower.includes('vivid') || lower.includes('technique')) {
    return 'EG-OB-03';
  }
  if (lower.includes('plot') || lower.includes('drift') || lower.includes('descriptive')) {
    return 'EG-OB-04';
  }
  if (lower.includes('fence') || lower.includes('neutral') || lower.includes('register')) {
    return 'EG-OB-05';
  }
  if (lower.includes('cliche') || lower.includes('melodrama') || lower.includes('purple')) {
    return 'EG-OB-06';
  }
  if (lower.includes('splice') || lower.includes('comma') || lower.includes('run_on') || lower.includes('slo')) {
    return 'EG-OB-07';
  }
  if (lower.includes('calque') || lower.includes('respected') || lower.includes('colonial') || lower.includes('urdu')) {
    return 'EG-OB-08';
  }
  if (lower.includes('bundl') || lower.includes('distractor') || lower.includes('listening')) {
    return 'EG-OB-09';
  }
  if (lower.includes('tense')) {
    return 'EG-OB-10';
  }
  if (lower.includes('title') || lower.includes('precis') || lower.includes('opinion')) {
    return 'EG-OB-11';
  }
  if (lower.includes('monotone') || lower.includes('oral') || lower.includes('viva')) {
    return 'EG-OB-12';
  }

  return 'EG-OB-01';
}

export interface NextOlevelRecallState {
  nextIntervalIndex: 0 | 1 | 2 | 3;
  nextIntervalDays: OlevelRecallIntervalDays;
  nextDueAt: string;
  mastered: boolean;
}

export function computeNextOlevelRecallState(params: {
  currentIntervalIndex: number;
  wasCorrect: boolean;
  nowMs?: number;
}): NextOlevelRecallState {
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
  const nextDays = OLEVEL_SPACED_INTERVALS_DAYS[nextIndex];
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

export function permuteOlevelRecallOptions(
  options: readonly [string, string, string, string],
  seedKey: string
): [string, string, string, string] {
  const copy: [string, string, string, string] = [
    options[0],
    options[1],
    options[2],
    options[3],
  ];
  let state = fnv1a32(seedKey || 'olevel-recall-seed');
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

/**
 * Generic arity-preserving Fisher-Yates permutation for 2-, 3-, 4-, or N-option
 * MCQs using deterministic FNV-1a + xorshift32 without mutating the input array.
 */
export function permuteOlevelMcqOptions(
  options: readonly string[],
  seedKey: string
): string[] {
  const copy = [...options];
  if (copy.length <= 1) return copy;

  let state = fnv1a32(seedKey || 'olevel-mcq-seed');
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

export interface OlevelMcqAuditEntry {
  id: string;
  options: readonly string[];
  correctAnswer: string;
}

export interface OlevelMcqPsychometricReport {
  totalItems: number;
  allCorrectIncluded: boolean;
  allOptionsUnique: boolean;
  zeroBoilerplateDuplicateSuffixes: boolean;
  firstOptionCorrectCount: number;
  firstOptionCorrectPct: number;
  strictlyLongestCorrectCount: number;
  strictlyLongestCorrectPct: number;
  violatingItemIds: string[];
}

function countAuditWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function normalizedTrailingWords(text: string, n: number): string | null {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length < n) return null;
  return tokens.slice(-n).join(' ');
}

/**
 * Pure psychometric auditor measuring answer-position bias, length-cue bias,
 * key integrity, uniqueness, and anti-boilerplate distractor diversity.
 */
export function auditOlevelMcqBankPsychometrics(
  items: readonly OlevelMcqAuditEntry[]
): OlevelMcqPsychometricReport {
  let allCorrectIncluded = true;
  let allOptionsUnique = true;
  let zeroBoilerplateDuplicateSuffixes = true;
  let firstOptionCorrectCount = 0;
  let strictlyLongestCorrectCount = 0;
  const violatingSet = new Set<string>();

  for (const item of items) {
    const opts = item.options;
    const correctIncluded = opts.includes(item.correctAnswer);
    if (!correctIncluded) {
      allCorrectIncluded = false;
      violatingSet.add(item.id);
    }

    const trimmedSet = new Set(opts.map((o) => o.trim()));
    if (trimmedSet.size !== opts.length) {
      allOptionsUnique = false;
      violatingSet.add(item.id);
    }

    if (opts[0] === item.correctAnswer) {
      firstOptionCorrectCount += 1;
    }

    const distractors = opts.filter((o) => o !== item.correctAnswer);
    if (distractors.length > 0) {
      const seenSuffixes = new Set<string>();
      for (const dist of distractors) {
        const tail = normalizedTrailingWords(dist, 5);
        if (tail) {
          if (seenSuffixes.has(tail)) {
            zeroBoilerplateDuplicateSuffixes = false;
            violatingSet.add(item.id);
          } else {
            seenSuffixes.add(tail);
          }
        }
      }

      const keyWords = countAuditWords(item.correctAnswer);
      const keyChars = item.correctAnswer.trim().length;
      const maxDistWords = Math.max(...distractors.map(countAuditWords));
      const maxDistChars = Math.max(...distractors.map((d) => d.trim().length));
      if (keyWords > maxDistWords && keyChars > maxDistChars + 6) {
        strictlyLongestCorrectCount += 1;
      }
    }
  }

  const totalItems = items.length;
  const firstOptionCorrectPct =
    totalItems > 0
      ? Number(((firstOptionCorrectCount / totalItems) * 100).toFixed(1))
      : 0;
  const strictlyLongestCorrectPct =
    totalItems > 0
      ? Number(((strictlyLongestCorrectCount / totalItems) * 100).toFixed(1))
      : 0;

  return {
    totalItems,
    allCorrectIncluded,
    allOptionsUnique,
    zeroBoilerplateDuplicateSuffixes,
    firstOptionCorrectCount,
    firstOptionCorrectPct,
    strictlyLongestCorrectCount,
    strictlyLongestCorrectPct,
    violatingItemIds: Array.from(violatingSet),
  };
}

export function summarizeOlevelRecallVaultMetrics(
  items: readonly OlevelRecallQueueItem[]
): OlevelRecallVaultMetrics {
  const countsByGenome: Record<OlevelErrorGenomeId, number> = {
    'EG-OB-01': 0,
    'EG-OB-02': 0,
    'EG-OB-03': 0,
    'EG-OB-04': 0,
    'EG-OB-05': 0,
    'EG-OB-06': 0,
    'EG-OB-07': 0,
    'EG-OB-08': 0,
    'EG-OB-09': 0,
    'EG-OB-10': 0,
    'EG-OB-11': 0,
    'EG-OB-12': 0,
  };

  let dueNowCount = 0;
  let activeCount = 0;
  let masteredCount = 0;
  let rungProgressSum = 0;

  for (const item of items) {
    const tag = normalizeOlevelErrorGenomeId(item.errorGenomeTag);
    countsByGenome[tag] += 1;
    if (item.mastered) {
      masteredCount += 1;
      rungProgressSum += 1;
    } else {
      activeCount += 1;
      if (item.isDueNow) dueNowCount += 1;
      rungProgressSum += Math.min(3, Math.max(0, item.intervalIndex)) / 4;
    }
  }

  const totalTracked = items.length;
  const retentionScorePct =
    totalTracked > 0 ? Math.round((rungProgressSum / totalTracked) * 100) : 100;

  return {
    totalTracked,
    dueNowCount,
    activeCount,
    masteredCount,
    retentionScorePct,
    countsByGenome,
  };
}

export function computeOlevelStaminaTelemetry(
  earlyScoresPct: readonly number[],
  lateScoresPct: readonly number[]
): OlevelCognitiveStaminaTelemetry {
  const avg = (arr: readonly number[]) =>
    arr.length === 0
      ? 0
      : Math.round(arr.reduce((sum, n) => sum + n, 0) / arr.length);

  const earlyHalfAccuracyPct = avg(earlyScoresPct);
  const lateHalfAccuracyPct = avg(lateScoresPct);
  const deltaPct = lateHalfAccuracyPct - earlyHalfAccuracyPct;
  const fatigueDetected = deltaPct <= -12;

  let coachingDiagnosis: string;
  if (fatigueDetected) {
    coachingDiagnosis = `Late-paper cognitive fatigue detected (${earlyHalfAccuracyPct}% early -> ${lateHalfAccuracyPct}% late, ${deltaPct}% drop). Protect the final 35 minutes of your 2–3 hour sitting: cap Section A early so summary word ceilings, comma-splice checks, and final translations stay crisp.`;
  } else if (deltaPct >= 8) {
    coachingDiagnosis = `Strong finishing stamina (${earlyHalfAccuracyPct}% early -> ${lateHalfAccuracyPct}% late, +${deltaPct}%). Your pacing warms up smoothly under exam pressure.`;
  } else {
    coachingDiagnosis = `Steady full-sitting endurance (${earlyHalfAccuracyPct}% early vs. ${lateHalfAccuracyPct}% late). Keep locking a 5-minute final proofread across every paper.`;
  }

  return {
    earlyHalfAccuracyPct,
    lateHalfAccuracyPct,
    deltaPct,
    fatigueDetected,
    coachingDiagnosis,
  };
}
