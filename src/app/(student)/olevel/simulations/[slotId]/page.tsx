import { notFound } from 'next/navigation';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { OlevelMockSimulatorClient } from '@/components/features/olevel/OlevelMockSimulatorClient';
import { OlevelRecallVaultClient } from '@/components/features/olevel/OlevelRecallVaultClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';
import { OLEVEL_ERROR_GENOME_FAMILIES } from '@/lib/olevel/mark-scheme-math';
import { getOlevelSimulationBundleBySlotId } from '@/lib/olevel/queries';
import type { OlevelMockFormId } from '@/types/olevel';

export const dynamic = 'force-dynamic';

interface OlevelSimulationSearchParams {
  track?: string | string[];
  form?: string | string[];
}

interface OlevelSimulationPageProps {
  params: Promise<{ slotId: string }>;
  searchParams?: Promise<OlevelSimulationSearchParams>;
}

export default async function OlevelSimulationPage({
  params,
  searchParams,
}: OlevelSimulationPageProps) {
  const [{ slotId }, resolvedSearch] = await Promise.all([
    params,
    searchParams ?? Promise.resolve<OlevelSimulationSearchParams>({}),
  ]);

  const rawForm = Array.isArray(resolvedSearch.form)
    ? resolvedSearch.form[0]
    : resolvedSearch.form;
  const initialFormId: OlevelMockFormId =
    rawForm === 'form_b' ? 'form_b' : 'form_a';

  const [bundle, student, entitlementPassport] = await Promise.all([
    getOlevelSimulationBundleBySlotId(slotId, {
      trackParam: resolvedSearch.track,
      formParam: initialFormId,
    }),
    loadStudentShellProfile(),
    loadStudentEntitlementPassport(),
  ]);

  if (!bundle) {
    notFound();
  }

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'olevel', kind: 'simulation_arena', slotId }}
      contentTitle={bundle.slot.title}
      hubHref="/olevel"
      sampleLessonHref="/olevel/lessons/ob1-l1"
    >
      {bundle.slot.mode === 'spaced_recall_vault' ? (
        <OlevelRecallVaultClient
          studentFirstName={student.firstName}
          bundle={bundle}
          errorGenomeFamilies={OLEVEL_ERROR_GENOME_FAMILIES}
        />
      ) : (
        <OlevelMockSimulatorClient
          studentFirstName={student.firstName}
          bundle={bundle}
          initialFormId={initialFormId}
        />
      )}
    </VerticalSoftUpgradeGate>
  );
}
