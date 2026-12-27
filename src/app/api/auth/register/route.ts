import { NextResponse } from 'next/server';
import {
  MAX_REGISTRATIONS_PER_WINDOW,
  REGISTRATION_WINDOW_MS,
  normalizeStudentLoginEmail,
  registerStudentRequestSchema,
} from '@/lib/auth/student-identifier';
import {
  getDevPreviewCommercialStore,
  isMissingCommercialTableError,
} from '@/lib/commercial/queries';
import {
  checkDistributedRateLimit,
  getClientIpFromRequest,
} from '@/lib/rate-limit';
import {
  createSupabaseServiceRoleClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import {
  DIRECT_POOL_SCHOOL_CODE,
  DIRECT_POOL_SCHOOL_ID,
  DIRECT_POOL_SCHOOL_NAME,
} from '@/types/commercial';

const LOCAL_PREVIEW_SCHOOLS: Record<
  string,
  { id: string; code: string; name: string }
> = {
  'LHR-094': {
    id: '00000000-0000-4000-8000-000000000094',
    code: 'LHR-094',
    name: 'Model Secondary School, Lahore',
  },
  [DIRECT_POOL_SCHOOL_CODE]: {
    id: DIRECT_POOL_SCHOOL_ID,
    code: DIRECT_POOL_SCHOOL_CODE,
    name: DIRECT_POOL_SCHOOL_NAME,
  },
};

function isDuplicateAuthUserError(error: {
  code?: string;
  status?: number;
  message?: string;
}): boolean {
  const code = (error.code ?? '').toLowerCase();
  const message = (error.message ?? '').toLowerCase();
  return (
    code === 'email_exists' ||
    code === 'user_already_exists' ||
    error.status === 409 ||
    message.includes('already been registered') ||
    message.includes('already exists') ||
    message.includes('email_exists') ||
    message.includes('duplicate')
  );
}

function isMissingLicenseRpcError(error: unknown): boolean {
  if (isMissingCommercialTableError(error)) return true;
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: string; message?: string };
  const code = String(e.code ?? '');
  return code === '42883' || code === 'PGRST202';
}

async function releaseClaimedSeatSafely(
  supabaseAdmin: ReturnType<typeof createSupabaseServiceRoleClient>,
  schoolId: string
): Promise<void> {
  try {
    await supabaseAdmin.rpc('release_school_license_seat', {
      p_school_id: schoolId,
    });
  } catch {
    // Best-effort seat rollback so failed registrations never leak capacity.
  }
}

export async function POST(request: Request) {
  const clientIp = getClientIpFromRequest(request);
  const limit = await checkDistributedRateLimit(
    `register:${clientIp}`,
    MAX_REGISTRATIONS_PER_WINDOW,
    REGISTRATION_WINDOW_MS
  );

  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `Too many account creation attempts from this school network. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and try again.`,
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
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = registerStudentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Please check your registration details and try again.',
      },
      { status: 400 }
    );
  }

  const { schoolCode, fullName, cohortLabel, identifier, password } =
    parsed.data;

  if (
    !isSupabaseServerConfigured() ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        {
          error:
            'Student registration service is not configured. Please contact your school lab administrator.',
        },
        { status: 503 }
      );
    }

    const previewSchool = LOCAL_PREVIEW_SCHOOLS[schoolCode];
    if (!previewSchool) {
      return NextResponse.json(
        {
          error:
            'School code not recognized. Use LHR-094 or IND-DIRECT for local development preview or configure Supabase credentials.',
        },
        { status: 404 }
      );
    }

    const previewLicense =
      getDevPreviewCommercialStore().licensesBySchoolCode[schoolCode];
    if (previewLicense) {
      const nowMs = Date.now();
      const expMs = previewLicense.expiresAt
        ? Date.parse(previewLicense.expiresAt)
        : null;
      const isPastExpiry =
        expMs !== null && Number.isFinite(expMs) && expMs < nowMs;
      if (
        previewLicense.status === 'expired' ||
        previewLicense.status === 'suspended' ||
        (isPastExpiry && previewLicense.status !== 'grace_period')
      ) {
        return NextResponse.json(
          {
            error:
              'This institution license has expired or been suspended. Please contact your school coordinator.',
            code: 'LICENSE_EXPIRED',
          },
          { status: 403 }
        );
      }
      if (previewLicense.seatsUsed >= previewLicense.seatLimit) {
        return NextResponse.json(
          {
            error:
              'All licensed student seats for this institution are currently allocated. Ask your coordinator to expand seat capacity.',
            code: 'SEAT_LIMIT_REACHED',
          },
          { status: 403 }
        );
      }
    }

    let previewEmail: string;
    try {
      previewEmail = normalizeStudentLoginEmail(identifier, previewSchool.code);
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : 'Please enter a valid Student ID or school email.',
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { ok: true, email: previewEmail, mode: 'dev_preview' },
      { status: 201 }
    );
  }

  let supabaseAdmin: ReturnType<typeof createSupabaseServiceRoleClient> | null =
    null;
  let claimedSchoolId: string | null = null;

  try {
    supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: school, error: schoolError } = await supabaseAdmin
      .from('schools')
      .select('id, code, name')
      .eq('code', schoolCode)
      .maybeSingle();

    if (schoolError) {
      return NextResponse.json(
        { error: 'Unable to verify school code right now. Please retry.' },
        { status: 500 }
      );
    }

    if (!school) {
      return NextResponse.json(
        { error: 'No school found for that code. Check with your lab teacher.' },
        { status: 404 }
      );
    }

    let email: string;
    try {
      email = normalizeStudentLoginEmail(identifier, school.code);
    } catch (error) {
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : 'Please enter a valid Student ID or school email.',
        },
        { status: 400 }
      );
    }

    // Atomic FOR UPDATE seat-claim gate (gracefully skipped pre-Migration 0016)
    const { data: seatClaimRaw, error: seatClaimError } =
      await supabaseAdmin.rpc('claim_school_license_seat', {
        p_school_id: school.id,
      });

    if (seatClaimError) {
      if (!isMissingLicenseRpcError(seatClaimError)) {
        return NextResponse.json(
          {
            error:
              'Unable to verify institution seat capacity right now. Please try again.',
          },
          { status: 500 }
        );
      }
    } else if (
      seatClaimRaw &&
      typeof seatClaimRaw === 'object' &&
      !Array.isArray(seatClaimRaw)
    ) {
      const claim = seatClaimRaw as {
        allowed?: boolean;
        reason?: string;
        mode?: string;
      };
      if (claim.allowed === false) {
        const reason = claim.reason ?? 'SEAT_LIMIT_REACHED';
        const errorMessage =
          reason === 'LICENSE_EXPIRED'
            ? 'This institution license has expired or been suspended. Please contact your school coordinator.'
            : 'All licensed student seats for this institution are currently allocated. Ask your coordinator to expand seat capacity.';
        return NextResponse.json(
          { error: errorMessage, code: reason },
          { status: 403 }
        );
      }
      if (claim.mode !== 'unlicensed_pilot_default') {
        claimedSchoolId = school.id;
      }
    }

    const { data: createdData, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          school_id: school.id,
          school_code: school.code,
          full_name: fullName,
          cohort_label: cohortLabel,
        },
      });

    if (createError) {
      if (claimedSchoolId) {
        await releaseClaimedSeatSafely(supabaseAdmin, claimedSchoolId);
        claimedSchoolId = null;
      }

      if (isDuplicateAuthUserError(createError)) {
        return NextResponse.json(
          {
            error:
              'An account with this Student ID or email already exists. Switch to Sign In to log in.',
          },
          { status: 409 }
        );
      }

      const lowerMsg = (createError.message ?? '').toLowerCase();
      if (lowerMsg.includes('password')) {
        return NextResponse.json(
          {
            error:
              'Password does not meet security requirements. Use at least 8 characters.',
          },
          { status: 400 }
        );
      }
      if (lowerMsg.includes('email')) {
        return NextResponse.json(
          { error: 'Please enter a valid Student ID or school email.' },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          error:
            'Unable to create your student account right now. Please try again.',
        },
        { status: 500 }
      );
    }

    const createdUser = createdData.user;
    if (!createdUser) {
      if (claimedSchoolId) {
        await releaseClaimedSeatSafely(supabaseAdmin, claimedSchoolId);
        claimedSchoolId = null;
      }
      return NextResponse.json(
        {
          error:
            'Unable to create your student account right now. Please try again.',
        },
        { status: 500 }
      );
    }

    // Guarantee public.profiles row exists immediately before client sign-in/redirect
    const { error: profileError } = await supabaseAdmin.from('profiles').upsert(
      {
        id: createdUser.id,
        school_id: school.id,
        full_name: fullName,
        cohort_label: cohortLabel,
        urdu_support: false,
      },
      {
        onConflict: 'id',
        ignoreDuplicates: true,
      }
    );

    if (profileError) {
      // Best-effort cleanup of orphaned auth user and reserved seat so student can retry cleanly
      try {
        await supabaseAdmin.auth.admin.deleteUser(createdUser.id);
      } catch {
        // Ignore cleanup failure; server error is returned below.
      }
      if (claimedSchoolId) {
        await releaseClaimedSeatSafely(supabaseAdmin, claimedSchoolId);
        claimedSchoolId = null;
      }
      return NextResponse.json(
        {
          error:
            'Unable to finish setting up your student profile. Please try again or ask your lab teacher.',
        },
        { status: 500 }
      );
    }

    claimedSchoolId = null;
    return NextResponse.json({ ok: true, email }, { status: 201 });
  } catch {
    if (supabaseAdmin && claimedSchoolId) {
      await releaseClaimedSeatSafely(supabaseAdmin, claimedSchoolId);
    }
    return NextResponse.json(
      { error: 'Student registration service is temporarily unavailable.' },
      { status: 500 }
    );
  }
}
