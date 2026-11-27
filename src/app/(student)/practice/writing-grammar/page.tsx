import { WritingGrammarLabClient } from '@/components/features/practice/WritingGrammarLabClient';
import { deriveUnitStatuses } from '@/lib/curriculum/progress-logic';
import { getAllUnitsWithLessons } from '@/lib/curriculum/queries';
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
  const [params, units, progressByLessonId, extraWritingByUnit] =
    await Promise.all([
      searchParams,
      getAllUnitsWithLessons(),
      getStudentLessonProgressMap(),
      getStudentExtraWritingMap(),
    ]);

  const unitStatuses = deriveUnitStatuses(units, progressByLessonId);
  const unlockedUnits = units.filter(
    (unit) => unitStatuses[unit.id] !== 'locked' && unit.lessons.length > 0
  );

  const unitParam = Array.isArray(params.unit) ? params.unit[0] : params.unit;
  const tabParam = Array.isArray(params.tab) ? params.tab[0] : params.tab;

  const defaultUnit =
    unlockedUnits.find((u) => u.id === unitParam) ??
    unlockedUnits.find((u) => unitStatuses[u.id] === 'active') ??
    unlockedUnits[0];

  return (
    <WritingGrammarLabClient
      unlockedUnits={unlockedUnits}
      initialUnitId={defaultUnit?.id ?? 'u4'}
      initialTab={tabParam === 'writing' ? 'writing' : 'grammar'}
      initialExtraWritingByUnit={extraWritingByUnit}
    />
  );
}
