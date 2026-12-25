import { notFound } from 'next/navigation';
import { OetDossierPageClient } from '@/components/features/oet/OetDossierPageClient';
import { OET_MODULE_CATALOG } from '@/lib/oet/blueprint';

export const dynamic = 'force-dynamic';

interface OetDossierPageProps {
  params: Promise<{ dossierId: string }>;
}

export default async function OetDossierPage({ params }: OetDossierPageProps) {
  const { dossierId } = await params;
  const o7 = OET_MODULE_CATALOG.find((m) => m.id === 'o7');
  const dossiers = o7?.specialtyDossiers ?? [];
  const idx = dossiers.findIndex((d) => d.id === dossierId);

  if (idx < 0) {
    notFound();
  }

  const dossier = dossiers[idx]!;
  const prevDossier = idx > 0 ? dossiers[idx - 1]! : null;
  const nextDossier = idx < dossiers.length - 1 ? dossiers[idx + 1]! : null;

  return (
    <OetDossierPageClient
      dossier={dossier}
      totalDossiers={dossiers.length}
      prevDossier={
        prevDossier
          ? { id: prevDossier.id, title: prevDossier.specialtyTitle }
          : null
      }
      nextDossier={
        nextDossier
          ? { id: nextDossier.id, title: nextDossier.specialtyTitle }
          : null
      }
    />
  );
}
