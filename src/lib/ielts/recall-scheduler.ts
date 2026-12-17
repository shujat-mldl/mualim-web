/**
 * Pure, zero-corpus, client-safe IELTS Error-Genome Spaced Recall scheduler
 * implementing the official [1, 3, 7, 14]-day active-retrieval progression.
 * Never imports generated-ielts.ts, queries.ts, or curriculum/*.
 */

export const SPACED_RECALL_INTERVALS_DAYS = [1, 3, 7, 14] as const;

export type SpacedRecallIntervalIndex = 0 | 1 | 2 | 3;
export type SpacedRecallIntervalDays =
  (typeof SPACED_RECALL_INTERVALS_DAYS)[number];

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface NextRecallScheduleResult {
  nextIntervalIndex: SpacedRecallIntervalIndex;
  nextIntervalDays: SpacedRecallIntervalDays;
  mastered: boolean;
  nextDueAt: string;
  lastReviewedAt: string;
  transitionLabel: string;
}

export function clampRecallIntervalIndex(
  rawIndex: number
): SpacedRecallIntervalIndex {
  if (!Number.isFinite(rawIndex)) return 0;
  const floored = Math.floor(rawIndex);
  if (floored <= 0) return 0;
  if (floored >= 3) return 3;
  return floored as SpacedRecallIntervalIndex;
}

/**
 * Advances a recall card up the [1d -> 3d -> 7d -> 14d -> Mastered] ladder on
 * correct closed-book retrieval, or resets it cleanly to Day 1 Active Repair
 * on a miss.
 */
export function computeNextRecallSchedule(params: {
  currentIntervalIndex: number;
  wasCorrect: boolean;
  nowMs?: number;
}): NextRecallScheduleResult {
  const safeIndex = clampRecallIntervalIndex(params.currentIntervalIndex);
  const now =
    typeof params.nowMs === 'number' && Number.isFinite(params.nowMs)
      ? params.nowMs
      : Date.now();
  const lastReviewedAt = new Date(now).toISOString();

  if (params.wasCorrect) {
    if (safeIndex >= 3) {
      return {
        nextIntervalIndex: 3,
        nextIntervalDays: 14,
        mastered: true,
        nextDueAt: new Date(now + 14 * MS_PER_DAY).toISOString(),
        lastReviewedAt,
        transitionLabel: 'Day 14 Verified → Permanently Mastered ✓',
      };
    }

    const nextIntervalIndex = (safeIndex + 1) as SpacedRecallIntervalIndex;
    const nextIntervalDays = SPACED_RECALL_INTERVALS_DAYS[nextIntervalIndex];
    return {
      nextIntervalIndex,
      nextIntervalDays,
      mastered: false,
      nextDueAt: new Date(now + nextIntervalDays * MS_PER_DAY).toISOString(),
      lastReviewedAt,
      transitionLabel: `Promoted to Day ${nextIntervalDays} Interval ✓`,
    };
  }

  return {
    nextIntervalIndex: 0,
    nextIntervalDays: 1,
    mastered: false,
    nextDueAt: new Date(now + MS_PER_DAY).toISOString(),
    lastReviewedAt,
    transitionLabel: 'Reset to Day 1 Active Repair',
  };
}

export interface PartitionedIeltsRecallQueue<T> {
  dueNow: T[];
  upcoming: T[];
  mastered: T[];
  activeByErrorTag: Record<string, number>;
}

/**
 * Splits a student's Error-Genome recall items into due-now, upcoming
 * scheduled, and permanently mastered buckets, sorted earliest-due first.
 */
export function partitionIeltsRecallQueue<
  T extends { nextDueAt: string; mastered: boolean; errorGenomeTag: string },
>(items: readonly T[], nowMs?: number): PartitionedIeltsRecallQueue<T> {
  const now =
    typeof nowMs === 'number' && Number.isFinite(nowMs) ? nowMs : Date.now();

  const dueNow: T[] = [];
  const upcoming: T[] = [];
  const mastered: T[] = [];
  const activeByErrorTag: Record<string, number> = {};

  for (const item of items) {
    if (item.mastered) {
      mastered.push(item);
      continue;
    }

    activeByErrorTag[item.errorGenomeTag] =
      (activeByErrorTag[item.errorGenomeTag] ?? 0) + 1;

    const dueTs = Date.parse(item.nextDueAt);
    if (!Number.isFinite(dueTs) || dueTs <= now) {
      dueNow.push(item);
    } else {
      upcoming.push(item);
    }
  }

  const sortByDueAsc = (a: T, b: T) => {
    const tsA = Date.parse(a.nextDueAt);
    const tsB = Date.parse(b.nextDueAt);
    const safeA = Number.isFinite(tsA) ? tsA : 0;
    const safeB = Number.isFinite(tsB) ? tsB : 0;
    return safeA - safeB;
  };

  dueNow.sort(sortByDueAsc);
  upcoming.sort(sortByDueAsc);

  return {
    dueNow,
    upcoming,
    mastered,
    activeByErrorTag,
  };
}
