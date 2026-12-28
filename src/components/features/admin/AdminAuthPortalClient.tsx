'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowUpRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import '@/app/(public)/commercial.css';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useToast } from '@/components/ui/Toast';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import type { SystemUserRole } from '@/types/commercial';

export type AdminAuthPortalMode = 'bootstrap' | 'signin' | 'switch_account';

export interface AdminAuthPortalClientProps {
  initialMode: AdminAuthPortalMode;
  allowFirstTimeBootstrap: boolean;
  migration0018Ready: boolean;
  currentEmail?: string;
  currentRole?: SystemUserRole;
}

function formatRoleBadgeLabel(role: SystemUserRole | undefined): string {
  switch (role) {
    case 'super_admin':
      return 'Super Admin';
    case 'mualim_staff':
      return 'Mualim Staff';
    case 'teacher':
      return 'Teacher';
    case 'coordinator':
      return 'School Coordinator';
    case 'student':
    default:
      return 'Learner Account';
  }
}

export function AdminAuthPortalClient({
  initialMode,
  allowFirstTimeBootstrap,
  migration0018Ready,
  currentEmail,
  currentRole,
}: AdminAuthPortalClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AdminAuthPortalMode>(initialMode);
  const [bootstrapAllowed, setBootstrapAllowed] = useState<boolean>(
    allowFirstTimeBootstrap
  );

  // Sign-in form state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPassword, setShowSignInPassword] = useState(false);

  // One-time bootstrap form state
  const [bootstrapFullName, setBootstrapFullName] = useState('');
  const [bootstrapEmail, setBootstrapEmail] = useState('');
  const [bootstrapPassword, setBootstrapPassword] = useState('');
  const [showBootstrapPassword, setShowBootstrapPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSignOutAndSwitch() {
    setSigningOut(true);
    setErrorMsg(null);
    try {
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        await supabase.auth.signOut();
      }
      setMode(bootstrapAllowed ? 'bootstrap' : 'signin');
      router.refresh();
    } catch {
      setErrorMsg('Unable to sign out right now. Please refresh and retry.');
    } finally {
      setSigningOut(false);
    }
  }

  async function verifySuperAdminDestination(): Promise<boolean> {
    const destRes = await fetch('/api/auth/session-destination', {
      method: 'POST',
      cache: 'no-store',
    });
    const destPayload = (await destRes.json()) as {
      ok?: boolean;
      role?: SystemUserRole;
      error?: string;
    };

    if (!destRes.ok || !destPayload.ok || destPayload.role !== 'super_admin') {
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        await supabase.auth.signOut().catch(() => null);
      }
      setErrorMsg(
        'This account does not have Super-Admin privileges. Sign in with your Mualim Super-Admin email.'
      );
      return false;
    }

    return true;
  }

  async function handleAdminSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    const normalizedEmail = signInEmail.trim().toLowerCase();
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setErrorMsg('Please enter a valid Super-Admin email address.');
      return;
    }
    if (!signInPassword) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (!isSupabaseConfigured()) {
        showToast('Signed in to Mualim Administration Portal', 'success');
        router.refresh();
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: signInPassword,
      });

      if (authError) {
        setErrorMsg(
          'Invalid Super-Admin email or password. Please check your credentials and try again.'
        );
        return;
      }

      const verified = await verifySuperAdminDestination();
      if (!verified) return;

      showToast('Signed in to Mualim Administration Portal', 'success');
      router.refresh();
    } catch {
      setErrorMsg(
        'Network issue while verifying Super-Admin credentials. Please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFirstAdminBootstrap(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    const trimmedName = bootstrapFullName.trim();
    const normalizedEmail = bootstrapEmail.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      setErrorMsg('Please enter a valid Super-Admin email address.');
      return;
    }
    if (bootstrapPassword.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/admin-bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: trimmedName,
          email: normalizedEmail,
          password: bootstrapPassword,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        code?: string;
        email?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        if (payload.code === 'BOOTSTRAP_LOCKED') {
          setBootstrapAllowed(false);
          setMode('signin');
          setSignInEmail(normalizedEmail);
        }
        setErrorMsg(
          payload.error ?? 'Unable to create the first Super-Admin account.'
        );
        return;
      }

      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password: bootstrapPassword,
        });

        if (signInError) {
          setBootstrapAllowed(false);
          setMode('signin');
          setSignInEmail(normalizedEmail);
          setErrorMsg(
            'Super-Admin account created! Please sign in below with your new password.'
          );
          return;
        }

        const verified = await verifySuperAdminDestination();
        if (!verified) return;
      }

      showToast(
        'Primary Super-Admin account created — opening console',
        'success'
      );
      router.refresh();
    } catch {
      setErrorMsg(
        'Network issue while creating the primary Super-Admin account. Please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="admin-auth-shell">
      <header className="admin-portal-topbar">
        <div className="admin-portal-topbar-inner">
          <div className="admin-portal-brand-group">
            <Link
              href="/admin"
              className="public-shell-brand"
              aria-label="Mualim Administration Portal home"
            >
              <BrandLogo variant="lockup" size={36} surface="light" priority />
            </Link>
            <span className="admin-portal-role-badge">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Super Admin Security Gate</span>
            </span>
          </div>

          <nav
            className="admin-portal-nav"
            aria-label="Administration portal navigation"
          >
            <Link href="/dashboard" className="admin-portal-nav-link">
              <span>Learner Studio</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link href="/teacher" className="admin-portal-nav-link">
              <span>Teacher Portal</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link href="/login" className="admin-portal-nav-link">
              <span>Student &amp; Teacher Login</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="admin-auth-main">
        <section
          className="admin-auth-card"
          aria-label="Mualim Super Admin authentication"
        >
          <div className="admin-auth-header">
            <div className="admin-portal-eyebrow">
              <Lock size={14} aria-hidden="true" />
              <span>MUALIM-HQ · Dedicated Super-Admin Access</span>
            </div>
            <h1>Mualim Administration Portal</h1>
            <p className="admin-auth-subtitle">
              Manage partner schools, teachers, Mualim staff, PKR 5,000 monthly
              subscriptions, personal device resets, and authorized computer lab
              workstations.
            </p>
          </div>

          {!migration0018Ready ? (
            <div className="admin-auth-migration-warn" role="alert">
              <AlertTriangle size={18} aria-hidden="true" />
              <div>
                <div className="admin-auth-warn-title">
                  Database Migration 0018 Required
                </div>
                <p>
                  Paste{' '}
                  <code className="mono">
                    supabase/migrations/0018_admin_portal_trials_subscriptions_and_devices.sql
                  </code>{' '}
                  into your Supabase SQL Editor once before creating your first
                  Super-Admin account.
                </p>
              </div>
            </div>
          ) : null}

          {mode === 'switch_account' ? (
            <div className="admin-auth-switch-box">
              <div className="admin-auth-switch-head">
                <ShieldAlert size={20} aria-hidden="true" />
                <div>
                  <div className="admin-auth-switch-title">
                    Current Session Is Not a Super Admin
                  </div>
                  <p className="admin-auth-switch-copy">
                    You are currently signed in as{' '}
                    <strong className="mono">
                      {currentEmail || 'an active learner session'}
                    </strong>{' '}
                    ({formatRoleBadgeLabel(currentRole)}), which does not have
                    Super-Admin access to this console.
                  </p>
                </div>
              </div>

              {errorMsg ? (
                <div className="admin-error-banner" role="alert">
                  {errorMsg}
                </div>
              ) : null}

              <div className="admin-auth-switch-actions">
                <button
                  type="button"
                  className="admin-btn-primary admin-auth-submit-btn"
                  disabled={signingOut}
                  onClick={() => void handleSignOutAndSwitch()}
                >
                  {signingOut ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <LogOut size={16} aria-hidden="true" />
                  )}
                  <span>Sign Out &amp; Switch to Super-Admin Login</span>
                </button>

                <div className="admin-auth-quick-links">
                  <Link href="/dashboard" className="admin-btn-secondary">
                    Go to Learner Studio
                  </Link>
                  <Link href="/teacher" className="admin-btn-secondary">
                    Go to Teacher Portal
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <>
              {bootstrapAllowed ? (
                <div
                  className="admin-auth-mode-switch"
                  role="tablist"
                  aria-label="Super Admin access mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'bootstrap'}
                    className={`admin-auth-mode-pill ${mode === 'bootstrap' ? 'is-active' : ''}`}
                    onClick={() => {
                      setMode('bootstrap');
                      setErrorMsg(null);
                    }}
                  >
                    <UserPlus size={14} aria-hidden="true" />
                    <span>First-Time Admin Setup</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signin'}
                    className={`admin-auth-mode-pill ${mode === 'signin' ? 'is-active' : ''}`}
                    onClick={() => {
                      setMode('signin');
                      setErrorMsg(null);
                    }}
                  >
                    <KeyRound size={14} aria-hidden="true" />
                    <span>Super-Admin Sign In</span>
                  </button>
                </div>
              ) : null}

              {mode === 'bootstrap' && bootstrapAllowed ? (
                <form
                  onSubmit={(event) => void handleFirstAdminBootstrap(event)}
                  className="admin-form-stack"
                >
                  <div className="admin-auth-bootstrap-banner" role="status">
                    <Sparkles size={17} aria-hidden="true" />
                    <span>
                      Fresh Database Detected — Create your primary Super-Admin
                      account below. This one-time setup locks permanently as
                      soon as the first Super Admin is created.
                    </span>
                  </div>

                  <div className="admin-field-group">
                    <label
                      htmlFor="adminBootstrapFullName"
                      className="admin-field-label"
                    >
                      Full Name
                    </label>
                    <input
                      id="adminBootstrapFullName"
                      type="text"
                      className="admin-field-input"
                      placeholder="e.g. Shujat Ali Khan"
                      value={bootstrapFullName}
                      onChange={(e) => setBootstrapFullName(e.target.value)}
                      autoComplete="name"
                      required
                    />
                  </div>

                  <div className="admin-field-group">
                    <label
                      htmlFor="adminBootstrapEmail"
                      className="admin-field-label"
                    >
                      Super Admin Email
                    </label>
                    <input
                      id="adminBootstrapEmail"
                      type="email"
                      className="admin-field-input"
                      placeholder="founder@mualim.app"
                      value={bootstrapEmail}
                      onChange={(e) => setBootstrapEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>

                  <div className="admin-field-group">
                    <label
                      htmlFor="adminBootstrapPassword"
                      className="admin-field-label"
                    >
                      Create Password
                    </label>
                    <div className="admin-auth-password-wrap">
                      <input
                        id="adminBootstrapPassword"
                        type={showBootstrapPassword ? 'text' : 'password'}
                        className="admin-field-input admin-auth-password-input"
                        placeholder="At least 8 characters"
                        value={bootstrapPassword}
                        onChange={(e) => setBootstrapPassword(e.target.value)}
                        autoComplete="new-password"
                        minLength={8}
                        required
                      />
                      <button
                        type="button"
                        className="admin-auth-eye-btn"
                        aria-label={
                          showBootstrapPassword
                            ? 'Hide password'
                            : 'Show password'
                        }
                        onClick={() => setShowBootstrapPassword((prev) => !prev)}
                      >
                        {showBootstrapPassword ? (
                          <EyeOff size={16} aria-hidden="true" />
                        ) : (
                          <Eye size={16} aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {errorMsg ? (
                    <div className="admin-error-banner" role="alert">
                      {errorMsg}
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    className="admin-btn-primary admin-auth-submit-btn"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <Loader2
                        size={16}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <ShieldCheck size={16} aria-hidden="true" />
                    )}
                    <span>Create Super Admin Account</span>
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={(event) => void handleAdminSignIn(event)}
                  className="admin-form-stack"
                >
                  <div className="admin-field-group">
                    <label
                      htmlFor="adminSignInEmail"
                      className="admin-field-label"
                    >
                      Super Admin Email
                    </label>
                    <input
                      id="adminSignInEmail"
                      type="email"
                      className="admin-field-input"
                      placeholder="founder@mualim.app"
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>

                  <div className="admin-field-group">
                    <label
                      htmlFor="adminSignInPassword"
                      className="admin-field-label"
                    >
                      Password
                    </label>
                    <div className="admin-auth-password-wrap">
                      <input
                        id="adminSignInPassword"
                        type={showSignInPassword ? 'text' : 'password'}
                        className="admin-field-input admin-auth-password-input"
                        placeholder="Enter your Super Admin password"
                        value={signInPassword}
                        onChange={(e) => setSignInPassword(e.target.value)}
                        autoComplete="current-password"
                        required
                      />
                      <button
                        type="button"
                        className="admin-auth-eye-btn"
                        aria-label={
                          showSignInPassword ? 'Hide password' : 'Show password'
                        }
                        onClick={() => setShowSignInPassword((prev) => !prev)}
                      >
                        {showSignInPassword ? (
                          <EyeOff size={16} aria-hidden="true" />
                        ) : (
                          <Eye size={16} aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {errorMsg ? (
                    <div className="admin-error-banner" role="alert">
                      {errorMsg}
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    className="admin-btn-primary admin-auth-submit-btn"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <Loader2
                        size={16}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <KeyRound size={16} aria-hidden="true" />
                    )}
                    <span>Sign In to Admin Portal</span>
                  </button>
                </form>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
