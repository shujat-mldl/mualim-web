import type { ReactNode } from 'react';
import { IndependentTrialStatusBanner } from '@/components/features/commercial/IndependentTrialStatusBanner';
import { AppShell } from '@/components/layout/AppShell';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';

export const dynamic = 'force-dynamic';

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [student, entitlementPassport] = await Promise.all([
    loadStudentShellProfile(),
    loadStudentEntitlementPassport(),
  ]);

  return (
    <AppShell student={student}>
      <IndependentTrialStatusBanner passport={entitlementPassport} />
      {children}
    </AppShell>
  );
}
