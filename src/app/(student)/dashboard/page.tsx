import { ConstellationExplorerClient } from '@/components/features/constellation/ConstellationExplorerClient';
import { loadConstellationDashboardViewModel } from '@/lib/dashboard/loader';

interface DashboardSearchParams {
  unit?: string | string[];
  view?: string | string[];
}

function firstParam(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<DashboardSearchParams>;
}) {
  const resolvedParams = searchParams ? await searchParams : {};
  const requestedUnit = firstParam(resolvedParams.unit);
  const requestedView = firstParam(resolvedParams.view);

  const data = await loadConstellationDashboardViewModel(requestedUnit);

  return (
    <ConstellationExplorerClient
      data={data}
      initialViewMode={requestedView === 'list' ? 'list' : 'map'}
    />
  );
}
