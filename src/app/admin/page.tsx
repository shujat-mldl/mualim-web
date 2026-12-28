import Link from 'next/link';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import '@/app/(public)/commercial.css';
import { AdminAuthPortalClient } from '@/components/features/admin/AdminAuthPortalClient';
import { AdminPortalClient } from '@/components/features/admin/AdminPortalClient';
import { BrandLogo } from '@/components/ui/BrandLogo';
import {
  requireSuperAdminPageSession,
  resolveSuperAdminPortalGateState,
} from '@/lib/admin/auth';
import { loadAdminPortalDashboardData } from '@/lib/admin/queries';

export const dynamic = 'force-dynamic';

export default async function AdminPortalPage() {
  const gate = await resolveSuperAdminPortalGateState();

  if (gate.status === 'unauthenticated') {
    return (
      <AdminAuthPortalClient
        initialMode={gate.allowFirstTimeBootstrap ? 'bootstrap' : 'signin'}
        allowFirstTimeBootstrap={gate.allowFirstTimeBootstrap}
        migration0018Ready={gate.migration0018Ready}
      />
    );
  }

  if (gate.status === 'forbidden_role') {
    return (
      <AdminAuthPortalClient
        initialMode="switch_account"
        allowFirstTimeBootstrap={gate.allowFirstTimeBootstrap}
        migration0018Ready={true}
        currentEmail={gate.session.email}
        currentRole={gate.session.role}
      />
    );
  }

  const adminCtx = await requireSuperAdminPageSession();
  const dashboardData = await loadAdminPortalDashboardData(adminCtx);

  return (
    <div className="admin-portal-shell">
      <header className="admin-portal-topbar">
        <div className="admin-portal-topbar-inner">
          <div className="admin-portal-brand-group">
            <Link
              href="/admin"
              className="public-shell-brand"
              aria-label="Mualim Administration Portal home"
            >
              <BrandLogo variant="lockup" size={34} surface="light" priority />
            </Link>
            <span className="admin-portal-role-badge">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Super Admin</span>
            </span>
          </div>

          <nav
            className="admin-portal-nav"
            aria-label="Super Admin portal navigation"
          >
            <Link href="/dashboard" className="admin-portal-nav-link">
              <span>Learner Studio</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link href="/teacher" className="admin-portal-nav-link">
              <span>Teacher Portal</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="admin-portal-main">
        <section className="admin-portal-hero">
          <div className="admin-portal-hero-copy">
            <div className="admin-portal-eyebrow">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>
                {adminCtx.schoolCode || 'MUALIM-HQ'} · Operational Console
              </span>
            </div>
            <h1>Mualim Administration Portal</h1>
            <p className="admin-portal-hero-lead">
              Register partner schools and teachers, provision unrestricted
              Mualim staff, manage independent 15-day trials and PKR 5,000
              monthly subscriptions, and control personal device resets and lab
              workstations.
            </p>
          </div>

          <div className="admin-portal-identity-card">
            <div className="admin-portal-identity-label">Signed in as</div>
            <div className="admin-portal-identity-name">
              {adminCtx.fullName}
            </div>
            <div className="admin-portal-identity-meta mono">
              {adminCtx.email}
            </div>
          </div>
        </section>

        <AdminPortalClient
          adminSession={adminCtx}
          initialData={dashboardData}
        />
      </main>
    </div>
  );
}
