import { ListeningQuestsClient } from '@/components/features/practice/ListeningQuestsClient';
import { buildListeningUnitQuestsSummaries } from '@/lib/curriculum/listening-quests';
import { deriveUnitStatuses } from '@/lib/curriculum/progress-logic';
import { getAllUnitsWithLessons } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { getStudentLessonProgressMap } from '@/lib/progress/queries';

export default async function ListeningPracticePage({
  searchParams,
}: {
  searchParams: Promise<{
    unit?: string | string[];
    quest?: string | string[];
  }>;
}) {
  const [params, units, progressByLessonId, student] = await Promise.all([
    searchParams,
    getAllUnitsWithLessons(),
    getStudentLessonProgressMap(),
    loadStudentShellProfile(),
  ]);

  const unitStatuses = deriveUnitStatuses(
    units,
    progressByLessonId,
    student.placedStage
  );

  const unitsWithLessons = units.filter((unit) => unit.lessons.length > 0);
  const listeningUnits = buildListeningUnitQuestsSummaries(
    unitsWithLessons
  ).filter((unit) => unit.quests.length > 0);

  const unitParam = Array.isArray(params.unit) ? params.unit[0] : params.unit;
  const questParam = Array.isArray(params.quest)
    ? params.quest[0]
    : params.quest;

  const defaultUnit =
    listeningUnits.find((u) => u.id === unitParam) ??
    listeningUnits.find((u) => unitStatuses[u.id] === 'active') ??
    listeningUnits[0];

  const initialUnitId = defaultUnit?.id ?? 'u1';
  const initialQuestId =
    questParam && defaultUnit?.quests.some((q) => q.questId === questParam)
      ? questParam
      : defaultUnit?.quests[0]?.questId;

  return (
    <ListeningQuestsClient
      studentId={student.id}
      hasZeroProgress={Boolean(student.hasZeroProgress)}
      initialUrduSupport={student.urduSupport}
      unlockedUnits={listeningUnits}
      initialUnitId={initialUnitId}
      initialQuestId={initialQuestId}
    />
  );
}
