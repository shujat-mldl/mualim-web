import { WritingGrammarLabClient } from '@/components/features/practice/WritingGrammarLabClient';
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
  const [params, units, progressByLessonId, extraWritingByUnit, student] =
    await Promise.all([
      searchParams,
      getAllUnitsWithLessons(),
      getStudentLessonProgressMap(),
      getStudentExtraWritingMap(),
      loadStudentShellProfile(),
    ]);

  const unitStatuses = deriveUnitStatuses(
    units,
    progressByLessonId,
    student.placedStage
  );
  const unlockedUnits = units.filter((unit) => unit.lessons.length > 0);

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
