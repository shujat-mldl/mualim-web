'use server';

import { revalidatePath } from 'next/cache';
import { sanitizeCurriculumPillars } from '@/lib/commercial/entitlement-kernel';
import {
  getDevPreviewCommercialStore,
  isMissingCommercialTableError,
  redeemVoucherInDevPreviewStore,
} from '@/lib/commercial/queries';
import {
  hashVoucherCodeSha256,
  validateVoucherCodeChecksum,
  type VoucherValidationErrorCode,
} from '@/lib/commercial/voucher-codec';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import type {
  CurriculumPillarId,
  VoucherBundleId,
} from '@/types/commercial';

const VOUCHER_REDEEM_MAX_ATTEMPTS = 15;
const VOUCHER_REDEEM_WINDOW_MS = 15 * 60 * 1000;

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
