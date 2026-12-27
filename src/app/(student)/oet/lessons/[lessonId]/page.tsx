import { notFound } from 'next/navigation';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { OetLessonWorkspaceClient } from '@/components/features/oet/OetLessonWorkspaceClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import {
  getOetLessonById,
  getStudentOetLessonProgress,
  getStudentOetPreferences,
  resolveActiveOetProfession,
} from '@/lib/oet/queries';

export const dynamic = 'force-dynamic';

interface OetLessonSearchParams {
  stage?: string | string[];
  profession?: string | string[];
}

interface OetLessonPageProps {
  params: Promise<{ lessonId: string }>;
  searchParams?: Promise<OetLessonSearchParams>;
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

export default async function OetLessonPage({
  params,
  searchParams,
}: OetLessonPageProps) {
  const [{ lessonId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ?? Promise.resolve<OetLessonSearchParams>({}),
  ]);

  const [lookup, student, preferences, entitlementPassport] = await Promise.all([
    getOetLessonById(lessonId),
    loadStudentShellProfile(),
    getStudentOetPreferences(),
    loadStudentEntitlementPassport(),
  ]);

  if (!lookup) {
    notFound();
  }

  const initialProgress = await getStudentOetLessonProgress(
    lessonId,
    lookup.slot.moduleId
  );

  const initialProfession = resolveActiveOetProfession(
    resolvedSearchParams.profession,
    preferences.selectedProfession
  );

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'oet', kind: 'lesson', lessonId }}
      contentTitle={lookup.slot.title}
      hubHref="/oet"
      sampleLessonHref="/oet/lessons/o1-l1"
    >
      <OetLessonWorkspaceClient
        studentFirstName={student.firstName}
        initialUrduSupport={student.urduSupport}
        initialProfession={initialProfession}
        targetRegulator={preferences.targetRegulator}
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
