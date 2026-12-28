import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  bootstrapFirstSuperAdminAccount,
  checkAnySuperAdminExists,
} from '@/lib/admin/auth';
import {
  checkDistributedRateLimit,
  getClientIpFromRequest,
} from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const MAX_BOOTSTRAP_ATTEMPTS_PER_WINDOW = 10;
const BOOTSTRAP_WINDOW_MS = 15 * 60 * 1000;

const adminBootstrapBodySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(80, 'Full name must be 80 characters or fewer.'),
  email: z.string().trim().min(5, 'Please enter a valid Super Admin email.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(72, 'Password must be 72 characters or fewer.'),
});

export async function GET() {
  const check = await checkAnySuperAdminExists();
  return NextResponse.json(
    {
      ok: true,
      allowFirstTimeBootstrap: !check.exists,
      migration0018Ready: check.migration0018Ready,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIpFromRequest(request);
  const limit = await checkDistributedRateLimit(
    `admin-bootstrap:${clientIp}`,
    MAX_BOOTSTRAP_ATTEMPTS_PER_WINDOW,
    BOOTSTRAP_WINDOW_MS
  );

  if (!limit.allowed) {
    const minutes = Math.max(1, Math.ceil(limit.retryAfterSec / 60));
    return NextResponse.json(
      {
        ok: false,
        error: `Too many Super Admin setup attempts from this network. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and retry.`,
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

  const parsed = adminBootstrapBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        code: 'VALIDATION_ERROR',
        error:
          parsed.error.issues[0]?.message ??
          'Please check the Super Admin name, email, and password.',
      },
      { status: 400 }
    );
  }

  const result = await bootstrapFirstSuperAdminAccount({
    fullName: parsed.data.fullName,
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (!result.ok) {
    const status =
      result.errorCode === 'BOOTSTRAP_LOCKED'
        ? 403
        : result.errorCode === 'VALIDATION_ERROR'
          ? 400
          : result.errorCode === 'EXISTING_EMAIL_PASSWORD_MISMATCH'
            ? 401
            : result.errorCode === 'MIGRATION_0018_REQUIRED'
              ? 409
              : 500;

    return NextResponse.json(
      {
        ok: false,
        code: result.errorCode,
        error: result.error,
      },
      { status }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      email: result.email,
    },
    { status: 201 }
  );
}
