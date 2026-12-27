import { notFound } from 'next/navigation';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { OlevelLessonWorkspaceClient } from '@/components/features/olevel/OlevelLessonWorkspaceClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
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

  const [vm, entitlementPassport] = await Promise.all([
    loadOlevelLessonViewModel(lessonId, {
      trackParam: resolvedSearchParams.track,
    }),
    loadStudentEntitlementPassport(),
  ]);

  if (!vm) {
    notFound();
  }

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'olevel', kind: 'lesson', lessonId }}
      contentTitle={vm.slot.title}
      hubHref="/olevel"
      sampleLessonHref="/olevel/lessons/ob1-l1"
    >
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
    </VerticalSoftUpgradeGate>
  );
}
