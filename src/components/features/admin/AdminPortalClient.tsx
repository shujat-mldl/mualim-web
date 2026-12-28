'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  Loader2,
  LogOut,
  Monitor,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import {
  activateIndependentMonthlySubscriptionAction,
  cancelIndependentSubscriptionAction,
  extendIndependentTrialAction,
  provisionMualimStaffAction,
  provisionSchoolTeacherAction,
  registerAdminSchoolAction,
  removeMualimStaffAction,
  resetAdminManagedAccountPasswordAction,
  resetStudentPersonalDeviceAction,
  revokeSchoolLabWorkstationAction,
  rotateSchoolLabSetupPinAction,
  toggleAdminSchoolActiveAction,
} from '@/lib/admin/actions';
import type { AuthenticatedSessionContext } from '@/lib/admin/auth';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import {
  INDEPENDENT_MONTHLY_PRICE_PKR,
  type AdminIndependentLearnerRow,
  type AdminLabWorkstationRow,
  type AdminMualimStaffRow,
  type AdminPortalDashboardData,
  type AdminSchoolSummaryRow,
  type AdminSchoolTeacherRow,
  type AdminStudentPersonalDeviceRow,
  type IndependentLearnerEffectiveTier,
} from '@/types/commercial';

type AdminTabId = 'schools' | 'staff' | 'independent' | 'devices';
type IndependentFilter = 'all' | IndependentLearnerEffectiveTier;

interface RevealedLabPinBanner {
  schoolCode: string;
  schoolName: string;
  pin: string;
  actionLabel: 'created' | 'rotated';
}

interface AdminPortalClientProps {
  adminSession: AuthenticatedSessionContext;
  initialData: AdminPortalDashboardData;
}

const ADMIN_TABS: ReadonlyArray<{ id: AdminTabId; label: string }> = [
  { id: 'schools', label: 'Schools & Teachers' },
  { id: 'staff', label: 'Mualim Staff' },
  { id: 'independent', label: 'Independent Learners (PKR 5,000/mo)' },
  { id: 'devices', label: 'Personal Devices & Lab PCs' },
];

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return '—';
  return new Date(parsed).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function AdminPortalClient({
  adminSession,
  initialData,
}: AdminPortalClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTabId>('schools');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Live portal collections
  const [schools, setSchools] = useState<AdminSchoolSummaryRow[]>(
    initialData.schools
  );
  const [teachers, setTeachers] = useState<AdminSchoolTeacherRow[]>(
    initialData.teachers
  );
  const [mualimStaff, setMualimStaff] = useState<AdminMualimStaffRow[]>(
    initialData.mualimStaff
  );
  const [independentLearners, setIndependentLearners] = useState<
    AdminIndependentLearnerRow[]
  >(initialData.independentLearners);
  const [personalDevices, setPersonalDevices] = useState<
    AdminStudentPersonalDeviceRow[]
  >(initialData.personalDevices);
  const [labWorkstations, setLabWorkstations] = useState<
    AdminLabWorkstationRow[]
  >(initialData.labWorkstations);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // One-time School Lab Setup PIN reveal banner
  const [revealedPin, setRevealedPin] = useState<RevealedLabPinBanner | null>(
    null
  );

  // Tab 1: Schools & Teachers form state
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [schoolCity, setSchoolCity] = useState('Lahore');
  const [schoolTimeoutSec, setSchoolTimeoutSec] = useState('600');
  const [schoolFormError, setSchoolFormError] = useState<string | null>(null);

  const [teacherSchoolId, setTeacherSchoolId] = useState(
    initialData.schools[0]?.id ?? ''
  );
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [showTeacherPassword, setShowTeacherPassword] = useState(false);
  const [teacherRole, setTeacherRole] = useState<'teacher' | 'coordinator'>(
    'teacher'
  );
  const [teacherFormError, setTeacherFormError] = useState<string | null>(null);
  const [schoolSearch, setSchoolSearch] = useState('');

  // Tab 2: Mualim Staff form state
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [staffFormError, setStaffFormError] = useState<string | null>(null);

  // Inline 1-Click Reset Password state (Teachers & Mualim Staff)
  const [resetTarget, setResetTarget] = useState<{
    userId: string;
    fullName: string;
    email: string;
    kind: 'staff' | 'teacher';
  } | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [showResetNewPassword, setShowResetNewPassword] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setSchools(initialData.schools);
      setTeachers(initialData.teachers);
      setMualimStaff(initialData.mualimStaff);
      setIndependentLearners(initialData.independentLearners);
      setPersonalDevices(initialData.personalDevices);
      setLabWorkstations(initialData.labWorkstations);
    });
    return () => {
      cancelled = true;
    };
  }, [initialData]);

  // Tab 3: Independent Learners state
  const [indFilter, setIndFilter] = useState<IndependentFilter>('all');
  const [indSearch, setIndSearch] = useState('');
  const [indBillingNote, setIndBillingNote] = useState('');

  // Tab 4: Devices & Lab PCs state
  const [deviceSearch, setDeviceSearch] = useState('');
  const [deviceSchoolFilter, setDeviceSchoolFilter] = useState('all');

  // Recomputed live KPIs from state
  const liveKpis = useMemo(() => {
    return {
      activeSchoolCount: schools.filter((s) => s.isActive).length,
      totalSchoolStudents: schools.reduce((sum, s) => sum + s.studentCount, 0),
      totalTeachers: teachers.length,
      mualimStaffCount: mualimStaff.filter((m) => m.role === 'mualim_staff')
        .length,
      independentTotalCount: independentLearners.length,
      independentTrialActiveCount: independentLearners.filter(
        (l) => l.effectiveTier === 'trial_active'
      ).length,
      independentSubscribedCount: independentLearners.filter(
        (l) => l.effectiveTier === 'monthly_subscribed'
      ).length,
      boundPersonalDevicesCount: personalDevices.filter(
        (d) => d.isCurrentlyBound
      ).length,
      activeLabWorkstationsCount: labWorkstations.filter((w) => !w.isRevoked)
        .length,
    };
  }, [
    schools,
    teachers,
    mualimStaff,
    independentLearners,
    personalDevices,
    labWorkstations,
  ]);

  const filteredSchools = useMemo(() => {
    const q = schoolSearch.trim().toLowerCase();
    if (!q) return schools;
    return schools.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q)
    );
  }, [schools, schoolSearch]);

  const filteredIndependentLearners = useMemo(() => {
    const q = indSearch.trim().toLowerCase();
    return independentLearners.filter((learner) => {
      if (indFilter !== 'all' && learner.effectiveTier !== indFilter) {
        return false;
      }
      if (!q) return true;
      return (
        learner.fullName.toLowerCase().includes(q) ||
        learner.email.toLowerCase().includes(q) ||
        learner.billingNotes.toLowerCase().includes(q)
      );
    });
  }, [independentLearners, indFilter, indSearch]);

  const filteredPersonalDevices = useMemo(() => {
    const q = deviceSearch.trim().toLowerCase();
    return personalDevices.filter((device) => {
      if (
        deviceSchoolFilter !== 'all' &&
        device.schoolId !== deviceSchoolFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        device.studentName.toLowerCase().includes(q) ||
        device.studentEmail.toLowerCase().includes(q) ||
        device.schoolCode.toLowerCase().includes(q) ||
        device.deviceLabel.toLowerCase().includes(q)
      );
    });
  }, [personalDevices, deviceSearch, deviceSchoolFilter]);

  const filteredLabWorkstations = useMemo(() => {
    const q = deviceSearch.trim().toLowerCase();
    return labWorkstations.filter((station) => {
      if (
        deviceSchoolFilter !== 'all' &&
        station.schoolId !== deviceSchoolFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        station.stationLabel.toLowerCase().includes(q) ||
        station.schoolCode.toLowerCase().includes(q) ||
        station.schoolName.toLowerCase().includes(q)
      );
    });
  }, [labWorkstations, deviceSearch, deviceSchoolFilter]);

  function handleTabKeyDown(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    const total = ADMIN_TABS.length;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % total;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + total) % total;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = total - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = ADMIN_TABS[nextIndex];
    if (!nextTab) return;
    setActiveTab(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      if (isSupabaseConfigured()) {
        const supabase = createSupabaseBrowserClient();
        await supabase.auth.signOut();
      }
    } catch {
      // Redirect cleanly to /login even if session already expired.
    } finally {
      window.location.replace('/login');
    }
  }

  async function handleCopyPin(pin: string) {
    try {
      await navigator.clipboard.writeText(pin);
      showToast('Lab Setup PIN copied to clipboard.', 'success');
    } catch {
      showToast('Unable to copy automatically — select and copy the PIN.', 'warn');
    }
  }

  // ---- Tab 1 Actions ----
  async function handleRegisterSchool(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSchoolFormError(null);
    setBusyKey('register-school');

    try {
      const res = await registerAdminSchoolAction({
        name: schoolName,
        code: schoolCode,
        city: schoolCity,
        sharedLabTimeoutSec: Number(schoolTimeoutSec) || 600,
      });

      if (!res.ok) {
        setSchoolFormError(res.error);
        return;
      }

      setSchools((prev) => [res.school, ...prev]);
      if (!teacherSchoolId) {
        setTeacherSchoolId(res.school.id);
      }
      setRevealedPin({
        schoolCode: res.school.code,
        schoolName: res.school.name,
        pin: res.oneTimeLabSetupPin,
        actionLabel: 'created',
      });
      setSchoolName('');
      setSchoolCode('');
      showToast(
        `Registered ${res.school.name} (${res.school.code}) with a fresh Lab Setup PIN.`,
        'success'
      );
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleSchoolActive(school: AdminSchoolSummaryRow) {
    const nextActive = !school.isActive;
    setBusyKey(`toggle-school:${school.id}`);

    try {
      const res = await toggleAdminSchoolActiveAction({
        schoolId: school.id,
        isActive: nextActive,
      });
      if (!res.ok) {
        showToast(res.error, 'warn');
        return;
      }
      setSchools((prev) =>
        prev.map((item) =>
          item.id === school.id ? { ...item, isActive: nextActive } : item
        )
      );
      showToast(
        nextActive
          ? `${school.code} is now active.`
          : `${school.code} has been paused.`,
        'success'
      );
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRotateLabPin(school: AdminSchoolSummaryRow) {
    setBusyKey(`rotate-pin:${school.id}`);
    try {
      const res = await rotateSchoolLabSetupPinAction({ schoolId: school.id });
      if (!res.ok) {
        showToast(res.error, 'warn');
        return;
      }
      setSchools((prev) =>
        prev.map((item) =>
          item.id === school.id
            ? { ...item, labSetupPinHint: res.pinHint }
            : item
        )
      );
      setRevealedPin({
        schoolCode: res.schoolCode,
        schoolName: school.name,
        pin: res.oneTimeLabSetupPin,
        actionLabel: 'rotated',
      });
      showToast(
        `Rotated Lab Setup PIN for ${res.schoolCode}. Copy the new PIN above.`,
        'success'
      );
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleProvisionTeacher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTeacherFormError(null);

    const resolvedSchoolId = teacherSchoolId || schools[0]?.id || '';
    if (!resolvedSchoolId) {
      setTeacherFormError('Register a partner school first before adding teachers.');
      return;
    }

    setBusyKey('provision-teacher');
    try {
      const res = await provisionSchoolTeacherAction({
        schoolId: resolvedSchoolId,
        fullName: teacherName,
        email: teacherEmail,
        password: teacherPassword,
        role: teacherRole,
      });

      if (!res.ok) {
        setTeacherFormError(res.error);
        return;
      }

      const alreadyExisted = teachers.some(
        (item) => item.userId === res.teacher.userId
      );
      setTeachers((prev) =>
        alreadyExisted
          ? prev.map((item) =>
              item.userId === res.teacher.userId ? res.teacher : item
            )
          : [res.teacher, ...prev]
      );
      if (!alreadyExisted) {
        setSchools((prev) =>
          prev.map((s) =>
            s.id === res.teacher.schoolId
              ? { ...s, teacherCount: s.teacherCount + 1 }
              : s
          )
        );
      }
      setTeacherName('');
      setTeacherEmail('');
      setTeacherPassword('');
      setShowTeacherPassword(false);
      showToast(
        `${res.teacher.fullName} (${res.teacher.email}) is verified & ready to sign in at /login → Teacher.`,
        'success'
      );
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  // ---- Tab 2 Actions ----
  async function handleProvisionStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStaffFormError(null);
    setBusyKey('provision-staff');

    try {
      const res = await provisionMualimStaffAction({
        fullName: staffName,
        email: staffEmail,
        password: staffPassword,
      });

      if (!res.ok) {
        setStaffFormError(res.error);
        return;
      }

      setMualimStaff((prev) => {
        const exists = prev.some((m) => m.userId === res.staff.userId);
        return exists
          ? prev.map((m) => (m.userId === res.staff.userId ? res.staff : m))
          : [...prev, res.staff];
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      setShowStaffPassword(false);
      showToast(
        `${res.staff.fullName} (${res.staff.email}) is verified & ready to sign in at /login → Mualim Staff.`,
        'success'
      );
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  function handleOpenResetPassword(target: {
    userId: string;
    fullName: string;
    email: string;
    kind: 'staff' | 'teacher';
  }) {
    setResetTarget(target);
    setResetNewPassword('');
    setShowResetNewPassword(false);
    setResetError(null);
  }

  async function handleResetAccountPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetTarget) return;
    setResetError(null);
    setBusyKey(`reset-password:${resetTarget.userId}`);

    try {
      const res = await resetAdminManagedAccountPasswordAction({
        targetUserId: resetTarget.userId,
        newPassword: resetNewPassword,
      });

      if (!res.ok) {
        setResetError(res.error);
        return;
      }

      if (resetTarget.kind === 'staff') {
        setMualimStaff((prev) =>
          prev.map((m) =>
            m.userId === resetTarget.userId ? { ...m, authConfirmed: true } : m
          )
        );
      } else {
        setTeachers((prev) =>
          prev.map((t) =>
            t.userId === resetTarget.userId ? { ...t, authConfirmed: true } : t
          )
        );
      }

      const portalHint =
        resetTarget.kind === 'staff'
          ? '/login → Mualim Staff'
          : '/login → Teacher';
      showToast(
        `Verified password updated for ${resetTarget.fullName} (${res.email || resetTarget.email}). Ready to sign in at ${portalHint}.`,
        'success'
      );
      setResetTarget(null);
      setResetNewPassword('');
      setShowResetNewPassword(false);
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRemoveStaff(member: AdminMualimStaffRow) {
    setBusyKey(`remove-staff:${member.userId}`);
    try {
      const res = await removeMualimStaffAction({
        targetUserId: member.userId,
      });
      if (!res.ok) {
        showToast(res.error, 'warn');
        return;
      }
      setMualimStaff((prev) =>
        prev.filter((item) => item.userId !== member.userId)
      );
      showToast(`Removed Mualim Staff access for ${member.fullName}.`, 'success');
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  // ---- Tab 3 Actions ----
  async function handleActivateMonthlySub(learner: AdminIndependentLearnerRow) {
    setBusyKey(`activate-sub:${learner.userId}`);
    try {
      const res = await activateIndependentMonthlySubscriptionAction({
        userId: learner.userId,
        durationDays: 30,
        billingNotes: indBillingNote.trim() || undefined,
      });
      if (!res.ok) {
        showToast(res.error, 'warn');
        return;
      }
      setIndependentLearners((prev) =>
        prev.map((item) =>
          item.userId === learner.userId ? res.learner : item
        )
      );
      showToast(
        `Activated +30 days monthly subscription (PKR ${INDEPENDENT_MONTHLY_PRICE_PKR.toLocaleString('en-US')}) for ${learner.fullName}.`,
        'success'
      );
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleExtendTrial(learner: AdminIndependentLearnerRow) {
    setBusyKey(`extend-trial:${learner.userId}`);
    try {
      const res = await extendIndependentTrialAction({
        userId: learner.userId,
        extraDays: 7,
      });
      if (!res.ok) {
        showToast(res.error, 'warn');
        return;
      }
      setIndependentLearners((prev) =>
        prev.map((item) =>
          item.userId === learner.userId ? res.learner : item
        )
      );
      showToast(
        `Extended full-access trial by +7 days for ${learner.fullName}.`,
        'success'
      );
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCancelSub(learner: AdminIndependentLearnerRow) {
    setBusyKey(`cancel-sub:${learner.userId}`);
    try {
      const res = await cancelIndependentSubscriptionAction({
        userId: learner.userId,
      });
      if (!res.ok) {
        showToast(res.error, 'warn');
        return;
      }
      setIndependentLearners((prev) =>
        prev.map((item) =>
          item.userId === learner.userId ? res.learner : item
        )
      );
      showToast(
        `Cancelled monthly subscription for ${learner.fullName}.`,
        'success'
      );
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  // ---- Tab 4 Actions ----
  async function handleResetPersonalDevice(
    device: AdminStudentPersonalDeviceRow
  ) {
    setBusyKey(`reset-device:${device.userId}`);
    try {
      const res = await resetStudentPersonalDeviceAction({
        studentUserId: device.userId,
      });
      if (!res.ok) {
        showToast(res.error, 'warn');
        return;
      }
      setPersonalDevices((prev) =>
        prev.map((item) =>
          item.userId === device.userId ? res.device : item
        )
      );
      setSchools((prev) =>
        prev.map((s) =>
          s.id === device.schoolId && device.isCurrentlyBound
            ? {
                ...s,
                boundPersonalDeviceCount: Math.max(
                  0,
                  s.boundPersonalDeviceCount - 1
                ),
              }
            : s
        )
      );
      showToast(
        `Personal device reset for ${device.studentName} (total resets: ${res.device.resetCount}).`,
        'success'
      );
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRevokeWorkstation(station: AdminLabWorkstationRow) {
    setBusyKey(`revoke-station:${station.id}`);
    try {
      const res = await revokeSchoolLabWorkstationAction({
        workstationId: station.id,
      });
      if (!res.ok) {
        showToast(res.error, 'warn');
        return;
      }
      setLabWorkstations((prev) =>
        prev.map((item) =>
          item.id === station.id
            ? { ...item, isRevoked: true, revokedAt: res.revokedAt }
            : item
        )
      );
      setSchools((prev) =>
        prev.map((s) =>
          s.id === station.schoolId && !station.isRevoked
            ? {
                ...s,
                activeLabWorkstationCount: Math.max(
                  0,
                  s.activeLabWorkstationCount - 1
                ),
              }
            : s
        )
      );
      showToast(
        `Revoked lab authorization for ${station.stationLabel} (${station.schoolCode}).`,
        'success'
      );
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="admin-ops-root">
      {/* Utility Session Bar with Sign Out */}
      <div className="admin-ops-session-bar">
        <div className="admin-ops-session-meta">
          <span className="admin-portal-status-pill">
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>
              {initialData.isDevPreview
                ? 'Local Preview Operations Mode'
                : 'Live Super Admin Session'}
            </span>
          </span>
          <span className="admin-ops-session-email mono">
            {adminSession.fullName} · {adminSession.email}
          </span>
        </div>

        <button
          type="button"
          className="admin-ops-signout-btn"
          disabled={signingOut}
          onClick={() => void handleSignOut()}
        >
          {signingOut ? (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <LogOut size={15} aria-hidden="true" />
          )}
          <span>Sign Out</span>
        </button>
      </div>

      {/* Live 6-Metric Operational KPI Strip */}
      <section className="admin-kpi-grid" aria-label="Platform operational KPIs">
        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Active Schools</div>
          <div className="admin-kpi-value mono">
            {liveKpis.activeSchoolCount}
          </div>
          <div className="admin-kpi-sub">
            {schools.length} total registered
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-label">School Students</div>
          <div className="admin-kpi-value mono">
            {liveKpis.totalSchoolStudents}
          </div>
          <div className="admin-kpi-sub">Enrolled across schools</div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Teachers</div>
          <div className="admin-kpi-value mono">{liveKpis.totalTeachers}</div>
          <div className="admin-kpi-sub">School faculty &amp; coordinators</div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Mualim Staff</div>
          <div className="admin-kpi-value mono">
            {liveKpis.mualimStaffCount}
          </div>
          <div className="admin-kpi-sub">Unrestricted HQ accounts</div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Independent Trials / Subs</div>
          <div className="admin-kpi-value mono">
            {liveKpis.independentTrialActiveCount} /{' '}
            {liveKpis.independentSubscribedCount}
          </div>
          <div className="admin-kpi-sub">
            {liveKpis.independentTotalCount} total independent learners
          </div>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-label">Bound Devices &amp; Lab PCs</div>
          <div className="admin-kpi-value mono">
            {liveKpis.boundPersonalDevicesCount} /{' '}
            {liveKpis.activeLabWorkstationsCount}
          </div>
          <div className="admin-kpi-sub">Personal bound / Lab active</div>
        </div>
      </section>

      {/* Accessible 4-Tab Bar */}
      <div
        className="admin-tablist"
        role="tablist"
        aria-label="Administration portal sections"
      >
        {ADMIN_TABS.map((tab, index) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`admin-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`admin-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              className={`admin-tab-btn${isSelected ? ' is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              {tab.id === 'schools' ? (
                <Building2 size={15} aria-hidden="true" />
              ) : tab.id === 'staff' ? (
                <Users size={15} aria-hidden="true" />
              ) : tab.id === 'independent' ? (
                <CreditCard size={15} aria-hidden="true" />
              ) : (
                <Laptop size={15} aria-hidden="true" />
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* TAB 1 — SCHOOLS & TEACHERS                                           */}
      {/* ==================================================================== */}
      {activeTab === 'schools' ? (
        <div
          id="admin-panel-schools"
          role="tabpanel"
          aria-labelledby="admin-tab-schools"
          className="admin-tab-panel"
        >
          {revealedPin ? (
            <div className="admin-pin-reveal-card" role="status">
              <div className="admin-pin-reveal-top">
                <div className="admin-pin-reveal-title">
                  <KeyRound size={16} aria-hidden="true" />
                  <span>
                    One-Time School Lab Setup PIN ({revealedPin.schoolCode} ·{' '}
                    {revealedPin.schoolName})
                  </span>
                </div>
                <button
                  type="button"
                  className="admin-icon-close-btn"
                  aria-label="Dismiss Lab Setup PIN banner"
                  onClick={() => setRevealedPin(null)}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
              <div className="admin-pin-reveal-row">
                <code className="admin-pin-code mono">{revealedPin.pin}</code>
                <button
                  type="button"
                  className="admin-btn-primary"
                  onClick={() => void handleCopyPin(revealedPin.pin)}
                >
                  <Copy size={14} aria-hidden="true" />
                  <span>Copy PIN</span>
                </button>
              </div>
              <p className="admin-pin-reveal-note">
                Shown once after being {revealedPin.actionLabel}. Students never
                use this PIN — only school IT staff or Teachers enter it once to
                authorize physical computer-lab workstations.
              </p>
            </div>
          ) : null}

          <div className="admin-forms-two-col">
            {/* Register New School Form */}
            <section className="admin-panel-card">
              <div className="admin-panel-card-head">
                <h2>Register New School</h2>
                <span className="admin-pill-teal">Custom Admin Code</span>
              </div>
              <form
                onSubmit={(event) => void handleRegisterSchool(event)}
                className="admin-form-stack"
              >
                <div className="admin-field-group">
                  <label htmlFor="adminSchoolName" className="admin-field-label">
                    School Name
                  </label>
                  <input
                    id="adminSchoolName"
                    type="text"
                    className="admin-field-input"
                    placeholder="e.g. Lahore Grammar School, Johar Town"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    maxLength={100}
                    required
                  />
                </div>

                <div className="admin-form-row-2">
                  <div className="admin-field-group">
                    <label
                      htmlFor="adminSchoolCode"
                      className="admin-field-label"
                    >
                      School Code (Given by Admin)
                    </label>
                    <input
                      id="adminSchoolCode"
                      type="text"
                      className="admin-field-input mono"
                      placeholder="e.g. LGS-JT"
                      value={schoolCode}
                      onChange={(e) =>
                        setSchoolCode(e.target.value.toUpperCase())
                      }
                      maxLength={24}
                      required
                    />
                  </div>

                  <div className="admin-field-group">
                    <label
                      htmlFor="adminSchoolCity"
                      className="admin-field-label"
                    >
                      City
                    </label>
                    <input
                      id="adminSchoolCity"
                      type="text"
                      className="admin-field-input"
                      placeholder="e.g. Lahore"
                      value={schoolCity}
                      onChange={(e) => setSchoolCity(e.target.value)}
                      maxLength={80}
                    />
                  </div>
                </div>

                <div className="admin-field-group">
                  <label
                    htmlFor="adminSchoolTimeout"
                    className="admin-field-label"
                  >
                    Shared Lab Idle Timeout (Seconds)
                  </label>
                  <input
                    id="adminSchoolTimeout"
                    type="number"
                    min={180}
                    max={7200}
                    step={60}
                    className="admin-field-input mono"
                    value={schoolTimeoutSec}
                    onChange={(e) => setSchoolTimeoutSec(e.target.value)}
                  />
                </div>

                {schoolFormError ? (
                  <div className="admin-error-banner" role="alert">
                    {schoolFormError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="admin-btn-primary"
                  disabled={busyKey === 'register-school'}
                >
                  {busyKey === 'register-school' ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Building2 size={15} aria-hidden="true" />
                  )}
                  <span>Register School &amp; Generate Lab PIN</span>
                </button>
              </form>
            </section>

            {/* Register School Teacher Form */}
            <section className="admin-panel-card">
              <div className="admin-panel-card-head">
                <h2>Register Teacher</h2>
                <span className="admin-pill-emerald">Immediate /login Access</span>
              </div>
              <form
                onSubmit={(event) => void handleProvisionTeacher(event)}
                className="admin-form-stack"
              >
                <div className="admin-form-row-2">
                  <div className="admin-field-group">
                    <label
                      htmlFor="adminTeacherSchool"
                      className="admin-field-label"
                    >
                      Select School
                    </label>
                    <select
                      id="adminTeacherSchool"
                      className="admin-field-input"
                      value={teacherSchoolId || schools[0]?.id || ''}
                      onChange={(e) => setTeacherSchoolId(e.target.value)}
                      required
                    >
                      {schools.length === 0 ? (
                        <option value="">Register a school first</option>
                      ) : (
                        schools.map((school) => (
                          <option key={school.id} value={school.id}>
                            {school.code} — {school.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="admin-field-group">
                    <label
                      htmlFor="adminTeacherRole"
                      className="admin-field-label"
                    >
                      Role
                    </label>
                    <select
                      id="adminTeacherRole"
                      className="admin-field-input"
                      value={teacherRole}
                      onChange={(e) =>
                        setTeacherRole(
                          e.target.value === 'coordinator'
                            ? 'coordinator'
                            : 'teacher'
                        )
                      }
                    >
                      <option value="teacher">Teacher</option>
                      <option value="coordinator">School Coordinator</option>
                    </select>
                  </div>
                </div>

                <div className="admin-field-group">
                  <label
                    htmlFor="adminTeacherName"
                    className="admin-field-label"
                  >
                    Teacher Name
                  </label>
                  <input
                    id="adminTeacherName"
                    type="text"
                    autoComplete="off"
                    className="admin-field-input"
                    placeholder="e.g. Ms. Ayesha Siddiqa"
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    maxLength={80}
                    required
                  />
                </div>

                <div className="admin-form-row-2">
                  <div className="admin-field-group">
                    <label
                      htmlFor="adminTeacherEmail"
                      className="admin-field-label"
                    >
                      Teacher Email
                    </label>
                    <input
                      id="adminTeacherEmail"
                      type="email"
                      autoComplete="off"
                      className="admin-field-input"
                      placeholder="teacher@school.edu.pk"
                      value={teacherEmail}
                      onChange={(e) => setTeacherEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="admin-field-group">
                    <label
                      htmlFor="adminTeacherPassword"
                      className="admin-field-label"
                    >
                      Initial Password
                    </label>
                    <div className="admin-auth-password-wrap">
                      <input
                        id="adminTeacherPassword"
                        type={showTeacherPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        className="admin-field-input admin-auth-password-input"
                        placeholder="At least 8 characters"
                        value={teacherPassword}
                        onChange={(e) => setTeacherPassword(e.target.value)}
                        minLength={8}
                        maxLength={72}
                        required
                      />
                      <button
                        type="button"
                        className="admin-auth-eye-btn"
                        aria-label={
                          showTeacherPassword
                            ? 'Hide password'
                            : 'Show password'
                        }
                        onClick={() =>
                          setShowTeacherPassword((prev) => !prev)
                        }
                      >
                        {showTeacherPassword ? (
                          <EyeOff size={16} aria-hidden="true" />
                        ) : (
                          <Eye size={16} aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {teacherFormError ? (
                  <div className="admin-error-banner" role="alert">
                    {teacherFormError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="admin-btn-primary"
                  disabled={
                    busyKey === 'provision-teacher' || schools.length === 0
                  }
                >
                  {busyKey === 'provision-teacher' ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <UserPlus size={15} aria-hidden="true" />
                  )}
                  <span>Provision Teacher Account</span>
                </button>
              </form>
            </section>
          </div>

          {/* Registered Schools Table */}
          <section className="admin-panel-card">
            <div className="admin-table-toolbar">
              <div>
                <h2>Registered Schools ({filteredSchools.length})</h2>
                <p className="admin-panel-sub">
                  Pause or activate school codes and rotate School Lab Setup
                  PINs anytime.
                </p>
              </div>
              <div className="admin-search-box">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  className="admin-search-input"
                  placeholder="Search school code, name, or city…"
                  aria-label="Search registered schools"
                  value={schoolSearch}
                  onChange={(e) => setSchoolSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>School &amp; City</th>
                    <th>Status</th>
                    <th>Lab Setup PIN</th>
                    <th>Roster &amp; Devices</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSchools.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="admin-empty-cell">
                        No partner schools match your filter yet.
                      </td>
                    </tr>
                  ) : (
                    filteredSchools.map((school) => (
                      <tr key={school.id}>
                        <td className="mono admin-strong-cell">
                          {school.code}
                        </td>
                        <td>
                          <div className="admin-cell-primary">
                            {school.name}
                          </div>
                          <div className="admin-cell-secondary">
                            {school.city || 'Pakistan'} · Idle{' '}
                            {Math.round(school.sharedLabTimeoutSec / 60)}m
                          </div>
                        </td>
                        <td>
                          <span
                            className={
                              school.isActive
                                ? 'admin-badge-emerald'
                                : 'admin-badge-rose'
                            }
                          >
                            {school.isActive ? 'Active' : 'Paused'}
                          </span>
                        </td>
                        <td className="mono">
                          {school.labSetupPinHint ?? 'Not generated'}
                        </td>
                        <td>
                          <div className="admin-cell-primary">
                            {school.studentCount} students ·{' '}
                            {school.teacherCount} teachers
                          </div>
                          <div className="admin-cell-secondary">
                            {school.activeLabWorkstationCount} lab PCs ·{' '}
                            {school.boundPersonalDeviceCount} bound personal
                          </div>
                        </td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-btn-secondary"
                              disabled={busyKey === `toggle-school:${school.id}`}
                              onClick={() =>
                                void handleToggleSchoolActive(school)
                              }
                            >
                              {school.isActive ? (
                                <PauseCircle size={14} aria-hidden="true" />
                              ) : (
                                <PlayCircle size={14} aria-hidden="true" />
                              )}
                              <span>
                                {school.isActive ? 'Pause' : 'Activate'}
                              </span>
                            </button>

                            <button
                              type="button"
                              className="admin-btn-secondary"
                              disabled={busyKey === `rotate-pin:${school.id}`}
                              onClick={() => void handleRotateLabPin(school)}
                            >
                              <RefreshCw size={14} aria-hidden="true" />
                              <span>Rotate Lab PIN</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* School Teachers Table */}
          <section className="admin-panel-card">
            <div className="admin-table-toolbar">
              <div>
                <h2>School Teachers ({teachers.length})</h2>
                <p className="admin-panel-sub">
                  Provisioned Teachers sign in via /login → Teacher using their
                  email and password.
                </p>
              </div>
            </div>

            {resetTarget?.kind === 'teacher' ? (
              <form
                onSubmit={(event) => void handleResetAccountPassword(event)}
                className="admin-inline-reset-box"
              >
                <div className="admin-inline-reset-head">
                  <div>
                    <div className="admin-cell-primary">
                      Reset Verified Password — {resetTarget.fullName}
                    </div>
                    <div className="admin-cell-secondary mono">
                      {resetTarget.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    onClick={() => {
                      setResetTarget(null);
                      setResetNewPassword('');
                      setResetError(null);
                    }}
                  >
                    <X size={14} aria-hidden="true" />
                    <span>Cancel</span>
                  </button>
                </div>

                <div className="admin-inline-reset-controls">
                  <div className="admin-auth-password-wrap">
                    <input
                      id="adminResetAccountPassword"
                      type={showResetNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="admin-field-input admin-auth-password-input"
                      placeholder="New password (at least 8 characters)"
                      aria-label="New verified password"
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      minLength={8}
                      maxLength={72}
                      required
                    />
                    <button
                      type="button"
                      className="admin-auth-eye-btn"
                      aria-label={
                        showResetNewPassword
                          ? 'Hide password'
                          : 'Show password'
                      }
                      onClick={() =>
                        setShowResetNewPassword((prev) => !prev)
                      }
                    >
                      {showResetNewPassword ? (
                        <EyeOff size={16} aria-hidden="true" />
                      ) : (
                        <Eye size={16} aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="admin-btn-primary"
                    disabled={
                      busyKey === `reset-password:${resetTarget.userId}`
                    }
                  >
                    {busyKey === `reset-password:${resetTarget.userId}` ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <KeyRound size={15} aria-hidden="true" />
                    )}
                    <span>Save Verified Password</span>
                  </button>
                </div>

                {resetError ? (
                  <div className="admin-error-banner" role="alert">
                    {resetError}
                  </div>
                ) : null}
              </form>
            ) : null}

            <div className="admin-table-wrap">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>School</th>
                    <th>Provisioned</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="admin-empty-cell">
                        No school teachers provisioned yet.
                      </td>
                    </tr>
                  ) : (
                    teachers.map((teacher) => (
                      <tr key={teacher.userId}>
                        <td className="admin-strong-cell">
                          {teacher.fullName}
                        </td>
                        <td className="mono">{teacher.email || '—'}</td>
                        <td>
                          <span className="admin-badge-teal">
                            {teacher.role === 'coordinator'
                              ? 'School Coordinator'
                              : 'Teacher'}
                          </span>
                        </td>
                        <td>
                          <span className="mono">{teacher.schoolCode}</span> ·{' '}
                          {teacher.schoolName}
                        </td>
                        <td>{formatShortDate(teacher.createdAt)}</td>
                        <td>
                          <button
                            type="button"
                            className="admin-btn-secondary"
                            onClick={() =>
                              handleOpenResetPassword({
                                userId: teacher.userId,
                                fullName: teacher.fullName,
                                email: teacher.email,
                                kind: 'teacher',
                              })
                            }
                          >
                            <KeyRound size={14} aria-hidden="true" />
                            <span>Reset Password</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}

      {/* ==================================================================== */}
      {/* TAB 2 — MUALIM STAFF                                                 */}
      {/* ==================================================================== */}
      {activeTab === 'staff' ? (
        <div
          id="admin-panel-staff"
          role="tabpanel"
          aria-labelledby="admin-tab-staff"
          className="admin-tab-panel"
        >
          <div className="admin-staff-callout" role="note">
            <Sparkles size={16} aria-hidden="true" />
            <span>
              Mualim Staff accounts enjoy 100% open access across every module
              from Day 1 — no 15-day trial, no subscription lock, and no
              personal-device limit.
            </span>
          </div>

          <div className="admin-forms-two-col">
            <section className="admin-panel-card">
              <div className="admin-panel-card-head">
                <h2>Register Mualim Staff</h2>
                <span className="admin-pill-teal">MUALIM-HQ</span>
              </div>

              <form
                onSubmit={(event) => void handleProvisionStaff(event)}
                className="admin-form-stack"
              >
                <div className="admin-field-group">
                  <label htmlFor="adminStaffName" className="admin-field-label">
                    Full Name
                  </label>
                  <input
                    id="adminStaffName"
                    type="text"
                    autoComplete="off"
                    className="admin-field-input"
                    placeholder="e.g. Zainab Farooq"
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    maxLength={80}
                    required
                  />
                </div>

                <div className="admin-field-group">
                  <label
                    htmlFor="adminStaffEmail"
                    className="admin-field-label"
                  >
                    Mualim Work Email
                  </label>
                  <input
                    id="adminStaffEmail"
                    type="email"
                    autoComplete="off"
                    className="admin-field-input"
                    placeholder="name@mualim.app"
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="admin-field-group">
                  <label
                    htmlFor="adminStaffPassword"
                    className="admin-field-label"
                  >
                    Initial Password
                  </label>
                  <div className="admin-auth-password-wrap">
                    <input
                      id="adminStaffPassword"
                      type={showStaffPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="admin-field-input admin-auth-password-input"
                      placeholder="At least 8 characters"
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      minLength={8}
                      maxLength={72}
                      required
                    />
                    <button
                      type="button"
                      className="admin-auth-eye-btn"
                      aria-label={
                        showStaffPassword ? 'Hide password' : 'Show password'
                      }
                      onClick={() => setShowStaffPassword((prev) => !prev)}
                    >
                      {showStaffPassword ? (
                        <EyeOff size={16} aria-hidden="true" />
                      ) : (
                        <Eye size={16} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {staffFormError ? (
                  <div className="admin-error-banner" role="alert">
                    {staffFormError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="admin-btn-primary"
                  disabled={busyKey === 'provision-staff'}
                >
                  {busyKey === 'provision-staff' ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <UserPlus size={15} aria-hidden="true" />
                  )}
                  <span>Create Mualim Staff Account</span>
                </button>
              </form>
            </section>

            <section className="admin-panel-card">
              <div className="admin-panel-card-head">
                <h2>Mualim Staff &amp; Admin Directory ({mualimStaff.length})</h2>
                <span className="admin-pill-emerald">Self-Lockout Guarded</span>
              </div>

              {resetTarget?.kind === 'staff' ? (
                <form
                  onSubmit={(event) => void handleResetAccountPassword(event)}
                  className="admin-inline-reset-box"
                >
                  <div className="admin-inline-reset-head">
                    <div>
                      <div className="admin-cell-primary">
                        Reset Verified Password — {resetTarget.fullName}
                      </div>
                      <div className="admin-cell-secondary mono">
                        {resetTarget.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="admin-btn-secondary"
                      onClick={() => {
                        setResetTarget(null);
                        setResetNewPassword('');
                        setResetError(null);
                      }}
                    >
                      <X size={14} aria-hidden="true" />
                      <span>Cancel</span>
                    </button>
                  </div>

                  <div className="admin-inline-reset-controls">
                    <div className="admin-auth-password-wrap">
                      <input
                        id="adminResetAccountPassword"
                        type={showResetNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        className="admin-field-input admin-auth-password-input"
                        placeholder="New password (at least 8 characters)"
                        aria-label="New verified password"
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        minLength={8}
                        maxLength={72}
                        required
                      />
                      <button
                        type="button"
                        className="admin-auth-eye-btn"
                        aria-label={
                          showResetNewPassword
                            ? 'Hide password'
                            : 'Show password'
                        }
                        onClick={() =>
                          setShowResetNewPassword((prev) => !prev)
                        }
                      >
                        {showResetNewPassword ? (
                          <EyeOff size={16} aria-hidden="true" />
                        ) : (
                          <Eye size={16} aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="admin-btn-primary"
                      disabled={
                        busyKey === `reset-password:${resetTarget.userId}`
                      }
                    >
                      {busyKey === `reset-password:${resetTarget.userId}` ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <KeyRound size={15} aria-hidden="true" />
                      )}
                      <span>Save Verified Password</span>
                    </button>
                  </div>

                  {resetError ? (
                    <div className="admin-error-banner" role="alert">
                      {resetError}
                    </div>
                  ) : null}
                </form>
              ) : null}

              <div className="admin-table-wrap">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Role</th>
                      <th>Created</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mualimStaff.map((member) => {
                      const isSuperAdmin = member.role === 'super_admin';
                      const isSelf = member.userId === adminSession.userId;
                      return (
                        <tr key={member.userId}>
                          <td>
                            <div className="admin-cell-primary">
                              {member.fullName}
                            </div>
                            <div className="admin-cell-secondary mono">
                              {member.email || '—'}
                            </div>
                          </td>
                          <td>
                            <div className="admin-row-actions-wrap">
                              <span
                                className={
                                  isSuperAdmin
                                    ? 'admin-badge-amber'
                                    : 'admin-badge-teal'
                                }
                              >
                                {isSuperAdmin ? 'Super Admin' : 'Mualim Staff'}
                              </span>
                              <span
                                className={
                                  member.authConfirmed === false
                                    ? 'admin-badge-amber'
                                    : 'admin-badge-emerald'
                                }
                              >
                                {member.authConfirmed === false
                                  ? 'Needs Password Sync'
                                  : 'Auth Verified'}
                              </span>
                            </div>
                          </td>
                          <td>{formatShortDate(member.createdAt)}</td>
                          <td>
                            {isSuperAdmin && !isSelf ? (
                              <span className="admin-protected-tag">
                                <ShieldCheck size={13} aria-hidden="true" />
                                <span>Protected</span>
                              </span>
                            ) : isSelf ? (
                              <div className="admin-row-actions-wrap">
                                <button
                                  type="button"
                                  className="admin-btn-secondary"
                                  onClick={() =>
                                    handleOpenResetPassword({
                                      userId: member.userId,
                                      fullName: member.fullName,
                                      email: member.email,
                                      kind: 'staff',
                                    })
                                  }
                                >
                                  <KeyRound size={14} aria-hidden="true" />
                                  <span>Reset Password</span>
                                </button>
                                <span className="admin-protected-tag">
                                  <ShieldCheck size={13} aria-hidden="true" />
                                  <span>Protected</span>
                                </span>
                              </div>
                            ) : (
                              <div className="admin-row-actions-wrap">
                                <button
                                  type="button"
                                  className="admin-btn-secondary"
                                  onClick={() =>
                                    handleOpenResetPassword({
                                      userId: member.userId,
                                      fullName: member.fullName,
                                      email: member.email,
                                      kind: 'staff',
                                    })
                                  }
                                >
                                  <KeyRound size={14} aria-hidden="true" />
                                  <span>Reset Password</span>
                                </button>
                                <button
                                  type="button"
                                  className="admin-btn-danger"
                                  disabled={
                                    busyKey === `remove-staff:${member.userId}`
                                  }
                                  onClick={() => void handleRemoveStaff(member)}
                                >
                                  <Trash2 size={14} aria-hidden="true" />
                                  <span>Remove Staff Access</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      ) : null}

      {/* ==================================================================== */}
      {/* TAB 3 — INDEPENDENT LEARNERS & MONTHLY SUBSCRIPTIONS (PKR 5,000/mo)  */}
      {/* ==================================================================== */}
      {activeTab === 'independent' ? (
        <div
          id="admin-panel-independent"
          role="tabpanel"
          aria-labelledby="admin-tab-independent"
          className="admin-tab-panel"
        >
          <section className="admin-panel-card">
            <div className="admin-table-toolbar">
              <div>
                <h2>
                  Independent Learners &amp; Subscriptions (
                  {filteredIndependentLearners.length})
                </h2>
                <p className="admin-panel-sub">
                  15-day full-access trial · Post-trial stays open on Unit 1 of
                  every module · PKR{' '}
                  {INDEPENDENT_MONTHLY_PRICE_PKR.toLocaleString('en-US')}/month
                  unlocks full access.
                </p>
              </div>

              <div className="admin-search-box">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  className="admin-search-input"
                  placeholder="Search learner name, email, or note…"
                  aria-label="Search independent learners"
                  value={indSearch}
                  onChange={(e) => setIndSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="admin-filter-row">
              <div
                className="admin-filter-pills"
                role="group"
                aria-label="Filter independent learners by access tier"
              >
                {(
                  [
                    ['all', 'All'],
                    ['trial_active', '15-Day Trial Active'],
                    ['post_trial_unit1_only', 'Post-Trial (Unit 1 Only)'],
                    ['monthly_subscribed', 'Monthly Subscribed'],
                  ] as const
                ).map(([filterKey, label]) => (
                  <button
                    key={filterKey}
                    type="button"
                    className={`admin-filter-pill${
                      indFilter === filterKey ? ' is-active' : ''
                    }`}
                    aria-pressed={indFilter === filterKey}
                    onClick={() => setIndFilter(filterKey)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="admin-note-inline">
                <label
                  htmlFor="adminBillingNoteInput"
                  className="admin-field-label"
                >
                  Optional Payment Note (applied on +30d activation)
                </label>
                <input
                  id="adminBillingNoteInput"
                  type="text"
                  className="admin-field-input"
                  placeholder="e.g. Easypaisa ref #849201"
                  value={indBillingNote}
                  onChange={(e) => setIndBillingNote(e.target.value)}
                  maxLength={240}
                />
              </div>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Learner</th>
                    <th>Access Tier</th>
                    <th>Trial &amp; Period Dates</th>
                    <th>Billing Notes</th>
                    <th>1-Click Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIndependentLearners.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="admin-empty-cell">
                        No independent learners match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredIndependentLearners.map((learner) => (
                      <tr key={learner.userId}>
                        <td>
                          <div className="admin-cell-primary">
                            {learner.fullName}
                          </div>
                          <div className="admin-cell-secondary mono">
                            {learner.email || '—'}
                          </div>
                        </td>
                        <td>
                          {learner.effectiveTier === 'monthly_subscribed' ? (
                            <span className="admin-badge-emerald">
                              Monthly Subscribed (PKR{' '}
                              {learner.monthlyPricePkr.toLocaleString('en-US')})
                            </span>
                          ) : learner.effectiveTier === 'trial_active' ? (
                            <span className="admin-badge-teal">
                              Trial Active · {learner.trialDaysRemaining}d left
                            </span>
                          ) : (
                            <span className="admin-badge-amber">
                              Post-Trial · Unit 1 Only
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="admin-cell-primary">
                            Trial ends: {formatShortDate(learner.trialEndsAt)}
                          </div>
                          <div className="admin-cell-secondary">
                            {learner.currentPeriodEnd
                              ? `Sub period ends: ${formatShortDate(
                                  learner.currentPeriodEnd
                                )}`
                              : `Status: ${learner.subscriptionStatus}`}
                          </div>
                        </td>
                        <td>
                          <span className="admin-cell-secondary">
                            {learner.billingNotes || '—'}
                          </span>
                        </td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-btn-primary-sm"
                              disabled={
                                busyKey === `activate-sub:${learner.userId}`
                              }
                              onClick={() =>
                                void handleActivateMonthlySub(learner)
                              }
                            >
                              Activate +30d (PKR 5,000)
                            </button>
                            <button
                              type="button"
                              className="admin-btn-secondary"
                              disabled={
                                busyKey === `extend-trial:${learner.userId}`
                              }
                              onClick={() => void handleExtendTrial(learner)}
                            >
                              +7d Trial
                            </button>
                            <button
                              type="button"
                              className="admin-btn-danger"
                              disabled={
                                busyKey === `cancel-sub:${learner.userId}`
                              }
                              onClick={() => void handleCancelSub(learner)}
                            >
                              Cancel Sub
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}

      {/* ==================================================================== */}
      {/* TAB 4 — STUDENT PERSONAL DEVICES & SCHOOL LAB WORKSTATIONS           */}
      {/* ==================================================================== */}
      {activeTab === 'devices' ? (
        <div
          id="admin-panel-devices"
          role="tabpanel"
          aria-labelledby="admin-tab-devices"
          className="admin-tab-panel"
        >
          <section className="admin-panel-card">
            <div className="admin-table-toolbar">
              <div>
                <h2>
                  Student Personal Devices ({filteredPersonalDevices.length})
                </h2>
                <p className="admin-panel-sub">
                  Each school student is limited to 1 bound personal device.
                  Reset authority is strictly Super-Admin only.
                </p>
              </div>

              <div className="admin-device-filters">
                <select
                  aria-label="Filter devices by school"
                  className="admin-field-input"
                  value={deviceSchoolFilter}
                  onChange={(e) => setDeviceSchoolFilter(e.target.value)}
                >
                  <option value="all">All Schools</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>

                <div className="admin-search-box">
                  <Search size={15} aria-hidden="true" />
                  <input
                    type="search"
                    className="admin-search-input"
                    placeholder="Search student, device, or lab PC…"
                    aria-label="Search personal devices and lab workstations"
                    value={deviceSearch}
                    onChange={(e) => setDeviceSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>School</th>
                    <th>Binding Status</th>
                    <th>Device &amp; Activity</th>
                    <th>Resets</th>
                    <th>Admin Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPersonalDevices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="admin-empty-cell">
                        No student personal device records match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredPersonalDevices.map((device) => (
                      <tr key={device.userId}>
                        <td>
                          <div className="admin-cell-primary">
                            {device.studentName}
                          </div>
                          <div className="admin-cell-secondary mono">
                            {device.cohortLabel} · {device.studentEmail || '—'}
                          </div>
                        </td>
                        <td>
                          <span className="mono admin-strong-cell">
                            {device.schoolCode}
                          </span>
                        </td>
                        <td>
                          <span
                            className={
                              device.isCurrentlyBound
                                ? 'admin-badge-emerald'
                                : 'admin-badge-amber'
                            }
                          >
                            {device.isCurrentlyBound
                              ? 'Bound'
                              : 'Reset — Awaiting Next Login'}
                          </span>
                        </td>
                        <td>
                          <div className="admin-cell-primary">
                            {device.deviceLabel}
                          </div>
                          <div className="admin-cell-secondary">
                            Bound {formatShortDate(device.boundAt)} · Seen{' '}
                            {formatShortDate(device.lastSeenAt)}
                          </div>
                        </td>
                        <td>
                          <span
                            className={
                              device.resetCount >= 2
                                ? 'admin-badge-amber mono'
                                : 'admin-badge-slate mono'
                            }
                          >
                            {device.resetCount >= 2 ? (
                              <ShieldAlert size={12} aria-hidden="true" />
                            ) : null}
                            <span>{device.resetCount}</span>
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-btn-secondary"
                            disabled={
                              busyKey === `reset-device:${device.userId}`
                            }
                            onClick={() =>
                              void handleResetPersonalDevice(device)
                            }
                          >
                            <RotateCcw size={14} aria-hidden="true" />
                            <span>Reset Personal Device</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="admin-panel-card">
            <div className="admin-table-toolbar">
              <div>
                <h2>
                  Authorized School Lab Workstations (
                  {filteredLabWorkstations.length})
                </h2>
                <p className="admin-panel-sub">
                  School computer-lab PCs authorized via a school&apos;s Lab
                  Setup PIN allow unlimited students without consuming their
                  personal device slot.
                </p>
              </div>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>School Code</th>
                    <th>Station Label</th>
                    <th>Last Seen</th>
                    <th>Status</th>
                    <th>Admin Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLabWorkstations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="admin-empty-cell">
                        No authorized school lab workstations match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredLabWorkstations.map((station) => (
                      <tr key={station.id}>
                        <td className="mono admin-strong-cell">
                          {station.schoolCode}
                        </td>
                        <td>
                          <div className="admin-station-label">
                            <Monitor size={14} aria-hidden="true" />
                            <span>{station.stationLabel}</span>
                          </div>
                        </td>
                        <td>{formatShortDate(station.lastSeenAt)}</td>
                        <td>
                          <span
                            className={
                              station.isRevoked
                                ? 'admin-badge-rose'
                                : 'admin-badge-emerald'
                            }
                          >
                            {station.isRevoked ? 'Revoked' : 'Active'}
                          </span>
                        </td>
                        <td>
                          {station.isRevoked ? (
                            <span className="admin-cell-secondary">
                              Revoked {formatShortDate(station.revokedAt)}
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="admin-btn-danger"
                              disabled={
                                busyKey === `revoke-station:${station.id}`
                              }
                              onClick={() =>
                                void handleRevokeWorkstation(station)
                              }
                            >
                              Revoke Lab PC
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
