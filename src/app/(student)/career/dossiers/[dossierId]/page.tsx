import { notFound } from 'next/navigation';
import { CareerDossierPageClient } from '@/components/features/career/CareerDossierPageClient';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { CAREER_AUTHORED_PHRASEBOOK_DOSSIERS } from '@/lib/career/blueprint';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';

export const dynamic = 'force-dynamic';

interface CareerDossierPageProps {
  params: Promise<{ dossierId: string }>;
}

export default async function CareerDossierPage({
  params,
}: CareerDossierPageProps) {
  const [{ dossierId }, entitlementPassport] = await Promise.all([
    params,
    loadStudentEntitlementPassport(),
  ]);
  const idx = CAREER_AUTHORED_PHRASEBOOK_DOSSIERS.findIndex(
    (d) => d.id === dossierId
  );
  if (idx < 0) {
    notFound();
  }

  const dossier = CAREER_AUTHORED_PHRASEBOOK_DOSSIERS[idx]!;
  const prevDossier =
    idx > 0 ? CAREER_AUTHORED_PHRASEBOOK_DOSSIERS[idx - 1]! : null;
  const nextDossier =
    idx < CAREER_AUTHORED_PHRASEBOOK_DOSSIERS.length - 1
      ? CAREER_AUTHORED_PHRASEBOOK_DOSSIERS[idx + 1]!
      : null;

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'career', kind: 'dossier', dossierIndex: idx + 1 }}
      contentTitle={dossier.dossierTitle}
      hubHref="/career"
      sampleLessonHref="/career/lessons/c1-l1"
    >
      <CareerDossierPageClient
        dossier={dossier}
        totalDossiers={CAREER_AUTHORED_PHRASEBOOK_DOSSIERS.length}
        prevDossier={
          prevDossier
            ? { id: prevDossier.id, title: prevDossier.dossierTitle }
            : null
        }
        nextDossier={
          nextDossier
            ? { id: nextDossier.id, title: nextDossier.dossierTitle }
            : null
        }
      />
    </VerticalSoftUpgradeGate>
  );
}
