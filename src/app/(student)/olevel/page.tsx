import type { Metadata } from 'next';
import { OlevelHubClient } from '@/components/features/olevel/OlevelHubClient';
import { loadOlevelHubViewModel } from '@/lib/olevel/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'O-Level, IGCSE & Board English Language — SpeakUp by Mualim',
};

interface OlevelHubSearchParams {
  track?: string | string[];
  grade?: string | string[];
}

interface OlevelHubPageProps {
  searchParams?: Promise<OlevelHubSearchParams>;
}

export default async function OlevelHubPage({
  searchParams,
}: OlevelHubPageProps) {
  const params = await (searchParams ?? Promise.resolve<OlevelHubSearchParams>({}));
  const vm = await loadOlevelHubViewModel({
    trackParam: params.track,
    gradeParam: params.grade,
  });

  return (
    <OlevelHubClient
      studentFirstName={vm.studentFirstName}
      initialUrduSupport={vm.initialUrduSupport}
      catalog={vm.catalog}
      initialPreferences={vm.preferences}
      progressByLessonId={vm.progressByLessonId}
      dueRecallCount={vm.dueRecallCount}
      recentMockAttempts={vm.recentMockAttempts}
    />
  );
}
