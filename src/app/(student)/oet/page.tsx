import { OetHubClient } from '@/components/features/oet/OetHubClient';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import {
  getOetHubCatalogData,
  getStudentOetPreferences,
  getStudentOetProgressMap,
} from '@/lib/oet/queries';
import { OET_REGULATOR_PROFILES } from '@/lib/oet/score-math';
import type { OetRegulatorId, OetSelectableProfession } from '@/types/oet';

export const dynamic = 'force-dynamic';

interface OetHubSearchParams {
  profession?: string | string[];
  regulator?: string | string[];
}

interface OetHubPageProps {
  searchParams?: Promise<OetHubSearchParams>;
}

const SELECTABLE_PROFESSIONS = new Set<OetSelectableProfession>([
  'medicine',
  'nursing',
  'pharmacy',
  'dentistry',
  'physiotherapy',
]);

export default async function OetHubPage({ searchParams }: OetHubPageProps) {
  const [params, student, catalog, preferences, progressByLessonId] =
    await Promise.all([
      searchParams ?? Promise.resolve<OetHubSearchParams>({}),
      loadStudentShellProfile(),
      getOetHubCatalogData(),
      getStudentOetPreferences(),
      getStudentOetProgressMap(),
    ]);

  const rawProfession = Array.isArray(params.profession)
    ? params.profession[0]
    : params.profession;
  const rawRegulator = Array.isArray(params.regulator)
    ? params.regulator[0]
    : params.regulator;

  const initialProfession: OetSelectableProfession =
    rawProfession &&
    SELECTABLE_PROFESSIONS.has(rawProfession as OetSelectableProfession)
      ? (rawProfession as OetSelectableProfession)
      : preferences.selectedProfession;

  const initialRegulator: OetRegulatorId =
    rawRegulator && rawRegulator in OET_REGULATOR_PROFILES
      ? (rawRegulator as OetRegulatorId)
      : preferences.targetRegulator;

  return (
    <OetHubClient
      studentFirstName={student.firstName}
      initialUrduSupport={student.urduSupport}
      catalog={catalog}
      initialPreferences={{
        ...preferences,
        selectedProfession: initialProfession,
        targetRegulator: initialRegulator,
      }}
      progressByLessonId={progressByLessonId}
    />
  );
}
