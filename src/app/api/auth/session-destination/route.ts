import { NextResponse } from 'next/server';
import {
  resolveAuthenticatedSessionContext,
  resolveDestinationForRole,
} from '@/lib/admin/auth';

export const dynamic = 'force-dynamic';

async function handleSessionDestination() {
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

  return NextResponse.json(
    {
      ok: true,
      role: ctx.role,
      tenantKind: ctx.tenantKind,
      schoolCode: ctx.schoolCode,
      schoolName: ctx.schoolName,
      destination: resolveDestinationForRole(ctx.role),
    },
    { status: 200 }
  );
}

export async function GET() {
  return handleSessionDestination();
}

export async function POST() {
  return handleSessionDestination();
}
