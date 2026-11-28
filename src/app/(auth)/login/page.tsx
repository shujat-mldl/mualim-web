'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { SHARED_LAB_STORAGE_KEY } from '@/components/layout/SharedLabGuard';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useToast } from '@/components/ui/Toast';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import type { SchoolSummary } from '@/types/domain';

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [schoolCode, setSchoolCode] = useState('');
  const [verifiedSchool, setVerifiedSchool] = useState<SchoolSummary | null>(
    null
  );
  const [schoolError, setSchoolError] = useState<string | null>(null);
  const [verifyingSchool, setVerifyingSchool] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sharedLabMode, setSharedLabMode] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function verifySchoolCode(codeToCheck: string): Promise<SchoolSummary | null> {
    const trimmed = codeToCheck.trim().toUpperCase();
    if (!trimmed) {
      setVerifiedSchool(null);
      setSchoolError('Enter your school code (e.g. LHR-094).');
      return null;
    }

    setVerifyingSchool(true);
    setSchoolError(null);

    try {
      const response = await fetch('/api/auth/verify-school', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolCode: trimmed }),
      });

      const payload = (await response.json()) as
        | SchoolSummary
        | { error?: string };

      if (!response.ok || !('id' in payload)) {
        setVerifiedSchool(null);
        setSchoolError(
          'error' in payload && payload.error
            ? payload.error
            : 'School code could not be verified.'
        );
        return null;
      }

      setSchoolCode(payload.code);
      setVerifiedSchool(payload);
      setSchoolError(null);
      return payload;
    } catch {
      setVerifiedSchool(null);
      setSchoolError('Network issue while verifying school code. Please retry.');
      return null;
    } finally {
      setVerifyingSchool(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const activeSchool =
      verifiedSchool &&
      verifiedSchool.code === schoolCode.trim().toUpperCase()
        ? verifiedSchool
        : await verifySchoolCode(schoolCode);

    if (!activeSchool) {
      return;
    }

    if (!email.trim() || !password) {
      setFormError('Please enter your school email and password.');
      return;
    }

    setSubmitting(true);

    try {
      try {
        window.sessionStorage.setItem(
          SHARED_LAB_STORAGE_KEY,
          sharedLabMode ? 'true' : 'false'
        );
      } catch {
        // Ignore storage errors if blocked.
      }

      if (!isSupabaseConfigured()) {
        if (process.env.NODE_ENV === 'production') {
          setFormError(
            'Authentication service is not configured. Please contact your school lab administrator.'
          );
          return;
        }
        showToast(
          `Signed in to ${activeSchool.name} (local development preview)`,
          'success'
        );
        router.push('/dashboard');
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (authError || !authData.user) {
        setFormError(
          authError?.message ?? 'Invalid student email or password.'
        );
        return;
      }

      // Enforce multi-school tenancy: student profile must match verified school
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('school_id')
        .eq('id', authData.user.id)
        .maybeSingle();

      if (profileError || !profile || profile.school_id !== activeSchool.id) {
        await supabase.auth.signOut();
        setFormError(
          'This student account does not belong to the verified school code.'
        );
        return;
      }

      showToast(`Welcome back to ${activeSchool.name}`, 'success');
      router.push('/dashboard');
      router.refresh();
    } catch {
      setFormError('Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-layout">
      <section className="login-hero">
        <svg
          className="login-hero-pattern"
          viewBox="0 0 600 600"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="archGrid"
              width="80"
              height="80"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 10 70 V 35 A 30 30 0 0 1 70 35 V 70"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <circle
                cx="40"
                cy="40"
                r="6"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#archGrid)" />
        </svg>

        <div className="login-hero-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <BrandLogo size={34} />
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-plus-jakarta-sans), sans-serif',
                  fontSize: '21px',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                }}
              >
                Mualim
              </div>
              <div
                style={{
                  fontSize: '11px',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: '#99F6E4',
                  fontWeight: 600,
                }}
              >
                Speaking-First English Lab
              </div>
            </div>
          </div>

          <h1>Build real English fluency in every school lab session.</h1>
          <p>
            One unified English learning platform designed for Pakistani schools
            — guiding learners smoothly from <strong>Foundation</strong> to{' '}
            <strong>Advanced</strong> proficiency through structured lessons,
            writing and grammar practice, and an AI speaking coach.
          </p>

          <div className="speaking-ratio-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '12.5px',
                fontWeight: 600,
              }}
            >
              <span>Speaking-First Lab Standard (60-Min Session)</span>
              <span style={{ color: '#5EEAD4' }}>At least 50% Speaking</span>
            </div>

            <div
              className="ratio-bar-multi"
              role="img"
              aria-label="55% Speaking, 33% Writing and Grammar, 12% Listening"
            >
              <div style={{ width: '55%', background: '#2DD4BF' }} />
              <div style={{ width: '33%', background: '#94A3B8' }} />
              <div style={{ width: '12%', background: '#FBBF24' }} />
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '14px',
                fontSize: '12px',
                color: '#CCFBF1',
              }}
            >
              <span>● 33 min Active Speaking</span>
              <span>● 20 min Writing &amp; Grammar</span>
              <span>● 7 min Listening &amp; Vocabulary</span>
            </div>
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap',
            marginTop: '28px',
          }}
        >
          <span
            className="badge"
            style={{
              background: 'rgba(255, 255, 255, 0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255, 255, 255, 0.2)',
            }}
          >
            Foundation → Advanced Progression
          </span>
          <span
            className="badge"
            style={{
              background: 'rgba(255, 255, 255, 0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255, 255, 255, 0.2)',
            }}
          >
            School Computer Lab Ready
          </span>
        </div>
      </section>

      <section className="login-form-side">
        <div className="login-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '18px',
              gap: '12px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '22px', fontWeight: 800 }}>
                Sign in to Mualim
              </h2>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--ink-500)',
                  marginTop: '3px',
                }}
              >
                Enter your school code and student details to begin
              </p>
            </div>
            <span className="badge badge-teal">Student Portal</span>
          </div>

          <form
            onSubmit={handleSubmit}
            autoComplete={sharedLabMode ? 'off' : 'on'}
            noValidate
          >
            <div className="form-group">
              <label className="form-label" htmlFor="schoolCodeInput">
                School Code
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  id="schoolCodeInput"
                  className="form-input mono"
                  type="text"
                  placeholder="e.g. LHR-094"
                  value={schoolCode}
                  onChange={(event) => {
                    setSchoolCode(event.target.value.toUpperCase());
                    if (verifiedSchool) setVerifiedSchool(null);
                    if (schoolError) setSchoolError(null);
                  }}
                  onBlur={() => {
                    if (schoolCode.trim()) {
                      void verifySchoolCode(schoolCode);
                    }
                  }}
                  autoComplete="organization"
                  required
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={verifyingSchool || !schoolCode.trim()}
                  onClick={() => void verifySchoolCode(schoolCode)}
                >
                  {verifyingSchool ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    'Verify'
                  )}
                </button>
              </div>

              {verifiedSchool ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '12px',
                    color: 'var(--teal-700)',
                    marginTop: '6px',
                    fontWeight: 600,
                  }}
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>Verified: {verifiedSchool.name}</span>
                </div>
              ) : null}

              {schoolError ? (
                <div
                  role="alert"
                  style={{
                    fontSize: '12px',
                    color: 'var(--crimson-700)',
                    marginTop: '6px',
                    fontWeight: 500,
                  }}
                >
                  {schoolError}
                </div>
              ) : null}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="studentIdInput">
                Student ID or School Email
              </label>
              <input
                id="studentIdInput"
                className="form-input"
                type="email"
                placeholder="student@school.edu.pk"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete={sharedLabMode ? 'off' : 'username'}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="passwordInput">
                Password
              </label>
              <input
                id="passwordInput"
                className="form-input"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={sharedLabMode ? 'off' : 'current-password'}
                required
              />
            </div>

            <label className="checkbox-card">
              <input
                id="sharedLabToggle"
                type="checkbox"
                checked={sharedLabMode}
                onChange={(event) => setSharedLabMode(event.target.checked)}
              />
              <div>
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: 'var(--amber-700)',
                  }}
                >
                  Shared Computer Lab Mode
                </div>
                <div style={{ fontSize: '12px', color: 'var(--ink-700)' }}>
                  Automatically signs you out after 10 minutes of inactivity to
                  protect your account on shared school computers.
                </div>
              </div>
            </label>

            {formError ? (
              <div
                role="alert"
                style={{
                  background: 'var(--crimson-50)',
                  border: '1px solid var(--crimson-200)',
                  color: 'var(--crimson-700)',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  fontSize: '13px',
                  marginBottom: '14px',
                }}
              >
                {formError}
              </div>
            ) : null}

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Signing In…</span>
                </>
              ) : (
                <>
                  <span>Sign In as Student</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
