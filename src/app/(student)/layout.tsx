import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';

export const dynamic = 'force-dynamic';

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const student = await loadStudentShellProfile();

  return <AppShell student={student}>{children}</AppShell>;
}
