import {
  COMMERCIAL_VOUCHER_BUNDLES,
  DIRECT_POOL_SCHOOL_CODE,
  DIRECT_POOL_SCHOOL_ID,
  type CommercialPlanTier,
  type CurriculumPillarId,
  type EffectiveEntitlementPassport,
  type EntitlementSourceType,
  type LicenseStatus,
  type SchoolLicenseSnapshot,
  type StudentEntitlementGrant,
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
  licensesBySchoolCode: Record<string, SchoolLicenseSnapshot>;
  vouchersBySha256: Record<string, DevPreviewVoucherRecord>;
  entitlementsByUserId: Record<string, StudentEntitlementGrant[]>;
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

  return {
    activePreviewUserId: 'preview-student',
    activePreviewSchoolCode: 'LHR-094',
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

export interface LoadEntitlementPassportOptions {
  schoolCodeOverride?: string;
  userIdOverride?: string;
  nowMs?: number;
}

/**
 * Loads the authenticated student's effective 5-pillar entitlement passport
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

    return resolveEffectiveEntitlementPassport({
      schoolCode,
      license,
      activeGrants,
      nowMs,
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

  const { data: profileRow } = await supabase
    .from('profiles')
    .select('school_id')
    .eq('id', user.id)
    .maybeSingle();

  const schoolId = profileRow?.school_id ?? null;
  let schoolCode = DIRECT_POOL_SCHOOL_CODE as string;

  if (schoolId) {
    const { data: schoolRow } = await supabase
      .from('schools')
      .select('code')
      .eq('id', schoolId)
      .maybeSingle();

    if (schoolRow?.code) {
      schoolCode = schoolRow.code.toUpperCase();
    }
  }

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

  return resolveEffectiveEntitlementPassport({
    schoolCode,
    license,
    activeGrants,
    nowMs,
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
