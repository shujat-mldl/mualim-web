import { SpeakingStudioClient } from '@/components/features/speaking/SpeakingStudioClient';
import { loadSpeakingStudioContext } from '@/lib/speaking/loader';

export default async function SpeakingStudioPage({
  searchParams,
}: {
  searchParams: Promise<{
    unit?: string | string[];
    lesson?: string | string[];
    topic?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const context = await loadSpeakingStudioContext(params);

  return <SpeakingStudioClient context={context} />;
}
