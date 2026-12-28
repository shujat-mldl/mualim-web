import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  classifyStaffSignInAccountState,
  extractTrustedAppMetadataRole,
} from '@/lib/admin/auth';
import { listAllSupabaseAuthUsers } from '@/lib/admin/queries';
import { validateDirectEmailAddress } from '@/lib/auth/student-identifier';
import {
  checkDistributedRateLimit,
  getClientIpFromRequest,
} from '@/lib/rate-limit';
import {
  DIRECT_POOL_SCHOOL_CODE,
  MUALIM_HQ_SCHOOL_CODE,
  MUALIM_HQ_SCHOOL_ID,
  type SystemUserRole,
  type TenantKind,
} from '@/types/commercial';

export { classifyStaffSignInAccountState };

export const dynamic = 'force-dynamic';

const MAX_STAFF_SIGNIN_DIAG_ATTEMPTS = 15;
const STAFF_SIGNIN_DIAG_WINDOW_MS = 15 * 60 * 1000;

const staffSignInRequestSchema = z.object({
  email: z.string().trim().min(5, 'Please enter a valid email address.'),
  audience: z.enum(['mualim_staff', 'teacher', 'auto_email_fallback']),
});

function normalizeRole(raw: unknown): SystemUserRole | null {
  if (typeof raw !== 'string') return null;
  const candidate = raw.trim().toLowerCase();
  if (
    candidate === 'student' ||
    candidate === 'teacher' ||
    candidate === 'coordinator' ||
    candidate === 'mualim_staff' ||
    candidate === 'super_admin'
  ) {
    return candidate;
  }
  return null;
}

function inferTenantKind(
  rawKind: unknown,
  schoolCode: string | null | undefined
): TenantKind | null {
  if (
    rawKind === 'school' ||
    rawKind === 'independent_pool' ||
    rawKind === 'mualim_hq'
  ) {
    return rawKind;
  }
  const upper = (schoolCode ?? '').trim().toUpperCase();
  if (!upper) return null;
  if (upper === DIRECT_POOL_SCHOOL_CODE) return 'independent_pool';
  if (upper === MUALIM_HQ_SCHOOL_CODE) return 'mualim_hq';
  return 'school';
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIpFromRequest(request);
  const limit = await checkDistributedRateLimit(
    `staff-signin:${clientIp}`,
    MAX_STAFF_SIGNIN_DIAG_ATTEMPTS,
    STAFF_SIGNIN_DIAG_WINDOW_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        ok: false,
        code: 'RATE_LIMITED',
        error: `Too many sign-in verification attempts from this network. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and retry.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: 'VALIDATION_ERROR', error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = staffSignInRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error:
          parsed.error.issues[0]?.message ??
          'Please enter a valid email address and portal audience.',
      },
      { status: 400 }
    );
  }

  let normalizedEmail: string;
  try {
    normalizedEmail = validateDirectEmailAddress(parsed.data.email);
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error:
          err instanceof Error
            ? err.message
            : 'Please enter a valid email address.',
      },
      { status: 400 }
    );
  }

  const audience = parsed.data.audience;

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    const fallbackDecision = classifyStaffSignInAccountState({
      audience,
      email: normalizedEmail,
      authExists: true,
      emailConfirmed: true,
      effectiveRole:
        audience === 'mualim_staff'
          ? 'mualim_staff'
          : audience === 'teacher'
            ? 'teacher'
            : null,
      tenantKind: null,
    });
    return NextResponse.json(
      {
        ok: true,
        status: fallbackDecision.status,
        actualRole: null,
        message: fallbackDecision.message,
      },
      { status: 200 }
    );
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '@/lib/supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();
    const authUsers = await listAllSupabaseAuthUsers(supabaseAdmin);

    const authUser =
      authUsers.find(
        (u) =>
          typeof u.email === 'string' &&
          u.email.trim().toLowerCase() === normalizedEmail
      ) ?? null;

    if (!authUser) {
      const notFound = classifyStaffSignInAccountState({
        audience,
        email: normalizedEmail,
        authExists: false,
        emailConfirmed: false,
        effectiveRole: null,
        tenantKind: null,
      });
      return NextResponse.json(
        {
          ok: true,
          status: notFound.status,
          actualRole: null,
          message: notFound.message,
        },
        { status: 200 }
      );
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id, role, school_id, full_name')
      .eq('id', authUser.id)
      .maybeSingle();

    let school: {
      id: string;
      code: string;
      tenant_kind?: string | null;
    } | null = null;

    if (profile?.school_id) {
      const schoolRes = await supabaseAdmin
        .from('schools')
        .select('id, code, tenant_kind')
        .eq('id', profile.school_id)
        .maybeSingle();
      if (!schoolRes.error && schoolRes.data) {
        school = schoolRes.data;
      } else {
        const legacySchoolRes = await supabaseAdmin
          .from('schools')
          .select('id, code')
          .eq('id', profile.school_id)
          .maybeSingle();
        if (legacySchoolRes.data) {
          school = legacySchoolRes.data;
        }
      }
    }

    const profileRole = normalizeRole(profile?.role);
    const trustedAppRole = extractTrustedAppMetadataRole(
      authUser.app_metadata ?? undefined
    );

    const isLegacyDesyncedHqStaff =
      !trustedAppRole &&
      (!profile || profileRole === 'student' || !authUser.email_confirmed_at) &&
      typeof authUser.user_metadata?.role === 'string' &&
      authUser.user_metadata.role.trim().toLowerCase() === 'mualim_staff' &&
      (profile?.school_id === MUALIM_HQ_SCHOOL_ID ||
        school?.code?.trim().toUpperCase() === MUALIM_HQ_SCHOOL_CODE ||
        (typeof authUser.user_metadata?.school_code === 'string' &&
          authUser.user_metadata.school_code.trim().toUpperCase() ===
            MUALIM_HQ_SCHOOL_CODE));

    const effectiveRole: SystemUserRole | null =
      profileRole === 'super_admin'
        ? 'super_admin'
        : trustedAppRole ??
          (isLegacyDesyncedHqStaff ? 'mualim_staff' : profileRole);

    const tenantKind =
      inferTenantKind(school?.tenant_kind, school?.code) ??
      (effectiveRole === 'mualim_staff' || effectiveRole === 'super_admin'
        ? 'mualim_hq'
        : null);

    // Self-heal missing or desynced public.profiles row for server-provisioned staff/teachers
    const isServerProvisioned =
      effectiveRole === 'mualim_staff' ||
      effectiveRole === 'super_admin' ||
      effectiveRole === 'teacher' ||
      effectiveRole === 'coordinator';

    if (isServerProvisioned && (!profile || profileRole !== effectiveRole)) {
      const appSchoolId =
        typeof authUser.app_metadata?.school_id === 'string'
          ? authUser.app_metadata.school_id.trim()
          : '';
      const targetSchoolId =
        profile?.school_id ||
        appSchoolId ||
        (effectiveRole === 'mualim_staff' || effectiveRole === 'super_admin'
          ? MUALIM_HQ_SCHOOL_ID
          : '');
      if (targetSchoolId) {
        const resolvedFullName =
          profile?.full_name?.trim() ||
          (typeof authUser.user_metadata?.full_name === 'string'
            ? authUser.user_metadata.full_name.trim()
            : '') ||
          (effectiveRole === 'mualim_staff'
            ? 'Mualim Staff'
            : effectiveRole === 'super_admin'
              ? 'Mualim Super Admin'
              : 'School Teacher');
        await supabaseAdmin
          .from('profiles')
          .upsert(
            {
              id: authUser.id,
              school_id: targetSchoolId,
              role: effectiveRole,
              full_name: resolvedFullName,
              cohort_label:
                effectiveRole === 'mualim_staff'
                  ? 'Mualim Staff'
                  : effectiveRole === 'super_admin'
                    ? 'Administration'
                    : 'Faculty',
              urdu_support: false,
            },
            { onConflict: 'id' }
          )
          .then(
            () => null,
            () => null
          );
      }
    }

    const emailConfirmed = Boolean(authUser.email_confirmed_at);
    const decision = classifyStaffSignInAccountState({
      audience,
      email: normalizedEmail,
      authExists: true,
      emailConfirmed,
      effectiveRole,
      tenantKind,
    });

    if (decision.status === 'needs_confirmation_repair') {
      await supabaseAdmin.auth.admin
        .updateUserById(authUser.id, { email_confirm: true })
        .catch(() => null);
      return NextResponse.json(
        {
          ok: true,
          status: 'repaired_retry_signin',
          actualRole: effectiveRole,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        status: decision.status,
        actualRole: effectiveRole,
        message: decision.message,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: 'SERVER_ERROR',
        error: 'Unable to diagnose sign-in credentials right now. Please retry.',
      },
      { status: 500 }
    );
  }
}
