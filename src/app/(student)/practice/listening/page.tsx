import { ListeningQuestsClient } from '@/components/features/practice/ListeningQuestsClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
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
  const [params, units, progressByLessonId, student, entitlementPassport] =
    await Promise.all([
      searchParams,
      getAllUnitsWithLessons(),
      getStudentLessonProgressMap(),
      loadStudentShellProfile(),
      loadStudentEntitlementPassport(),
    ]);

  const unitStatuses = deriveUnitStatuses(
    units,
    progressByLessonId,
    student.placedStage
  );

  const unitsWithLessons = units.filter((unit) => unit.lessons.length > 0);
  const allListeningUnits = buildListeningUnitQuestsSummaries(
    unitsWithLessons
  ).filter((unit) => unit.quests.length > 0);
  const isPostTrialUnit1Only =
    entitlementPassport.independentAccessTier === 'post_trial_unit1_only' &&
    !entitlementPassport.unlockedPillars.includes('core_fluency');
  const unit1Only = allListeningUnits.filter((u) => u.id === 'u1');
  const listeningUnits = isPostTrialUnit1Only
    ? unit1Only.length > 0
      ? unit1Only
      : allListeningUnits.slice(0, 1)
    : allListeningUnits;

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
