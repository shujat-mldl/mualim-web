import type { Metadata } from 'next';
import { TeacherAnalyticsClient } from '@/components/features/teacher/TeacherAnalyticsClient';
import { loadTeacherDashboardViewModel } from '@/lib/teacher/loader';

export const metadata: Metadata = {
  title: 'Cohort & Lab Analytics',
};

export default async function TeacherAnalyticsPage() {
  const viewModel = await loadTeacherDashboardViewModel();

  return <TeacherAnalyticsClient data={viewModel} />;
}
