import { notFound } from 'next/navigation';
import { CareerHiringLoopSimulatorClient } from '@/components/features/career/CareerHiringLoopSimulatorClient';
import { CareerRecallVaultClient } from '@/components/features/career/CareerRecallVaultClient';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { CAREER_ERROR_GENOME_FAMILIES } from '@/lib/career/blueprint';
import {
  getCareerSimulationBundleBySlotId,
  resolveActiveCareerTrack,
} from '@/lib/career/queries';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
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

  const [bundle, student, entitlementPassport] = await Promise.all([
    getCareerSimulationBundleBySlotId(slotId, trackOverride),
    loadStudentShellProfile(),
    loadStudentEntitlementPassport(),
  ]);

  if (!bundle) {
    notFound();
  }

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'career', kind: 'simulation_arena', slotId }}
      contentTitle={bundle.slot.title}
      hubHref="/career"
      sampleLessonHref="/career/lessons/c1-l1"
    >
      {bundle.slot.mode === 'spaced_recall_vault' ? (
        <CareerRecallVaultClient
          studentFirstName={student.firstName}
          bundle={bundle}
          errorGenomeFamilies={CAREER_ERROR_GENOME_FAMILIES}
        />
      ) : (
        <CareerHiringLoopSimulatorClient
          studentFirstName={student.firstName}
          bundle={bundle}
        />
      )}
    </VerticalSoftUpgradeGate>
  );
}
