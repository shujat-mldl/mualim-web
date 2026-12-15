import type {
  CurriculumUnit,
  LessonProgressRecord,
  VocabProgressItem,
} from '@/types/domain';
import { GENERATED_CURRICULUM_UNITS } from './generated-units.ts';

export {
  getExtraPracticeContentForUnit,
  toPracticeUnitSummary,
  type PracticeUnitSummary,
} from './extra-practice.ts';

export const FALLBACK_CURRICULUM_UNITS: CurriculumUnit[] =
  GENERATED_CURRICULUM_UNITS;

/**
 * Local development preview progress ONLY used when Supabase env vars are not
 * configured and NODE_ENV !== 'production'.
 */
export function buildDevPreviewLessonProgressMap(): Record<
  string,
  LessonProgressRecord
> {
  const completedIds = ['u1-l1', 'u1-l2', 'u1-l3', 'u1-l4', 'u1-l5'];

  const map: Record<string, LessonProgressRecord> = {};

  for (const lessonId of completedIds) {
    map[lessonId] = {
      lessonId,
      completedSteps: [0, 1, 2, 3, 4],
      warmupDone: true,
      guidedSpeakingDone: true,
      grammarAnswers: {},
      grammarChecked: true,
      grammarScore: 5,
      writingDraft: '',
      writingEvaluated: true,
      writingFeedback: null,
      milestoneAwarded: true,
    };
  }

  map['u9-l1'] = {
    lessonId: 'u9-l1',
    completedSteps: [0, 1],
    warmupDone: true,
    guidedSpeakingDone: false,
    grammarAnswers: {},
    grammarChecked: false,
    grammarScore: null,
    writingDraft: '',
    writingEvaluated: false,
    writingFeedback: null,
    milestoneAwarded: false,
  };

  return map;
}

export function buildDevPreviewVocabProgress(): VocabProgressItem[] {
  return [
    {
      unitId: 'u1',
      word: 'collaborate',
      practiced: true,
      pronunciationVerified: true,
    },
    {
      unitId: 'u2',
      word: 'verify',
      practiced: true,
      pronunciationVerified: false,
    },
  ];
}
