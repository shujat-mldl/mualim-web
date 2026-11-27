import { notFound } from 'next/navigation';
import { LessonWorkspaceClient } from '@/components/features/lesson/LessonWorkspaceClient';
import { getLessonById } from '@/lib/curriculum/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { getStudentLessonProgress } from '@/lib/progress/queries';

export default async function LessonWorkspacePage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;

  const [bundle, progress, student] = await Promise.all([
    getLessonById(lessonId),
    getStudentLessonProgress(lessonId),
    loadStudentShellProfile(),
  ]);

  if (!bundle) {
    notFound();
  }

  return (
    <LessonWorkspaceClient
      unit={bundle.unit}
      lesson={bundle.lesson}
      initialProgress={progress}
      initialUrduSupport={student.urduSupport}
      initialFluencyXp={student.fluencyXp}
      speakingTodayMin={student.speakingTodayMin}
    />
  );
}
