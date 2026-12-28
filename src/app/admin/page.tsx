import Link from 'next/link';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Laptop,
  ShieldCheck,
  Users,
} from 'lucide-react';
import '@/app/(public)/commercial.css';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { requireSuperAdminPageSession } from '@/lib/admin/auth';
import {
  INDEPENDENT_MONTHLY_PRICE_PKR,
  INDEPENDENT_TRIAL_DAYS,
} from '@/types/commercial';

export const dynamic = 'force-dynamic';

export default async function AdminPortalPage() {
  const adminCtx = await requireSuperAdminPageSession();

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
                {adminCtx.schoolCode || 'MUALIM-HQ'} · Phase 1 Foundation Ready
              </span>
            </div>
            <h1>Mualim Administration Portal</h1>
            <p className="admin-portal-hero-lead">
              Central governance console for SpeakUp partner schools, teachers,
              Mualim staff, independent learner subscriptions, and school lab or
              personal device bindings.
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
            <div className="admin-portal-identity-pill">
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>
                {adminCtx.isDevPreview
                  ? 'Local Preview Super Admin'
                  : 'Verified Super Admin Session'}
              </span>
            </div>
          </div>
        </section>

        <section
          className="admin-portal-section"
          aria-label="Phase 1 schema and security readiness"
        >
          <div className="admin-portal-section-head">
            <h2>Platform Governance Foundations</h2>
            <span className="admin-portal-status-pill">
              Migration 0018 &amp; Auth Active
            </span>
          </div>

          <div className="admin-portal-cards-grid">
            <article className="admin-portal-card">
              <div className="admin-portal-card-icon tone-teal">
                <Building2 size={18} aria-hidden="true" />
              </div>
              <div className="admin-portal-card-title">
                Schools &amp; Tenant Classification
              </div>
              <p className="admin-portal-card-desc">
                Schema supports institutional schools, the reserved independent
                learner pool, and Mualim HQ with active-status pausing and
                permanent server-role grants.
              </p>
              <div className="admin-portal-card-meta">
                Ready for Phase 2 School Provisioning
              </div>
            </article>

            <article className="admin-portal-card">
              <div className="admin-portal-card-icon tone-emerald">
                <Users size={18} aria-hidden="true" />
              </div>
              <div className="admin-portal-card-title">
                5-Role Access &amp; Mualim Staff
              </div>
              <p className="admin-portal-card-desc">
                Role routing separates Super Admins, Teachers, Coordinators,
                Mualim Staff, and Students with allowlisted founder
                auto-bootstrap protection.
              </p>
              <div className="admin-portal-card-meta">
                Ready for Phase 2 Teacher &amp; Staff Forms
              </div>
            </article>

            <article className="admin-portal-card">
              <div className="admin-portal-card-icon tone-amber">
                <CreditCard size={18} aria-hidden="true" />
              </div>
              <div className="admin-portal-card-title">
                Independent Learner Subscriptions
              </div>
              <p className="admin-portal-card-desc">
                Self-registered independent learners start with a{' '}
                {INDEPENDENT_TRIAL_DAYS}-day full-access trial followed by PKR{' '}
                {INDEPENDENT_MONTHLY_PRICE_PKR.toLocaleString('en-US')}/month
                full subscription billing.
              </p>
              <div className="admin-portal-card-meta">
                Ready for Phase 2 Subscription Controls
              </div>
            </article>

            <article className="admin-portal-card">
              <div className="admin-portal-card-icon tone-teal">
                <Laptop size={18} aria-hidden="true" />
              </div>
              <div className="admin-portal-card-title">
                Lab Workstations &amp; Personal Devices
              </div>
              <p className="admin-portal-card-desc">
                Database enforces one personal device binding per student
                alongside authorized school lab PCs with strictly Admin-only
                device reset authority.
              </p>
              <div className="admin-portal-card-meta">
                Ready for Phase 2 Device Management
              </div>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}
