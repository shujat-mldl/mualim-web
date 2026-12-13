import { VocabularyLabClient } from '@/components/features/practice/VocabularyLabClient';
import { deriveUnitStatuses } from '@/lib/curriculum/progress-logic';
import { getAllUnitsMetadata } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import {
  getStudentLessonProgressMap,
  getStudentVocabProgress,
} from '@/lib/progress/queries';

export default async function VocabularyPracticePage({
  searchParams,
}: {
  searchParams: Promise<{
    unit?: string | string[];
    q?: string | string[];
    view?: string | string[];
  }>;
}) {
  const [params, units, progressByLessonId, vocabProgress, student] =
    await Promise.all([
      searchParams,
      getAllUnitsMetadata(),
      getStudentLessonProgressMap(),
      getStudentVocabProgress(),
      loadStudentShellProfile(),
    ]);

  const unitStatuses = deriveUnitStatuses(
    units,
    progressByLessonId,
    student.placedStage
  );
  const unlockedUnits = units.filter(
    (unit) => unitStatuses[unit.id] !== 'locked' && unit.vocab.length > 0
  );

  const unitParam = Array.isArray(params.unit) ? params.unit[0] : params.unit;
  const initialFilterUnitId =
    unitParam && unlockedUnits.some((u) => u.id === unitParam)
      ? unitParam
      : 'all';

  const rawQ = Array.isArray(params.q) ? params.q[0] : params.q;
  const initialSearchQuery = typeof rawQ === 'string' ? rawQ.trim() : '';

  const rawView = Array.isArray(params.view) ? params.view[0] : params.view;
  const initialViewMode: 'deck' | 'grid' = rawView === 'grid' ? 'grid' : 'deck';

  return (
    <VocabularyLabClient
      unlockedUnits={unlockedUnits}
      initialFilterUnitId={initialFilterUnitId}
      initialVocabProgress={vocabProgress}
      initialUrduSupport={student.urduSupport}
      initialSearchQuery={initialSearchQuery}
      initialViewMode={initialViewMode}
    />
  );
}
