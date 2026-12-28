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
  Monitor,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import '@/app/(public)/commercial.css';
import { LabWorkstationSetupModal } from '@/components/features/commercial/PersonalDeviceEnforcementClient';
import { SHARED_LAB_STORAGE_KEY } from '@/components/layout/SharedLabGuard';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useToast } from '@/components/ui/Toast';
import {
  normalizeStudentLoginEmail,
  shouldSkipBlurSchoolVerify,
  validateDirectEmailAddress,
} from '@/lib/auth/student-identifier';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import {
  DIRECT_POOL_SCHOOL_CODE,
  INDEPENDENT_MONTHLY_PRICE_PKR,
  INDEPENDENT_TRIAL_DAYS,
  type DeviceEnforcementMode,
  type SystemUserRole,
  type TenantKind,
} from '@/types/commercial';
import type { SchoolSummary } from '@/types/domain';

type AuthMode = 'signin' | 'signup';
type LoginAudience =
  | 'school_student'
  | 'independent'
  | 'teacher'
  | 'mualim_staff';

interface SessionDestinationPayload {
  ok?: boolean;
  role?: SystemUserRole;
  tenantKind?: TenantKind;
  schoolCode?: string;
  schoolName?: string;
  destination?: '/admin' | '/teacher' | '/dashboard';
  deviceMode?: DeviceEnforcementMode;
  stationLabel?: string | null;
  code?: string;
  error?: string;
}

const AUTH_FETCH_TIMEOUT_MS = 15_000;
const AUTH_TIMEOUT_MESSAGE =
  'Network took too long to respond. Please check Wi-Fi and try again.';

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

function resolvePostAuthRedirect(
  role: SystemUserRole,
  fallbackDestination?: '/admin' | '/teacher' | '/dashboard'
): string {
  const fallback =
    fallbackDestination ??
    (role === 'super_admin'
      ? '/admin'
      : role === 'teacher' || role === 'coordinator'
        ? '/teacher'
        : '/dashboard');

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

  const isSuperAdmin = role === 'super_admin';
  const isSchoolStaff = role === 'teacher' || role === 'coordinator';

  if (
    !isSuperAdmin &&
    (candidate === '/admin' || candidate.startsWith('/admin/'))
  ) {
    return fallback;
  }
  if (
    !isSchoolStaff &&
    !isSuperAdmin &&
    (candidate === '/teacher' || candidate.startsWith('/teacher/'))
  ) {
    return fallback;
  }
  return candidate;
}

async function fetchSessionDestination(): Promise<{
  status: number;
  payload: SessionDestinationPayload;
}> {
  try {
    const response = await fetchWithTimeout('/api/auth/session-destination', {
      method: 'POST',
      cache: 'no-store',
    });
    const payload = (await response.json()) as SessionDestinationPayload;
    return { status: response.status, payload };
  } catch {
    return {
      status: 500,
      payload: {
        ok: false,
        error: 'Unable to determine account destination right now.',
      },
    };
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [signupRole, setSignupRole] = useState<LoginAudience>('school_student');
  const [forgotHelpOpen, setForgotHelpOpen] = useState(false);
  const [labModalOpen, setLabModalOpen] = useState(false);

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
    if (
      nextMode === 'signup' &&
      (signupRole === 'teacher' || signupRole === 'mualim_staff')
    ) {
      setSignupRole('school_student');
    }
    setForgotHelpOpen(false);
    setFormError(null);
    setShowSignInShortcut(false);
    setShowPassword(false);
  }

  function handleAudienceSelect(nextAudience: LoginAudience) {
    if (nextAudience === signupRole) return;
    setSignupRole(nextAudience);
    setForgotHelpOpen(false);
    setFormError(null);
    setShowSignInShortcut(false);
    if (nextAudience !== 'school_student') {
      setSchoolError(null);
    }
  }

  function handleOpenTeacherSignIn() {
    setAuthMode('signin');
    setSignupRole('teacher');
    setForgotHelpOpen(false);
    setFormError(null);
    setShowSignInShortcut(false);
    setShowPassword(false);
    setSchoolError(null);
  }

  function handleOpenMualimStaffSignIn() {
    setAuthMode('signin');
    setSignupRole('mualim_staff');
    setForgotHelpOpen(false);
    setFormError(null);
    setShowSignInShortcut(false);
    setShowPassword(false);
    setSchoolError(null);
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

  function persistSharedLabPreference(enabled: boolean) {
    try {
      window.sessionStorage.setItem(
        SHARED_LAB_STORAGE_KEY,
        enabled ? 'true' : 'false'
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
    const roleParam = params.get('role')?.trim().toLowerCase() ?? '';
    const isIndependentParam =
      params.get('independent') === '1' || roleParam === 'independent';
    const isTeacherParam = roleParam === 'teacher';
    const isMualimStaffParam =
      roleParam === 'mualim_staff' || roleParam === 'staff';
    const prefillSchool = params.get('school')?.trim().toUpperCase() ?? '';
    const isLegacyDirectPoolLink = prefillSchool === DIRECT_POOL_SCHOOL_CODE;
    const hasValidPrefillSchool =
      prefillSchool.length >= 3 && !isLegacyDirectPoolLink;

    if (
      !shouldOpenSignup &&
      !isIndependentParam &&
      !isTeacherParam &&
      !isMualimStaffParam &&
      !isLegacyDirectPoolLink &&
      !hasValidPrefillSchool
    ) {
      return;
    }

    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (isMualimStaffParam) {
        setAuthMode('signin');
        setSignupRole('mualim_staff');
        return;
      }
      if (isTeacherParam) {
        setAuthMode('signin');
        setSignupRole('teacher');
        return;
      }
      if (shouldOpenSignup) {
        setAuthMode('signup');
      }
      if (isIndependentParam || isLegacyDirectPoolLink) {
        setSignupRole('independent');
        return;
      }
      if (hasValidPrefillSchool) {
        setSignupRole('school_student');
        setSchoolCode(prefillSchool);
        void verifySchoolCodeRef.current(prefillSchool);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSchoolStudentSignIn(activeSchool: SchoolSummary) {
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
      persistSharedLabPreference(sharedLabMode);

      if (!isSupabaseConfigured()) {
        if (process.env.NODE_ENV === 'production') {
          setFormError(
            'Authentication service is not configured. Please contact your school administrator.'
          );
          return;
        }
        showToast(
          `Signed in to ${activeSchool.name} (local development preview)`,
          'success'
        );
        setShowPassword(false);
        router.push(resolvePostAuthRedirect('student', '/dashboard'));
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

      const destRes = await fetchSessionDestination();
      if (destRes.status === 403) {
        await supabase.auth.signOut();
        setFormError(
          destRes.payload.error ??
            'This school account is currently paused. Please contact your teacher.'
        );
        return;
      }

      if (destRes.payload.deviceMode === 'authorized_school_lab_pc') {
        persistSharedLabPreference(true);
      } else if (
        destRes.payload.deviceMode === 'personal_device_newly_bound' ||
        destRes.payload.deviceMode === 'personal_device_rebound_after_admin_reset'
      ) {
        persistSharedLabPreference(false);
      }

      const resolvedRole: SystemUserRole =
        destRes.payload.ok && destRes.payload.role
          ? destRes.payload.role
          : profile.role === 'super_admin' ||
              profile.role === 'teacher' ||
              profile.role === 'coordinator' ||
              profile.role === 'mualim_staff'
            ? profile.role
            : 'student';

      showToast(`Welcome back to ${activeSchool.name}`, 'success');
      setShowPassword(false);
      router.push(
        resolvePostAuthRedirect(resolvedRole, destRes.payload.destination)
      );
      router.refresh();
    } catch {
      setFormError('Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDirectEmailSignIn(
    sourceMode: LoginAudience | 'auto_email_fallback' = signupRole
  ) {
    if (!identifier.trim() || !password) {
      setFormError('Please enter your email address and password.');
      return;
    }

    let loginEmail: string;
    try {
      loginEmail = validateDirectEmailAddress(identifier);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Please enter a valid email address.'
      );
      return;
    }

    setSubmitting(true);

    try {
      persistSharedLabPreference(false);

      if (!isSupabaseConfigured()) {
        if (process.env.NODE_ENV === 'production') {
          setFormError(
            'Authentication service is not configured. Please contact Mualim support.'
          );
          return;
        }
        const previewRole: SystemUserRole =
          sourceMode === 'teacher'
            ? 'teacher'
            : sourceMode === 'mualim_staff'
              ? 'mualim_staff'
              : 'student';
        const previewDest =
          sourceMode === 'teacher' ? '/teacher' : '/dashboard';
        showToast(
          sourceMode === 'teacher'
            ? 'Signed in to Teacher Portal (local development preview)'
            : sourceMode === 'mualim_staff'
              ? 'Signed in as Mualim Staff (local development preview)'
              : 'Signed in as Independent Learner (local development preview)',
          'success'
        );
        setShowPassword(false);
        router.push(resolvePostAuthRedirect(previewRole, previewDest));
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const firstAttempt = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      let activeUser = firstAttempt.data.user;
      let activeError = firstAttempt.error;

      if (
        (activeError || !activeUser) &&
        (sourceMode === 'mualim_staff' ||
          sourceMode === 'teacher' ||
          sourceMode === 'auto_email_fallback')
      ) {
        const diagResponse = await fetch('/api/auth/staff-signin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({
            email: loginEmail,
            audience: sourceMode,
          }),
        }).catch(() => null);

        if (diagResponse && diagResponse.ok) {
          const diagPayload = (await diagResponse.json().catch(() => null)) as {
            ok?: boolean;
            status?: string;
            message?: string;
          } | null;

          if (diagPayload?.ok) {
            if (diagPayload.status === 'repaired_retry_signin') {
              const retryAttempt = await supabase.auth.signInWithPassword({
                email: loginEmail,
                password,
              });
              activeUser = retryAttempt.data.user;
              activeError = retryAttempt.error;
            }

            if (
              (activeError || !activeUser) &&
              typeof diagPayload.message === 'string' &&
              diagPayload.message.trim()
            ) {
              setFormError(diagPayload.message);
              return;
            }
          }
        }
      }

      if (activeError || !activeUser) {
        setFormError(
          activeError?.message ?? 'Invalid email address or password.'
        );
        return;
      }

      const destRes = await fetchSessionDestination();
      if (destRes.status === 403) {
        await supabase.auth.signOut();
        setFormError(
          destRes.payload.error ??
            'This account is currently paused. Please contact your teacher or Mualim support.'
        );
        return;
      }

      if (!destRes.payload.ok || !destRes.payload.role) {
        setShowPassword(false);
        router.push(resolvePostAuthRedirect('student', '/dashboard'));
        router.refresh();
        return;
      }

      const { role, tenantKind, schoolName, destination } = destRes.payload;

      if (
        (signupRole === 'independent' ||
          sourceMode === 'auto_email_fallback') &&
        tenantKind === 'school' &&
        role === 'student'
      ) {
        await supabase.auth.signOut();
        setFormError(
          'This student account belongs to a partner school. Select "School Student" above and enter your School Code to sign in.'
        );
        return;
      }

      if (
        signupRole === 'mualim_staff' &&
        role !== 'mualim_staff' &&
        role !== 'super_admin'
      ) {
        await supabase.auth.signOut();
        setFormError(
          role === 'teacher' || role === 'coordinator'
            ? 'This email is a School Teacher account. Select "Teacher" above to sign in.'
            : 'This email is a learner account. Select "Independent learners" or "School Student" above to sign in.'
        );
        return;
      }

      if (signupRole === 'teacher' && role === 'student') {
        await supabase.auth.signOut();
        setFormError(
          'This email is a learner account. Select "Independent learners" or "School Student" above to sign in.'
        );
        return;
      }

      const welcomeLabel =
        role === 'super_admin'
          ? 'Welcome to Mualim Administration Portal'
          : role === 'mualim_staff'
            ? 'Welcome back — Mualim Staff full access active'
            : schoolName
              ? `Welcome back to ${schoolName}`
              : 'Welcome back to SpeakUp';

      showToast(welcomeLabel, 'success');
      setShowPassword(false);
      router.push(resolvePostAuthRedirect(role, destination));
      router.refresh();
    } catch {
      setFormError('Unable to sign in right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSchoolStudentSignUp(activeSchool: SchoolSummary) {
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
      persistSharedLabPreference(sharedLabMode);

      const registerResponse = await fetchWithTimeout('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountType: 'school_student',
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
            'Authentication service is not configured. Please contact your school administrator.'
          );
          return;
        }
        showToast(
          `Account ready for ${activeSchool.name} (local development preview)`,
          'success'
        );
        setShowPassword(false);
        router.push(resolvePostAuthRedirect('student', '/dashboard'));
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

      const destRes = await fetchSessionDestination();
      if (destRes.status === 403) {
        await supabase.auth.signOut();
        setFormError(
          destRes.payload.error ??
            'Personal device limit reached. Ask your school or Mualim administrator for assistance.'
        );
        return;
      }

      if (destRes.payload.deviceMode === 'authorized_school_lab_pc') {
        persistSharedLabPreference(true);
      } else if (
        destRes.payload.deviceMode === 'personal_device_newly_bound' ||
        destRes.payload.deviceMode === 'personal_device_rebound_after_admin_reset'
      ) {
        persistSharedLabPreference(false);
      }

      showToast(
        `Welcome to ${activeSchool.name}, ${trimmedName}!`,
        'success'
      );
      setShowPassword(false);
      router.push(resolvePostAuthRedirect('student', '/dashboard'));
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

  async function handleIndependentSignUp() {
    const trimmedName = fullName.trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setFormError('Please enter your full name (2 to 80 characters).');
      return;
    }

    try {
      validateDirectEmailAddress(identifier);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Please enter a valid email address.'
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
      persistSharedLabPreference(false);

      const registerResponse = await fetchWithTimeout('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountType: 'independent_learner',
          fullName: trimmedName,
          identifier: identifier.trim(),
          password,
        }),
      });

      const payload = (await registerResponse.json()) as {
        ok?: boolean;
        email?: string;
        trialDays?: number;
        mode?: string;
        error?: string;
      };

      if (!registerResponse.ok || !payload.ok || !payload.email) {
        if (registerResponse.status === 409) {
          setShowSignInShortcut(true);
        }
        setFormError(
          payload.error ??
            'Unable to create your independent learner account right now. Please try again.'
        );
        return;
      }

      if (!isSupabaseConfigured()) {
        if (process.env.NODE_ENV === 'production') {
          setFormError(
            'Authentication service is not configured. Please contact Mualim support.'
          );
          return;
        }
        showToast(
          'Welcome! Your 15-day full-access trial is now active.',
          'success'
        );
        setShowPassword(false);
        router.push(resolvePostAuthRedirect('student', '/dashboard'));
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
        'Welcome! Your 15-day full-access trial is now active.',
        'success'
      );
      setShowPassword(false);
      router.push(resolvePostAuthRedirect('student', '/dashboard'));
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

    if (signupRole === 'school_student') {
      // Frictionless fallback: if a user leaves School Code empty on Sign In and types
      // a full @ email (e.g. Independent learner, Teacher, or Mualim Staff), route cleanly
      // through direct email sign-in while still enforcing School Code for school students.
      if (
        authMode === 'signin' &&
        !schoolCode.trim() &&
        identifier.trim().includes('@')
      ) {
        await handleDirectEmailSignIn('auto_email_fallback');
        return;
      }

      const activeSchool =
        verifiedSchool &&
        verifiedSchool.code === schoolCode.trim().toUpperCase()
          ? verifiedSchool
          : await verifySchoolCode(schoolCode);

      if (!activeSchool) {
        return;
      }

      if (authMode === 'signin') {
        await handleSchoolStudentSignIn(activeSchool);
      } else {
        await handleSchoolStudentSignUp(activeSchool);
      }
      return;
    }

    if (authMode === 'signin') {
      await handleDirectEmailSignIn(signupRole);
    } else {
      await handleIndependentSignUp();
    }
  }

  const isSchoolStudent = signupRole === 'school_student';
  const isIndependent = signupRole === 'independent';
  const isTeacher = signupRole === 'teacher';
  const isMualimStaff = signupRole === 'mualim_staff';

  const identifierLabel = isSchoolStudent
    ? authMode === 'signup'
      ? 'Roll ID or School Email'
      : 'Student ID or School Email'
    : isIndependent
      ? 'Email Address'
      : isMualimStaff
        ? 'Mualim Staff Email'
        : 'Teacher Email';

  const identifierHint = isSchoolStudent
    ? 'Roll ID e.g. 2026-042'
    : isIndependent
      ? 'Personal email e.g. name@email.com'
      : isMualimStaff
        ? 'Staff email e.g. staff@mualim.app'
        : 'Work email e.g. teacher@school.edu.pk';

  const identifierPlaceholder = isSchoolStudent
    ? '2026-042 or student@school.edu.pk'
    : isIndependent
      ? 'name@email.com'
      : isMualimStaff
        ? 'staff@mualim.app'
        : 'teacher@school.edu.pk';

  const headingSubcopy =
    authMode === 'signin'
      ? isSchoolStudent
        ? 'Enter your school code and Roll ID or email to start your session.'
        : isIndependent
          ? 'Sign in directly with your personal email — no school code needed.'
          : isMualimStaff
            ? 'Sign in with your Mualim Staff email — all studios open from Day 1.'
            : 'Sign in directly with your work email to open your portal.'
      : isSchoolStudent
        ? 'Join your school English studio with your verified school code.'
        : 'Create your account with just your email — no school code needed.';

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
            aria-label="Account access mode"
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
            <p>{headingSubcopy}</p>
          </div>

          {/* Role / Audience Selector */}
          <div className="login-role-picker">
            <span className="login-role-picker-label">
              {authMode === 'signin' ? 'I am signing in as' : 'I am joining as'}
            </span>
            <div
              className={
                authMode === 'signin'
                  ? 'login-role-toggle-grid login-audience-grid-4'
                  : 'login-role-toggle-grid'
              }
              role="group"
              aria-label="Select account audience"
            >
              <button
                type="button"
                className={`login-role-toggle-btn${
                  isSchoolStudent ? ' is-active' : ''
                }`}
                aria-pressed={isSchoolStudent}
                onClick={() => handleAudienceSelect('school_student')}
              >
                <GraduationCap size={15} aria-hidden="true" />
                <span>School Student</span>
              </button>

              <button
                type="button"
                className={`login-role-toggle-btn${
                  isIndependent ? ' is-active' : ''
                }`}
                aria-pressed={isIndependent}
                onClick={() => handleAudienceSelect('independent')}
              >
                <User size={15} aria-hidden="true" />
                <span>Independent learners</span>
              </button>

              {authMode === 'signin' ? (
                <>
                  <button
                    type="button"
                    className={`login-role-toggle-btn${
                      isTeacher ? ' is-active' : ''
                    }`}
                    aria-pressed={isTeacher}
                    onClick={() => handleAudienceSelect('teacher')}
                  >
                    <ShieldCheck size={15} aria-hidden="true" />
                    <span>Teacher</span>
                  </button>

                  <button
                    type="button"
                    className={`login-role-toggle-btn${
                      isMualimStaff ? ' is-active' : ''
                    }`}
                    aria-pressed={isMualimStaff}
                    onClick={() => handleAudienceSelect('mualim_staff')}
                  >
                    <Sparkles size={15} aria-hidden="true" />
                    <span>Mualim Staff</span>
                  </button>
                </>
              ) : null}
            </div>
          </div>

          {authMode === 'signup' && isIndependent ? (
            <div className="login-independent-trial-callout" role="note">
              <Sparkles size={15} aria-hidden="true" />
              <span>
                {INDEPENDENT_TRIAL_DAYS}-day full-access trial · After Day{' '}
                {INDEPENDENT_TRIAL_DAYS}, Unit 1 of every module stays free (PKR{' '}
                {INDEPENDENT_MONTHLY_PRICE_PKR.toLocaleString('en-US')}/month
                full access)
              </span>
            </div>
          ) : null}

          {authMode === 'signin' && isTeacher ? (
            <>
              <div className="login-staff-signin-note" role="note">
                <ShieldCheck size={15} aria-hidden="true" />
                <span>
                  Sign in with your school Teacher email address to open the
                  Teacher Portal.
                </span>
              </div>
              <button
                type="button"
                className="login-lab-setup-trigger"
                onClick={() => setLabModalOpen(true)}
              >
                <Monitor size={14} aria-hidden="true" />
                <span>
                  Setting up a school computer lab PC? Authorize Lab Workstation
                </span>
              </button>
            </>
          ) : null}

          {authMode === 'signin' && isMualimStaff ? (
            <div className="login-staff-signin-note" role="note">
              <Sparkles size={15} aria-hidden="true" />
              <span>
                Sign in with your Mualim Staff email for unrestricted Day-1
                studio access.
              </span>
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit}
            autoComplete={isSchoolStudent && sharedLabMode ? 'off' : 'on'}
            noValidate
          >
            {signupRole === 'school_student' ? (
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
            ) : null}

            {authMode === 'signup' ? (
              <div
                className={
                  isSchoolStudent
                    ? 'login-signup-name-grid'
                    : 'login-signup-name-single'
                }
              >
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
                    autoComplete={
                      isSchoolStudent && sharedLabMode ? 'off' : 'name'
                    }
                    maxLength={80}
                    required
                  />
                </div>

                {isSchoolStudent ? (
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
                ) : null}
              </div>
            ) : null}

            <div className="form-group">
              <div className="login-field-label-row">
                <label className="form-label" htmlFor="studentIdInput">
                  {identifierLabel}
                </label>
                <span id="studentIdHint" className="login-field-micro-hint">
                  {identifierHint}
                </span>
              </div>
              <input
                id="studentIdInput"
                className="form-input"
                type={isSchoolStudent ? 'text' : 'email'}
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={identifierPlaceholder}
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoComplete={
                  isSchoolStudent && sharedLabMode ? 'off' : 'username'
                }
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
                    isSchoolStudent && sharedLabMode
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
                  {isSchoolStudent
                    ? 'Ask your school teacher to issue a password reset from the Teacher Portal.'
                    : isIndependent
                      ? 'Contact Mualim support from your registered email address for a password reset.'
                      : 'Contact your school administrator or Mualim Administration to reset your staff password.'}
                </div>
              ) : null}
            </div>

            {isSchoolStudent ? (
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
            ) : null}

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
                    className="btn btn-secondary btn-sm login-error-shortcut-btn"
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
              ) : isIndependent ? (
                <>
                  <UserPlus size={16} aria-hidden="true" />
                  <span>Start 15-Day Free Trial</span>
                </>
              ) : (
                <>
                  <UserPlus size={16} aria-hidden="true" />
                  <span>Create Student Account</span>
                </>
              )}
            </button>
          </form>

          {authMode === 'signup' ? (
            <div className="login-staff-switch-row">
              <div className="login-staff-switch-caption">
                Teacher or Mualim Staff? Sign in with your email →
              </div>
              <div className="login-staff-footer-links">
                <button
                  type="button"
                  className="login-staff-switch-btn"
                  onClick={handleOpenTeacherSignIn}
                >
                  Teacher? Sign in →
                </button>
                <button
                  type="button"
                  className="login-staff-switch-btn"
                  onClick={handleOpenMualimStaffSignIn}
                >
                  Mualim Staff? Sign in →
                </button>
              </div>
            </div>
          ) : null}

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

      <LabWorkstationSetupModal
        open={labModalOpen}
        onClose={() => setLabModalOpen(false)}
      />
    </div>
  );
}
