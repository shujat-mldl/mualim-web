import { notFound } from 'next/navigation';
import { IeltsDossierPageClient } from '@/components/features/ielts/IeltsDossierPageClient';
import { getIeltsHubCatalogData } from '@/lib/ielts/queries';
import type { IeltsAuthoredThemeDossierEntry } from '@/types/ielts';

export const dynamic = 'force-dynamic';

interface IeltsDossierPageProps {
  params: Promise<{ dossierId: string }>;
}

export default async function IeltsDossierPage({
  params,
}: IeltsDossierPageProps) {
  const { dossierId } = await params;
  const catalog = await getIeltsHubCatalogData();
  const m7 = catalog.modules.find((m) => m.id === 'm7');
  const authoredDossiers = (m7?.themeDossiers ?? []).filter(
    (d): d is IeltsAuthoredThemeDossierEntry & { isAuthored: true } =>
      d.isAuthored
  );

  const idx = authoredDossiers.findIndex((d) => d.id === dossierId);
  if (idx < 0) {
    notFound();
  }

  const dossier = authoredDossiers[idx]!;
  const prevDossier = idx > 0 ? authoredDossiers[idx - 1]! : null;
  const nextDossier =
    idx < authoredDossiers.length - 1 ? authoredDossiers[idx + 1]! : null;

  return (
    <IeltsDossierPageClient
      dossier={dossier}
      totalDossiers={authoredDossiers.length}
      prevDossier={
        prevDossier ? { id: prevDossier.id, title: prevDossier.title } : null
      }
      nextDossier={
        nextDossier ? { id: nextDossier.id, title: nextDossier.title } : null
      }
    />
  );
}
