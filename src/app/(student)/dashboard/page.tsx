import { TodayStudioClient } from '@/components/features/today/TodayStudioClient';
import { loadTodayStudioViewModel } from '@/lib/dashboard/loader';

interface DashboardSearchParams {
  unit?: string | string[];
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

  const data = await loadTodayStudioViewModel(requestedUnit);

  return <TodayStudioClient data={data} />;
}
