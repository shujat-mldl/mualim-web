import { createHash, randomBytes } from 'node:crypto';
import {
  DIRECT_POOL_SCHOOL_CODE,
  DIRECT_POOL_SCHOOL_ID,
  INDEPENDENT_MONTHLY_PRICE_PKR,
  INDEPENDENT_TRIAL_DAYS,
  MUALIM_HQ_SCHOOL_CODE,
  MUALIM_HQ_SCHOOL_ID,
  UNBOUND_RESET_DEVICE_SHA256,
  type AdminIndependentLearnerRow,
  type AdminLabWorkstationRow,
  type AdminMualimStaffRow,
  type AdminPortalDashboardData,
  type AdminSchoolSummaryRow,
  type AdminSchoolTeacherRow,
  type AdminStudentPersonalDeviceRow,
  type IndependentLearnerEffectiveTier,
  type IndependentSubscriptionStatus,
  type TenantKind,
} from '../../types/commercial.ts';
import type { AuthenticatedSessionContext } from './auth.ts';

const CROCKFORD_PIN_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const DAY_MS = 24 * 60 * 60 * 1000;
const DEV_PREVIEW_ADMIN_GLOBAL_KEY = '__mualim_dev_admin_store_v1__';

export interface GeneratedLabSetupPin {
  plaintextPin: string;
  pinSha256: string;
  pinHint: string;
}

export function hashLabSetupPinSha256(plaintextPin: string): string {
  return createHash('sha256')
    .update(plaintextPin.trim().toUpperCase())
    .digest('hex');
}

/**
 * Generates an unambiguous 8-character Crockford Lab Setup PIN (`LAB-XXXX-XXXX`),
 * its 64-char SHA-256 hex digest for PostgreSQL storage, and its masked hint
 * (`LAB-XXXX-••••`). Plaintext PINs are never persisted to PostgreSQL.
 */
export function generateSchoolLabSetupPin(): GeneratedLabSetupPin {
  const bytes = randomBytes(8);
  let raw = '';
  for (let i = 0; i < 8; i += 1) {
    const idx = (bytes[i] ?? 0) % CROCKFORD_PIN_ALPHABET.length;
    raw += CROCKFORD_PIN_ALPHABET[idx] ?? '2';
  }
  const group1 = raw.slice(0, 4);
  const group2 = raw.slice(4, 8);
  const plaintextPin = `LAB-${group1}-${group2}`;
  return {
    plaintextPin,
    pinSha256: hashLabSetupPinSha256(plaintextPin),
    pinHint: `LAB-${group1}-••••`,
  };
}

export function computeIndependentLearnerEffectiveState(input: {
  trialStartedAt: string;
  trialEndsAt: string;
  subscriptionStatus: string;
  currentPeriodEnd: string | null;
  nowMs?: number;
}): {
  trialDaysRemaining: number;
  effectiveTier: IndependentLearnerEffectiveTier;
} {
  const nowMs = input.nowMs ?? Date.now();
  const trialEndsMs = Date.parse(input.trialEndsAt);
  const hasActiveTrial = Number.isFinite(trialEndsMs) && trialEndsMs > nowMs;
  const trialDaysRemaining = hasActiveTrial
    ? Math.max(1, Math.ceil((trialEndsMs - nowMs) / DAY_MS))
    : 0;

  const periodEndMs = input.currentPeriodEnd
    ? Date.parse(input.currentPeriodEnd)
    : Number.NaN;
  const hasActiveSubscription =
    input.subscriptionStatus === 'active' &&
    Number.isFinite(periodEndMs) &&
    periodEndMs > nowMs;

  if (hasActiveSubscription) {
    return {
      trialDaysRemaining,
      effectiveTier: 'monthly_subscribed',
    };
  }

  if (hasActiveTrial) {
    return {
      trialDaysRemaining,
      effectiveTier: 'trial_active',
    };
  }

  return {
    trialDaysRemaining: 0,
    effectiveTier: 'post_trial_unit1_only',
  };
}

export interface DevPreviewSchoolRecord {
  id: string;
  code: string;
  name: string;
  city: string;
  sharedLabTimeoutSec: number;
  tenantKind: TenantKind;
  isActive: boolean;
  labSetupPinSha256: string | null;
  labSetupPinHint: string | null;
  createdAt: string;
}

export interface DevPreviewTeacherRecord {
  userId: string;
  fullName: string;
  email: string;
  role: 'teacher' | 'coordinator';
  schoolId: string;
  createdAt: string;
}

export interface DevPreviewMualimStaffRecord {
  userId: string;
  fullName: string;
  email: string;
  role: 'mualim_staff' | 'super_admin';
  createdAt: string;
}

export interface DevPreviewIndependentRecord {
  userId: string;
  fullName: string;
  email: string;
  trialStartedAt: string;
  trialEndsAt: string;
  subscriptionStatus: IndependentSubscriptionStatus;
  monthlyPricePkr: number;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  activatedBy: string | null;
  billingNotes: string;
  createdAt: string;
}

export interface DevPreviewPersonalDeviceRecord {
  userId: string;
  studentName: string;
  studentEmail: string;
  cohortLabel: string;
  schoolId: string;
  deviceTokenSha256: string;
  deviceLabel: string;
  boundAt: string;
  lastSeenAt: string;
  resetCount: number;
  lastResetAt: string | null;
  lastResetBy: string | null;
}

export interface DevPreviewLabWorkstationRecord {
  id: string;
  schoolId: string;
  stationLabel: string;
  tokenSha256: string;
  revokedAt: string | null;
  lastSeenAt: string;
  createdAt: string;
}

export interface DevPreviewAdminStore {
  schools: DevPreviewSchoolRecord[];
  teachers: DevPreviewTeacherRecord[];
  mualimStaff: DevPreviewMualimStaffRecord[];
  independentLearners: DevPreviewIndependentRecord[];
  personalDevices: DevPreviewPersonalDeviceRecord[];
  labWorkstations: DevPreviewLabWorkstationRecord[];
  extraStudentCountsBySchoolId: Record<string, number>;
}

function createSeededDevPreviewAdminStore(
  nowMs = Date.now()
): DevPreviewAdminStore {
  const isoOffset = (daysDelta: number) =>
    new Date(nowMs + daysDelta * DAY_MS).toISOString();

  const lhrSchoolId = '00000000-0000-4000-8000-000000000094';

  return {
    schools: [
      {
        id: lhrSchoolId,
        code: 'LHR-094',
        name: 'Model Secondary School, Lahore',
        city: 'Lahore',
        sharedLabTimeoutSec: 600,
        tenantKind: 'school',
        isActive: true,
        labSetupPinSha256: hashLabSetupPinSha256('LAB-7K4M-9P2Q'),
        labSetupPinHint: 'LAB-7K4M-••••',
        createdAt: isoOffset(-45),
      },
    ],
    teachers: [
      {
        userId: 'dev-teacher-1',
        fullName: 'Ms. Farah Jabeen',
        email: 'farah.jabeen@mualim.edu.pk',
        role: 'teacher',
        schoolId: lhrSchoolId,
        createdAt: isoOffset(-40),
      },
    ],
    mualimStaff: [
      {
        userId: 'dev-preview-super-admin',
        fullName: 'Mualim Super Admin',
        email: 'founder@mualim.app',
        role: 'super_admin',
        createdAt: isoOffset(-60),
      },
      {
        userId: 'dev-mualim-staff-1',
        fullName: 'Usman Siddiqui',
        email: 'usman@mualim.app',
        role: 'mualim_staff',
        createdAt: isoOffset(-20),
      },
    ],
    independentLearners: [
      {
        userId: 'dev-ind-trial',
        fullName: 'Hina Malik',
        email: 'hina.malik@email.com',
        trialStartedAt: isoOffset(-3),
        trialEndsAt: isoOffset(12),
        subscriptionStatus: 'trialing',
        monthlyPricePkr: INDEPENDENT_MONTHLY_PRICE_PKR,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        activatedBy: null,
        billingNotes: '',
        createdAt: isoOffset(-3),
      },
      {
        userId: 'dev-ind-post-trial',
        fullName: 'Kamran Raza',
        email: 'kamran.raza@email.com',
        trialStartedAt: isoOffset(-22),
        trialEndsAt: isoOffset(-7),
        subscriptionStatus: 'trialing',
        monthlyPricePkr: INDEPENDENT_MONTHLY_PRICE_PKR,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        activatedBy: null,
        billingNotes: '',
        createdAt: isoOffset(-22),
      },
      {
        userId: 'dev-ind-subscribed',
        fullName: 'Sana Tariq',
        email: 'sana.tariq@email.com',
        trialStartedAt: isoOffset(-40),
        trialEndsAt: isoOffset(-25),
        subscriptionStatus: 'active',
        monthlyPricePkr: INDEPENDENT_MONTHLY_PRICE_PKR,
        currentPeriodStart: isoOffset(-10),
        currentPeriodEnd: isoOffset(20),
        activatedBy: 'dev-preview-super-admin',
        billingNotes: 'PKR 5,000 bank transfer verified',
        createdAt: isoOffset(-40),
      },
    ],
    personalDevices: [
      {
        userId: 'dev-stu-1',
        studentName: 'Amina Tariq',
        studentEmail: '2026-042.lhr-094@students.mualim.local',
        cohortLabel: 'Cohort A',
        schoolId: lhrSchoolId,
        deviceTokenSha256: 'a'.repeat(64),
        deviceLabel: 'Chrome on Windows Laptop',
        boundAt: isoOffset(-14),
        lastSeenAt: isoOffset(-1),
        resetCount: 0,
        lastResetAt: null,
        lastResetBy: null,
      },
      {
        userId: 'dev-stu-2',
        studentName: 'Bilal Ahmed',
        studentEmail: '2026-045.lhr-094@students.mualim.local',
        cohortLabel: 'Cohort B',
        schoolId: lhrSchoolId,
        deviceTokenSha256: 'b'.repeat(64),
        deviceLabel: 'Chrome on Android Phone',
        boundAt: isoOffset(-10),
        lastSeenAt: isoOffset(-2),
        resetCount: 1,
        lastResetAt: isoOffset(-5),
        lastResetBy: 'dev-preview-super-admin',
      },
    ],
    labWorkstations: [
      {
        id: 'dev-lab-pc-1',
        schoolId: lhrSchoolId,
        stationLabel: 'Lab-PC-01',
        tokenSha256: 'c'.repeat(64),
        revokedAt: null,
        lastSeenAt: isoOffset(-1),
        createdAt: isoOffset(-30),
      },
    ],
    extraStudentCountsBySchoolId: {
      [lhrSchoolId]: 16,
    },
  };
}

export function getDevPreviewAdminStore(): DevPreviewAdminStore {
  const g = globalThis as unknown as Record<
    string,
    DevPreviewAdminStore | undefined
  >;
  if (!g[DEV_PREVIEW_ADMIN_GLOBAL_KEY]) {
    g[DEV_PREVIEW_ADMIN_GLOBAL_KEY] = createSeededDevPreviewAdminStore();
  }
  return g[DEV_PREVIEW_ADMIN_GLOBAL_KEY]!;
}

export function resetDevPreviewAdminStore(nowMs?: number): DevPreviewAdminStore {
  const g = globalThis as unknown as Record<
    string,
    DevPreviewAdminStore | undefined
  >;
  g[DEV_PREVIEW_ADMIN_GLOBAL_KEY] = createSeededDevPreviewAdminStore(nowMs);
  return g[DEV_PREVIEW_ADMIN_GLOBAL_KEY]!;
}

function isSupabaseServerConfiguredEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function buildDashboardDataFromDevStore(
  store: DevPreviewAdminStore,
  nowMs = Date.now()
): AdminPortalDashboardData {
  const schoolById = new Map<string, DevPreviewSchoolRecord>();
  for (const school of store.schools) {
    schoolById.set(school.id, school);
  }

  const schools: AdminSchoolSummaryRow[] = store.schools
    .filter((s) => s.tenantKind === 'school')
    .map((s) => {
      const teacherCount = store.teachers.filter(
        (t) => t.schoolId === s.id
      ).length;
      const devicesForSchool = store.personalDevices.filter(
        (d) => d.schoolId === s.id
      );
      const boundPersonalDeviceCount = devicesForSchool.filter(
        (d) => d.deviceTokenSha256 !== UNBOUND_RESET_DEVICE_SHA256
      ).length;
      const activeLabWorkstationCount = store.labWorkstations.filter(
        (w) => w.schoolId === s.id && w.revokedAt === null
      ).length;
      const studentCount =
        devicesForSchool.length +
        (store.extraStudentCountsBySchoolId[s.id] ?? 0);

      return {
        id: s.id,
        code: s.code,
        name: s.name,
        city: s.city,
        sharedLabTimeoutSec: s.sharedLabTimeoutSec,
        isActive: s.isActive,
        labSetupPinHint: s.labSetupPinHint,
        studentCount,
        teacherCount,
        activeLabWorkstationCount,
        boundPersonalDeviceCount,
        createdAt: s.createdAt,
      };
    });

  const teachers: AdminSchoolTeacherRow[] = store.teachers.map((t) => {
    const school = schoolById.get(t.schoolId);
    return {
      userId: t.userId,
      fullName: t.fullName,
      email: t.email,
      role: t.role,
      schoolId: t.schoolId,
      schoolCode: school?.code ?? 'SCHOOL',
      schoolName: school?.name ?? 'Partner School',
      authConfirmed: true,
      createdAt: t.createdAt,
    };
  });

  const mualimStaff: AdminMualimStaffRow[] = [...store.mualimStaff]
    .map((m) => ({ ...m, authConfirmed: true }))
    .sort((a, b) => {
      if (a.role !== b.role) {
        return a.role === 'super_admin' ? -1 : 1;
      }
      return a.fullName.localeCompare(b.fullName);
    });

  const independentLearners: AdminIndependentLearnerRow[] =
    store.independentLearners.map((learner) => {
      const computed = computeIndependentLearnerEffectiveState({
        trialStartedAt: learner.trialStartedAt,
        trialEndsAt: learner.trialEndsAt,
        subscriptionStatus: learner.subscriptionStatus,
        currentPeriodEnd: learner.currentPeriodEnd,
        nowMs,
      });

      return {
        userId: learner.userId,
        fullName: learner.fullName,
        email: learner.email,
        trialStartedAt: learner.trialStartedAt,
        trialEndsAt: learner.trialEndsAt,
        trialDaysRemaining: computed.trialDaysRemaining,
        effectiveTier: computed.effectiveTier,
        subscriptionStatus: learner.subscriptionStatus,
        monthlyPricePkr: learner.monthlyPricePkr,
        currentPeriodEnd: learner.currentPeriodEnd,
        billingNotes: learner.billingNotes,
        createdAt: learner.createdAt,
      };
    });

  const personalDevices: AdminStudentPersonalDeviceRow[] =
    store.personalDevices.map((d) => {
      const school = schoolById.get(d.schoolId);
      return {
        userId: d.userId,
        studentName: d.studentName,
        studentEmail: d.studentEmail,
        cohortLabel: d.cohortLabel,
        schoolId: d.schoolId,
        schoolCode: school?.code ?? 'SCHOOL',
        schoolName: school?.name ?? 'Partner School',
        isCurrentlyBound: d.deviceTokenSha256 !== UNBOUND_RESET_DEVICE_SHA256,
        deviceLabel: d.deviceLabel,
        boundAt: d.boundAt,
        lastSeenAt: d.lastSeenAt,
        resetCount: d.resetCount,
        lastResetAt: d.lastResetAt,
      };
    });

  const labWorkstations: AdminLabWorkstationRow[] = store.labWorkstations.map(
    (w) => {
      const school = schoolById.get(w.schoolId);
      return {
        id: w.id,
        schoolId: w.schoolId,
        schoolCode: school?.code ?? 'SCHOOL',
        schoolName: school?.name ?? 'Partner School',
        stationLabel: w.stationLabel,
        isRevoked: w.revokedAt !== null,
        revokedAt: w.revokedAt,
        lastSeenAt: w.lastSeenAt,
        createdAt: w.createdAt,
      };
    }
  );

  return {
    kpis: {
      activeSchoolCount: schools.filter((s) => s.isActive).length,
      totalSchoolStudents: schools.reduce((sum, s) => sum + s.studentCount, 0),
      totalTeachers: teachers.length,
      mualimStaffCount: mualimStaff.filter((s) => s.role === 'mualim_staff')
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
    },
    schools,
    teachers,
    mualimStaff,
    independentLearners,
    personalDevices,
    labWorkstations,
    isDevPreview: true,
  };
}

function inferSchoolTenantKind(
  rawTenantKind: string | null | undefined,
  code: string
): TenantKind {
  if (
    rawTenantKind === 'school' ||
    rawTenantKind === 'independent_pool' ||
    rawTenantKind === 'mualim_hq'
  ) {
    return rawTenantKind;
  }
  const upper = code.trim().toUpperCase();
  if (upper === DIRECT_POOL_SCHOOL_CODE) return 'independent_pool';
  if (upper === MUALIM_HQ_SCHOOL_CODE) return 'mualim_hq';
  return 'school';
}

function normalizeSubscriptionStatus(
  raw: string | null | undefined
): IndependentSubscriptionStatus {
  if (
    raw === 'trialing' ||
    raw === 'active' ||
    raw === 'expired' ||
    raw === 'cancelled'
  ) {
    return raw;
  }
  return 'trialing';
}

function isMissingColumnOrTableError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const code = String(error.code ?? '');
  const msg = String(error.message ?? '').toLowerCase();
  return (
    code === '42703' ||
    code === '42P01' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

export interface SupabaseAdminAuthUser {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  created_at?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
}

/**
 * Paginates `supabaseAdmin.auth.admin.listUsers` across up to `maxPages` pages
 * so directories and staff/teacher lookups never miss users past page 1.
 * Deduplicates by user ID and never throws if the admin Auth API errors.
 */
export async function listAllSupabaseAuthUsers(
  supabaseAdmin: {
    auth: {
      admin: {
        listUsers: (params: {
          page: number;
          perPage: number;
        }) => Promise<{
          data?: { users?: SupabaseAdminAuthUser[] } | null;
          error?: unknown;
        }>;
      };
    };
  },
  maxPages = 10,
  perPage = 1000
): Promise<SupabaseAdminAuthUser[]> {
  const seen = new Map<string, SupabaseAdminAuthUser>();
  const boundedMaxPages = Math.max(1, maxPages);
  const boundedPerPage = Math.max(1, Math.min(1000, perPage));

  for (let page = 1; page <= boundedMaxPages; page += 1) {
    try {
      const res = await supabaseAdmin.auth.admin.listUsers({
        page,
        perPage: boundedPerPage,
      });
      if (res.error) {
        break;
      }
      const batch = res.data?.users ?? [];
      for (const user of batch) {
        if (user && typeof user.id === 'string' && user.id.length > 0) {
          seen.set(user.id, user);
        }
      }
      if (batch.length < boundedPerPage) {
        break;
      }
    } catch {
      break;
    }
  }

  return [...seen.values()];
}

/**
 * Loads the complete 4-tab Super-Admin Portal dataset.
 * Strictly verifies `adminSession.role === 'super_admin'`.
 */
export async function loadAdminPortalDashboardData(
  adminSession: AuthenticatedSessionContext
): Promise<AdminPortalDashboardData> {
  if (adminSession.role !== 'super_admin') {
    throw new Error(
      'Super Admin authorization is required to load administration data.'
    );
  }

  if (
    adminSession.isDevPreview ||
    (!isSupabaseServerConfiguredEnv() && process.env.NODE_ENV !== 'production') ||
    (!process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.NODE_ENV !== 'production')
  ) {
    return buildDashboardDataFromDevStore(getDevPreviewAdminStore());
  }

  const { createSupabaseServiceRoleClient } = await import('../supabase/server');
  const supabaseAdmin = createSupabaseServiceRoleClient();
  const nowMs = Date.now();

  // 1. Load schools (with graceful pre-0018 fallback)
  let rawSchools: Array<{
    id: string;
    code: string;
    name: string;
    city: string;
    shared_lab_timeout_sec: number;
    tenant_kind?: string;
    is_active?: boolean;
    lab_setup_pin_hint?: string | null;
    created_at: string;
  }> = [];

  const fullSchoolsQuery = await supabaseAdmin
    .from('schools')
    .select(
      'id, code, name, city, shared_lab_timeout_sec, tenant_kind, is_active, lab_setup_pin_hint, created_at'
    )
    .order('created_at', { ascending: false });

  if (
    fullSchoolsQuery.error &&
    isMissingColumnOrTableError(fullSchoolsQuery.error)
  ) {
    const legacySchoolsQuery = await supabaseAdmin
      .from('schools')
      .select('id, code, name, city, shared_lab_timeout_sec, created_at')
      .order('created_at', { ascending: false });
    rawSchools = legacySchoolsQuery.data ?? [];
  } else {
    rawSchools = fullSchoolsQuery.data ?? [];
  }

  // 2. Load profiles, subscriptions, devices, lab workstations, and all Auth users in parallel
  const [
    profilesRes,
    subsRes,
    devicesRes,
    workstationsRes,
    authUsers,
  ] = await Promise.all([
    supabaseAdmin
      .from('profiles')
      .select('id, school_id, role, full_name, cohort_label, updated_at'),
    supabaseAdmin
      .from('independent_learner_subscriptions')
      .select(
        'user_id, trial_started_at, trial_ends_at, subscription_status, monthly_price_pkr, current_period_start, current_period_end, billing_notes, created_at'
      ),
    supabaseAdmin
      .from('student_personal_devices')
      .select(
        'user_id, school_id, device_token_sha256, device_label, bound_at, last_seen_at, reset_count, last_reset_at'
      ),
    supabaseAdmin
      .from('school_lab_workstations')
      .select(
        'id, school_id, station_label, revoked_at, last_seen_at, created_at'
      ),
    listAllSupabaseAuthUsers(supabaseAdmin),
  ]);

  const authUserById = new Map<string, SupabaseAdminAuthUser>();
  const emailByUserId = new Map<string, string>();
  const createdAtByUserId = new Map<string, string>();
  for (const authUser of authUsers) {
    if (authUser.id) {
      authUserById.set(authUser.id, authUser);
      emailByUserId.set(authUser.id, authUser.email ?? '');
      if (authUser.created_at) {
        createdAtByUserId.set(authUser.id, authUser.created_at);
      }
    }
  }

  const schoolMetaById = new Map<
    string,
    {
      id: string;
      code: string;
      name: string;
      city: string;
      sharedLabTimeoutSec: number;
      tenantKind: TenantKind;
      isActive: boolean;
      labSetupPinHint: string | null;
      createdAt: string;
    }
  >();

  let independentPoolSchoolId: string = DIRECT_POOL_SCHOOL_ID;
  let mualimHqSchoolId: string = MUALIM_HQ_SCHOOL_ID;

  for (const row of rawSchools) {
    const tenantKind = inferSchoolTenantKind(row.tenant_kind, row.code);
    if (tenantKind === 'independent_pool') {
      independentPoolSchoolId = row.id;
    } else if (tenantKind === 'mualim_hq') {
      mualimHqSchoolId = row.id;
    }
    schoolMetaById.set(row.id, {
      id: row.id,
      code: row.code,
      name: row.name,
      city: row.city ?? '',
      sharedLabTimeoutSec: row.shared_lab_timeout_sec,
      tenantKind,
      isActive: row.is_active !== false,
      labSetupPinHint: row.lab_setup_pin_hint ?? null,
      createdAt: row.created_at,
    });
  }

  const profiles = profilesRes.error ? [] : (profilesRes.data ?? []);
  const profileById = new Map(profiles.map((p) => [p.id, p]));

  const subscriptions =
    subsRes.error && isMissingColumnOrTableError(subsRes.error)
      ? []
      : (subsRes.data ?? []);
  const subByUserId = new Map(subscriptions.map((s) => [s.user_id, s]));

  const deviceRows =
    devicesRes.error && isMissingColumnOrTableError(devicesRes.error)
      ? []
      : (devicesRes.data ?? []);
  const workstationRows =
    workstationsRes.error && isMissingColumnOrTableError(workstationsRes.error)
      ? []
      : (workstationsRes.data ?? []);

  // Build counts per institutional school
  const studentCountBySchool = new Map<string, number>();
  const teacherCountBySchool = new Map<string, number>();
  const boundDeviceCountBySchool = new Map<string, number>();
  const activeLabCountBySchool = new Map<string, number>();

  const teachers: AdminSchoolTeacherRow[] = [];
  const mualimStaff: AdminMualimStaffRow[] = [];
  const seenMualimStaffIds = new Set<string>();
  const independentLearners: AdminIndependentLearnerRow[] = [];

  for (const profile of profiles) {
    const school = schoolMetaById.get(profile.school_id);
    const role = (profile.role ?? 'student').trim().toLowerCase();
    const email = emailByUserId.get(profile.id) ?? '';
    const authUser = authUserById.get(profile.id);
    const authConfirmed = Boolean(email && authUser?.email_confirmed_at);
    const createdAt = createdAtByUserId.get(profile.id) ?? profile.updated_at;

    if (role === 'super_admin' || role === 'mualim_staff') {
      seenMualimStaffIds.add(profile.id);
      mualimStaff.push({
        userId: profile.id,
        fullName: profile.full_name,
        email,
        role: role === 'super_admin' ? 'super_admin' : 'mualim_staff',
        authConfirmed,
        createdAt,
      });
      continue;
    }

    if (
      profile.school_id === independentPoolSchoolId ||
      school?.tenantKind === 'independent_pool'
    ) {
      const existingSub = subByUserId.get(profile.id);
      const startMs = Number.isFinite(Date.parse(createdAt))
        ? Date.parse(createdAt)
        : nowMs;
      const trialStartedAt =
        existingSub?.trial_started_at ?? new Date(startMs).toISOString();
      const trialEndsAt =
        existingSub?.trial_ends_at ??
        new Date(startMs + INDEPENDENT_TRIAL_DAYS * DAY_MS).toISOString();
      const subscriptionStatus = normalizeSubscriptionStatus(
        existingSub?.subscription_status
      );
      const currentPeriodEnd = existingSub?.current_period_end ?? null;
      const computed = computeIndependentLearnerEffectiveState({
        trialStartedAt,
        trialEndsAt,
        subscriptionStatus,
        currentPeriodEnd,
        nowMs,
      });

      independentLearners.push({
        userId: profile.id,
        fullName: profile.full_name,
        email,
        trialStartedAt,
        trialEndsAt,
        trialDaysRemaining: computed.trialDaysRemaining,
        effectiveTier: computed.effectiveTier,
        subscriptionStatus,
        monthlyPricePkr:
          existingSub?.monthly_price_pkr ?? INDEPENDENT_MONTHLY_PRICE_PKR,
        currentPeriodEnd,
        billingNotes: existingSub?.billing_notes ?? '',
        createdAt,
      });
      continue;
    }

    if (
      profile.school_id === mualimHqSchoolId ||
      school?.tenantKind === 'mualim_hq'
    ) {
      continue;
    }

    if (role === 'teacher' || role === 'coordinator') {
      teacherCountBySchool.set(
        profile.school_id,
        (teacherCountBySchool.get(profile.school_id) ?? 0) + 1
      );
      teachers.push({
        userId: profile.id,
        fullName: profile.full_name,
        email,
        role: role === 'coordinator' ? 'coordinator' : 'teacher',
        schoolId: profile.school_id,
        schoolCode: school?.code ?? 'SCHOOL',
        schoolName: school?.name ?? 'Partner School',
        authConfirmed,
        createdAt,
      });
    } else {
      studentCountBySchool.set(
        profile.school_id,
        (studentCountBySchool.get(profile.school_id) ?? 0) + 1
      );
    }
  }

  // Self-heal orphaned MUALIM-HQ staff Auth users whose profile upsert was interrupted
  // or defaulted to 'student' by handle_new_user(). Never downgrades a super_admin.
  for (const authUser of authUsers) {
    if (!authUser.id || seenMualimStaffIds.has(authUser.id)) {
      continue;
    }
    const existingProfile = profileById.get(authUser.id);
    if (
      existingProfile &&
      (existingProfile.role ?? '').trim().toLowerCase() === 'super_admin'
    ) {
      continue;
    }

    const appRole =
      typeof authUser.app_metadata?.mualim_role === 'string'
        ? authUser.app_metadata.mualim_role.trim().toLowerCase()
        : '';
    const legacyMetaStaff =
      typeof authUser.user_metadata?.role === 'string' &&
      authUser.user_metadata.role.trim().toLowerCase() === 'mualim_staff' &&
      typeof authUser.user_metadata?.school_code === 'string' &&
      authUser.user_metadata.school_code.trim().toUpperCase() ===
        MUALIM_HQ_SCHOOL_CODE;

    if (appRole !== 'mualim_staff' && !legacyMetaStaff) {
      continue;
    }

    const resolvedFullName =
      existingProfile?.full_name?.trim() ||
      (typeof authUser.user_metadata?.full_name === 'string'
        ? authUser.user_metadata.full_name.trim()
        : '') ||
      'Mualim Staff';

    try {
      await supabaseAdmin.from('profiles').upsert(
        {
          id: authUser.id,
          school_id: mualimHqSchoolId,
          role: 'mualim_staff',
          full_name: resolvedFullName,
          cohort_label: 'Mualim Staff',
          urdu_support: false,
        },
        { onConflict: 'id' }
      );
    } catch {
      // Non-fatal self-heal error; still surface the staff member in the directory.
    }

    const email = authUser.email ?? '';
    seenMualimStaffIds.add(authUser.id);
    mualimStaff.push({
      userId: authUser.id,
      fullName: resolvedFullName,
      email,
      role: 'mualim_staff',
      authConfirmed: Boolean(email && authUser.email_confirmed_at),
      createdAt:
        authUser.created_at ??
        existingProfile?.updated_at ??
        new Date(nowMs).toISOString(),
    });
  }

  const personalDevices: AdminStudentPersonalDeviceRow[] = deviceRows.map(
    (d) => {
      const profile = profileById.get(d.user_id);
      const school = schoolMetaById.get(d.school_id);
      const isCurrentlyBound =
        d.device_token_sha256 !== UNBOUND_RESET_DEVICE_SHA256;
      if (isCurrentlyBound) {
        boundDeviceCountBySchool.set(
          d.school_id,
          (boundDeviceCountBySchool.get(d.school_id) ?? 0) + 1
        );
      }

      return {
        userId: d.user_id,
        studentName: profile?.full_name ?? 'Student',
        studentEmail: emailByUserId.get(d.user_id) ?? '',
        cohortLabel: profile?.cohort_label ?? 'Cohort A',
        schoolId: d.school_id,
        schoolCode: school?.code ?? 'SCHOOL',
        schoolName: school?.name ?? 'Partner School',
        isCurrentlyBound,
        deviceLabel: d.device_label,
        boundAt: d.bound_at,
        lastSeenAt: d.last_seen_at,
        resetCount: d.reset_count,
        lastResetAt: d.last_reset_at,
      };
    }
  );

  const labWorkstations: AdminLabWorkstationRow[] = workstationRows.map((w) => {
    const school = schoolMetaById.get(w.school_id);
    const isRevoked = w.revoked_at !== null;
    if (!isRevoked) {
      activeLabCountBySchool.set(
        w.school_id,
        (activeLabCountBySchool.get(w.school_id) ?? 0) + 1
      );
    }
    return {
      id: w.id,
      schoolId: w.school_id,
      schoolCode: school?.code ?? 'SCHOOL',
      schoolName: school?.name ?? 'Partner School',
      stationLabel: w.station_label,
      isRevoked,
      revokedAt: w.revoked_at,
      lastSeenAt: w.last_seen_at,
      createdAt: w.created_at,
    };
  });

  const schools: AdminSchoolSummaryRow[] = [...schoolMetaById.values()]
    .filter((s) => s.tenantKind === 'school')
    .map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      city: s.city,
      sharedLabTimeoutSec: s.sharedLabTimeoutSec,
      isActive: s.isActive,
      labSetupPinHint: s.labSetupPinHint,
      studentCount: studentCountBySchool.get(s.id) ?? 0,
      teacherCount: teacherCountBySchool.get(s.id) ?? 0,
      activeLabWorkstationCount: activeLabCountBySchool.get(s.id) ?? 0,
      boundPersonalDeviceCount: boundDeviceCountBySchool.get(s.id) ?? 0,
      createdAt: s.createdAt,
    }));

  teachers.sort((a, b) => {
    const codeCmp = a.schoolCode.localeCompare(b.schoolCode);
    return codeCmp !== 0 ? codeCmp : a.fullName.localeCompare(b.fullName);
  });

  mualimStaff.sort((a, b) => {
    if (a.role !== b.role) {
      return a.role === 'super_admin' ? -1 : 1;
    }
    return a.fullName.localeCompare(b.fullName);
  });

  independentLearners.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  personalDevices.sort((a, b) => {
    if (a.isCurrentlyBound !== b.isCurrentlyBound) {
      return a.isCurrentlyBound ? -1 : 1;
    }
    return a.studentName.localeCompare(b.studentName);
  });

  labWorkstations.sort((a, b) => {
    if (a.isRevoked !== b.isRevoked) {
      return a.isRevoked ? 1 : -1;
    }
    return a.stationLabel.localeCompare(b.stationLabel);
  });

  return {
    kpis: {
      activeSchoolCount: schools.filter((s) => s.isActive).length,
      totalSchoolStudents: schools.reduce((sum, s) => sum + s.studentCount, 0),
      totalTeachers: teachers.length,
      mualimStaffCount: mualimStaff.filter((s) => s.role === 'mualim_staff')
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
    },
    schools,
    teachers,
    mualimStaff,
    independentLearners,
    personalDevices,
    labWorkstations,
    isDevPreview: false,
  };
}
