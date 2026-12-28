import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { resolveAuthenticatedSessionContext } from '@/lib/admin/auth';
import {
  DEVICE_COOKIE_MAX_AGE_SEC,
  authorizeSchoolLabWorkstation,
  verifyActiveLabWorkstationFromCookie,
} from '@/lib/admin/device-guard';
import {
  checkDistributedRateLimit,
  getClientIpFromRequest,
} from '@/lib/rate-limit';
import { LAB_STATION_COOKIE_NAME } from '@/types/commercial';

export const dynamic = 'force-dynamic';

const MAX_LAB_AUTH_ATTEMPTS_PER_WINDOW = 20;
const LAB_AUTH_WINDOW_MS = 15 * 60 * 1000;

const authorizeLabWorkstationBodySchema = z.object({
  schoolCode: z
    .string()
    .trim()
    .min(3, 'Enter a valid School Code (e.g. LHR-094).')
    .max(24, 'School Code is too long.'),
  stationLabel: z
    .string()
    .trim()
    .min(2, 'Enter a computer label (e.g. Lab-PC-01).')
    .max(64, 'Computer label must be 64 characters or fewer.'),
  labSetupPin: z.string().trim().max(32).optional(),
});

export async function GET(request: NextRequest) {
  const labCookieValue = request.cookies.get(LAB_STATION_COOKIE_NAME)?.value;
  const active = await verifyActiveLabWorkstationFromCookie({ labCookieValue });

  if (!active) {
    return NextResponse.json(
      { ok: true, isAuthorizedLabPc: false },
      { status: 200 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      isAuthorizedLabPc: true,
      workstationId: active.workstationId,
      schoolId: active.schoolId,
      stationLabel: active.stationLabel,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIpFromRequest(request);
  const limit = await checkDistributedRateLimit(
    `lab-workstation:${clientIp}`,
    MAX_LAB_AUTH_ATTEMPTS_PER_WINDOW,
    LAB_AUTH_WINDOW_MS
  );
  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        ok: false,
        error: `Too many lab setup attempts from this network. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and retry.`,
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
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const parsed = authorizeLabWorkstationBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          'Please check the School Code, PIN, and Computer Label.',
      },
      { status: 400 }
    );
  }

  const callerSession = await resolveAuthenticatedSessionContext().catch(
    () => null
  );

  const result = await authorizeSchoolLabWorkstation({
    schoolCode: parsed.data.schoolCode,
    stationLabel: parsed.data.stationLabel,
    labSetupPin: parsed.data.labSetupPin,
    callerSession,
  });

  if (!result.ok) {
    const status =
      result.errorCode === 'VALIDATION_ERROR'
        ? 400
        : result.errorCode === 'SCHOOL_NOT_FOUND'
          ? 404
          : result.errorCode === 'INVALID_LAB_SETUP_PIN' ||
              result.errorCode === 'SCHOOL_INACTIVE'
            ? 403
            : 500;
    return NextResponse.json(
      { ok: false, code: result.errorCode, error: result.error },
      { status }
    );
  }

  const response = NextResponse.json(
    {
      ok: true,
      workstationId: result.workstationId,
      schoolId: result.schoolId,
      schoolCode: result.schoolCode,
      schoolName: result.schoolName,
      stationLabel: result.stationLabel,
    },
    { status: 201 }
  );

  response.cookies.set(LAB_STATION_COOKIE_NAME, result.cookieValue, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DEVICE_COOKIE_MAX_AGE_SEC,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set(LAB_STATION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}
