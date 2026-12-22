import { notFound } from 'next/navigation';
import { OetMockSimulatorClient } from '@/components/features/oet/OetMockSimulatorClient';
import { OetRecallVaultClient } from '@/components/features/oet/OetRecallVaultClient';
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

  const [bundle, student] = await Promise.all([
    getOetSimulationBundleBySlotId(slotId, professionOverride),
    loadStudentShellProfile(),
  ]);

  if (!bundle) {
    notFound();
  }

  if (bundle.slot.mode === 'spaced_recall_vault') {
    return (
      <OetRecallVaultClient
        studentFirstName={student.firstName}
        bundle={bundle}
        errorGenomeFamilies={OET_ERROR_GENOME_FAMILIES}
      />
    );
  }

  return (
    <OetMockSimulatorClient
      studentFirstName={student.firstName}
      bundle={bundle}
    />
  );
}
