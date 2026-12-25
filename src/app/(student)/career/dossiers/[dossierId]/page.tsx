import { notFound } from 'next/navigation';
import { CareerDossierPageClient } from '@/components/features/career/CareerDossierPageClient';
import { CAREER_AUTHORED_PHRASEBOOK_DOSSIERS } from '@/lib/career/blueprint';

export const dynamic = 'force-dynamic';

interface CareerDossierPageProps {
  params: Promise<{ dossierId: string }>;
}

export default async function CareerDossierPage({
  params,
}: CareerDossierPageProps) {
  const { dossierId } = await params;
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
  );
}
