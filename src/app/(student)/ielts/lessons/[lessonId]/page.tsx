import { notFound } from 'next/navigation';
import { IeltsLessonWorkspaceClient } from '@/components/features/ielts/IeltsLessonWorkspaceClient';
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

  const [lookup, student] = await Promise.all([
    getIeltsAuthoredLessonById(lessonId),
    loadStudentShellProfile(),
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
  );
}
