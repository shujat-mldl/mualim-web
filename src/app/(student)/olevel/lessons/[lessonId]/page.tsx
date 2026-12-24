import { notFound } from 'next/navigation';
import { OlevelLessonWorkspaceClient } from '@/components/features/olevel/OlevelLessonWorkspaceClient';
import { loadOlevelLessonViewModel } from '@/lib/olevel/queries';

export const dynamic = 'force-dynamic';

interface OlevelLessonSearchParams {
  stage?: string | string[];
  track?: string | string[];
}

interface OlevelLessonPageProps {
  params: Promise<{ lessonId: string }>;
  searchParams?: Promise<OlevelLessonSearchParams>;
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

export default async function OlevelLessonPage({
  params,
  searchParams,
}: OlevelLessonPageProps) {
  const [{ lessonId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ?? Promise.resolve<OlevelLessonSearchParams>({}),
  ]);

  const vm = await loadOlevelLessonViewModel(lessonId, {
    trackParam: resolvedSearchParams.track,
  });

  if (!vm) {
    notFound();
  }

  return (
    <OlevelLessonWorkspaceClient
      studentFirstName={vm.studentFirstName}
      initialUrduSupport={vm.initialUrduSupport}
      initialTrack={vm.preferences.selectedTrack}
      moduleCode={vm.moduleCode}
      moduleTitle={vm.moduleTitle}
      slot={vm.slot}
      authoredLesson={vm.authoredLesson}
      nextLessonId={vm.nextLessonId}
      initialProgress={vm.initialProgress}
      initialStageIndex={parseInitialStageIndex(resolvedSearchParams.stage)}
    />
  );
}
