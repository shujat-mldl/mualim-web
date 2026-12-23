import { notFound } from 'next/navigation';
import { CareerHiringLoopSimulatorClient } from '@/components/features/career/CareerHiringLoopSimulatorClient';
import { CareerRecallVaultClient } from '@/components/features/career/CareerRecallVaultClient';
import { CAREER_ERROR_GENOME_FAMILIES } from '@/lib/career/blueprint';
import {
  getCareerSimulationBundleBySlotId,
  resolveActiveCareerTrack,
} from '@/lib/career/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';

export const dynamic = 'force-dynamic';

interface CareerSimulationSearchParams {
  track?: string | string[];
}

interface CareerSimulationPageProps {
  params: Promise<{ slotId: string }>;
  searchParams?: Promise<CareerSimulationSearchParams>;
}

export default async function CareerSimulationPage({
  params,
  searchParams,
}: CareerSimulationPageProps) {
  const [{ slotId }, resolvedSearch] = await Promise.all([
    params,
    searchParams ?? Promise.resolve<CareerSimulationSearchParams>({}),
  ]);

  const rawTrack = resolvedSearch.track;
  const trackOverride =
    rawTrack !== undefined ? resolveActiveCareerTrack(rawTrack) : undefined;

  const [bundle, student] = await Promise.all([
    getCareerSimulationBundleBySlotId(slotId, trackOverride),
    loadStudentShellProfile(),
  ]);

  if (!bundle) {
    notFound();
  }

  if (bundle.slot.mode === 'spaced_recall_vault') {
    return (
      <CareerRecallVaultClient
        studentFirstName={student.firstName}
        bundle={bundle}
        errorGenomeFamilies={CAREER_ERROR_GENOME_FAMILIES}
      />
    );
  }

  return (
    <CareerHiringLoopSimulatorClient
      studentFirstName={student.firstName}
      bundle={bundle}
    />
  );
}
