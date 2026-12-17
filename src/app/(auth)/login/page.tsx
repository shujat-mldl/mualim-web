'use client';

import {
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Mic,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { SHARED_LAB_STORAGE_KEY } from '@/components/layout/SharedLabGuard';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useToast } from '@/components/ui/Toast';
import {
  normalizeStudentLoginEmail,
  shouldSkipBlurSchoolVerify,
} from '@/lib/auth/student-identifier';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import type { SchoolSummary } from '@/types/domain';

type AuthMode = 'signin' | 'signup';

const AUTH_FETCH_TIMEOUT_MS = 15_000;
const AUTH_TIMEOUT_MESSAGE =
  'School network took too long to respond. Please check Wi-Fi and try again.';

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = AUTH_FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function resolvePostAuthRedirect(isSchoolStaff: boolean): string {
  const fallback = isSchoolStaff ? '/teacher' : '/dashboard';
  if (typeof window === 'undefined') {
    return fallback;
  }
  const rawNext = new URLSearchParams(window.location.search).get('next');
  if (!rawNext) {
    return fallback;
  }
  const candidate = rawNext.trim();
  if (
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate === '/login' ||
    candidate.startsWith('/login?') ||
    candidate.startsWith('/login/')
  ) {
    return fallback;
  }
  if (
    !isSchoolStaff &&
    (candidate === '/teacher' || candidate.startsWith('/teacher/'))
  ) {
    return fallback;
  }
  return candidate;
}

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [authMode, setAuthMode] = useState<AuthMode>('signin');

  const [schoolCode, setSchoolCode] = useState('');
  const [verifiedSchool, setVerifiedSchool] = useState<SchoolSummary | null>(
    null
  );
  const [schoolError, setSchoolError] = useState<string | null>(null);
  const [lastFailedSchoolCode, setLastFailedSchoolCode] = useState<
    string | null
  >(null);
  const [verifyingSchool, setVerifyingSchool] = useState(false);
  const inFlightVerifyRef = useRef<{
    code: string;
    promise: Promise<SchoolSummary | null>;
  } | null>(null);

  const [fullName, setFullName] = useState('');
  const [cohortLabel, setCohortLabel] = useState('Cohort A');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [sharedLabMode, setSharedLabMode] = useState(true);

  const [formError, setFormError] = useState<string | null>(null);
  const [showSignInShortcut, setShowSignInShortcut] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const signInTabRef = useRef<HTMLButtonElement | null>(null);
  const signUpTabRef = useRef<HTMLButtonElement | null>(null);

  function handleModeChange(nextMode: AuthMode) {
    if (nextMode === authMode) return;
    setAuthMode(nextMode);
    setFormError(null);
    setShowSignInShortcut(false);
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  }

  function handleAuthTabKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    let nextMode: AuthMode | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      nextMode = authMode === 'signin' ? 'signup' : 'signin';
    } else if (event.key === 'Home') {
      nextMode = 'signin';
    } else if (event.key === 'End') {
      nextMode = 'signup';
    }
    if (!nextMode) return;
    event.preventDefault();
    handleModeChange(nextMode);
    if (nextMode === 'signin') {
      signInTabRef.current?.focus();
    } else {
      signUpTabRef.current?.focus();
    }
  }

  function persistSharedLabPreference() {
    try {
      window.sessionStorage.setItem(
        SHARED_LAB_STORAGE_KEY,
        sharedLabMode ? 'true' : 'false'
      );
    } catch {
      // Ignore storage errors if blocked.
    }
  }

  async function verifySchoolCode(
    codeToCheck: string
  ): Promise<SchoolSummary | null> {
    const trimmed = codeToCheck.trim().toUpperCase();
    if (!trimmed) {
      setVerifiedSchool(null);
      setSchoolError('Enter your school code (e.g. LHR-094).');
      return null;
    }

    if (trimmed.length < 3 || trimmed.length > 32) {
      setVerifiedSchool(null);
      setSchoolError(
        trimmed.length < 3
          ? 'Enter a valid school code (e.g. LHR-094).'
          : 'School code is too long.'
      );
      setLastFailedSchoolCode(trimmed);
      return null;
    }

    if (verifiedSchool && verifiedSchool.code === trimmed) {
      setSchoolError(null);
      return verifiedSchool;
    }

    if (inFlightVerifyRef.current && inFlightVerifyRef.current.code === trimmed) {
      return inFlightVerifyRef.current.promise;
    }

    const promise = (async (): Promise<SchoolSummary | null> => {
      setVerifyingSchool(true);
      setSchoolError(null);

      try {
        const response = await fetchWithTimeout('/api/auth/verify-school', {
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
          if (response.status === 400 || response.status === 404) {
            setLastFailedSchoolCode(trimmed);
          } else {
            setLastFailedSchoolCode(null);
          }
          return null;
        }

        setSchoolCode(payload.code);
        setVerifiedSchool(payload);
        setSchoolError(null);
        setLastFailedSchoolCode(null);
        return payload;
      } catch (error) {
        const isAbort =
          error instanceof Error && error.name === 'AbortError';
        setVerifiedSchool(null);
        setSchoolError(
          isAbort
            ? AUTH_TIMEOUT_MESSAGE
            : 'Network issue while verifying school code. Please retry.'
        );
        setLastFailedSchoolCode(null);
        return null;
      } finally {
        if (inFlightVerifyRef.current?.code === trimmed) {
          inFlightVerifyRef.current = null;
        }
        setVerifyingSchool(false);
      }
    })();

    inFlightVerifyRef.current = { code: trimmed, promise };
    return promise;
  }

  async function handleSignIn(activeSchool: SchoolSummary) {
    if (!identifier.trim() || !password) {
      setFormError('Please enter your Student ID or school email and password.');
      return;
    }

    let loginEmail: string;
    try {
      loginEmail = normalizeStudentLoginEmail(identifier, activeSchool.code);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Please enter a valid Student ID or school email.'
      );
      return;
    }

    setSubmitting(true);

    try {
      persistSharedLabPreference();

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
        setShowPassword(false);
        setShowConfirmPassword(false);
        router.push(resolvePostAuthRedirect(false));
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: loginEmail,
          password,
        });

      if (authError || !authData.user) {
        setFormError(
          authError?.message ?? 'Invalid Student ID, email, or password.'
        );
        return;
      }

      // Enforce multi-school tenancy: profile must match verified school.
      // Select role with zero-downtime fallback if migration 0006 is not applied yet.
      let profile: { school_id: string; role?: string } | null = null;
      let profileError: { code?: string; message?: string } | null = null;

      const roleQuery = await supabase
        .from('profiles')
        .select('school_id, role')
        .eq('id', authData.user.id)
        .maybeSingle();

      if (
        roleQuery.error &&
        (roleQuery.error.code === '42703' ||
          roleQuery.error.message.toLowerCase().includes('role'))
      ) {
        const legacyQuery = await supabase
          .from('profiles')
          .select('school_id')
          .eq('id', authData.user.id)
          .maybeSingle();
        profile = legacyQuery.data
          ? { school_id: legacyQuery.data.school_id, role: 'student' }
          : null;
        profileError = legacyQuery.error;
      } else {
        profile = roleQuery.data;
        profileError = roleQuery.error;
      }

      if (profileError || !profile || profile.school_id !== activeSchool.id) {
        await supabase.auth.signOut();
        setFormError(
          'This student account does not belong to the verified school code.'
        );
        return;
      }

      const isSchoolStaff =
        profile.role === 'teacher' || profile.role === 'coordinator';
      showToast(`Welcome back to ${activeSchool.name}`, 'success');
      setShowPassword(false);
      setShowConfirmPassword(false);
      router.push(resolvePostAuthRedirect(isSchoolStaff));
      router.refresh();
    } catch {
      setFormError('Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignUp(activeSchool: SchoolSummary) {
    const trimmedName = fullName.trim();
    const effectiveCohort = cohortLabel.trim() || 'Cohort A';

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setFormError('Please enter your full name (2 to 80 characters).');
      return;
    }

    if (effectiveCohort.length > 32) {
      setFormError('Cohort or section must be 32 characters or fewer.');
      return;
    }

    try {
      normalizeStudentLoginEmail(identifier, activeSchool.code);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Please enter a valid Student ID or school email.'
      );
      return;
    }

    if (password.length < 8) {
      setFormError('Password must be at least 8 characters long.');
      return;
    }

    if (password.length > 72) {
      setFormError('Password must be 72 characters or fewer.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match. Please re-enter both fields.');
      return;
    }

    setSubmitting(true);

    try {
      persistSharedLabPreference();

      const registerResponse = await fetchWithTimeout('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolCode: activeSchool.code,
          fullName: trimmedName,
          cohortLabel: effectiveCohort,
          identifier: identifier.trim(),
          password,
        }),
      });

      const payload = (await registerResponse.json()) as {
        ok?: boolean;
        email?: string;
        mode?: string;
        error?: string;
      };

      if (!registerResponse.ok || !payload.ok || !payload.email) {
        if (registerResponse.status === 409) {
          setShowSignInShortcut(true);
        }
        setFormError(
          payload.error ??
            'Unable to create your student account right now. Please try again.'
        );
        return;
      }

      if (!isSupabaseConfigured()) {
        if (process.env.NODE_ENV === 'production') {
          setFormError(
            'Authentication service is not configured. Please contact your school lab administrator.'
          );
          return;
        }
        showToast(
          `Account ready for ${activeSchool.name} (local development preview)`,
          'success'
        );
        setShowPassword(false);
        setShowConfirmPassword(false);
        router.push(resolvePostAuthRedirect(false));
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { data: authData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: payload.email,
          password,
        });

      if (signInError || !authData.user) {
        setShowSignInShortcut(true);
        setFormError(
          'Your account was created, but automatic sign-in failed. Switch to Sign In to log in.'
        );
        return;
      }

      showToast(
        `Welcome to ${activeSchool.name}, ${trimmedName}!`,
        'success'
      );
      setShowPassword(false);
      setShowConfirmPassword(false);
      router.push(resolvePostAuthRedirect(false));
      router.refresh();
    } catch (error) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      setFormError(
        isAbort
          ? AUTH_TIMEOUT_MESSAGE
          : 'Network issue while creating your account. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setShowSignInShortcut(false);

    const activeSchool =
      verifiedSchool &&
      verifiedSchool.code === schoolCode.trim().toUpperCase()
        ? verifiedSchool
        : await verifySchoolCode(schoolCode);

    if (!activeSchool) {
      return;
    }

    if (authMode === 'signin') {
      await handleSignIn(activeSchool);
    } else {
      await handleSignUp(activeSchool);
    }
  }

  return (
    <div className="login-layout">
      <a href="#login-form-panel" className="skip-link">
        Skip to sign-in form
      </a>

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
          <div className="login-brand-showcase">
            <BrandLogo
              variant="lockup"
              size={68}
              surface="on-dark"
              priority
              className="login-brand-hero-pill"
            />
            <div className="login-gold-kicker">
              <Sparkles size={13} aria-hidden="true" />
              <span>PAKISTAN&apos;S SPEAKING-FIRST ENGLISH STUDIO</span>
            </div>
          </div>

          <h1>
            Speak confident, natural English in every school lab session.
          </h1>
          <p className="login-hero-lead">
            One joyful English studio designed for Pakistani school labs —
            guiding learners seamlessly from <strong>Foundation</strong> to{' '}
            <strong>Advanced</strong> open-access mastery and full{' '}
            <strong>IELTS Band 7.5+</strong> exam readiness.
          </p>

          <div className="login-visual-stage">
            <div className="login-visual-pair">
              <div className="login-visual-medallion">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/illustrations/coach-mascot.webp"
                  alt="3D AI English Coach mascot"
                  width={88}
                  height={88}
                  loading="eager"
                />
              </div>
              <div className="login-visual-duo-frame">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/illustrations/partner-duo.webp"
                  alt="Two classmates practicing English side by side"
                  width={124}
                  height={88}
                  loading="eager"
                />
              </div>
            </div>
            <div className="login-visual-copy">
              <span className="login-visual-eyebrow">
                Two Ways to Speak Every Period
              </span>
              <strong>
                1-on-1 AI Voice Coach &amp; 2-Up Classmate Partner Co-Op
              </strong>
              <span>
                Practice solo with calm Orpheus voice modeling or share 1 lab PC
                with a classmate across 4 guided speaking rounds.
              </span>
            </div>
          </div>

          <div className="login-feature-grid">
            <div className="login-feature-tile">
              <span className="login-feature-icon" aria-hidden="true">
                <Mic size={16} />
              </span>
              <div>
                <div className="login-feature-title">
                  Word Stress &amp; Whole-Sentence Voice Coach
                </div>
                <div className="login-feature-desc">
                  0.85x Calm Orpheus voice, live mic checks &amp; instant
                  word-by-word feedback.
                </div>
              </div>
            </div>

            <div className="login-feature-tile">
              <span className="login-feature-icon" aria-hidden="true">
                <Users size={16} />
              </span>
              <div>
                <div className="login-feature-title">
                  2-Up Classmate Partner Lab
                </div>
                <div className="login-feature-desc">
                  2 students · 1 computer across 4 structured speaking rounds.
                </div>
              </div>
            </div>

            <div className="login-feature-tile">
              <span className="login-feature-icon" aria-hidden="true">
                <BookOpen size={16} />
              </span>
              <div>
                <div className="login-feature-title">
                  24 Open Units + Nastaliq Urdu Support
                </div>
                <div className="login-feature-desc">
                  Foundation → Advanced quests &amp; 48 Listening Quests open
                  Day 1.
                </div>
              </div>
            </div>

            <div className="login-feature-tile login-feature-tile-ielts">
              <span
                className="login-feature-icon login-feature-icon-gold"
                aria-hidden="true"
              >
                <GraduationCap size={17} />
              </span>
              <div>
                <span className="login-ielts-eyebrow mono">
                  BAND 6.0 → 7.5+ · OPEN DAY 1
                </span>
                <div className="login-feature-title">
                  IELTS Academic &amp; General Training Studio
                </div>
                <div className="login-feature-desc">
                  40 5-Stage exam lessons, AI Writing &amp; 3-Part Live Speaking
                  Examiner, Single-Play Listening &amp; Full 165m Mock Exams.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="login-hero-footer">
          <span className="login-hero-chip">
            50%+ Active Speaking Standard
          </span>
          <span className="login-hero-chip">
            Foundation → Advanced Open Access
          </span>
          <span className="login-hero-chip login-hero-chip-gold">
            IELTS Band 7.5+ Studio Included
          </span>
          <span className="login-hero-chip">School Computer Lab Ready</span>
        </div>
      </section>

      <section
        id="login-form-panel"
        tabIndex={-1}
        className="login-form-side"
      >
        <div className="login-card">
          <div className="login-card-brand-header">
            <BrandLogo variant="lockup" size={56} surface="light" priority />
            <span className="login-card-brand-pill">
              BY MUALIM · STUDENT &amp; TEACHER PORTAL
            </span>
          </div>

          <div
            className="segmented login-mode-tabs"
            role="tablist"
            aria-label="Student account access mode"
          >
            <button
              ref={signInTabRef}
              type="button"
              role="tab"
              aria-selected={authMode === 'signin'}
              tabIndex={authMode === 'signin' ? 0 : -1}
              className={`segmented-btn${authMode === 'signin' ? ' active' : ''}`}
              onClick={() => handleModeChange('signin')}
              onKeyDown={handleAuthTabKeyDown}
            >
              Sign In
            </button>
            <button
              ref={signUpTabRef}
              type="button"
              role="tab"
              aria-selected={authMode === 'signup'}
              tabIndex={authMode === 'signup' ? 0 : -1}
              className={`segmented-btn${authMode === 'signup' ? ' active' : ''}`}
              onClick={() => handleModeChange('signup')}
              onKeyDown={handleAuthTabKeyDown}
            >
              Create Account
            </button>
          </div>

          <div className="login-card-heading">
            <h2>
              {authMode === 'signin'
                ? 'Sign in to SpeakUp by Mualim'
                : 'Create your SpeakUp account'}
            </h2>
            <p>
              {authMode === 'signin'
                ? 'Enter your school code and Roll ID or email to begin'
                : 'Verify your school code to join your SpeakUp English lab'}
            </p>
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
                    if (lastFailedSchoolCode) setLastFailedSchoolCode(null);
                  }}
                  onBlur={() => {
                    if (
                      !shouldSkipBlurSchoolVerify({
                        rawCode: schoolCode,
                        verifiedCode: verifiedSchool?.code ?? null,
                        lastFailedCode: lastFailedSchoolCode,
                        isVerifying: verifyingSchool,
                      })
                    ) {
                      void verifySchoolCode(schoolCode);
                    }
                  }}
                  autoComplete={sharedLabMode ? 'off' : 'organization'}
                  aria-invalid={Boolean(schoolError)}
                  aria-describedby={
                    schoolError
                      ? 'schoolCodeError'
                      : verifiedSchool
                        ? 'verifiedSchoolStatus'
                        : undefined
                  }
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
                  id="verifiedSchoolStatus"
                  aria-live="polite"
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
                  id="schoolCodeError"
                  role="alert"
                  style={{
                    background: 'var(--crimson-50)',
                    border: '1px solid var(--crimson-200)',
                    color: 'var(--crimson-700)',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    fontSize: '12px',
                    marginTop: '8px',
                    fontWeight: 500,
                  }}
                >
                  {schoolError}
                </div>
              ) : null}
            </div>

            {authMode === 'signup' ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)',
                  gap: '10px',
                }}
              >
                <div className="form-group">
                  <label className="form-label" htmlFor="fullNameInput">
                    Full Name
                  </label>
                  <input
                    id="fullNameInput"
                    className="form-input"
                    type="text"
                    placeholder="e.g. Amina Tariq"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    autoComplete={sharedLabMode ? 'off' : 'name'}
                    maxLength={80}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="cohortLabelInput">
                    Cohort / Section
                  </label>
                  <input
                    id="cohortLabelInput"
                    className="form-input"
                    type="text"
                    placeholder="Cohort A"
                    value={cohortLabel}
                    onChange={(event) => setCohortLabel(event.target.value)}
                    autoComplete="off"
                    maxLength={32}
                  />
                </div>
              </div>
            ) : null}

            <div className="form-group">
              <label className="form-label" htmlFor="studentIdInput">
                Student ID or School Email
              </label>
              <input
                id="studentIdInput"
                className="form-input"
                type="text"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="2026-042 or student@school.edu.pk"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoComplete={sharedLabMode ? 'off' : 'username'}
                aria-describedby="studentIdHint"
                maxLength={120}
                required
              />
              <div
                id="studentIdHint"
                style={{
                  fontSize: '11.5px',
                  color: 'var(--ink-500)',
                  marginTop: '5px',
                }}
              >
                Use your school email or Roll ID like 2026-042
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="passwordInput">
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="passwordInput"
                  className="form-input"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={
                    authMode === 'signin'
                      ? 'Enter your password'
                      : 'At least 8 characters'
                  }
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={
                    sharedLabMode
                      ? 'off'
                      : authMode === 'signin'
                        ? 'current-password'
                        : 'new-password'
                  }
                  minLength={authMode === 'signup' ? 8 : undefined}
                  maxLength={72}
                  style={{ paddingRight: '46px' }}
                  required
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: '4px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    padding: '6px',
                    minWidth: '36px',
                    minHeight: '36px',
                  }}
                >
                  {showPassword ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
              {authMode === 'signin' ? (
                <div
                  style={{
                    fontSize: '11.5px',
                    color: 'var(--ink-500)',
                    marginTop: '5px',
                  }}
                >
                  Forgot your password? Ask your school lab teacher for help.
                </div>
              ) : null}
            </div>

            {authMode === 'signup' ? (
              <div className="form-group">
                <label className="form-label" htmlFor="confirmPasswordInput">
                  Confirm Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="confirmPasswordInput"
                    className="form-input"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete={sharedLabMode ? 'off' : 'new-password'}
                    minLength={8}
                    maxLength={72}
                    style={{ paddingRight: '46px' }}
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    aria-pressed={showConfirmPassword}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    style={{
                      position: 'absolute',
                      right: '4px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      padding: '6px',
                      minWidth: '36px',
                      minHeight: '36px',
                    }}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            ) : null}

            <label className="checkbox-card login-lab-guard-card">
              <input
                id="sharedLabToggle"
                type="checkbox"
                checked={sharedLabMode}
                onChange={(event) => setSharedLabMode(event.target.checked)}
              />
              <div>
                <div className="login-lab-guard-title">
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>Shared Computer Lab Mode</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--ink-700)' }}>
                  Automatically signs you out after 10 minutes of inactivity to
                  protect your account on shared school computers.
                </div>
              </div>
            </label>

            {formError ? (
              <div
                id="loginFormError"
                role="alert"
                style={{
                  background: 'var(--crimson-50)',
                  border: '1px solid var(--crimson-200)',
                  color: 'var(--crimson-700)',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  fontSize: '13px',
                  marginBottom: '12px',
                }}
              >
                <div>{formError}</div>
                {showSignInShortcut && authMode === 'signup' ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: '8px' }}
                    onClick={() => handleModeChange('signin')}
                  >
                    Switch to Sign In
                  </button>
                ) : null}
              </div>
            ) : null}

            <button
              type="submit"
              className="btn btn-primary btn-lg login-submit-cta"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>
                    {authMode === 'signin'
                      ? 'Signing In…'
                      : 'Creating Account…'}
                  </span>
                </>
              ) : authMode === 'signin' ? (
                <>
                  <span>Sign In to Lab</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </>
              ) : (
                <>
                  <UserPlus size={17} aria-hidden="true" />
                  <span>Create Student Account</span>
                </>
              )}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
