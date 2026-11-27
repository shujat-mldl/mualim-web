import { MilestonePlaceholder } from '@/components/ui/MilestonePlaceholder';

export default async function LessonWorkspacePage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;

  return (
    <MilestonePlaceholder
      title={`5-Step Lesson Workspace (${lessonId.toUpperCase()})`}
      milestone="Next Milestone"
      description="The 5-step lesson progression (Goal & 15s Warm-Up, Concept & Examples, Guided Speaking, Grammar & Writing, and Summary & Speaking Handoff) will be built in the next milestone. Notice the sidebar auto-collapsed to the 64px icon rail for immersive focus."
    />
  );
}
