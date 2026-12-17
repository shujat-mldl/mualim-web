import { notFound } from 'next/navigation';
import { IeltsMockSimulatorClient } from '@/components/features/ielts/IeltsMockSimulatorClient';
import { IeltsRecallVaultClient } from '@/components/features/ielts/IeltsRecallVaultClient';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { getIeltsSimulationBundleBySlotId } from '@/lib/ielts/queries';
import type { IeltsActiveTrack } from '@/types/ielts';

export const dynamic = 'force-dynamic';

interface IeltsSimulationPageProps {
  params: Promise<{ slotId: string }>;
  searchParams?: Promise<{ track?: string | string[] }>;
}

function parseTrackOverride(
  rawTrack?: string | string[]
): IeltsActiveTrack | undefined {
  const value = Array.isArray(rawTrack) ? rawTrack[0] : rawTrack;
  if (value === 'academic' || value === 'general_training') {
    return value;
  }
  return undefined;
}

export default async function IeltsSimulationPage({
  params,
  searchParams,
}: IeltsSimulationPageProps) {
  const [{ slotId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams
      ? searchParams
      : Promise.resolve<{ track?: string | string[] }>({}),
  ]);

  const preferredTrack = parseTrackOverride(resolvedSearchParams.track);

  const [bundle, student] = await Promise.all([
    getIeltsSimulationBundleBySlotId(slotId, preferredTrack),
    loadStudentShellProfile(),
  ]);

  if (!bundle) {
    notFound();
  }

  if (bundle.slot.mode === 'spaced_recall_vault') {
    return (
      <IeltsRecallVaultClient
        studentFirstName={student.firstName}
        bundle={bundle}
      />
    );
  }

  return (
    <IeltsMockSimulatorClient
      studentFirstName={student.firstName}
      bundle={bundle}
    />
  );
}
