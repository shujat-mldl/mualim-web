import type {
  CurriculumLesson,
  CurriculumUnit,
  LessonProgressRecord,
  LessonStatus,
  ProficiencyStage,
  UnitUnlockStatus,
  WordCountStatus,
} from '@/types/domain';

export const TOTAL_LESSON_STEPS = 5;
export const WRITING_MIN_WORDS = 40;
export const WRITING_MAX_WORDS = 120;

export function normalizeCompletedSteps(steps: readonly number[]): number[] {
  const unique = new Set<number>();
  for (const step of steps) {
    if (Number.isInteger(step) && step >= 0 && step < TOTAL_LESSON_STEPS) {
      unique.add(step);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

/**
 * Dynamic lesson status rule matching the approved prototype:
 * - 'completed' if completedSteps.length >= 5
 * - 'active' if completedSteps.length > 0
 * - 'upcoming' otherwise
 */
export function getLessonStatus(
  _lesson: Pick<CurriculumLesson, 'id'>,
  completedSteps: readonly number[]
): LessonStatus {
  const normalized = normalizeCompletedSteps(completedSteps);
  if (normalized.length >= TOTAL_LESSON_STEPS) {
    return 'completed';
  }
  if (normalized.length > 0) {
    return 'active';
  }
  return 'upcoming';
}

/**
 * Aggregates unit progress strictly across the unit's own lessons so sibling
 * lessons never collide or bleed across units.
 */
export function getUnitProgressPct(
  unit: Pick<CurriculumUnit, 'lessons'>,
  progressByLessonId: Readonly<
    Record<string, Pick<LessonProgressRecord, 'completedSteps'> | undefined>
  >
): number {
  if (unit.lessons.length === 0) {
    return 0;
  }

  const totalPossibleSteps = unit.lessons.length * TOTAL_LESSON_STEPS;
  let completedTotal = 0;

  for (const lesson of unit.lessons) {
    const progress = progressByLessonId[lesson.id];
    if (progress) {
      completedTotal += normalizeCompletedSteps(progress.completedSteps).length;
    }
  }

  return Math.min(
    100,
    Math.max(0, Math.round((completedTotal / totalPossibleSteps) * 100))
  );
}

/**
 * Step 4 (Grammar & Writing Practice) marks complete ONLY when BOTH tabs finish.
 */
export function isStep4Complete(
  grammarChecked: boolean,
  writingEvaluated: boolean
): boolean {
  return Boolean(grammarChecked && writingEvaluated);
}

/**
 * Step 5 Lesson Milestone (+50 Fluency XP) is eligible ONLY once Steps 1–4
 * (indices 0, 1, 2, 3) are all completed.
 */
export function isLessonMilestoneEligible(
  completedSteps: readonly number[]
): boolean {
  const normalized = normalizeCompletedSteps(completedSteps);
  return [0, 1, 2, 3].every((idx) => normalized.includes(idx));
}

export function getWordCountStatus(wordCount: number): WordCountStatus {
  if (wordCount < WRITING_MIN_WORDS) return 'below';
  if (wordCount > WRITING_MAX_WORDS) return 'above';
  return 'in_range';
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function getWordCountMeta(wordCount: number): {
  status: WordCountStatus;
  className: string;
  label: string;
} {
  const status = getWordCountStatus(wordCount);
  if (status === 'in_range') {
    return {
      status,
      className: 'in-range',
      label: '✓ In target range (40–120)',
    };
  }
  if (status === 'above') {
    return {
      status,
      className: 'over-range',
      label: 'Above 120 words — try trimming slightly',
    };
  }
  return {
    status,
    className: '',
    label: 'Target: 40–120 words',
  };
}

/**
 * Computes each unit's unlock status dynamically from per-lesson progress.
 * Advanced units remain locked until all Intermediate units reach 100%.
 */
export function deriveUnitStatuses(
  units: readonly CurriculumUnit[],
  progressByLessonId: Readonly<
    Record<string, Pick<LessonProgressRecord, 'completedSteps'> | undefined>
  >
): Record<string, UnitUnlockStatus> {
  const sorted = [...units].sort((a, b) => a.orderIndex - b.orderIndex);
  const progressByUnitId: Record<string, number> = {};

  for (const unit of sorted) {
    progressByUnitId[unit.id] = getUnitProgressPct(unit, progressByLessonId);
  }

  const intermediateUnits = sorted.filter((u) => u.stage === 'Intermediate');
  const intermediateComplete =
    intermediateUnits.length > 0 &&
    intermediateUnits.every((u) => (progressByUnitId[u.id] ?? 0) >= 100);

  const statuses: Record<string, UnitUnlockStatus> = {};
  let activeAssigned = false;

  for (const unit of sorted) {
    const pct = progressByUnitId[unit.id] ?? 0;

    if (unit.stage === 'Advanced' && !intermediateComplete) {
      statuses[unit.id] = 'locked';
      continue;
    }

    if (unit.lessons.length > 0 && pct >= 100) {
      statuses[unit.id] = 'completed';
      continue;
    }

    if (!activeAssigned) {
      statuses[unit.id] = 'active';
      activeAssigned = true;
    } else {
      statuses[unit.id] = 'unlocked';
    }
  }

  return statuses;
}

export function deriveStudentStage(
  units: readonly CurriculumUnit[],
  unitStatuses: Readonly<Record<string, UnitUnlockStatus>>
): ProficiencyStage {
  const activeUnit = units.find((u) => unitStatuses[u.id] === 'active');
  if (activeUnit) return activeUnit.stage;

  const allCompleted =
    units.length > 0 && units.every((u) => unitStatuses[u.id] === 'completed');
  if (allCompleted) return 'Advanced';

  return 'Foundation';
}

export function getOverallPathProgressPct(
  units: readonly CurriculumUnit[],
  progressByLessonId: Readonly<
    Record<string, Pick<LessonProgressRecord, 'completedSteps'> | undefined>
  >
): number {
  if (units.length === 0) return 0;
  const total = units.reduce(
    (sum, unit) => sum + getUnitProgressPct(unit, progressByLessonId),
    0
  );
  return Math.round(total / units.length);
}
