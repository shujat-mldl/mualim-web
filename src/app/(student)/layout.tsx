import type { ReactNode } from 'react';
import { IndependentTrialStatusBanner } from '@/components/features/commercial/IndependentTrialStatusBanner';
import {
  PersonalDeviceBlockedGate,
  PersonalDeviceClaimBridge,
} from '@/components/features/commercial/PersonalDeviceEnforcementClient';
import { AppShell } from '@/components/layout/AppShell';
import { inspectActiveStudentDeviceAccess } from '@/lib/admin/device-guard';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { loadStudentShellProfile } from '@/lib/dashboard/loader';

export const dynamic = 'force-dynamic';

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [student, entitlementPassport, deviceAccess] = await Promise.all([
    loadStudentShellProfile(),
    loadStudentEntitlementPassport(),
    inspectActiveStudentDeviceAccess(),
  ]);

  if (!deviceAccess.allowed) {
    return (
      <PersonalDeviceBlockedGate
        boundDeviceLabel={deviceAccess.boundDeviceLabel}
        boundAt={deviceAccess.boundAt}
        schoolName={student.schoolName}
        error={deviceAccess.error}
      />
    );
  }

  return (
    <AppShell student={student}>
      {deviceAccess.mode === 'personal_device_needs_cookie_claim' ? (
        <PersonalDeviceClaimBridge />
      ) : null}
      <IndependentTrialStatusBanner passport={entitlementPassport} />
      {children}
    </AppShell>
  );
}
