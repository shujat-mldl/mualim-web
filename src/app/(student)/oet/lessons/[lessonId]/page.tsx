import { notFound } from 'next/navigation';
import { OetLessonWorkspaceClient } from '@/components/features/oet/OetLessonWorkspaceClient';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import {
  getOetLessonById,
  getStudentOetLessonProgress,
} from '@/lib/oet/queries';

export const dynamic = 'force-dynamic';

interface OetLessonPageProps {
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

export default async function OetLessonPage({
  params,
  searchParams,
}: OetLessonPageProps) {
  const [{ lessonId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ?? Promise.resolve<{ stage?: string | string[] }>({}),
  ]);

  const [lookup, student] = await Promise.all([
    getOetLessonById(lessonId),
    loadStudentShellProfile(),
  ]);

  if (!lookup) {
    notFound();
  }

  const initialProgress = await getStudentOetLessonProgress(
    lessonId,
    lookup.slot.moduleId
  );

  return (
    <OetLessonWorkspaceClient
      studentFirstName={student.firstName}
      initialUrduSupport={student.urduSupport}
      moduleCode={lookup.module.code}
      moduleTitle={lookup.module.title}
      slot={lookup.slot}
      authoredLesson={lookup.authoredLesson}
      nextLessonId={lookup.nextLessonId}
      spiralBridgeLookup={lookup.spiralBridgeLookup}
      initialProgress={initialProgress}
      initialStageIndex={parseInitialStageIndex(resolvedSearchParams.stage)}
    />
  );
}
