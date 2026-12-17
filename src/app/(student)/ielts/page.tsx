import { IeltsHubClient } from '@/components/features/ielts/IeltsHubClient';
import {
  deriveUnitStatuses,
  getUnitProgressPct,
} from '@/lib/curriculum/progress-logic';
import { getAllUnitsMetadata } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import {
  getIeltsHubCatalogData,
  getStudentIeltsM8HubSummary,
  getStudentIeltsPreferences,
  getStudentIeltsProgressMap,
} from '@/lib/ielts/queries';
import { getStudentLessonProgressMap } from '@/lib/progress/queries';

export const dynamic = 'force-dynamic';

export default async function IeltsHubPage() {
  const [
    student,
    coreUnits,
    coreProgressMap,
    catalog,
    preferences,
    ieltsProgressMap,
    m8Summary,
  ] = await Promise.all([
    loadStudentShellProfile(),
    getAllUnitsMetadata(),
    getStudentLessonProgressMap(),
    getIeltsHubCatalogData(),
    getStudentIeltsPreferences(),
    getStudentIeltsProgressMap(),
    getStudentIeltsM8HubSummary(),
  ]);

  const unitStatuses = deriveUnitStatuses(
    coreUnits,
    coreProgressMap,
    student.placedStage
  );

  const completedCoreUnits = coreUnits.filter(
    (unit) =>
      unitStatuses[unit.id] === 'completed' ||
      getUnitProgressPct(unit, coreProgressMap) >= 100
  ).length;

  return (
    <IeltsHubClient
      studentFirstName={student.firstName}
      activeCoreUnitId={student.activeUnitId}
      initialUrduSupport={student.urduSupport}
      completedCoreUnits={completedCoreUnits}
      totalCoreUnits={coreUnits.length}
      catalog={catalog}
      initialPreferences={preferences}
      progressByLessonId={ieltsProgressMap}
      m8Summary={m8Summary}
    />
  );
}
