import { notFound } from 'next/navigation';
import { VerticalSoftUpgradeGate } from '@/components/features/commercial/VerticalSoftUpgradeGate';
import { OlevelDossierPageClient } from '@/components/features/olevel/OlevelDossierPageClient';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { OB7_GENRE_DOSSIERS } from '@/lib/olevel/blueprint';
import { loadOlevelDossierPageState } from '@/lib/olevel/queries';

export const dynamic = 'force-dynamic';

interface OlevelDossierPageProps {
  params: Promise<{ dossierId: string }>;
}

export default async function OlevelDossierPage({
  params,
}: OlevelDossierPageProps) {
  const [{ dossierId }, entitlementPassport, dossierState] = await Promise.all([
    params,
    loadStudentEntitlementPassport(),
    params.then(({ dossierId: id }) => loadOlevelDossierPageState(id)),
  ]);
  const idx = OB7_GENRE_DOSSIERS.findIndex((d) => d.id === dossierId);

  if (idx < 0) {
    notFound();
  }

  const dossier = OB7_GENRE_DOSSIERS[idx]!;
  const prevDossier = idx > 0 ? OB7_GENRE_DOSSIERS[idx - 1]! : null;
  const nextDossier =
    idx < OB7_GENRE_DOSSIERS.length - 1 ? OB7_GENRE_DOSSIERS[idx + 1]! : null;

  return (
    <VerticalSoftUpgradeGate
      initialPassport={entitlementPassport}
      target={{ pillar: 'olevel', kind: 'dossier', dossierIndex: idx + 1 }}
      contentTitle={dossier.title}
      hubHref="/olevel"
      sampleLessonHref="/olevel/lessons/ob1-l1"
    >
      <OlevelDossierPageClient
        dossier={dossier}
        totalDossiers={OB7_GENRE_DOSSIERS.length}
        prevDossier={
          prevDossier ? { id: prevDossier.id, title: prevDossier.title } : null
        }
        nextDossier={
          nextDossier ? { id: nextDossier.id, title: nextDossier.title } : null
        }
        initialUrduSupport={dossierState.initialUrduSupport}
        initialForgeMastered={dossierState.initialForgeMastered}
      />
    </VerticalSoftUpgradeGate>
  );
}
