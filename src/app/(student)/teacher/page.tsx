import type { Metadata } from 'next';
import { CoordinatorLicenseVoucherPanel } from '@/components/features/commercial/CoordinatorLicenseVoucherPanel';
import {
  TeacherAnalyticsClient,
  type ActivityFilter,
  type SortOption,
  type StageFilter,
} from '@/components/features/teacher/TeacherAnalyticsClient';
import { loadInstitutionalCommercialSummary } from '@/lib/commercial/queries';
import { loadTeacherDashboardViewModel } from '@/lib/teacher/loader';

export const metadata: Metadata = {
  title: 'Cohort & Lab Analytics',
};

function firstParam(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

function parseStageParam(raw: string | string[] | undefined): StageFilter {
  const value = firstParam(raw);
  if (
    value === 'Foundation' ||
    value === 'Developing' ||
    value === 'Intermediate' ||
    value === 'Advanced'
  ) {
    return value;
  }
  return 'ALL';
}

function parseActivityParam(
  raw: string | string[] | undefined
): ActivityFilter {
  return firstParam(raw) === 'needs_attention' ? 'needs_attention' : 'all';
}

function parseSortParam(raw: string | string[] | undefined): SortOption {
  const value = firstParam(raw);
  if (
    value === 'speaking_7d' ||
    value === 'speaking_total' ||
    value === 'lessons_mastered' ||
    value === 'avg_score' ||
    value === 'streak' ||
    value === 'name_asc'
  ) {
    return value;
  }
  return 'speaking_7d';
}

interface TeacherSearchParams {
  cohort?: string | string[];
  stage?: string | string[];
  status?: string | string[];
  sort?: string | string[];
}

export default async function TeacherAnalyticsPage({
  searchParams,
}: {
  searchParams?: Promise<TeacherSearchParams>;
}) {
  const [params, viewModel, commercialSummary] = await Promise.all([
    searchParams ?? Promise.resolve<TeacherSearchParams>({}),
    loadTeacherDashboardViewModel(),
    loadInstitutionalCommercialSummary(),
  ]);

  const rawCohort = firstParam(params.cohort);
  const initialCohort =
    rawCohort && viewModel.cohorts.includes(rawCohort) ? rawCohort : 'ALL';

  return (
    <>
      <TeacherAnalyticsClient
        data={viewModel}
        initialCohort={initialCohort}
        initialStage={parseStageParam(params.stage)}
        initialActivityFilter={parseActivityParam(params.status)}
        initialSortBy={parseSortParam(params.sort)}
      />
      {commercialSummary ? (
        <CoordinatorLicenseVoucherPanel initialSummary={commercialSummary} />
      ) : null}
    </>
  );
}
