import { WritingGrammarLabClient } from '@/components/features/practice/WritingGrammarLabClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { toPracticeUnitSummary } from '@/lib/curriculum/extra-practice';
import { deriveUnitStatuses } from '@/lib/curriculum/progress-logic';
import { getAllUnitsWithLessons } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import {
  getStudentExtraWritingMap,
  getStudentLessonProgressMap,
} from '@/lib/progress/queries';

export default async function WritingGrammarPracticePage({
  searchParams,
}: {
  searchParams: Promise<{
    unit?: string | string[];
    tab?: string | string[];
  }>;
}) {
  const [
    params,
    units,
    progressByLessonId,
    extraWritingByUnit,
    student,
    entitlementPassport,
  ] = await Promise.all([
    searchParams,
    getAllUnitsWithLessons(),
    getStudentLessonProgressMap(),
    getStudentExtraWritingMap(),
    loadStudentShellProfile(),
    loadStudentEntitlementPassport(),
  ]);

  const unitStatuses = deriveUnitStatuses(
    units,
    progressByLessonId,
    student.placedStage
  );
  const unitsWithLessons = units.filter((unit) => unit.lessons.length > 0);
  const isPostTrialUnit1Only =
    entitlementPassport.independentAccessTier === 'post_trial_unit1_only' &&
    !entitlementPassport.unlockedPillars.includes('core_fluency');
  const unit1Only = unitsWithLessons.filter((u) => u.id === 'u1');
  const unlockedUnits = isPostTrialUnit1Only
    ? unit1Only.length > 0
      ? unit1Only
      : unitsWithLessons.slice(0, 1)
    : unitsWithLessons;

  const unitParam = Array.isArray(params.unit) ? params.unit[0] : params.unit;
  const tabParam = Array.isArray(params.tab) ? params.tab[0] : params.tab;

  const defaultUnit =
    unlockedUnits.find((u) => u.id === unitParam) ??
    unlockedUnits.find((u) => unitStatuses[u.id] === 'active') ??
    unlockedUnits[0];

  const practiceUnits = unlockedUnits.map(toPracticeUnitSummary);

  return (
    <WritingGrammarLabClient
      studentId={student.id}
      hasZeroProgress={Boolean(student.hasZeroProgress)}
      initialUrduSupport={student.urduSupport}
      unlockedUnits={practiceUnits}
      initialUnitId={defaultUnit?.id ?? 'u1'}
      initialTab={tabParam === 'writing' ? 'writing' : 'grammar'}
      initialExtraWritingByUnit={extraWritingByUnit}
    />
  );
}
