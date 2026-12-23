import { CareerHubClient } from '@/components/features/career/CareerHubClient';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import {
  getCareerHubCatalogData,
  getStudentCareerPreferences,
  getStudentCareerProgressMap,
  getStudentCareerStoryVault,
  resolveActiveCareerTrack,
} from '@/lib/career/queries';
import { CAREER_EMPLOYER_BAR_PROFILES } from '@/lib/career/rubric-math';
import type { CareerEmployerBarId } from '@/types/career';

export const dynamic = 'force-dynamic';

interface CareerHubSearchParams {
  track?: string | string[];
  bar?: string | string[];
}

interface CareerHubPageProps {
  searchParams?: Promise<CareerHubSearchParams>;
}

export default async function CareerHubPage({
  searchParams,
}: CareerHubPageProps) {
  const [params, student, catalog, preferences, progressByLessonId, storyVault] =
    await Promise.all([
      searchParams ?? Promise.resolve<CareerHubSearchParams>({}),
      loadStudentShellProfile(),
      getCareerHubCatalogData(),
      getStudentCareerPreferences(),
      getStudentCareerProgressMap(),
      getStudentCareerStoryVault(),
    ]);

  const rawBar = Array.isArray(params.bar) ? params.bar[0] : params.bar;
  const initialTrack = resolveActiveCareerTrack(
    params.track,
    preferences.selectedTrack
  );
  const initialEmployerBar: CareerEmployerBarId =
    rawBar && rawBar in CAREER_EMPLOYER_BAR_PROFILES
      ? (rawBar as CareerEmployerBarId)
      : preferences.targetEmployerBar;

  return (
    <CareerHubClient
      studentFirstName={student.firstName}
      initialUrduSupport={student.urduSupport}
      catalog={catalog}
      initialPreferences={{
        ...preferences,
        selectedTrack: initialTrack,
        targetEmployerBar: initialEmployerBar,
      }}
      progressByLessonId={progressByLessonId}
      initialStoryVault={storyVault}
    />
  );
}
