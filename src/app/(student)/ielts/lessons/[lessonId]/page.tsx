import { notFound } from 'next/navigation';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { IeltsLessonWorkspaceClient } from '@/components/features/ielts/IeltsLessonWorkspaceClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import {
  getIeltsAuthoredLessonById,
  getStudentIeltsLessonProgress,
} from '@/lib/ielts/queries';

export const dynamic = 'force-dynamic';

interface IeltsLessonPageProps {
  params: Promise<{ lessonId: string }>;
  searchParams?: Promise<{ stage?: string | string[] }>;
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

export default async function IeltsLessonPage({
  params,
  searchParams,
}: IeltsLessonPageProps) {
  const [{ lessonId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ? searchParams : Promise.resolve<{ stage?: string | string[] }>({}),
  ]);

  const [lookup, student, entitlementPassport] = await Promise.all([
    getIeltsAuthoredLessonById(lessonId),
    loadStudentShellProfile(),
    loadStudentEntitlementPassport(),
  ]);

  if (!lookup) {
    notFound();
  }

  const progress = await getStudentIeltsLessonProgress(
    lessonId,
    lookup.slot.moduleId
  );
  const initialStageIndex = parseInitialStageIndex(resolvedSearchParams.stage);

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'ielts', kind: 'lesson', lessonId }}
      contentTitle={lookup.slot.title}
      hubHref="/ielts"
      sampleLessonHref="/ielts/lessons/ielts-m1-l1"
    >
      <IeltsLessonWorkspaceClient
        studentFirstName={student.firstName}
        initialUrduSupport={student.urduSupport}
        moduleCode={lookup.module.code}
        moduleTitle={lookup.module.title}
        deliveryWave={lookup.module.deliveryWave}
        slot={lookup.slot}
        authoredLesson={lookup.authoredLesson}
        spiralBridgeLookup={lookup.spiralBridgeLookup}
        initialProgress={progress}
        initialStageIndex={initialStageIndex}
      />
    </VerticalSoftUpgradeGate>
  );
}
