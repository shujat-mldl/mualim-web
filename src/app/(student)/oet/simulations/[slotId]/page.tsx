import { notFound } from 'next/navigation';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { OetMockSimulatorClient } from '@/components/features/oet/OetMockSimulatorClient';
import { OetRecallVaultClient } from '@/components/features/oet/OetRecallVaultClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { OET_ERROR_GENOME_FAMILIES } from '@/lib/oet/blueprint';
import {
  getOetSimulationBundleBySlotId,
  resolveActiveOetProfession,
} from '@/lib/oet/queries';

export const dynamic = 'force-dynamic';

interface OetSimulationSearchParams {
  profession?: string | string[];
}

interface OetSimulationPageProps {
  params: Promise<{ slotId: string }>;
  searchParams?: Promise<OetSimulationSearchParams>;
}

export default async function OetSimulationPage({
  params,
  searchParams,
}: OetSimulationPageProps) {
  const [{ slotId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams ?? Promise.resolve<OetSimulationSearchParams>({}),
  ]);

  const rawProfession = resolvedSearchParams.profession;
  const professionOverride =
    rawProfession !== undefined
      ? resolveActiveOetProfession(rawProfession)
      : undefined;

  const [bundle, student, entitlementPassport] = await Promise.all([
    getOetSimulationBundleBySlotId(slotId, professionOverride),
    loadStudentShellProfile(),
    loadStudentEntitlementPassport(),
  ]);

  if (!bundle) {
    notFound();
  }

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'oet', kind: 'simulation_arena', slotId }}
      contentTitle={bundle.slot.title}
      hubHref="/oet"
      sampleLessonHref="/oet/lessons/o1-l1"
    >
      {bundle.slot.mode === 'spaced_recall_vault' ? (
        <OetRecallVaultClient
          studentFirstName={student.firstName}
          bundle={bundle}
          errorGenomeFamilies={OET_ERROR_GENOME_FAMILIES}
        />
      ) : (
        <OetMockSimulatorClient
          studentFirstName={student.firstName}
          bundle={bundle}
        />
      )}
    </VerticalSoftUpgradeGate>
  );
}
