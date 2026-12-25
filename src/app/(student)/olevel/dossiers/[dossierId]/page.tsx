import { notFound } from 'next/navigation';
import { OlevelDossierPageClient } from '@/components/features/olevel/OlevelDossierPageClient';
import { OB7_GENRE_DOSSIERS } from '@/lib/olevel/blueprint';

export const dynamic = 'force-dynamic';

interface OlevelDossierPageProps {
  params: Promise<{ dossierId: string }>;
}

export default async function OlevelDossierPage({
  params,
}: OlevelDossierPageProps) {
  const { dossierId } = await params;
  const idx = OB7_GENRE_DOSSIERS.findIndex((d) => d.id === dossierId);

  if (idx < 0) {
    notFound();
  }

  const dossier = OB7_GENRE_DOSSIERS[idx]!;
  const prevDossier = idx > 0 ? OB7_GENRE_DOSSIERS[idx - 1]! : null;
  const nextDossier =
    idx < OB7_GENRE_DOSSIERS.length - 1 ? OB7_GENRE_DOSSIERS[idx + 1]! : null;

  return (
    <OlevelDossierPageClient
      dossier={dossier}
      totalDossiers={OB7_GENRE_DOSSIERS.length}
      prevDossier={
        prevDossier ? { id: prevDossier.id, title: prevDossier.title } : null
      }
      nextDossier={
        nextDossier ? { id: nextDossier.id, title: nextDossier.title } : null
      }
    />
  );
}
