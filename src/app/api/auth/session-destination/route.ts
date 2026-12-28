import { NextResponse, type NextRequest } from 'next/server';
import {
  resolveAuthenticatedSessionContext,
  resolveDestinationForRole,
} from '@/lib/admin/auth';
import {
  DEVICE_COOKIE_MAX_AGE_SEC,
  verifyOrBindSchoolStudentDevice,
} from '@/lib/admin/device-guard';
import {
  LAB_STATION_COOKIE_NAME,
  PERSONAL_DEVICE_COOKIE_NAME,
} from '@/types/commercial';

export const dynamic = 'force-dynamic';

async function handleSessionDestination(request: NextRequest) {
  const ctx = await resolveAuthenticatedSessionContext();

  if (!ctx) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required.' },
      { status: 401 }
    );
  }

  if (
    !ctx.isSchoolActive &&
    ctx.role !== 'super_admin' &&
    ctx.role !== 'mualim_staff'
  ) {
    return NextResponse.json(
      {
        ok: false,
        code: 'SCHOOL_INACTIVE',
        error:
          'This school is currently paused. Please contact your school teacher or Mualim support.',
      },
      { status: 403 }
    );
  }

  const deviceDecision = await verifyOrBindSchoolStudentDevice({
    session: ctx,
    labCookieValue: request.cookies.get(LAB_STATION_COOKIE_NAME)?.value,
    personalCookieValue: request.cookies.get(PERSONAL_DEVICE_COOKIE_NAME)
      ?.value,
    userAgent: request.headers.get('user-agent'),
  });

  if (!deviceDecision.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: deviceDecision.code,
        boundDeviceLabel: deviceDecision.boundDeviceLabel,
        boundAt: deviceDecision.boundAt,
        error: deviceDecision.error,
      },
      { status: 403 }
    );
  }

  const response = NextResponse.json(
    {
      ok: true,
      role: ctx.role,
      tenantKind: ctx.tenantKind,
      schoolCode: ctx.schoolCode,
      schoolName: ctx.schoolName,
      destination: resolveDestinationForRole(ctx.role),
      deviceMode: deviceDecision.mode,
      stationLabel: deviceDecision.stationLabel ?? null,
    },
    { status: 200 }
  );

  if (deviceDecision.setPersonalDeviceCookieValue) {
    response.cookies.set(
      PERSONAL_DEVICE_COOKIE_NAME,
      deviceDecision.setPersonalDeviceCookieValue,
      {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: DEVICE_COOKIE_MAX_AGE_SEC,
      }
    );
  }

  return response;
}

export async function GET(request: NextRequest) {
  return handleSessionDestination(request);
}

export async function POST(request: NextRequest) {
  return handleSessionDestination(request);
}
