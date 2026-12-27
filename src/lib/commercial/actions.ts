'use server';

import { revalidatePath } from 'next/cache';
import { sanitizeCurriculumPillars } from '@/lib/commercial/entitlement-kernel';
import {
  getDevPreviewCommercialStore,
  isMissingCommercialTableError,
  issueVoucherBatchInDevPreviewStore,
  redeemVoucherInDevPreviewStore,
  revokeVoucherInDevPreviewStore,
  type IssueVoucherBatchErrorCode,
  type RevokeVoucherErrorCode,
} from '@/lib/commercial/queries';
import {
  extractVoucherCodePrefix,
  generateSignedVoucherCode,
  hashVoucherCodeSha256,
  validateVoucherCodeChecksum,
  type VoucherValidationErrorCode,
} from '@/lib/commercial/voucher-codec';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import {
  COMMERCIAL_VOUCHER_BUNDLES,
  DIRECT_POOL_SCHOOL_CODE,
  type CurriculumPillarId,
  type InstitutionalVoucherLedgerItem,
  type IssuedOneTimeVoucherRow,
  type VoucherBundleId,
  type VoucherStatus,
} from '@/types/commercial';

const VOUCHER_REDEEM_MAX_ATTEMPTS = 15;
const VOUCHER_REDEEM_WINDOW_MS = 15 * 60 * 1000;
const VOUCHER_ISSUE_MAX_BATCHES = 20;
const VOUCHER_ISSUE_WINDOW_MS = 15 * 60 * 1000;
const VOUCHER_REVOKE_MAX_ATTEMPTS = 60;
const VOUCHER_REVOKE_WINDOW_MS = 15 * 60 * 1000;
const UUID_V4_LOOSE_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STUDENT_PATHS_TO_REVALIDATE = [
  '/dashboard',
  '/learning-path',
  '/olevel',
  '/ielts',
  '/oet',
  '/career',
  '/progress',
] as const;

const ALLOWED_BUNDLE_IDS = new Set<VoucherBundleId>([
  'olevel_board_pass',
  'ielts_band8_pass',
  'oet_clinical_pass',
  'career_exec_pass',
  'all_access_pass',
]);

export interface RedeemAccessVoucherInput {
  rawCode: string;
}

export type RedeemAccessVoucherErrorCode =
  | VoucherValidationErrorCode
  | 'UNAUTHENTICATED'
  | 'RATE_LIMITED'
  | 'VOUCHER_NOT_FOUND'
  | 'VOUCHER_REVOKED'
  | 'VOUCHER_EXHAUSTED'
  | 'VOUCHER_EXPIRED'
  | 'SCHOOL_MISMATCH'
  | 'ALREADY_REDEEMED_BY_USER'
  | 'PROFILE_NOT_FOUND'
  | 'MIGRATION_PENDING'
  | 'SERVER_ERROR';

export type RedeemAccessVoucherResult =
  | {
      ok: true;
      voucherId?: string;
      bundleId: VoucherBundleId;
      grantedPillars: readonly CurriculumPillarId[];
      activatedAt: string;
      expiresAt: string;
    }
  | {
      ok: false;
      errorCode: RedeemAccessVoucherErrorCode;
      error: string;
      retryAfterSec?: number;
    };

function mapRpcErrorCodeToResponse(rawCode: string): {
  errorCode: RedeemAccessVoucherErrorCode;
  error: string;
} {
  switch (rawCode) {
    case 'VOUCHER_NOT_FOUND':
    case 'INVALID_VOUCHER':
      return {
        errorCode: 'VOUCHER_NOT_FOUND',
        error:
          'No active SpeakUp voucher matches that code. Double-check your printed card or ask your coordinator.',
      };
    case 'VOUCHER_REVOKED':
      return {
        errorCode: 'VOUCHER_REVOKED',
        error: 'This access voucher has been revoked and can no longer be used.',
      };
    case 'VOUCHER_EXHAUSTED':
      return {
        errorCode: 'VOUCHER_EXHAUSTED',
        error: 'This access voucher has already reached its redemption limit.',
      };
    case 'VOUCHER_EXPIRED':
      return {
        errorCode: 'VOUCHER_EXPIRED',
        error: 'This access voucher has expired.',
      };
    case 'SCHOOL_MISMATCH':
      return {
        errorCode: 'SCHOOL_MISMATCH',
        error:
          'This voucher is issued for a different institution and cannot be redeemed on this account.',
      };
    case 'ALREADY_REDEEMED_BY_USER':
      return {
        errorCode: 'ALREADY_REDEEMED_BY_USER',
        error: 'You have already redeemed this voucher on your account.',
      };
    case 'PROFILE_NOT_FOUND':
      return {
        errorCode: 'PROFILE_NOT_FOUND',
        error: 'Your learner profile could not be loaded. Please sign in again.',
      };
    default:
      return {
        errorCode: 'SERVER_ERROR',
        error: 'Unable to redeem that voucher right now. Please try again.',
      };
  }
}

function revalidateStudentCommercialPaths(): void {
  for (const path of STUDENT_PATHS_TO_REVALIDATE) {
    try {
      revalidatePath(path);
    } catch {
      // Ignore revalidation errors outside an active Next.js request context.
    }
  }
}

/**
 * Authenticated RLS-scoped Server Action for redeeming a checksummed
 * `SPK-XXXX-XXXX-XXXX` SpeakUp access voucher.
 *
 * Security pipeline:
 * 1. Authenticates the active learner session (zero admin elevation).
 * 2. Validates the Crockford GF(32) checksum (< 0.1ms) BEFORE touching DB/RPC.
 * 3. Enforces per-user distributed rate limiting (15 attempts / 15 min).
 * 4. Hashes the normalized code with SHA-256 and invokes the atomic FOR UPDATE
 *    `redeem_access_voucher(p_code_sha256)` PostgreSQL RPC.
 * 5. Revalidates student workspaces so newly unlocked pillars appear immediately.
 */
export async function redeemAccessVoucherAction(
  input: RedeemAccessVoucherInput
): Promise<RedeemAccessVoucherResult> {
  const isConfigured = isSupabaseServerConfigured();

  let userId: string;
  let supabaseClient: Awaited<
    ReturnType<typeof createSupabaseServerClient>
  > | null = null;

  if (!isConfigured) {
    if (process.env.NODE_ENV === 'production') {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error:
          'Voucher redemption service is not configured. Please contact support.',
      };
    }
    userId = getDevPreviewCommercialStore().activePreviewUserId;
  } else {
    supabaseClient = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        errorCode: 'UNAUTHENTICATED',
        error: 'Please sign in to redeem an access voucher.',
      };
    }
    userId = user.id;
  }

  // Pre-DB fast checksum validation gate (< 0.1ms)
  const validation = validateVoucherCodeChecksum(input?.rawCode ?? '');
  if (!validation.valid) {
    return {
      ok: false,
      errorCode: validation.errorCode,
      error: validation.error,
    };
  }

  const limit = await checkDistributedRateLimit(
    `redeem-voucher:${userId}`,
    VOUCHER_REDEEM_MAX_ATTEMPTS,
    VOUCHER_REDEEM_WINDOW_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return {
      ok: false,
      errorCode: 'RATE_LIMITED',
      error: `Too many voucher redemption attempts. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and try again.`,
      retryAfterSec: limit.retryAfterSec,
    };
  }

  const codeSha256 = hashVoucherCodeSha256(validation.normalizedCode);

  if (!supabaseClient) {
    const previewResult = redeemVoucherInDevPreviewStore({
      rawCode: validation.normalizedCode,
      userId,
    });
    if (!previewResult.ok) {
      return {
        ok: false,
        errorCode: previewResult.errorCode,
        error: previewResult.error,
      };
    }

    revalidateStudentCommercialPaths();
    return {
      ok: true,
      voucherId: previewResult.voucherId,
      bundleId: previewResult.bundleId,
      grantedPillars: previewResult.grantedPillars,
      activatedAt: previewResult.activatedAt,
      expiresAt: previewResult.expiresAt,
    };
  }

  const { data: rpcData, error: rpcError } = await supabaseClient.rpc(
    'redeem_access_voucher',
    {
      p_code_sha256: codeSha256,
    }
  );

  if (rpcError) {
    if (isMissingCommercialTableError(rpcError)) {
      return {
        ok: false,
        errorCode: 'MIGRATION_PENDING',
        error:
          'Access voucher redemption is being initialized for this workspace. Please try again shortly.',
      };
    }
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to redeem your voucher right now. Please try again.',
    };
  }

  if (!rpcData || typeof rpcData !== 'object' || Array.isArray(rpcData)) {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unexpected response from voucher redemption service.',
    };
  }

  const payload = rpcData as Record<string, unknown>;
  if (payload.ok !== true) {
    const mapped = mapRpcErrorCodeToResponse(String(payload.error_code ?? ''));
    return {
      ok: false,
      errorCode: mapped.errorCode,
      error: mapped.error,
    };
  }

  const rawBundleId = String(payload.bundle_id ?? '');
  const bundleId: VoucherBundleId = ALLOWED_BUNDLE_IDS.has(
    rawBundleId as VoucherBundleId
  )
    ? (rawBundleId as VoucherBundleId)
    : 'all_access_pass';

  const grantedPillars = sanitizeCurriculumPillars(
    Array.isArray(payload.granted_pillars)
      ? payload.granted_pillars.map((v) => String(v))
      : []
  );

  const activatedAt =
    typeof payload.activated_at === 'string'
      ? payload.activated_at
      : new Date().toISOString();
  const expiresAt =
    typeof payload.expires_at === 'string'
      ? payload.expires_at
      : new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString();

  revalidateStudentCommercialPaths();

  return {
    ok: true,
    voucherId:
      typeof payload.voucher_id === 'string' ? payload.voucher_id : undefined,
    bundleId,
    grantedPillars,
    activatedAt,
    expiresAt,
  };
}

export interface IssueSchoolVoucherBatchInput {
  bundleId: VoucherBundleId;
  quantity: number;
  durationDays?: number;
  maxRedemptions?: number;
  expiresAt?: string | null;
}

export type IssueSchoolVoucherBatchResult =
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
      retryAfterSec?: number;
    };

export interface RevokeSchoolAccessVoucherInput {
  voucherId: string;
}

export type RevokeSchoolAccessVoucherResult =
  | {
      ok: true;
      voucherId: string;
      alreadyRevoked: boolean;
    }
  | {
      ok: false;
      errorCode: RevokeVoucherErrorCode;
      error: string;
      retryAfterSec?: number;
    };

function mapIssueRpcErrorCode(rawCode: string): {
  errorCode: IssueVoucherBatchErrorCode;
  error: string;
} {
  switch (rawCode) {
    case 'UNAUTHENTICATED':
      return {
        errorCode: 'UNAUTHENTICATED',
        error: 'Please sign in as a campus coordinator to issue vouchers.',
      };
    case 'COORDINATOR_ROLE_REQUIRED':
      return {
        errorCode: 'COORDINATOR_ROLE_REQUIRED',
        error:
          'Only campus coordinators can issue institutional access vouchers.',
      };
    case 'DIRECT_POOL_ISSUANCE_FORBIDDEN':
      return {
        errorCode: 'DIRECT_POOL_ISSUANCE_FORBIDDEN',
        error:
          'Batch voucher issuance is disabled on the independent direct learner pool.',
      };
    case 'INVALID_BUNDLE_ID':
      return {
        errorCode: 'INVALID_BUNDLE_ID',
        error: 'Please choose a valid exam pass bundle.',
      };
    case 'INVALID_DURATION_DAYS':
      return {
        errorCode: 'INVALID_DURATION_DAYS',
        error: 'Pass validity duration must be between 7 and 1,095 days.',
      };
    case 'INVALID_MAX_REDEMPTIONS':
      return {
        errorCode: 'INVALID_MAX_REDEMPTIONS',
        error: 'Maximum redemptions per code must be between 1 and 5,000.',
      };
    case 'INVALID_BATCH_SIZE':
    case 'INVALID_VOUCHER_BATCH':
      return {
        errorCode: 'INVALID_BATCH_SIZE',
        error: 'Batch size must be between 1 and 100 voucher codes.',
      };
    case 'INVALID_EXPIRES_AT':
      return {
        errorCode: 'INVALID_EXPIRES_AT',
        error: 'Expiration timestamp must be in the future.',
      };
    case 'SCHOOL_LICENSE_INACTIVE':
      return {
        errorCode: 'SCHOOL_LICENSE_INACTIVE',
        error:
          'Your campus license is inactive or expired. Renew the license before issuing new vouchers.',
      };
    case 'BUNDLE_EXCEEDS_SCHOOL_PILLARS':
      return {
        errorCode: 'BUNDLE_EXCEEDS_SCHOOL_PILLARS',
        error:
          'Selected exam pass includes studios outside your current campus license.',
      };
    case 'DUPLICATE_VOUCHER_HASH':
      return {
        errorCode: 'DUPLICATE_VOUCHER_HASH',
        error: 'Voucher code collision detected. Please retry generating the batch.',
      };
    default:
      return {
        errorCode: 'SERVER_ERROR',
        error: 'Unable to issue campus vouchers right now. Please try again.',
      };
  }
}

function mapRevokeRpcErrorCode(rawCode: string): {
  errorCode: RevokeVoucherErrorCode;
  error: string;
} {
  switch (rawCode) {
    case 'UNAUTHENTICATED':
      return {
        errorCode: 'UNAUTHENTICATED',
        error: 'Please sign in as a campus coordinator to revoke vouchers.',
      };
    case 'COORDINATOR_ROLE_REQUIRED':
      return {
        errorCode: 'COORDINATOR_ROLE_REQUIRED',
        error: 'Only campus coordinators can revoke access vouchers.',
      };
    case 'DIRECT_POOL_ISSUANCE_FORBIDDEN':
      return {
        errorCode: 'DIRECT_POOL_ISSUANCE_FORBIDDEN',
        error: 'Voucher revocation is not available on the direct learner pool.',
      };
    case 'VOUCHER_NOT_FOUND':
      return {
        errorCode: 'VOUCHER_NOT_FOUND',
        error: 'That voucher could not be found on your school ledger.',
      };
    default:
      return {
        errorCode: 'SERVER_ERROR',
        error: 'Unable to revoke that voucher right now. Please try again.',
      };
  }
}

function revalidateTeacherCommercialPath(): void {
  try {
    revalidatePath('/teacher');
  } catch {
    // Ignore revalidation errors outside an active Next.js request context.
  }
}

/**
 * Authenticated coordinator-only Server Action to mint a batch (1..100) of
 * signed SPK-XXXX-XXXX-XXXX access vouchers. Plaintext codes are generated in
 * Node memory, hashed with SHA-256 before invoking `issue_school_access_vouchers`,
 * and returned once for immediate CSV download or copy.
 */
export async function issueSchoolVoucherBatchAction(
  input: IssueSchoolVoucherBatchInput
): Promise<IssueSchoolVoucherBatchResult> {
  if (!ALLOWED_BUNDLE_IDS.has(input?.bundleId)) {
    return {
      ok: false,
      errorCode: 'INVALID_BUNDLE_ID',
      error: 'Please select a valid SpeakUp exam pass bundle.',
    };
  }

  const bundleMeta = COMMERCIAL_VOUCHER_BUNDLES[input.bundleId];
  const quantity = Math.trunc(Number(input.quantity));
  if (!Number.isInteger(Number(input.quantity)) || quantity < 1 || quantity > 100) {
    return {
      ok: false,
      errorCode: 'INVALID_BATCH_SIZE',
      error: 'Batch size must be a whole number between 1 and 100 codes.',
    };
  }

  const durationDays =
    input.durationDays === undefined
      ? bundleMeta.defaultDurationDays
      : Math.trunc(Number(input.durationDays));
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

  const maxRedemptions =
    input.maxRedemptions === undefined
      ? 1
      : Math.trunc(Number(input.maxRedemptions));
  if (
    !Number.isInteger(maxRedemptions) ||
    maxRedemptions < 1 ||
    maxRedemptions > 5000
  ) {
    return {
      ok: false,
      errorCode: 'INVALID_MAX_REDEMPTIONS',
      error: 'Maximum uses per voucher must be between 1 and 5,000.',
    };
  }

  let normalizedExpiresAt: string | null = null;
  if (
    input.expiresAt !== undefined &&
    input.expiresAt !== null &&
    input.expiresAt.trim() !== ''
  ) {
    const parsedExp = Date.parse(input.expiresAt);
    if (!Number.isFinite(parsedExp) || parsedExp <= Date.now()) {
      return {
        ok: false,
        errorCode: 'INVALID_EXPIRES_AT',
        error: 'Expiration date must be in the future.',
      };
    }
    normalizedExpiresAt = new Date(parsedExp).toISOString();
  }

  const isConfigured = isSupabaseServerConfigured();
  if (!isConfigured) {
    if (process.env.NODE_ENV === 'production') {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Voucher issuance service is not configured.',
      };
    }
    const previewUserId = getDevPreviewCommercialStore().activePreviewUserId;
    const limit = await checkDistributedRateLimit(
      `issue-vouchers:${previewUserId}`,
      VOUCHER_ISSUE_MAX_BATCHES,
      VOUCHER_ISSUE_WINDOW_MS
    );
    if (!limit.allowed) {
      return {
        ok: false,
        errorCode: 'RATE_LIMITED',
        error: 'Too many voucher batches generated recently. Please try again shortly.',
        retryAfterSec: limit.retryAfterSec,
      };
    }

    const previewResult = issueVoucherBatchInDevPreviewStore({
      bundleId: input.bundleId,
      quantity,
      durationDays,
      maxRedemptions,
      expiresAt: normalizedExpiresAt,
    });
    if (previewResult.ok) {
      revalidateTeacherCommercialPath();
    }
    return previewResult;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      errorCode: 'UNAUTHENTICATED',
      error: 'Please sign in as a campus coordinator to issue vouchers.',
    };
  }

  const limit = await checkDistributedRateLimit(
    `issue-vouchers:${user.id}`,
    VOUCHER_ISSUE_MAX_BATCHES,
    VOUCHER_ISSUE_WINDOW_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return {
      ok: false,
      errorCode: 'RATE_LIMITED',
      error: `Too many voucher batches generated recently. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''}.`,
      retryAfterSec: limit.retryAfterSec,
    };
  }

  const { data: profileRow } = await supabase
    .from('profiles')
    .select('role, school_id')
    .eq('id', user.id)
    .maybeSingle();

  if (!profileRow || String(profileRow.role ?? '').toLowerCase() !== 'coordinator') {
    return {
      ok: false,
      errorCode: 'COORDINATOR_ROLE_REQUIRED',
      error: 'Only campus coordinators can issue institutional access vouchers.',
    };
  }

  const { data: schoolRow } = await supabase
    .from('schools')
    .select('code, name')
    .eq('id', profileRow.school_id)
    .maybeSingle();

  const schoolCode = (schoolRow?.code ?? 'CAMPUS').toUpperCase();
  const schoolName = schoolRow?.name ?? `Campus ${schoolCode}`;

  if (schoolCode === DIRECT_POOL_SCHOOL_CODE) {
    return {
      ok: false,
      errorCode: 'DIRECT_POOL_ISSUANCE_FORBIDDEN',
      error:
        'Institutional batch vouchers cannot be issued on the independent direct learner pool.',
    };
  }

  // Generate unique signed codes in Node memory; transmit ONLY SHA-256 hashes + prefixes
  const generatedCodes: Array<{
    code: string;
    codePrefix: string;
    codeSha256: string;
  }> = [];
  const seenHashes = new Set<string>();
  for (let i = 0; i < quantity; i += 1) {
    let code = generateSignedVoucherCode();
    let codeSha256 = hashVoucherCodeSha256(code);
    let attempts = 0;
    while (seenHashes.has(codeSha256) && attempts < 10) {
      code = generateSignedVoucherCode();
      codeSha256 = hashVoucherCodeSha256(code);
      attempts += 1;
    }
    seenHashes.add(codeSha256);
    generatedCodes.push({
      code,
      codePrefix: extractVoucherCodePrefix(code),
      codeSha256,
    });
  }

  const rpcPayload = generatedCodes.map((item) => ({
    code_sha256: item.codeSha256,
    code_prefix: item.codePrefix,
  }));

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    'issue_school_access_vouchers',
    {
      p_bundle_id: input.bundleId,
      p_vouchers: rpcPayload,
      p_duration_days: durationDays,
      p_max_redemptions: maxRedemptions,
      p_expires_at: normalizedExpiresAt,
    }
  );

  if (rpcError) {
    if (isMissingCommercialTableError(rpcError)) {
      return {
        ok: false,
        errorCode: 'MIGRATION_PENDING',
        error:
          'Coordinator voucher issuance requires Migration 0017 to be applied to your database.',
      };
    }
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to issue campus vouchers right now. Please try again.',
    };
  }

  if (!rpcData || typeof rpcData !== 'object' || Array.isArray(rpcData)) {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unexpected response from voucher issuance service.',
    };
  }

  const payload = rpcData as Record<string, unknown>;
  if (payload.ok !== true) {
    const mapped = mapIssueRpcErrorCode(String(payload.error_code ?? ''));
    return {
      ok: false,
      errorCode: mapped.errorCode,
      error: mapped.error,
    };
  }

  const rawVouchers = Array.isArray(payload.vouchers) ? payload.vouchers : [];
  const rows: IssuedOneTimeVoucherRow[] = [];
  const ledgerItems: InstitutionalVoucherLedgerItem[] = [];
  const nowIso = new Date().toISOString();

  for (let i = 0; i < generatedCodes.length; i += 1) {
    const generated = generatedCodes[i]!;
    const dbRow =
      rawVouchers[i] && typeof rawVouchers[i] === 'object'
        ? (rawVouchers[i] as Record<string, unknown>)
        : {};

    const id =
      typeof dbRow.id === 'string'
        ? dbRow.id
        : `issued-${Date.now()}-${i + 1}`;
    const grantedPillars = sanitizeCurriculumPillars(
      Array.isArray(dbRow.granted_pillars)
        ? dbRow.granted_pillars.map((value) => String(value))
        : [...bundleMeta.grantedPillars]
    );
    const createdAt =
      typeof dbRow.created_at === 'string' ? dbRow.created_at : nowIso;
    const resolvedExpiresAt =
      typeof dbRow.expires_at === 'string'
        ? dbRow.expires_at
        : normalizedExpiresAt;
    const rawStatus =
      typeof dbRow.status === 'string' ? dbRow.status : 'active';
    const status: VoucherStatus =
      rawStatus === 'exhausted' || rawStatus === 'revoked'
        ? rawStatus
        : 'active';

    rows.push({
      id,
      code: generated.code,
      codePrefix: generated.codePrefix,
      bundleId: input.bundleId,
      grantedPillars,
      durationDays,
      maxRedemptions,
      expiresAt: resolvedExpiresAt,
      createdAt,
    });

    ledgerItems.push({
      id,
      codePrefix: generated.codePrefix,
      bundleId: input.bundleId,
      grantedPillars,
      durationDays,
      maxRedemptions,
      redemptionsCount:
        typeof dbRow.redemptions_count === 'number'
          ? dbRow.redemptions_count
          : 0,
      expiresAt: resolvedExpiresAt,
      status,
      createdAt,
    });
  }

  revalidateTeacherCommercialPath();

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
 * Authenticated coordinator-only Server Action to revoke an active campus
 * access voucher immediately via `revoke_school_access_voucher(p_voucher_id)`.
 */
export async function revokeSchoolAccessVoucherAction(
  input: RevokeSchoolAccessVoucherInput
): Promise<RevokeSchoolAccessVoucherResult> {
  const voucherId = String(input?.voucherId ?? '').trim();
  if (!voucherId) {
    return {
      ok: false,
      errorCode: 'VOUCHER_NOT_FOUND',
      error: 'Missing voucher identifier.',
    };
  }

  const isConfigured = isSupabaseServerConfigured();
  if (!isConfigured) {
    if (process.env.NODE_ENV === 'production') {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Voucher revocation service is not configured.',
      };
    }

    const previewUserId = getDevPreviewCommercialStore().activePreviewUserId;
    const limit = await checkDistributedRateLimit(
      `revoke-voucher:${previewUserId}`,
      VOUCHER_REVOKE_MAX_ATTEMPTS,
      VOUCHER_REVOKE_WINDOW_MS
    );
    if (!limit.allowed) {
      return {
        ok: false,
        errorCode: 'RATE_LIMITED',
        error: 'Too many revocation requests. Please try again shortly.',
        retryAfterSec: limit.retryAfterSec,
      };
    }

    const previewResult = revokeVoucherInDevPreviewStore({ voucherId });
    if (previewResult.ok) {
      revalidateTeacherCommercialPath();
    }
    return previewResult;
  }

  if (!UUID_V4_LOOSE_RE.test(voucherId)) {
    return {
      ok: false,
      errorCode: 'VOUCHER_NOT_FOUND',
      error: 'Invalid voucher identifier.',
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      errorCode: 'UNAUTHENTICATED',
      error: 'Please sign in as a campus coordinator to revoke vouchers.',
    };
  }

  const limit = await checkDistributedRateLimit(
    `revoke-voucher:${user.id}`,
    VOUCHER_REVOKE_MAX_ATTEMPTS,
    VOUCHER_REVOKE_WINDOW_MS
  );
  if (!limit.allowed) {
    return {
      ok: false,
      errorCode: 'RATE_LIMITED',
      error: 'Too many revocation requests. Please wait a moment and try again.',
      retryAfterSec: limit.retryAfterSec,
    };
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    'revoke_school_access_voucher',
    {
      p_voucher_id: voucherId,
    }
  );

  if (rpcError) {
    if (isMissingCommercialTableError(rpcError)) {
      return {
        ok: false,
        errorCode: 'MIGRATION_PENDING',
        error:
          'Coordinator voucher revocation requires Migration 0017 to be applied.',
      };
    }
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to revoke that voucher right now. Please try again.',
    };
  }

  if (!rpcData || typeof rpcData !== 'object' || Array.isArray(rpcData)) {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unexpected response from voucher revocation service.',
    };
  }

  const payload = rpcData as Record<string, unknown>;
  if (payload.ok !== true) {
    const mapped = mapRevokeRpcErrorCode(String(payload.error_code ?? ''));
    return {
      ok: false,
      errorCode: mapped.errorCode,
      error: mapped.error,
    };
  }

  revalidateTeacherCommercialPath();

  return {
    ok: true,
    voucherId,
    alreadyRevoked: payload.already_revoked === true,
  };
}
