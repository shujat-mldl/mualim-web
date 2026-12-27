import { notFound } from 'next/navigation';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { IeltsMockSimulatorClient } from '@/components/features/ielts/IeltsMockSimulatorClient';
import { IeltsRecallVaultClient } from '@/components/features/ielts/IeltsRecallVaultClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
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

  const [bundle, student, entitlementPassport] = await Promise.all([
    getIeltsSimulationBundleBySlotId(slotId, preferredTrack),
    loadStudentShellProfile(),
    loadStudentEntitlementPassport(),
  ]);

  if (!bundle) {
    notFound();
  }

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'ielts', kind: 'simulation_arena', slotId }}
      contentTitle={bundle.slot.title}
      hubHref="/ielts"
      sampleLessonHref="/ielts/lessons/ielts-m1-l1"
    >
      {bundle.slot.mode === 'spaced_recall_vault' ? (
        <IeltsRecallVaultClient
          studentFirstName={student.firstName}
          bundle={bundle}
        />
      ) : (
        <IeltsMockSimulatorClient
          studentFirstName={student.firstName}
          bundle={bundle}
        />
      )}
    </VerticalSoftUpgradeGate>
  );
}
