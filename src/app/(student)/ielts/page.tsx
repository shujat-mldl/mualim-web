import { IeltsHubClient } from '@/components/features/ielts/IeltsHubClient';
import {
  deriveUnitStatuses,
  getUnitProgressPct,
} from '@/lib/curriculum/progress-logic';
import { getAllUnitsMetadata } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { IELTS_TARGET_BAND_OPTIONS } from '@/lib/ielts/band-math';
import {
  getIeltsHubCatalogData,
  getStudentIeltsM8HubSummary,
  getStudentIeltsPreferences,
  getStudentIeltsProgressMap,
} from '@/lib/ielts/queries';
import { getStudentLessonProgressMap } from '@/lib/progress/queries';
import type { IeltsActiveTrack } from '@/types/ielts';

export const dynamic = 'force-dynamic';

interface IeltsHubSearchParams {
  track?: string | string[];
  band?: string | string[];
  scope?: string | string[];
}

interface IeltsHubPageProps {
  searchParams?: Promise<IeltsHubSearchParams>;
}

export default async function IeltsHubPage({
  searchParams,
}: IeltsHubPageProps) {
  const [
    params,
    student,
    coreUnits,
    coreProgressMap,
    catalog,
    preferences,
    ieltsProgressMap,
    m8Summary,
  ] = await Promise.all([
    searchParams ?? Promise.resolve<IeltsHubSearchParams>({}),
    loadStudentShellProfile(),
    getAllUnitsMetadata(),
    getStudentLessonProgressMap(),
    getIeltsHubCatalogData(),
    getStudentIeltsPreferences(),
    getStudentIeltsProgressMap(),
    getStudentIeltsM8HubSummary(),
  ]);

  const rawTrack = Array.isArray(params.track) ? params.track[0] : params.track;
  const rawBand = Array.isArray(params.band) ? params.band[0] : params.band;
  const rawScope = Array.isArray(params.scope) ? params.scope[0] : params.scope;

  const initialTrackOverride: IeltsActiveTrack =
    rawTrack === 'academic' || rawTrack === 'general_training'
      ? rawTrack
      : preferences.selectedTrack;

  const parsedBand = rawBand ? Number.parseFloat(rawBand) : Number.NaN;
  const initialBandOverride = (
    IELTS_TARGET_BAND_OPTIONS as readonly number[]
  ).includes(parsedBand)
    ? parsedBand
    : preferences.targetBand;

  const initialTrackViewScope: 'my_track' | 'all' =
    rawScope === 'all' || rawScope === 'my_track' ? rawScope : 'my_track';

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
      initialPreferences={{
        ...preferences,
        selectedTrack: initialTrackOverride,
        targetBand: initialBandOverride,
      }}
      initialTrackViewScope={initialTrackViewScope}
      progressByLessonId={ieltsProgressMap}
      m8Summary={m8Summary}
    />
  );
}
