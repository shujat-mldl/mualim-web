import { NextResponse } from 'next/server';
import {
  MAX_SCHOOL_LOOKUPS_PER_WINDOW,
  SCHOOL_LOOKUP_WINDOW_MS,
} from '@/lib/auth/student-identifier';
import { sanitizeCurriculumPillars } from '@/lib/commercial/entitlement-kernel';
import {
  getDevPreviewCommercialStore,
  isMissingCommercialTableError,
} from '@/lib/commercial/queries';
import {
  verifySchoolRequestSchema,
  verifySchoolResponseSchema,
} from '@/lib/groq/schemas';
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
  { id: string; code: string; name: string; sharedLabTimeoutSec: number }
> = {
  'LHR-094': {
    id: '00000000-0000-4000-8000-000000000094',
    code: 'LHR-094',
    name: 'Model Secondary School, Lahore',
    sharedLabTimeoutSec: 600,
  },
  [DIRECT_POOL_SCHOOL_CODE]: {
    id: DIRECT_POOL_SCHOOL_ID,
    code: DIRECT_POOL_SCHOOL_CODE,
    name: DIRECT_POOL_SCHOOL_NAME,
    sharedLabTimeoutSec: 1800,
  },
};

function evaluateLicenseAvailability(license: {
  status: string;
  seat_limit: number;
  seats_used: number;
  expires_at: string | null;
}): { allowed: true; seatsRemaining: number } | { allowed: false; code: 'LICENSE_EXPIRED' | 'SEAT_LIMIT_REACHED'; error: string } {
  const nowMs = Date.now();
  const expiresMs = license.expires_at ? Date.parse(license.expires_at) : null;
  const isPastExpiry =
    expiresMs !== null && Number.isFinite(expiresMs) && expiresMs < nowMs;

  if (
    license.status === 'expired' ||
    license.status === 'suspended' ||
    (isPastExpiry && license.status !== 'grace_period')
  ) {
    return {
      allowed: false,
      code: 'LICENSE_EXPIRED',
      error:
        'This institution license is currently expired or suspended. Please contact your school coordinator.',
    };
  }

  if (license.seats_used >= license.seat_limit) {
    return {
      allowed: false,
      code: 'SEAT_LIMIT_REACHED',
      error:
        'All licensed student seats for this institution are currently allocated. Ask your coordinator to expand seat capacity.',
    };
  }

  return {
    allowed: true,
    seatsRemaining: Math.max(0, license.seat_limit - license.seats_used),
  };
}

export async function POST(request: Request) {
  const clientIp = getClientIpFromRequest(request);
  const limit = await checkDistributedRateLimit(
    `verify-school:${clientIp}`,
    MAX_SCHOOL_LOOKUPS_PER_WINDOW,
    SCHOOL_LOOKUP_WINDOW_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        error: `Too many school code attempts from this school network. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and try again.`,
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

  const parsed = verifySchoolRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? 'Please enter a valid school code.',
      },
      { status: 400 }
    );
  }

  const { schoolCode } = parsed.data;

  if (
    !isSupabaseServerConfigured() ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        {
          error:
            'School verification service is not configured. Please contact your administrator.',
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
      const check = evaluateLicenseAvailability({
        status: previewLicense.status,
        seat_limit: previewLicense.seatLimit,
        seats_used: previewLicense.seatsUsed,
        expires_at: previewLicense.expiresAt,
      });
      if (!check.allowed) {
        return NextResponse.json(
          { error: check.error, code: check.code },
          { status: 403 }
        );
      }

      const validated = verifySchoolResponseSchema.parse({
        ...previewSchool,
        planTier: previewLicense.planTier,
        allowedPillars: [...previewLicense.allowedPillars],
        seatsRemaining: check.seatsRemaining,
        isDirectPool: schoolCode === DIRECT_POOL_SCHOOL_CODE,
      });
      return NextResponse.json(validated, { status: 200 });
    }

    const validated = verifySchoolResponseSchema.parse({
      ...previewSchool,
      isDirectPool: schoolCode === DIRECT_POOL_SCHOOL_CODE,
    });
    return NextResponse.json(validated, { status: 200 });
  }

  try {
    const supabase = createSupabaseServiceRoleClient();
    const { data, error } = await supabase
      .from('schools')
      .select('id, code, name, shared_lab_timeout_sec')
      .eq('code', schoolCode)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: 'Unable to verify school code right now. Please retry.' },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: 'No school found for that code. Check with your lab teacher.' },
        { status: 404 }
      );
    }

    let licenseExtras: {
      planTier?:
        | 'pilot_all_access'
        | 'school_olevel_core'
        | 'medical_college_oet'
        | 'university_career_ielts'
        | 'enterprise_all_pillars'
        | 'direct_b2c_pool';
      allowedPillars?: Array<
        'core_fluency' | 'olevel' | 'ielts' | 'oet' | 'career'
      >;
      seatsRemaining?: number;
      isDirectPool: boolean;
    } = {
      isDirectPool: data.code.toUpperCase() === DIRECT_POOL_SCHOOL_CODE,
    };

    const { data: licenseRow, error: licenseError } = await supabase
      .from('school_licenses')
      .select(
        'plan_tier, status, allowed_pillars, seat_limit, seats_used, expires_at'
      )
      .eq('school_id', data.id)
      .maybeSingle();

    if (licenseError && !isMissingCommercialTableError(licenseError)) {
      return NextResponse.json(
        {
          error:
            'Unable to verify institution license status right now. Please retry.',
        },
        { status: 500 }
      );
    }

    if (!licenseError && licenseRow) {
      const availability = evaluateLicenseAvailability({
        status: licenseRow.status,
        seat_limit: licenseRow.seat_limit,
        seats_used: licenseRow.seats_used,
        expires_at: licenseRow.expires_at,
      });

      if (!availability.allowed) {
        return NextResponse.json(
          { error: availability.error, code: availability.code },
          { status: 403 }
        );
      }

      licenseExtras = {
        planTier: licenseRow.plan_tier,
        allowedPillars: sanitizeCurriculumPillars(licenseRow.allowed_pillars),
        seatsRemaining: availability.seatsRemaining,
        isDirectPool: data.code.toUpperCase() === DIRECT_POOL_SCHOOL_CODE,
      };
    }

    const safeProjection = verifySchoolResponseSchema.parse({
      id: data.id,
      code: data.code,
      name: data.name,
      sharedLabTimeoutSec: data.shared_lab_timeout_sec,
      ...licenseExtras,
    });

    return NextResponse.json(safeProjection, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'School verification service is temporarily unavailable.' },
      { status: 500 }
    );
  }
}
