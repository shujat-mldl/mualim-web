import { notFound } from 'next/navigation';
import { CareerLessonWorkspaceClient } from '@/components/features/career/CareerLessonWorkspaceClient';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import {
  getCareerLessonById,
  getStudentCareerLessonProgress,
  getStudentCareerPreferences,
  getStudentCareerStoryVault,
  resolveActiveCareerTrack,
} from '@/lib/career/queries';

export const dynamic = 'force-dynamic';

interface CareerLessonSearchParams {
  stage?: string | string[];
  track?: string | string[];
}

interface CareerLessonPageProps {
  params: Promise<{ lessonId: string }>;
  searchParams?: Promise<CareerLessonSearchParams>;
}

function parseInitialStageIndex(rawStage?: string | string[]): number {
  const value = Array.isArray(rawStage) ? rawStage[0] : rawStage;
  if (!value) return 0;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) {
    return 0;
  }
  return parsed - 1;
}

export default async function CareerLessonPage({
  params,
  searchParams,
}: CareerLessonPageProps) {
  const [{ lessonId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ?? Promise.resolve<CareerLessonSearchParams>({}),
  ]);

  const [lookup, student, preferences, initialStoryVault, entitlementPassport] =
    await Promise.all([
      getCareerLessonById(lessonId),
      loadStudentShellProfile(),
      getStudentCareerPreferences(),
      getStudentCareerStoryVault(),
      loadStudentEntitlementPassport(),
    ]);

  if (!lookup) {
    notFound();
  }

  const initialProgress = await getStudentCareerLessonProgress(
    lessonId,
    lookup.slot.moduleId
  );

  const initialTrack = resolveActiveCareerTrack(
    resolvedSearchParams.track,
    preferences.selectedTrack
  );

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'career', kind: 'lesson', lessonId }}
      contentTitle={lookup.slot.title}
      hubHref="/career"
      sampleLessonHref="/career/lessons/c1-l1"
    >
      <CareerLessonWorkspaceClient
        studentFirstName={student.firstName}
        initialUrduSupport={student.urduSupport}
        initialTrack={initialTrack}
        targetEmployerBar={preferences.targetEmployerBar}
        experienceTier={preferences.experienceTier}
        initialStoryVault={initialStoryVault}
        moduleCode={lookup.module.code}
        moduleTitle={lookup.module.title}
        slot={lookup.slot}
        authoredLesson={lookup.authoredLesson}
        nextLessonId={lookup.nextLessonId}
        spiralBridgeLookup={lookup.spiralBridgeLookup}
        initialProgress={initialProgress}
        initialStageIndex={parseInitialStageIndex(resolvedSearchParams.stage)}
      />
    </VerticalSoftUpgradeGate>
  );
}
