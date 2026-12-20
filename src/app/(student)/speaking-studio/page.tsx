import { SpeakingStudioClient } from '@/components/features/speaking/SpeakingStudioClient';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { loadSpeakingStudioContext } from '@/lib/speaking/loader';

function firstParam(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

function parsePlaybackRate(raw: string | undefined): 0.85 | 1.0 | 1.15 {
  if (raw === '0.85') return 0.85;
  if (raw === '1.15') return 1.15;
  return 1.0;
}

function parseStudioMode(raw: string | undefined): 'coach' | 'partner' {
  return raw === 'partner' ? 'partner' : 'coach';
}

export default async function SpeakingStudioPage({
  searchParams,
}: {
  searchParams: Promise<{
    unit?: string | string[];
    lesson?: string | string[];
    topic?: string | string[];
    speed?: string | string[];
    mode?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const [context, student] = await Promise.all([
    loadSpeakingStudioContext(params),
    loadStudentShellProfile(),
  ]);
  const initialPlaybackRate = parsePlaybackRate(firstParam(params.speed));
  const initialStudioMode = parseStudioMode(firstParam(params.mode));

  return (
    <SpeakingStudioClient
      key={initialStudioMode}
      studentId={student.id}
      hasZeroProgress={Boolean(student.hasZeroProgress)}
      context={context}
      initialPlaybackRate={initialPlaybackRate}
      initialStudioMode={initialStudioMode}
    />
  );
}
