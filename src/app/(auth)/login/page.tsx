'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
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
import '@/app/(public)/commercial.css';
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
import { DIRECT_POOL_SCHOOL_CODE } from '@/types/commercial';
import type { SchoolSummary } from '@/types/domain';

type AuthMode = 'signin' | 'signup';
type SignupRole = 'student' | 'teacher';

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
  const [signupRole, setSignupRole] = useState<SignupRole>('student');
  const [forgotHelpOpen, setForgotHelpOpen] = useState(false);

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
  const [showPassword, setShowPassword] = useState(false);
  const [sharedLabMode, setSharedLabMode] = useState(true);

  const [formError, setFormError] = useState<string | null>(null);
  const [showSignInShortcut, setShowSignInShortcut] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const signInTabRef = useRef<HTMLButtonElement | null>(null);
  const signUpTabRef = useRef<HTMLButtonElement | null>(null);
  const verifySchoolCodeRef = useRef<
    (codeToCheck: string) => Promise<SchoolSummary | null>
  >(async () => null);

  function handleModeChange(nextMode: AuthMode) {
    if (nextMode === authMode) return;
    setAuthMode(nextMode);
    setSignupRole('student');
    setForgotHelpOpen(false);
    setFormError(null);
    setShowSignInShortcut(false);
    setShowPassword(false);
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

  useEffect(() => {
    verifySchoolCodeRef.current = verifySchoolCode;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const shouldOpenSignup = params.get('mode') === 'signup';
    const prefillSchool = params.get('school')?.trim().toUpperCase() ?? '';
    const hasValidPrefillSchool = prefillSchool.length >= 3;

    if (!shouldOpenSignup && !hasValidPrefillSchool) return;

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (shouldOpenSignup) {
        setAuthMode('signup');
        setSignupRole('student');
      }
      if (hasValidPrefillSchool) {
        setSchoolCode(prefillSchool);
        void verifySchoolCodeRef.current(prefillSchool);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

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

        <div className="login-hero-inner">
          <div className="login-hero-content">
            <div className="login-brand-showcase">
              <div className="login-brand-hero-pill">
                <BrandLogo
                  variant="lockup"
                  size={40}
                  surface="light"
                  priority
                />
              </div>
              <div className="login-gold-kicker">
                <Sparkles size={13} aria-hidden="true" />
                <span>Fluency · Exams · Professional English</span>
              </div>
            </div>

            <h1>
              Speak clear, confident English from classroom labs to global
              exams.
            </h1>
            <p className="login-hero-lead">
              One voice-first studio guiding learners from{' '}
              <span className="login-lead-underline">
                24 open-access fluency units
              </span>{' '}
              to international academic, healthcare, and interview mastery.
            </p>

            {/* Minimalist 3-Pillar Whole-Platform Architecture */}
            <div
              className="login-pillars-list"
              aria-label="Platform capabilities"
            >
              <div className="login-pillar-row">
                <span
                  className="login-pillar-icon tone-emerald"
                  aria-hidden="true"
                >
                  <Compass size={18} strokeWidth={2.2} />
                </span>
                <div>
                  <div className="login-pillar-title">
                    24-Unit Spoken Fluency Path
                  </div>
                  <div className="login-pillar-desc">
                    Foundation to Advanced speaking, listening, vocabulary &amp;
                    grammar.
                  </div>
                </div>
              </div>

              <div className="login-pillar-row">
                <span
                  className="login-pillar-icon tone-gold"
                  aria-hidden="true"
                >
                  <GraduationCap size={18} strokeWidth={2.2} />
                </span>
                <div>
                  <div className="login-pillar-title">
                    Academic, Healthcare &amp; Hiring Studios
                  </div>
                  <div className="login-pillar-desc">
                    Timed exam simulations, redline writing labs &amp; live
                    panel interviews.
                  </div>
                </div>
              </div>

              <div className="login-pillar-row">
                <span
                  className="login-pillar-icon tone-teal"
                  aria-hidden="true"
                >
                  <ShieldCheck size={18} strokeWidth={2.2} />
                </span>
                <div>
                  <div className="login-pillar-title">
                    Diagnostic &amp; Spaced Recall Engine
                  </div>
                  <div className="login-pillar-desc">
                    10-minute skill triage, personal story vaults &amp;
                    bilingual Urdu support.
                  </div>
                </div>
              </div>
            </div>

            {/* Slimmed 2-Mode Speaking Strip */}
            <div className="login-feature-grid">
              <div className="login-mode-card">
                <div className="login-mode-card-top">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/illustrations/coach-mascot.webp"
                    alt="3D AI English Coach mascot"
                    width={40}
                    height={40}
                    loading="eager"
                    className="login-mode-avatar-round"
                  />
                  <div className="login-mode-card-meta">
                    <span className="login-mode-tag-mint">
                      <Mic size={12} aria-hidden="true" />
                      <span>Solo Voice Coaching</span>
                    </span>
                    <div className="login-mode-card-title">
                      1-on-1 AI Voice Coach
                    </div>
                  </div>
                </div>
                <p className="login-mode-card-desc">
                  Calm voice modeling, live mic check &amp; instant word-stress
                  feedback.
                </p>
              </div>

              <div className="login-mode-card">
                <div className="login-mode-card-top">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/illustrations/partner-duo.webp"
                    alt="Two classmates practicing English side by side"
                    width={48}
                    height={40}
                    loading="eager"
                    className="login-mode-avatar-rect"
                  />
                  <div className="login-mode-card-meta">
                    <span className="login-mode-tag-gold">
                      <Users size={13} aria-hidden="true" />
                      <span>Same-PC or 2-Laptop</span>
                    </span>
                    <div className="login-mode-card-title">
                      2-Up Classmate Co-Op
                    </div>
                  </div>
                </div>
                <p className="login-mode-card-desc">
                  Structured turn-by-turn speaking &amp; interview rounds with a
                  classmate.
                </p>
              </div>
            </div>
          </div>

          <div className="login-hero-footer">
            <span>Built for School Labs &amp; Independent Study</span>
            <span className="login-hero-ready-indicator">
              <span className="login-hero-ready-dot" aria-hidden="true" />
              <span>Headset &amp; Shared-PC Ready</span>
            </span>
          </div>
        </div>
      </section>

      <section
        id="login-form-panel"
        tabIndex={-1}
        className="login-form-side"
      >
        <div className="login-mobile-brand-strip">
          <div className="login-mobile-logo-pill">
            <BrandLogo variant="lockup" size={34} surface="light" />
          </div>
          <span className="login-mobile-studio-pill">Speaking Studio</span>
        </div>

        <div className="login-card">
          <div className="login-card-accent-bar" aria-hidden="true" />

          <div className="login-card-portal-header">
            <span className="login-card-brand-pill">
              <span className="login-portal-dot" aria-hidden="true" />
              <span>Student &amp; Teacher Portal</span>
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
                ? 'Sign in to SpeakUp'
                : 'Create your studio account'}
            </h2>
            <p>
              {authMode === 'signin'
                ? 'Enter your school code and Roll ID or email to start your session.'
                : 'Join your school English lab with your verified school code.'}
            </p>
          </div>

          {authMode === 'signup' ? (
            <div className="login-role-picker">
              <span className="login-role-picker-label">I am joining as</span>
              <div
                className="login-role-toggle-grid"
                role="group"
                aria-label="Select account role"
              >
                <button
                  type="button"
                  className={`login-role-toggle-btn${
                    signupRole === 'student' ? ' is-active' : ''
                  }`}
                  aria-pressed={signupRole === 'student'}
                  onClick={() => {
                    setSignupRole('student');
                    setFormError(null);
                  }}
                >
                  <GraduationCap size={15} aria-hidden="true" />
                  <span>Student</span>
                </button>
                <button
                  type="button"
                  className={`login-role-toggle-btn${
                    signupRole === 'teacher' ? ' is-active' : ''
                  }`}
                  aria-pressed={signupRole === 'teacher'}
                  onClick={() => {
                    setSignupRole('teacher');
                    setFormError(null);
                  }}
                >
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>Lab Teacher</span>
                </button>
              </div>
            </div>
          ) : null}

          {authMode === 'signup' && signupRole === 'teacher' ? (
            <div className="login-teacher-provision-card" role="note">
              <div className="login-teacher-provision-title">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>School-Provisioned Teacher Access</span>
              </div>
              <p className="login-teacher-provision-copy">
                Lab Teacher &amp; Coordinator accounts are provisioned by your
                school administrator to protect student analytics. Already
                provisioned? Sign in directly with your school code and teacher
                email.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm login-teacher-switch-btn"
                onClick={() => handleModeChange('signin')}
              >
                <span>Switch to Teacher Sign In →</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              autoComplete={sharedLabMode ? 'off' : 'on'}
              noValidate
            >
              <div className="form-group">
                <div className="login-field-label-row">
                  <label className="form-label" htmlFor="schoolCodeInput">
                    School Code
                  </label>
                  {verifiedSchool ? (
                    <span
                      id="verifiedSchoolStatus"
                      className="login-verified-school-pill"
                      aria-live="polite"
                    >
                      <CheckCircle2 size={12} aria-hidden="true" />
                      <span>
                        {verifiedSchool.code} · {verifiedSchool.name}
                      </span>
                    </span>
                  ) : null}
                </div>
                <div className="login-input-with-action">
                  <input
                    id="schoolCodeInput"
                    className="form-input mono login-input-has-verify"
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
                    className={`login-inline-verify-btn${
                      verifiedSchool &&
                      verifiedSchool.code === schoolCode.trim().toUpperCase()
                        ? ' is-verified'
                        : ''
                    }`}
                    disabled={verifyingSchool || !schoolCode.trim()}
                    onClick={() => void verifySchoolCode(schoolCode)}
                  >
                    {verifyingSchool ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : verifiedSchool &&
                      verifiedSchool.code ===
                        schoolCode.trim().toUpperCase() ? (
                      'Verified ✓'
                    ) : (
                      'Verify'
                    )}
                  </button>
                </div>

                {authMode === 'signup' && signupRole === 'student' ? (
                  <button
                    type="button"
                    className="login-direct-learner-chip"
                    onClick={() => {
                      setSchoolCode(DIRECT_POOL_SCHOOL_CODE);
                      void verifySchoolCode(DIRECT_POOL_SCHOOL_CODE);
                    }}
                  >
                    Independent learner without a school code? Use Direct Access
                  </button>
                ) : null}

                {schoolError ? (
                  <div
                    id="schoolCodeError"
                    role="alert"
                    className="login-field-error-box"
                  >
                    {schoolError}
                  </div>
                ) : null}
              </div>

              {authMode === 'signup' ? (
                <div className="login-signup-name-grid">
                  <div className="form-group">
                    <div className="login-field-label-row">
                      <label className="form-label" htmlFor="fullNameInput">
                        Full Name
                      </label>
                      <span className="login-field-micro-hint">
                        Appears on reports
                      </span>
                    </div>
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
                <div className="login-field-label-row">
                  <label className="form-label" htmlFor="studentIdInput">
                    {authMode === 'signup'
                      ? 'Roll ID or School Email'
                      : 'Student ID or School Email'}
                  </label>
                  <span id="studentIdHint" className="login-field-micro-hint">
                    Roll ID e.g. <strong>2026-042</strong>
                  </span>
                </div>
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
              </div>

              <div className="form-group">
                <div className="login-field-label-row">
                  <label className="form-label" htmlFor="passwordInput">
                    {authMode === 'signup' ? 'Create Password' : 'Password'}
                  </label>
                  {authMode === 'signin' ? (
                    <button
                      type="button"
                      className="login-forgot-btn"
                      aria-expanded={forgotHelpOpen}
                      onClick={() => setForgotHelpOpen((prev) => !prev)}
                    >
                      Forgot password?
                    </button>
                  ) : null}
                </div>
                <div className="login-input-with-action">
                  <input
                    id="passwordInput"
                    className="form-input login-input-has-eye"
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
                    required
                  />
                  <button
                    type="button"
                    className="login-password-eye-btn"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {authMode === 'signin' && forgotHelpOpen ? (
                  <div className="login-forgot-help-box" role="status">
                    Ask your school lab teacher to issue a password reset from
                    the Teacher Portal.
                  </div>
                ) : null}
              </div>

              <label
                className="checkbox-card login-lab-guard-card"
                data-active={sharedLabMode ? 'true' : 'false'}
              >
                <input
                  id="sharedLabToggle"
                  type="checkbox"
                  checked={sharedLabMode}
                  onChange={(event) => setSharedLabMode(event.target.checked)}
                />
                <div className="login-lab-guard-body">
                  <div className="login-lab-guard-top">
                    <span className="login-lab-guard-title">
                      <ShieldCheck size={14} aria-hidden="true" />
                      <span>Shared Computer Lab Mode</span>
                    </span>
                    <span className="login-lab-guard-status">
                      {sharedLabMode ? '10m idle lock' : 'Personal device'}
                    </span>
                  </div>
                  <div className="login-lab-guard-desc">
                    {sharedLabMode
                      ? 'Auto-signs you out after 10 minutes of inactivity on shared school PCs.'
                      : 'Extended session active — recommended only on your personal home computer.'}
                  </div>
                </div>
              </label>

              {formError ? (
                <div
                  id="loginFormError"
                  role="alert"
                  className="login-form-error-box"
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
                    <span>Sign In to Studio</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <UserPlus size={16} aria-hidden="true" />
                    <span>Create Student Account</span>
                  </>
                )}
              </button>
            </form>
          )}

          <div className="login-public-funnel-strip">
            <Link href="/try" className="login-public-funnel-link">
              Try 3-Min Interactive Demo →
            </Link>
            <Link href="/pricing" className="login-public-funnel-link">
              Plans &amp; Campus Licensing
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
