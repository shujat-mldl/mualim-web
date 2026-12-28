import {
  ALL_CURRICULUM_PILLARS,
  COMMERCIAL_VOUCHER_BUNDLES,
  DIRECT_POOL_SCHOOL_CODE,
  DIRECT_POOL_SCHOOL_ID,
  DIRECT_POOL_SCHOOL_NAME,
  INDEPENDENT_MONTHLY_PRICE_PKR,
  INDEPENDENT_TRIAL_DAYS,
  MUALIM_HQ_SCHOOL_CODE,
  buildIssuedVouchersCsv,
  getAllowedVoucherBundlesForPillars,
  sanitizeCommercialCsvCell,
  type CommercialPlanTier,
  type CurriculumPillarId,
  type EffectiveEntitlementPassport,
  type EntitlementSourceType,
  type IndependentSubscriptionSnapshot,
  type IndependentSubscriptionStatus,
  type InstitutionalCommercialSummary,
  type InstitutionalCommercialViewerRole,
  type InstitutionalVoucherLedgerItem,
  type IssuedOneTimeVoucherRow,
  type LicenseStatus,
  type SchoolLicenseSnapshot,
  type StudentEntitlementGrant,
  type SystemUserRole,
  type TenantKind,
  type VoucherBundleId,
  type VoucherStatus,
} from '../../types/commercial.ts';
import {
  resolveEffectiveEntitlementPassport,
  sanitizeCurriculumPillars,
} from './entitlement-kernel.ts';
import {
  extractVoucherCodePrefix,
  generateSignedVoucherCode,
  hashVoucherCodeSha256,
  validateVoucherCodeChecksum,
  type VoucherValidationErrorCode,
} from './voucher-codec.ts';

export {
  buildIssuedVouchersCsv,
  getAllowedVoucherBundlesForPillars,
  sanitizeCommercialCsvCell,
};

/**
 * Server-only RLS-scoped entitlement & voucher queries.
 * Uses only the authenticated user-session server client (createSupabaseServerClient)
 * with graceful fallback when Migration 0016 has not yet been applied.
 */

export const DEV_PREVIEW_DEMO_VOUCHERS: Readonly<{
  olevel_board_pass: string;
  oet_clinical_pass: string;
  all_access_pass: string;
}> = {
  olevel_board_pass: generateSignedVoucherCode(
    new Uint8Array([17, 23, 4, 19, 8, 29, 11, 2, 25, 14, 6])
  ),
  oet_clinical_pass: generateSignedVoucherCode(
    new Uint8Array([21, 9, 15, 28, 3, 18, 27, 12, 5, 30, 10])
  ),
  all_access_pass: generateSignedVoucherCode(
    new Uint8Array([7, 31, 13, 22, 16, 1, 24, 20, 26, 0, 28])
  ),
};

export interface DevPreviewVoucherRecord {
  id: string;
  codeSha256: string;
  codePrefix: string;
  schoolCode: string | null;
  bundleId: VoucherBundleId;
  grantedPillars: readonly CurriculumPillarId[];
  durationDays: number;
  maxRedemptions: number;
  redemptionsCount: number;
  expiresAt: string | null;
  status: VoucherStatus;
  createdAt: string;
}

export interface DevPreviewCommercialStore {
  activePreviewUserId: string;
  activePreviewSchoolCode: string;
  activePreviewRole: InstitutionalCommercialViewerRole;
  schoolNamesByCode: Record<string, string>;
  licensesBySchoolCode: Record<string, SchoolLicenseSnapshot>;
  vouchersBySha256: Record<string, DevPreviewVoucherRecord>;
  entitlementsByUserId: Record<string, StudentEntitlementGrant[]>;
  independentSubscriptionsByUserId: Record<
    string,
    IndependentSubscriptionSnapshot
  >;
}

const DEV_PREVIEW_COMMERCIAL_GLOBAL_KEY = '__mualim_dev_commercial_store_v1__';

const ALLOWED_PLAN_TIERS = new Set<CommercialPlanTier>([
  'pilot_all_access',
  'school_olevel_core',
  'medical_college_oet',
  'university_career_ielts',
  'enterprise_all_pillars',
  'direct_b2c_pool',
]);

const ALLOWED_LICENSE_STATUSES = new Set<LicenseStatus>([
  'active',
  'grace_period',
  'expired',
  'suspended',
]);

const ALLOWED_BUNDLE_IDS = new Set<VoucherBundleId>([
  'olevel_board_pass',
  'ielts_band8_pass',
  'oet_clinical_pass',
  'career_exec_pass',
  'all_access_pass',
]);

const ALLOWED_SOURCE_TYPES = new Set<EntitlementSourceType>([
  'voucher',
  'scholarship',
  'institutional_addon',
]);

function createSeededDevPreviewCommercialStore(): DevPreviewCommercialStore {
  const seededAt = '2026-01-01T00:00:00.000Z';

  const demoEntries: Array<{
    id: string;
    code: string;
    bundleId: VoucherBundleId;
  }> = [
    {
      id: 'dev-voucher-olevel-board-pass',
      code: DEV_PREVIEW_DEMO_VOUCHERS.olevel_board_pass,
      bundleId: 'olevel_board_pass',
    },
    {
      id: 'dev-voucher-oet-clinical-pass',
      code: DEV_PREVIEW_DEMO_VOUCHERS.oet_clinical_pass,
      bundleId: 'oet_clinical_pass',
    },
    {
      id: 'dev-voucher-all-access-pass',
      code: DEV_PREVIEW_DEMO_VOUCHERS.all_access_pass,
      bundleId: 'all_access_pass',
    },
  ];

  const vouchersBySha256: Record<string, DevPreviewVoucherRecord> = {};
  for (const item of demoEntries) {
    const bundle = COMMERCIAL_VOUCHER_BUNDLES[item.bundleId];
    const sha256 = hashVoucherCodeSha256(item.code);
    vouchersBySha256[sha256] = {
      id: item.id,
      codeSha256: sha256,
      codePrefix: extractVoucherCodePrefix(item.code),
      schoolCode: null,
      bundleId: item.bundleId,
      grantedPillars: [...bundle.grantedPillars],
      durationDays: bundle.defaultDurationDays,
      maxRedemptions: 100,
      redemptionsCount: 0,
      expiresAt: null,
      status: 'active',
      createdAt: seededAt,
    };
  }

  const seededCampusCode = generateSignedVoucherCode(
    new Uint8Array([12, 4, 27, 9, 30, 15, 3, 21, 18, 6, 11])
  );
  const seededCampusSha = hashVoucherCodeSha256(seededCampusCode);
  vouchersBySha256[seededCampusSha] = {
    id: 'dev-voucher-lhr-094-cohort-olevel',
    codeSha256: seededCampusSha,
    codePrefix: extractVoucherCodePrefix(seededCampusCode),
    schoolCode: 'LHR-094',
    bundleId: 'olevel_board_pass',
    grantedPillars: ['olevel'],
    durationDays: 180,
    maxRedemptions: 30,
    redemptionsCount: 6,
    expiresAt: null,
    status: 'active',
    createdAt: seededAt,
  };

  return {
    activePreviewUserId: 'preview-student',
    activePreviewSchoolCode: 'LHR-094',
    activePreviewRole: 'coordinator',
    schoolNamesByCode: {
      'LHR-094': 'Model Secondary School, Lahore',
      [DIRECT_POOL_SCHOOL_CODE]: DIRECT_POOL_SCHOOL_NAME,
    },
    licensesBySchoolCode: {
      'LHR-094': {
        id: 'dev-license-lhr-094',
        schoolId: '00000000-0000-4000-8000-000000000094',
        schoolCode: 'LHR-094',
        planTier: 'pilot_all_access',
        status: 'active',
        allowedPillars: ['core_fluency', 'olevel', 'ielts', 'oet', 'career'],
        seatLimit: 250,
        seatsUsed: 18,
        startsAt: seededAt,
        expiresAt: null,
        billingNotes: 'Local preview pilot school — all 5 pillars unlocked.',
        updatedAt: seededAt,
      },
      [DIRECT_POOL_SCHOOL_CODE]: {
        id: 'dev-license-ind-direct',
        schoolId: DIRECT_POOL_SCHOOL_ID,
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
        planTier: 'direct_b2c_pool',
        status: 'active',
        allowedPillars: ['core_fluency'],
        seatLimit: 50000,
        seatsUsed: 1,
        startsAt: seededAt,
        expiresAt: null,
        billingNotes:
          'Local preview direct independent learner tenant — Core Fluency open; verticals via voucher.',
        updatedAt: seededAt,
      },
    },
    vouchersBySha256,
    entitlementsByUserId: {},
    independentSubscriptionsByUserId: {},
  };
}

export function getDevPreviewCommercialStore(): DevPreviewCommercialStore {
  const g = globalThis as unknown as Record<
    string,
    DevPreviewCommercialStore | undefined
  >;
  if (!g[DEV_PREVIEW_COMMERCIAL_GLOBAL_KEY]) {
    g[DEV_PREVIEW_COMMERCIAL_GLOBAL_KEY] =
      createSeededDevPreviewCommercialStore();
  }
  return g[DEV_PREVIEW_COMMERCIAL_GLOBAL_KEY]!;
}

export function resetDevPreviewCommercialStore(): DevPreviewCommercialStore {
  const g = globalThis as unknown as Record<
    string,
    DevPreviewCommercialStore | undefined
  >;
  g[DEV_PREVIEW_COMMERCIAL_GLOBAL_KEY] =
    createSeededDevPreviewCommercialStore();
  return g[DEV_PREVIEW_COMMERCIAL_GLOBAL_KEY]!;
}

export function isMissingCommercialTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  const code = String(e.code ?? '');
  const msg = String(e.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === '42883' ||
    code === 'PGRST202' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache') ||
    msg.includes('could not find the table') ||
    msg.includes('could not find the function')
  );
}

function isSupabaseServerConfiguredEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

function parseSchoolLicenseRow(
  raw: unknown,
  schoolCode: string
): SchoolLicenseSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const planTier =
    typeof row.plan_tier === 'string' &&
    ALLOWED_PLAN_TIERS.has(row.plan_tier as CommercialPlanTier)
      ? (row.plan_tier as CommercialPlanTier)
      : 'pilot_all_access';
  const status =
    typeof row.status === 'string' &&
    ALLOWED_LICENSE_STATUSES.has(row.status as LicenseStatus)
      ? (row.status as LicenseStatus)
      : 'active';

  return {
    id: String(row.id ?? ''),
    schoolId: String(row.school_id ?? ''),
    schoolCode,
    planTier,
    status,
    allowedPillars: sanitizeCurriculumPillars(
      Array.isArray(row.allowed_pillars)
        ? row.allowed_pillars.map((v) => String(v))
        : []
    ),
    seatLimit:
      typeof row.seat_limit === 'number' && Number.isFinite(row.seat_limit)
        ? row.seat_limit
        : 250,
    seatsUsed:
      typeof row.seats_used === 'number' && Number.isFinite(row.seats_used)
        ? row.seats_used
        : 0,
    startsAt:
      typeof row.starts_at === 'string'
        ? row.starts_at
        : new Date().toISOString(),
    expiresAt: typeof row.expires_at === 'string' ? row.expires_at : null,
    billingNotes:
      typeof row.billing_notes === 'string' ? row.billing_notes : '',
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

function parseEntitlementGrantRow(raw: unknown): StudentEntitlementGrant | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const bundleId =
    typeof row.bundle_id === 'string' &&
    ALLOWED_BUNDLE_IDS.has(row.bundle_id as VoucherBundleId)
      ? (row.bundle_id as VoucherBundleId)
      : null;
  const sourceType =
    typeof row.source_type === 'string' &&
    ALLOWED_SOURCE_TYPES.has(row.source_type as EntitlementSourceType)
      ? (row.source_type as EntitlementSourceType)
      : 'voucher';

  if (!bundleId || typeof row.expires_at !== 'string') {
    return null;
  }

  return {
    id: String(row.id ?? ''),
    userId: String(row.user_id ?? ''),
    voucherId: typeof row.voucher_id === 'string' ? row.voucher_id : null,
    sourceType,
    bundleId,
    grantedPillars: sanitizeCurriculumPillars(
      Array.isArray(row.granted_pillars)
        ? row.granted_pillars.map((v) => String(v))
        : []
    ),
    activatedAt:
      typeof row.activated_at === 'string'
        ? row.activated_at
        : new Date().toISOString(),
    expiresAt: row.expires_at,
  };
}

const VALID_SYSTEM_USER_ROLES = new Set<SystemUserRole>([
  'student',
  'teacher',
  'coordinator',
  'mualim_staff',
  'super_admin',
]);

const VALID_INDEPENDENT_SUB_STATUSES = new Set<IndependentSubscriptionStatus>([
  'trialing',
  'active',
  'expired',
  'cancelled',
]);

function isMissingColumnQueryError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: string; message?: string };
  const code = String(e.code ?? '');
  const msg = String(e.message ?? '').toLowerCase();
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    msg.includes('column') ||
    msg.includes('schema cache')
  );
}

function parseIndependentSubscriptionRow(
  raw: unknown,
  fallbackUserId: string
): IndependentSubscriptionSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const rawStatus =
    typeof row.subscription_status === 'string'
      ? (row.subscription_status as IndependentSubscriptionStatus)
      : 'trialing';
  const subscriptionStatus: IndependentSubscriptionStatus =
    VALID_INDEPENDENT_SUB_STATUSES.has(rawStatus) ? rawStatus : 'trialing';

  if (
    typeof row.trial_started_at !== 'string' ||
    typeof row.trial_ends_at !== 'string'
  ) {
    return null;
  }

  return {
    userId: typeof row.user_id === 'string' ? row.user_id : fallbackUserId,
    trialStartedAt: row.trial_started_at,
    trialEndsAt: row.trial_ends_at,
    subscriptionStatus,
    monthlyPricePkr:
      typeof row.monthly_price_pkr === 'number' &&
      Number.isFinite(row.monthly_price_pkr) &&
      row.monthly_price_pkr > 0
        ? row.monthly_price_pkr
        : INDEPENDENT_MONTHLY_PRICE_PKR,
    currentPeriodStart:
      typeof row.current_period_start === 'string'
        ? row.current_period_start
        : null,
    currentPeriodEnd:
      typeof row.current_period_end === 'string'
        ? row.current_period_end
        : null,
    activatedBy:
      typeof row.activated_by === 'string' ? row.activated_by : null,
    billingNotes:
      typeof row.billing_notes === 'string' ? row.billing_notes : '',
    createdAt: typeof row.created_at === 'string' ? row.created_at : undefined,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

export interface LoadEntitlementPassportOptions {
  schoolCodeOverride?: string;
  userIdOverride?: string;
  nowMs?: number;
  viewerRoleOverride?: SystemUserRole;
  tenantKindOverride?: TenantKind;
  independentSubscriptionOverride?: IndependentSubscriptionSnapshot | null;
}

/**
 * Loads the authenticated learner's effective 5-pillar entitlement passport
 * strictly via RLS-scoped Supabase queries (or the in-memory dev-preview store
 * when Supabase credentials are unconfigured in local development).
 */
export async function loadStudentEntitlementPassport(
  options?: LoadEntitlementPassportOptions
): Promise<EffectiveEntitlementPassport> {
  const nowMs = options?.nowMs ?? Date.now();

  if (!isSupabaseServerConfiguredEnv()) {
    const store = getDevPreviewCommercialStore();
    const schoolCode = (
      options?.schoolCodeOverride?.trim() || store.activePreviewSchoolCode
    ).toUpperCase();
    const userId = options?.userIdOverride?.trim() || store.activePreviewUserId;
    const license = store.licensesBySchoolCode[schoolCode] ?? null;
    const activeGrants = store.entitlementsByUserId[userId] ?? [];
    const storedSub = store.independentSubscriptionsByUserId[userId];

    const hasPhase3Overrides =
      options?.viewerRoleOverride !== undefined ||
      options?.tenantKindOverride !== undefined ||
      options?.independentSubscriptionOverride !== undefined ||
      storedSub !== undefined;

    if (!hasPhase3Overrides) {
      return resolveEffectiveEntitlementPassport({
        schoolCode,
        license,
        activeGrants,
        nowMs,
      });
    }

    return resolveEffectiveEntitlementPassport({
      schoolCode,
      license,
      activeGrants,
      nowMs,
      viewerRole: options?.viewerRoleOverride,
      tenantKind: options?.tenantKindOverride,
      independentSubscription:
        options?.independentSubscriptionOverride !== undefined
          ? options.independentSubscriptionOverride
          : storedSub,
    });
  }

  const { createSupabaseServerClient } = await import('../supabase/server');
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return resolveEffectiveEntitlementPassport({
      schoolCode: DIRECT_POOL_SCHOOL_CODE,
      license: null,
      activeGrants: [],
      nowMs,
    });
  }

  // Load profile school_id & role via RLS-scoped authenticated client
  let schoolId: string | null = null;
  let viewerRole: SystemUserRole = 'student';

  const profileQuery = await supabase
    .from('profiles')
    .select('school_id, role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileQuery.error && isMissingColumnQueryError(profileQuery.error)) {
    const legacyProfile = await supabase
      .from('profiles')
      .select('school_id')
      .eq('id', user.id)
      .maybeSingle();
    schoolId = legacyProfile.data?.school_id ?? null;
  } else if (!profileQuery.error && profileQuery.data) {
    schoolId = profileQuery.data.school_id ?? null;
    const rawRole = String(profileQuery.data.role ?? 'student')
      .trim()
      .toLowerCase() as SystemUserRole;
    if (VALID_SYSTEM_USER_ROLES.has(rawRole)) {
      viewerRole = rawRole;
    }
  }

  let schoolCode = DIRECT_POOL_SCHOOL_CODE as string;
  let rawTenantKind: string | null = null;

  if (schoolId) {
    const schoolQuery = await supabase
      .from('schools')
      .select('code, tenant_kind, is_active')
      .eq('id', schoolId)
      .maybeSingle();

    if (schoolQuery.error && isMissingColumnQueryError(schoolQuery.error)) {
      const legacySchool = await supabase
        .from('schools')
        .select('code')
        .eq('id', schoolId)
        .maybeSingle();
      if (legacySchool.data?.code) {
        schoolCode = legacySchool.data.code.toUpperCase();
      }
    } else if (!schoolQuery.error && schoolQuery.data) {
      if (schoolQuery.data.code) {
        schoolCode = schoolQuery.data.code.toUpperCase();
      }
      if (typeof schoolQuery.data.tenant_kind === 'string') {
        rawTenantKind = schoolQuery.data.tenant_kind.trim().toLowerCase();
      }
    }
  }

  const tenantKind: TenantKind =
    viewerRole === 'super_admin' ||
    viewerRole === 'mualim_staff' ||
    schoolCode === MUALIM_HQ_SCHOOL_CODE ||
    rawTenantKind === 'mualim_hq'
      ? 'mualim_hq'
      : schoolCode === DIRECT_POOL_SCHOOL_CODE ||
          rawTenantKind === 'independent_pool'
        ? 'independent_pool'
        : 'school';

  let license: SchoolLicenseSnapshot | null = null;
  if (schoolId) {
    const { data: licenseRow, error: licenseError } = await supabase
      .from('school_licenses')
      .select(
        'id, school_id, plan_tier, status, allowed_pillars, seat_limit, seats_used, starts_at, expires_at, billing_notes, updated_at'
      )
      .eq('school_id', schoolId)
      .maybeSingle();

    if (!licenseError && licenseRow) {
      license = parseSchoolLicenseRow(licenseRow, schoolCode);
    } else if (licenseError && !isMissingCommercialTableError(licenseError)) {
      license = null;
    }
  }

  let activeGrants: StudentEntitlementGrant[] = [];
  const { data: grantRows, error: grantsError } = await supabase
    .from('student_entitlements')
    .select(
      'id, user_id, voucher_id, source_type, bundle_id, granted_pillars, activated_at, expires_at'
    )
    .eq('user_id', user.id);

  if (!grantsError && Array.isArray(grantRows)) {
    activeGrants = grantRows
      .map((row) => parseEntitlementGrantRow(row))
      .filter((grant): grant is StudentEntitlementGrant => grant !== null);
  } else if (grantsError && !isMissingCommercialTableError(grantsError)) {
    activeGrants = [];
  }

  let independentSubscription: IndependentSubscriptionSnapshot | null = null;
  if (tenantKind === 'independent_pool') {
    const { data: subRow, error: subError } = await supabase
      .from('independent_learner_subscriptions')
      .select(
        'user_id, trial_started_at, trial_ends_at, subscription_status, monthly_price_pkr, current_period_start, current_period_end, activated_by, billing_notes, created_at, updated_at'
      )
      .eq('user_id', user.id)
      .maybeSingle();

    if (!subError && subRow) {
      independentSubscription = parseIndependentSubscriptionRow(
        subRow,
        user.id
      );
    }

    if (!independentSubscription) {
      const createdMs = user.created_at ? Date.parse(user.created_at) : nowMs;
      const anchorMs = Number.isFinite(createdMs) ? createdMs : nowMs;
      independentSubscription = {
        userId: user.id,
        trialStartedAt: new Date(anchorMs).toISOString(),
        trialEndsAt: new Date(
          anchorMs + INDEPENDENT_TRIAL_DAYS * 24 * 60 * 60 * 1000
        ).toISOString(),
        subscriptionStatus: 'trialing',
        monthlyPricePkr: INDEPENDENT_MONTHLY_PRICE_PKR,
        currentPeriodStart: null,
        currentPeriodEnd: null,
        activatedBy: null,
        billingNotes: '',
      };
    }
  }

  return resolveEffectiveEntitlementPassport({
    schoolCode,
    license,
    activeGrants,
    nowMs,
    viewerRole,
    tenantKind,
    independentSubscription,
  });
}

export type DevPreviewRedemptionErrorCode =
  | VoucherValidationErrorCode
  | 'VOUCHER_NOT_FOUND'
  | 'VOUCHER_REVOKED'
  | 'VOUCHER_EXHAUSTED'
  | 'VOUCHER_EXPIRED'
  | 'SCHOOL_MISMATCH'
  | 'ALREADY_REDEEMED_BY_USER';

export type DevPreviewVoucherRedemptionResult =
  | {
      ok: true;
      voucherId: string;
      bundleId: VoucherBundleId;
      grantedPillars: readonly CurriculumPillarId[];
      activatedAt: string;
      expiresAt: string;
      passport: EffectiveEntitlementPassport;
    }
  | {
      ok: false;
      errorCode: DevPreviewRedemptionErrorCode;
      error: string;
    };

/**
 * Executes an atomic in-memory dev-preview voucher redemption matching the
 * exact PostgreSQL `redeem_access_voucher(p_code_sha256)` RPC contract.
 */
export function redeemVoucherInDevPreviewStore(params: {
  rawCode: string;
  userId?: string;
  schoolCode?: string;
  nowMs?: number;
}): DevPreviewVoucherRedemptionResult {
  const validation = validateVoucherCodeChecksum(params.rawCode);
  if (!validation.valid) {
    return {
      ok: false,
      errorCode: validation.errorCode,
      error: validation.error,
    };
  }

  const nowMs = params.nowMs ?? Date.now();
  const store = getDevPreviewCommercialStore();
  const userId = params.userId?.trim() || store.activePreviewUserId;
  const schoolCode = (
    params.schoolCode?.trim() || store.activePreviewSchoolCode
  ).toUpperCase();

  const codeSha256 = hashVoucherCodeSha256(validation.normalizedCode);
  const voucher = store.vouchersBySha256[codeSha256];

  if (!voucher) {
    return {
      ok: false,
      errorCode: 'VOUCHER_NOT_FOUND',
      error:
        'No active SpeakUp voucher matches that code. Check your printed card or contact your coordinator.',
    };
  }

  if (voucher.status === 'revoked') {
    return {
      ok: false,
      errorCode: 'VOUCHER_REVOKED',
      error: 'This access voucher has been revoked and can no longer be used.',
    };
  }

  if (
    voucher.status !== 'active' ||
    voucher.redemptionsCount >= voucher.maxRedemptions
  ) {
    return {
      ok: false,
      errorCode: 'VOUCHER_EXHAUSTED',
      error: 'This access voucher has already reached its redemption limit.',
    };
  }

  if (voucher.expiresAt) {
    const voucherExpMs = Date.parse(voucher.expiresAt);
    if (Number.isFinite(voucherExpMs) && voucherExpMs < nowMs) {
      return {
        ok: false,
        errorCode: 'VOUCHER_EXPIRED',
        error: 'This access voucher has expired.',
      };
    }
  }

  if (
    voucher.schoolCode !== null &&
    voucher.schoolCode.toUpperCase() !== schoolCode
  ) {
    return {
      ok: false,
      errorCode: 'SCHOOL_MISMATCH',
      error:
        'This voucher is issued for a different institution and cannot be redeemed on this account.',
    };
  }

  const existingGrants = store.entitlementsByUserId[userId] ?? [];
  if (existingGrants.some((grant) => grant.voucherId === voucher.id)) {
    return {
      ok: false,
      errorCode: 'ALREADY_REDEEMED_BY_USER',
      error: 'You have already redeemed this voucher on your account.',
    };
  }

  const activatedAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(
    nowMs + voucher.durationDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const newGrant: StudentEntitlementGrant = {
    id: `dev-grant-${voucher.id}-${existingGrants.length + 1}`,
    userId,
    voucherId: voucher.id,
    sourceType: 'voucher',
    bundleId: voucher.bundleId,
    grantedPillars: [...voucher.grantedPillars],
    activatedAt,
    expiresAt,
  };

  store.entitlementsByUserId[userId] = [...existingGrants, newGrant];
  voucher.redemptionsCount += 1;
  if (voucher.redemptionsCount >= voucher.maxRedemptions) {
    voucher.status = 'exhausted';
  }

  const passport = resolveEffectiveEntitlementPassport({
    schoolCode,
    license: store.licensesBySchoolCode[schoolCode] ?? null,
    activeGrants: store.entitlementsByUserId[userId],
    nowMs,
  });

  return {
    ok: true,
    voucherId: voucher.id,
    bundleId: voucher.bundleId,
    grantedPillars: [...voucher.grantedPillars],
    activatedAt,
    expiresAt,
    passport,
  };
}

export type IssueVoucherBatchErrorCode =
  | 'UNAUTHENTICATED'
  | 'COORDINATOR_ROLE_REQUIRED'
  | 'DIRECT_POOL_ISSUANCE_FORBIDDEN'
  | 'INVALID_BUNDLE_ID'
  | 'INVALID_DURATION_DAYS'
  | 'INVALID_MAX_REDEMPTIONS'
  | 'INVALID_BATCH_SIZE'
  | 'INVALID_EXPIRES_AT'
  | 'SCHOOL_LICENSE_INACTIVE'
  | 'BUNDLE_EXCEEDS_SCHOOL_PILLARS'
  | 'DUPLICATE_VOUCHER_HASH'
  | 'RATE_LIMITED'
  | 'MIGRATION_PENDING'
  | 'SERVER_ERROR';

export type RevokeVoucherErrorCode =
  | 'UNAUTHENTICATED'
  | 'COORDINATOR_ROLE_REQUIRED'
  | 'DIRECT_POOL_ISSUANCE_FORBIDDEN'
  | 'VOUCHER_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'MIGRATION_PENDING'
  | 'SERVER_ERROR';

export type DevPreviewIssueVoucherBatchResult =
  | {
      ok: true;
      schoolCode: string;
      schoolName: string;
      issuedCount: number;
      rows: readonly IssuedOneTimeVoucherRow[];
      ledgerItems: readonly InstitutionalVoucherLedgerItem[];
    }
  | {
      ok: false;
      errorCode: IssueVoucherBatchErrorCode;
      error: string;
    };

export type DevPreviewRevokeVoucherResult =
  | {
      ok: true;
      voucherId: string;
      alreadyRevoked: boolean;
    }
  | {
      ok: false;
      errorCode: RevokeVoucherErrorCode;
      error: string;
    };

function toLedgerItem(
  record: DevPreviewVoucherRecord
): InstitutionalVoucherLedgerItem {
  return {
    id: record.id,
    codePrefix: record.codePrefix,
    bundleId: record.bundleId,
    grantedPillars: [...record.grantedPillars],
    durationDays: record.durationDays,
    maxRedemptions: record.maxRedemptions,
    redemptionsCount: record.redemptionsCount,
    expiresAt: record.expiresAt,
    status: record.status,
    createdAt: record.createdAt,
  };
}

function parseVoucherLedgerRow(
  raw: unknown
): InstitutionalVoucherLedgerItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const id = typeof row.id === 'string' ? row.id : '';
  const codePrefix = typeof row.code_prefix === 'string' ? row.code_prefix : '';
  const bundleId =
    typeof row.bundle_id === 'string' &&
    ALLOWED_BUNDLE_IDS.has(row.bundle_id as VoucherBundleId)
      ? (row.bundle_id as VoucherBundleId)
      : null;

  if (!id || !codePrefix || !bundleId) return null;

  const rawStatus = typeof row.status === 'string' ? row.status : 'active';
  const status: VoucherStatus =
    rawStatus === 'exhausted' || rawStatus === 'revoked' ? rawStatus : 'active';

  return {
    id,
    codePrefix,
    bundleId,
    grantedPillars: sanitizeCurriculumPillars(
      Array.isArray(row.granted_pillars)
        ? row.granted_pillars.map((value) => String(value))
        : []
    ),
    durationDays:
      typeof row.duration_days === 'number' && Number.isFinite(row.duration_days)
        ? row.duration_days
        : 180,
    maxRedemptions:
      typeof row.max_redemptions === 'number' &&
      Number.isFinite(row.max_redemptions)
        ? row.max_redemptions
        : 1,
    redemptionsCount:
      typeof row.redemptions_count === 'number' &&
      Number.isFinite(row.redemptions_count)
        ? row.redemptions_count
        : 0,
    expiresAt: typeof row.expires_at === 'string' ? row.expires_at : null,
    status,
    createdAt:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date().toISOString(),
  };
}

function computeEffectiveLicenseStatus(
  license: SchoolLicenseSnapshot | null,
  nowMs: number
): {
  planTier: CommercialPlanTier;
  licenseStatus: LicenseStatus;
  isGracePeriod: boolean;
  isPilotDefault: boolean;
  allowedPillars: readonly CurriculumPillarId[];
  seatLimit: number;
  seatsUsed: number;
  seatsRemaining: number;
  seatUtilizationPct: number;
  licenseExpiresAt: string | null;
} {
  if (!license) {
    return {
      planTier: 'pilot_all_access',
      licenseStatus: 'active',
      isGracePeriod: false,
      isPilotDefault: true,
      allowedPillars: [...ALL_CURRICULUM_PILLARS],
      seatLimit: 250,
      seatsUsed: 0,
      seatsRemaining: 250,
      seatUtilizationPct: 0,
      licenseExpiresAt: null,
    };
  }

  const parsedExpiresMs = license.expiresAt ? Date.parse(license.expiresAt) : null;
  const isPastExpiry =
    parsedExpiresMs !== null &&
    Number.isFinite(parsedExpiresMs) &&
    parsedExpiresMs <= nowMs;

  let resolvedStatus: LicenseStatus = license.status;
  if (license.status === 'active' && isPastExpiry) {
    resolvedStatus = 'expired';
  }

  const seatLimit = Math.max(1, license.seatLimit);
  const seatsUsed = Math.max(0, license.seatsUsed);
  const seatsRemaining = Math.max(0, seatLimit - seatsUsed);
  const seatUtilizationPct = Math.min(
    100,
    Math.max(0, Math.round((seatsUsed / seatLimit) * 100))
  );

  return {
    planTier: license.planTier,
    licenseStatus: resolvedStatus,
    isGracePeriod: resolvedStatus === 'grace_period',
    isPilotDefault: false,
    allowedPillars: sanitizeCurriculumPillars(license.allowedPillars),
    seatLimit,
    seatsUsed,
    seatsRemaining,
    seatUtilizationPct,
    licenseExpiresAt: license.expiresAt,
  };
}

/**
 * Executes a coordinator-verified batch voucher issuance in the local
 * dev-preview store, mirroring Migration 0017 `issue_school_access_vouchers`.
 * Only SHA-256 hashes and prefixes are stored; plaintext codes are returned once.
 */
export function issueVoucherBatchInDevPreviewStore(params: {
  bundleId: VoucherBundleId;
  quantity: number;
  durationDays?: number;
  maxRedemptions?: number;
  expiresAt?: string | null;
  schoolCode?: string;
  viewerRole?: InstitutionalCommercialViewerRole | 'student';
  nowMs?: number;
}): DevPreviewIssueVoucherBatchResult {
  const store = getDevPreviewCommercialStore();
  const nowMs = params.nowMs ?? Date.now();
  const viewerRole = params.viewerRole ?? store.activePreviewRole;

  if (viewerRole !== 'coordinator') {
    return {
      ok: false,
      errorCode: 'COORDINATOR_ROLE_REQUIRED',
      error:
        'Only campus coordinators can issue institutional access vouchers.',
    };
  }

  const schoolCode = (
    params.schoolCode?.trim() || store.activePreviewSchoolCode
  ).toUpperCase();

  if (schoolCode === DIRECT_POOL_SCHOOL_CODE) {
    return {
      ok: false,
      errorCode: 'DIRECT_POOL_ISSUANCE_FORBIDDEN',
      error:
        'Institutional batch vouchers cannot be issued on the IND-DIRECT independent learner pool.',
    };
  }

  if (!ALLOWED_BUNDLE_IDS.has(params.bundleId)) {
    return {
      ok: false,
      errorCode: 'INVALID_BUNDLE_ID',
      error: 'Select a valid SpeakUp exam pass bundle.',
    };
  }

  const bundleMeta = COMMERCIAL_VOUCHER_BUNDLES[params.bundleId];
  const quantity = Math.trunc(params.quantity);
  if (!Number.isInteger(params.quantity) || quantity < 1 || quantity > 100) {
    return {
      ok: false,
      errorCode: 'INVALID_BATCH_SIZE',
      error: 'Batch size must be a whole number between 1 and 100 vouchers.',
    };
  }

  const durationDays = params.durationDays ?? bundleMeta.defaultDurationDays;
  if (
    !Number.isInteger(durationDays) ||
    durationDays < 7 ||
    durationDays > 1095
  ) {
    return {
      ok: false,
      errorCode: 'INVALID_DURATION_DAYS',
      error: 'Pass validity duration must be between 7 and 1,095 days.',
    };
  }

  const maxRedemptions = params.maxRedemptions ?? 1;
  if (
    !Number.isInteger(maxRedemptions) ||
    maxRedemptions < 1 ||
    maxRedemptions > 5000
  ) {
    return {
      ok: false,
      errorCode: 'INVALID_MAX_REDEMPTIONS',
      error: 'Maximum redemptions per voucher must be between 1 and 5,000.',
    };
  }

  let normalizedExpiresAt: string | null = null;
  if (params.expiresAt !== undefined && params.expiresAt !== null && params.expiresAt.trim() !== '') {
    const parsedExp = Date.parse(params.expiresAt);
    if (!Number.isFinite(parsedExp) || parsedExp <= nowMs) {
      return {
        ok: false,
        errorCode: 'INVALID_EXPIRES_AT',
        error: 'Voucher expiration date must be a valid future timestamp.',
      };
    }
    normalizedExpiresAt = new Date(parsedExp).toISOString();
  }

  const license = store.licensesBySchoolCode[schoolCode] ?? null;
  if (license) {
    const licenseExpired =
      license.expiresAt !== null &&
      Number.isFinite(Date.parse(license.expiresAt)) &&
      Date.parse(license.expiresAt) <= nowMs;

    if (
      (license.status !== 'active' && license.status !== 'grace_period') ||
      licenseExpired
    ) {
      return {
        ok: false,
        errorCode: 'SCHOOL_LICENSE_INACTIVE',
        error:
          'Your campus license is expired or suspended. Renew your campus license before issuing new vouchers.',
      };
    }

    const allowedSet = new Set<CurriculumPillarId>(license.allowedPillars);
    const withinAllowedPillars = bundleMeta.grantedPillars.every((pillar) =>
      allowedSet.has(pillar)
    );
    if (!withinAllowedPillars) {
      return {
        ok: false,
        errorCode: 'BUNDLE_EXCEEDS_SCHOOL_PILLARS',
        error: `${bundleMeta.displayName} includes studios outside your current campus license pillars.`,
      };
    }
  }

  const createdAt = new Date(nowMs).toISOString();
  const rows: IssuedOneTimeVoucherRow[] = [];
  const ledgerItems: InstitutionalVoucherLedgerItem[] = [];
  const generatedInBatch = new Set<string>();

  for (let idx = 0; idx < quantity; idx += 1) {
    let code = generateSignedVoucherCode();
    let codeSha256 = hashVoucherCodeSha256(code);
    let attempts = 0;
    while (
      (generatedInBatch.has(codeSha256) ||
        store.vouchersBySha256[codeSha256] !== undefined) &&
      attempts < 10
    ) {
      code = generateSignedVoucherCode();
      codeSha256 = hashVoucherCodeSha256(code);
      attempts += 1;
    }

    generatedInBatch.add(codeSha256);
    const codePrefix = extractVoucherCodePrefix(code);
    const voucherId = `dev-voucher-${schoolCode.toLowerCase()}-${nowMs}-${idx + 1}-${codeSha256.slice(0, 8)}`;

    const storedRecord: DevPreviewVoucherRecord = {
      id: voucherId,
      codeSha256,
      codePrefix,
      schoolCode,
      bundleId: params.bundleId,
      grantedPillars: [...bundleMeta.grantedPillars],
      durationDays,
      maxRedemptions,
      redemptionsCount: 0,
      expiresAt: normalizedExpiresAt,
      status: 'active',
      createdAt,
    };

    store.vouchersBySha256[codeSha256] = storedRecord;
    rows.push({
      id: voucherId,
      code,
      codePrefix,
      bundleId: params.bundleId,
      grantedPillars: [...bundleMeta.grantedPillars],
      durationDays,
      maxRedemptions,
      expiresAt: normalizedExpiresAt,
      createdAt,
    });
    ledgerItems.push(toLedgerItem(storedRecord));
  }

  const schoolName =
    store.schoolNamesByCode[schoolCode] ?? `Campus ${schoolCode}`;

  return {
    ok: true,
    schoolCode,
    schoolName,
    issuedCount: rows.length,
    rows,
    ledgerItems,
  };
}

/**
 * Revokes an institutional voucher in the local dev-preview store,
 * mirroring Migration 0017 `revoke_school_access_voucher`.
 */
export function revokeVoucherInDevPreviewStore(params: {
  voucherId: string;
  schoolCode?: string;
  viewerRole?: InstitutionalCommercialViewerRole | 'student';
}): DevPreviewRevokeVoucherResult {
  const store = getDevPreviewCommercialStore();
  const viewerRole = params.viewerRole ?? store.activePreviewRole;

  if (viewerRole !== 'coordinator') {
    return {
      ok: false,
      errorCode: 'COORDINATOR_ROLE_REQUIRED',
      error: 'Only campus coordinators can revoke access vouchers.',
    };
  }

  const schoolCode = (
    params.schoolCode?.trim() || store.activePreviewSchoolCode
  ).toUpperCase();

  if (schoolCode === DIRECT_POOL_SCHOOL_CODE) {
    return {
      ok: false,
      errorCode: 'DIRECT_POOL_ISSUANCE_FORBIDDEN',
      error:
        'Voucher revocation is not available on the IND-DIRECT independent learner pool.',
    };
  }

  const target = Object.values(store.vouchersBySha256).find(
    (record) =>
      record.id === params.voucherId &&
      record.schoolCode !== null &&
      record.schoolCode.toUpperCase() === schoolCode
  );

  if (!target) {
    return {
      ok: false,
      errorCode: 'VOUCHER_NOT_FOUND',
      error: 'No matching campus voucher was found for your school.',
    };
  }

  if (target.status === 'revoked') {
    return {
      ok: true,
      voucherId: target.id,
      alreadyRevoked: true,
    };
  }

  target.status = 'revoked';
  return {
    ok: true,
    voucherId: target.id,
    alreadyRevoked: false,
  };
}

export interface LoadInstitutionalCommercialSummaryOptions {
  schoolCodeOverride?: string;
  viewerRoleOverride?: InstitutionalCommercialViewerRole;
  nowMs?: number;
}

/**
 * Loads the campus license, seat utilization, and coordinator voucher ledger
 * strictly via RLS-scoped Supabase queries (authenticated session client only),
 * with graceful dev-preview and pre-Migration-0016 fallback.
 */
export async function loadInstitutionalCommercialSummary(
  options?: LoadInstitutionalCommercialSummaryOptions
): Promise<InstitutionalCommercialSummary | null> {
  const nowMs = options?.nowMs ?? Date.now();

  if (!isSupabaseServerConfiguredEnv()) {
    const store = getDevPreviewCommercialStore();
    const schoolCode = (
      options?.schoolCodeOverride?.trim() || store.activePreviewSchoolCode
    ).toUpperCase();
    const viewerRole = options?.viewerRoleOverride ?? store.activePreviewRole;
    const license = store.licensesBySchoolCode[schoolCode] ?? null;
    const computed = computeEffectiveLicenseStatus(license, nowMs);
    const canManageVouchers =
      viewerRole === 'coordinator' && schoolCode !== DIRECT_POOL_SCHOOL_CODE;

    const vouchers = canManageVouchers
      ? Object.values(store.vouchersBySha256)
          .filter(
            (item) =>
              item.schoolCode !== null &&
              item.schoolCode.toUpperCase() === schoolCode
          )
          .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
          .map((item) => toLedgerItem(item))
      : [];

    const activeVoucherCount = vouchers.filter(
      (item) => item.status === 'active'
    ).length;
    const totalVoucherRedemptions = vouchers.reduce(
      (sum, item) => sum + item.redemptionsCount,
      0
    );

    return {
      schoolId: license?.schoolId ?? '00000000-0000-4000-8000-000000000094',
      schoolCode,
      schoolName:
        store.schoolNamesByCode[schoolCode] ?? `Campus ${schoolCode}`,
      viewerRole,
      canManageVouchers,
      ...computed,
      vouchers,
      activeVoucherCount,
      totalVoucherRedemptions,
      isPreviewFallback: true,
    };
  }

  const { createSupabaseServerClient } = await import('../supabase/server');
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profileRow } = await supabase
    .from('profiles')
    .select('role, school_id')
    .eq('id', user.id)
    .maybeSingle();

  const rawRole = String(profileRow?.role ?? '').trim().toLowerCase();
  if (rawRole !== 'coordinator' && rawRole !== 'teacher') {
    return null;
  }
  const viewerRole: InstitutionalCommercialViewerRole =
    rawRole === 'coordinator' ? 'coordinator' : 'teacher';

  const schoolId = profileRow?.school_id ?? null;
  if (!schoolId) {
    return null;
  }

  const { data: schoolRow } = await supabase
    .from('schools')
    .select('id, code, name')
    .eq('id', schoolId)
    .maybeSingle();

  const schoolCode = (schoolRow?.code ?? 'CAMPUS').toUpperCase();
  const schoolName = schoolRow?.name ?? `Campus ${schoolCode}`;

  let license: SchoolLicenseSnapshot | null = null;
  const { data: licenseRow, error: licenseError } = await supabase
    .from('school_licenses')
    .select(
      'id, school_id, plan_tier, status, allowed_pillars, seat_limit, seats_used, starts_at, expires_at, billing_notes, updated_at'
    )
    .eq('school_id', schoolId)
    .maybeSingle();

  if (!licenseError && licenseRow) {
    license = parseSchoolLicenseRow(licenseRow, schoolCode);
  } else if (licenseError && !isMissingCommercialTableError(licenseError)) {
    license = null;
  }

  const computed = computeEffectiveLicenseStatus(license, nowMs);
  const canManageVouchers =
    viewerRole === 'coordinator' && schoolCode !== DIRECT_POOL_SCHOOL_CODE;

  let vouchers: InstitutionalVoucherLedgerItem[] = [];
  if (canManageVouchers) {
    const { data: voucherRows, error: vouchersError } = await supabase
      .from('access_vouchers')
      .select(
        'id, code_prefix, bundle_id, granted_pillars, duration_days, max_redemptions, redemptions_count, expires_at, status, created_at'
      )
      .eq('school_id', schoolId)
      .order('created_at', { ascending: false })
      .limit(100);

    if (!vouchersError && Array.isArray(voucherRows)) {
      vouchers = voucherRows
        .map((row) => parseVoucherLedgerRow(row))
        .filter(
          (item): item is InstitutionalVoucherLedgerItem => item !== null
        );
    } else if (
      vouchersError &&
      !isMissingCommercialTableError(vouchersError)
    ) {
      vouchers = [];
    }
  }

  const activeVoucherCount = vouchers.filter(
    (item) => item.status === 'active'
  ).length;
  const totalVoucherRedemptions = vouchers.reduce(
    (sum, item) => sum + item.redemptionsCount,
    0
  );

  return {
    schoolId,
    schoolCode,
    schoolName,
    viewerRole,
    canManageVouchers,
    ...computed,
    vouchers,
    activeVoucherCount,
    totalVoucherRedemptions,
    isPreviewFallback: false,
  };
}
