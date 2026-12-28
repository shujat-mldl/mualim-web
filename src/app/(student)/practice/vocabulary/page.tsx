import { VocabularyLabClient } from '@/components/features/practice/VocabularyLabClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { getAllUnitsMetadata } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { getStudentVocabProgress } from '@/lib/progress/queries';

export default async function VocabularyPracticePage({
  searchParams,
}: {
  searchParams: Promise<{
    unit?: string | string[];
    q?: string | string[];
    view?: string | string[];
  }>;
}) {
  const [params, units, vocabProgress, student, entitlementPassport] =
    await Promise.all([
      searchParams,
      getAllUnitsMetadata(),
      getStudentVocabProgress(),
      loadStudentShellProfile(),
      loadStudentEntitlementPassport(),
    ]);

  const unitsWithVocab = units.filter((unit) => unit.vocab.length > 0);
  const isPostTrialUnit1Only =
    entitlementPassport.independentAccessTier === 'post_trial_unit1_only' &&
    !entitlementPassport.unlockedPillars.includes('core_fluency');
  const unit1Only = unitsWithVocab.filter((u) => u.id === 'u1');
  const unlockedUnits = isPostTrialUnit1Only
    ? unit1Only.length > 0
      ? unit1Only
      : unitsWithVocab.slice(0, 1)
    : unitsWithVocab;

  const unitParam = Array.isArray(params.unit) ? params.unit[0] : params.unit;
  const initialFilterUnitId =
    unitParam && unlockedUnits.some((u) => u.id === unitParam)
      ? unitParam
      : 'all';

  const rawQ = Array.isArray(params.q) ? params.q[0] : params.q;
  const initialSearchQuery = typeof rawQ === 'string' ? rawQ.trim() : '';

  const rawView = Array.isArray(params.view) ? params.view[0] : params.view;
  const initialViewMode: 'deck' | 'grid' | 'workout' =
    rawView === 'deck'
      ? 'deck'
      : rawView === 'workout'
        ? 'workout'
        : 'grid';

  return (
    <VocabularyLabClient
      studentId={student.id}
      hasZeroProgress={Boolean(student.hasZeroProgress)}
      unlockedUnits={unlockedUnits}
      initialFilterUnitId={initialFilterUnitId}
      initialVocabProgress={vocabProgress}
      initialUrduSupport={student.urduSupport}
      initialSearchQuery={initialSearchQuery}
      initialViewMode={initialViewMode}
    />
  );
}
