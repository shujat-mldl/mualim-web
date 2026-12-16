import type { IeltsActiveTrack, IeltsTrack } from '../../types/ielts.ts';

/**
 * Pure, zero-corpus, client-safe IELTS 9-band math, advisory posture, and
 * 5-stage progress helpers. Never imports generated-ielts.ts, queries.ts, or
 * curriculum/* at runtime.
 */

export interface IeltsStageMeta {
  index: 0 | 1 | 2 | 3 | 4;
  key: 'overview' | 'eli5' | 'coreConcept' | 'mastery' | 'recall';
  label: string;
  shortLabel: string;
  description: string;
}

export const IELTS_FIVE_STAGES: readonly IeltsStageMeta[] = [
  {
    index: 0,
    key: 'overview',
    label: 'Overview',
    shortLabel: 'Overview',
    description: 'Exam weighting, Band 6.0 trap & Band 7.5+ shift',
  },
  {
    index: 1,
    key: 'eli5',
    label: 'ELI5',
    shortLabel: 'ELI5',
    description: 'Everyday analogy & Nastaliq Urdu mental model',
  },
  {
    index: 2,
    key: 'coreConcept',
    label: 'Core Concept',
    shortLabel: 'Core',
    description: 'Band 6 vs. Band 8 specimens & micro-check',
  },
  {
    index: 3,
    key: 'mastery',
    label: 'Mastery',
    shortLabel: 'Mastery',
    description: 'Timed exam simulation & spiral repair',
  },
  {
    index: 4,
    key: 'recall',
    label: 'Recall',
    shortLabel: 'Recall',
    description: 'Closed-book sprint & +40 XP milestone',
  },
] as const;

export const IELTS_TARGET_BAND_OPTIONS = [6.5, 7.0, 7.5, 8.0] as const;

function clampBand(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.min(9, Math.max(0, raw));
}

function roundToHalfBand(raw: number): number {
  const clamped = clampBand(raw);
  return Math.min(9, Math.max(0, Math.floor(clamped * 2 + 0.5 + 1e-9) / 2));
}

/**
 * Computes official IELTS Overall Band from 4 equal paper scores
 * [Listening, Reading, Writing, Speaking] using official half-band rounding:
 * .125 -> .0, .25 -> .5, .625 -> .5, .75 -> next whole band.
 */
export function roundIeltsOverallBand(
  paperBands: readonly [number, number, number, number]
): { rawMean: number; overallBand: number; nextHalfBandGap: number } {
  const sum =
    clampBand(paperBands[0]) +
    clampBand(paperBands[1]) +
    clampBand(paperBands[2]) +
    clampBand(paperBands[3]);
  const rawMean = Number((sum / 4).toFixed(4));
  const overallBand = roundToHalfBand(rawMean);
  const nextHalfBandGap =
    overallBand >= 9
      ? 0
      : Math.max(0, Number((overallBand + 0.25 - rawMean).toFixed(4)));

  return { rawMean, overallBand, nextHalfBandGap };
}

/**
 * Computes the official IELTS Writing paper band applying Task 2's 2:1 double
 * weighting: Writing = (Task 1 + 2 * Task 2) / 3, rounded to the nearest 0.5.
 */
export function computeIeltsWritingPaperBand(
  task1Band: number,
  task2Band: number
): { weightedRaw: number; writingBand: number } {
  const safeT1 = clampBand(task1Band);
  const safeT2 = clampBand(task2Band);
  const weightedRaw = Number(((safeT1 + 2 * safeT2) / 3).toFixed(4));
  const writingBand = roundToHalfBand(weightedRaw);
  return { weightedRaw, writingBand };
}

export type AdvisoryReadinessTier =
  | 'early_explorer'
  | 'building_foundation'
  | 'ready_post_u24';

export interface AdvisoryReadinessPosture {
  completedCoreUnits: number;
  recommendedTotal: number;
  completionPct: number;
  tier: AdvisoryReadinessTier;
  headline: string;
  guidance: string;
  hardLocked: false;
}

/**
 * Evaluates a student's post-Unit-24 readiness posture under SpeakUp's open
 * advisory policy. Never locks any IELTS module (hardLocked is strictly false).
 */
export function evaluateAdvisoryReadinessPosture(
  completedCoreUnits: number,
  recommendedTotal = 24
): AdvisoryReadinessPosture {
  const safeTotal = Math.max(1, Math.round(recommendedTotal));
  const safeCompleted = Math.min(
    safeTotal,
    Math.max(0, Math.round(Number.isFinite(completedCoreUnits) ? completedCoreUnits : 0))
  );
  const completionPct = Math.round((safeCompleted / safeTotal) * 100);

  if (safeCompleted >= safeTotal) {
    return {
      completedCoreUnits: safeCompleted,
      recommendedTotal: safeTotal,
      completionPct,
      tier: 'ready_post_u24',
      headline: `All ${safeTotal} Core Units Mastered — Ready for Band 7.5+ Execution`,
      guidance:
        'You have completed the full core SpeakUp foundation. Focus directly on official IELTS rubric strategy, timed execution, and closed-book recall sprints.',
      hardLocked: false,
    };
  }

  if (safeCompleted >= 8) {
    return {
      completedCoreUnits: safeCompleted,
      recommendedTotal: safeTotal,
      completionPct,
      tier: 'building_foundation',
      headline: `${safeCompleted} of ${safeTotal} Core Units Mastered — Open Advisory Access`,
      guidance:
        'IELTS Prep starts after Units 1–24 and targets exam-grade Band 6.0 to 7.5+ execution. Everything here is 100% open right now—use the 1-click Spiral Foundation Bridges inside any lesson if a grammar or speaking pattern needs a quick core refresher.',
      hardLocked: false,
    };
  }

  return {
    completedCoreUnits: safeCompleted,
    recommendedTotal: safeTotal,
    completionPct,
    tier: 'early_explorer',
    headline: `${safeCompleted} of ${safeTotal} Core Units Mastered — Open Advisory Preview`,
    guidance:
      'IELTS Prep assumes fluency from Units 1–24 and focuses on exam strategy rather than re-teaching core grammar. Every IELTS module remains 100% unlocked—explore M1 Lesson 1 freely or jump back to your active core unit anytime.',
    hardLocked: false,
  };
}

export function normalizeIeltsCompletedStages(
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

export function computeIeltsLessonCompletionPct(
  completedStages: readonly number[]
): number {
  const normalized = normalizeIeltsCompletedStages(completedStages);
  return Math.round((normalized.length / 5) * 100);
}

export function filterIeltsLessonForTrack(
  lessonTrack: IeltsTrack,
  activeTrack: IeltsActiveTrack
): boolean {
  return lessonTrack === 'both' || lessonTrack === activeTrack;
}
