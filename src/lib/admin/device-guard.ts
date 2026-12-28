import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import {
  DIRECT_POOL_SCHOOL_CODE,
  LAB_STATION_COOKIE_NAME,
  MUALIM_HQ_SCHOOL_CODE,
  PERSONAL_DEVICE_COOKIE_NAME,
  UNBOUND_RESET_DEVICE_SHA256,
  type DeviceAccessDecision,
} from '../../types/commercial.ts';
import {
  resolveAuthenticatedSessionContext,
  type AuthenticatedSessionContext,
} from './auth.ts';
import {
  getDevPreviewAdminStore,
  hashLabSetupPinSha256,
} from './queries.ts';

const HEX_64_RE = /^[0-9a-f]{64}$/i;
const RAW_TOKEN_RE = /^[0-9a-f]{32,128}$/i;

export const DEVICE_COOKIE_MAX_AGE_SEC = 365 * 24 * 60 * 60;

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function constantTimeHexEqual(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (!HEX_64_RE.test(normA) || !HEX_64_RE.test(normB)) {
    return false;
  }
  const bufA = Buffer.from(normA, 'hex');
  const bufB = Buffer.from(normB, 'hex');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

function resolveDeviceCookieHmacSecret(secretOverride?: string): string {
  if (secretOverride && secretOverride.trim().length > 0) {
    return secretOverride.trim();
  }
  const envSecret =
    process.env.MUALIM_DEVICE_HMAC_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    '';
  if (envSecret.length > 0) {
    return envSecret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Device guard HMAC secret (MUALIM_DEVICE_HMAC_SECRET or SUPABASE_SERVICE_ROLE_KEY) is not configured.'
    );
  }
  return 'mualim-dev-preview-device-hmac-secret-v1';
}

function isLiveServiceRoleConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

function isMissingDeviceTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as { code?: string; message?: string };
  const code = String(e.code ?? '');
  const msg = String(e.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

// ============================================================================
// 1. HMAC-SHA256 Cookie Signers & Constant-Time Verifiers
// ============================================================================

export function signPersonalDeviceCookieValue(
  rawToken: string,
  secretOverride?: string
): string {
  const normalizedToken = rawToken.trim().toLowerCase();
  const secret = resolveDeviceCookieHmacSecret(secretOverride);
  const sig = createHmac('sha256', secret)
    .update(`personal:${normalizedToken}`)
    .digest('hex');
  return `${normalizedToken}.${sig}`;
}

export function verifyPersonalDeviceCookieValue(
  cookieValue: string | null | undefined,
  secretOverride?: string
): { rawToken: string; tokenSha256: string } | null {
  if (!cookieValue) return null;
  const parts = cookieValue.trim().split('.');
  if (parts.length !== 2) return null;

  const [rawToken, providedSig] = parts;
  if (
    !rawToken ||
    !providedSig ||
    !RAW_TOKEN_RE.test(rawToken) ||
    !HEX_64_RE.test(providedSig)
  ) {
    return null;
  }

  let secret: string;
  try {
    secret = resolveDeviceCookieHmacSecret(secretOverride);
  } catch {
    return null;
  }

  const normalizedToken = rawToken.toLowerCase();
  const expectedSig = createHmac('sha256', secret)
    .update(`personal:${normalizedToken}`)
    .digest('hex');

  if (!constantTimeHexEqual(providedSig, expectedSig)) {
    return null;
  }

  return {
    rawToken: normalizedToken,
    tokenSha256: sha256Hex(normalizedToken),
  };
}

export interface LabWorkstationCookieClaims {
  workstationId: string;
  schoolId: string;
  rawToken: string;
}

export function signLabWorkstationCookieValue(
  claims: LabWorkstationCookieClaims,
  secretOverride?: string
): string {
  const workstationId = claims.workstationId.trim();
  const schoolId = claims.schoolId.trim();
  const normalizedToken = claims.rawToken.trim().toLowerCase();
  const payload = `${workstationId}.${schoolId}.${normalizedToken}`;
  const secret = resolveDeviceCookieHmacSecret(secretOverride);
  const sig = createHmac('sha256', secret)
    .update(`lab:${payload}`)
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifyLabWorkstationCookieValue(
  cookieValue: string | null | undefined,
  secretOverride?: string
): {
  workstationId: string;
  schoolId: string;
  rawToken: string;
  tokenSha256: string;
} | null {
  if (!cookieValue) return null;
  const parts = cookieValue.trim().split('.');
  if (parts.length !== 4) return null;

  const [workstationId, schoolId, rawToken, providedSig] = parts;
  if (
    !workstationId ||
    !schoolId ||
    !rawToken ||
    !providedSig ||
    workstationId.length < 4 ||
    schoolId.length < 4 ||
    !RAW_TOKEN_RE.test(rawToken) ||
    !HEX_64_RE.test(providedSig)
  ) {
    return null;
  }

  let secret: string;
  try {
    secret = resolveDeviceCookieHmacSecret(secretOverride);
  } catch {
    return null;
  }

  const normalizedToken = rawToken.toLowerCase();
  const payload = `${workstationId}.${schoolId}.${normalizedToken}`;
  const expectedSig = createHmac('sha256', secret)
    .update(`lab:${payload}`)
    .digest('hex');

  if (!constantTimeHexEqual(providedSig, expectedSig)) {
    return null;
  }

  return {
    workstationId,
    schoolId,
    rawToken: normalizedToken,
    tokenSha256: sha256Hex(normalizedToken),
  };
}

// ============================================================================
// 2. Concise Human Device Label Parser
// ============================================================================

export function parseHumanDeviceLabel(
  userAgent: string | null | undefined
): string {
  const ua = (userAgent ?? '').trim();
  if (!ua) return 'Personal Browser';

  let browser = 'Browser';
  if (/Edg(?:A|iOS)?\//i.test(ua)) {
    browser = 'Edge';
  } else if (/Firefox\/|FxiOS\//i.test(ua)) {
    browser = 'Firefox';
  } else if (/Chrome\/|CriOS\//i.test(ua)) {
    browser = 'Chrome';
  } else if (/Safari\//i.test(ua)) {
    browser = 'Safari';
  }

  let os = 'Device';
  if (/iPhone/i.test(ua)) {
    os = 'iPhone';
  } else if (/iPad/i.test(ua)) {
    os = 'iPad';
  } else if (/Android/i.test(ua)) {
    os = 'Android';
  } else if (/Windows/i.test(ua)) {
    os = 'Windows';
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    os = 'macOS';
  } else if (/Linux|CrOS/i.test(ua)) {
    os = 'Linux';
  }

  if (browser === 'Browser' && os === 'Device') {
    return 'Personal Browser';
  }
  return `${browser} on ${os}`.slice(0, 40);
}

// ============================================================================
// 3. School Lab Workstation Authorization & Active Cookie Verification
// ============================================================================

export type AuthorizeLabWorkstationResult =
  | {
      ok: true;
      workstationId: string;
      schoolId: string;
      schoolCode: string;
      schoolName: string;
      stationLabel: string;
      cookieValue: string;
    }
  | {
      ok: false;
      errorCode:
        | 'VALIDATION_ERROR'
        | 'SCHOOL_NOT_FOUND'
        | 'SCHOOL_INACTIVE'
        | 'INVALID_LAB_SETUP_PIN'
        | 'SERVER_ERROR';
      error: string;
    };

export async function authorizeSchoolLabWorkstation(params: {
  schoolCode: string;
  stationLabel: string;
  labSetupPin?: string;
  callerSession?: AuthenticatedSessionContext | null;
  useDevPreviewStore?: boolean;
}): Promise<AuthorizeLabWorkstationResult> {
  const normalizedCode = params.schoolCode.trim().toUpperCase();
  const stationLabel = params.stationLabel.trim();

  if (normalizedCode.length < 3 || normalizedCode.length > 24) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: 'Enter a valid School Code (3 to 24 characters).',
    };
  }

  if (
    normalizedCode === DIRECT_POOL_SCHOOL_CODE ||
    normalizedCode === MUALIM_HQ_SCHOOL_CODE
  ) {
    return {
      ok: false,
      errorCode: 'SCHOOL_NOT_FOUND',
      error: 'Lab workstations can only be authorized for partner schools.',
    };
  }

  if (stationLabel.length < 2 || stationLabel.length > 64) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: 'Computer label must be between 2 and 64 characters (e.g. Lab-PC-01).',
    };
  }

  const caller = params.callerSession ?? null;
  const hasStaffSessionAuth =
    caller !== null &&
    (caller.role === 'super_admin' ||
      ((caller.role === 'teacher' || caller.role === 'coordinator') &&
        caller.schoolCode.trim().toUpperCase() === normalizedCode));

  const normalizedPin = (params.labSetupPin ?? '').trim().toUpperCase();
  const providedPinSha256 = normalizedPin
    ? hashLabSetupPinSha256(normalizedPin)
    : null;

  const rawToken = randomBytes(32).toString('hex');
  const tokenSha256 = sha256Hex(rawToken);
  const nowIso = new Date().toISOString();

  const usePreview =
    Boolean(params.useDevPreviewStore) || !isLiveServiceRoleConfigured();

  if (usePreview) {
    if (!params.useDevPreviewStore && process.env.NODE_ENV === 'production') {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Lab workstation authorization service is not configured.',
      };
    }

    const store = getDevPreviewAdminStore();
    const school = store.schools.find(
      (s) =>
        s.code.trim().toUpperCase() === normalizedCode &&
        s.tenantKind === 'school'
    );
    if (!school) {
      return {
        ok: false,
        errorCode: 'INVALID_LAB_SETUP_PIN',
        error:
          'Invalid School Code or Lab Setup PIN. Generate or rotate the School Lab Setup PIN in /admin.',
      };
    }

    if (!school.isActive) {
      return {
        ok: false,
        errorCode: 'SCHOOL_INACTIVE',
        error:
          'This school is currently paused and cannot authorize lab computers.',
      };
    }

    const pinMatches =
      Boolean(providedPinSha256) &&
      Boolean(school.labSetupPinSha256) &&
      constantTimeHexEqual(providedPinSha256!, school.labSetupPinSha256!);

    if (!hasStaffSessionAuth && !pinMatches) {
      return {
        ok: false,
        errorCode: 'INVALID_LAB_SETUP_PIN',
        error:
          'Invalid School Code or Lab Setup PIN. Generate or rotate the School Lab Setup PIN in /admin.',
      };
    }

    const workstationId = randomUUID();
    store.labWorkstations.unshift({
      id: workstationId,
      schoolId: school.id,
      stationLabel,
      tokenSha256,
      revokedAt: null,
      lastSeenAt: nowIso,
      createdAt: nowIso,
    });

    const cookieValue = signLabWorkstationCookieValue({
      workstationId,
      schoolId: school.id,
      rawToken,
    });

    return {
      ok: true,
      workstationId,
      schoolId: school.id,
      schoolCode: school.code,
      schoolName: school.name,
      stationLabel,
      cookieValue,
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: school, error: schoolError } = await supabaseAdmin
      .from('schools')
      .select('id, code, name, tenant_kind, is_active, lab_setup_pin_sha256')
      .eq('code', normalizedCode)
      .maybeSingle();

    if (schoolError) {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to look up school record right now. Please retry.',
      };
    }

    if (!school || (school.tenant_kind && school.tenant_kind !== 'school')) {
      return {
        ok: false,
        errorCode: 'INVALID_LAB_SETUP_PIN',
        error:
          'Invalid School Code or Lab Setup PIN. Generate or rotate the School Lab Setup PIN in /admin.',
      };
    }

    if (school.is_active === false) {
      return {
        ok: false,
        errorCode: 'SCHOOL_INACTIVE',
        error:
          'This school is currently paused and cannot authorize lab computers.',
      };
    }

    const pinMatches =
      Boolean(providedPinSha256) &&
      Boolean(school.lab_setup_pin_sha256) &&
      constantTimeHexEqual(providedPinSha256!, school.lab_setup_pin_sha256!);

    if (!hasStaffSessionAuth && !pinMatches) {
      return {
        ok: false,
        errorCode: 'INVALID_LAB_SETUP_PIN',
        error:
          'Invalid School Code or Lab Setup PIN. Generate or rotate the School Lab Setup PIN in /admin.',
      };
    }

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from('school_lab_workstations')
      .insert({
        school_id: school.id,
        station_label: stationLabel,
        token_sha256: tokenSha256,
        authorized_by: caller?.userId ?? null,
        last_seen_at: nowIso,
      })
      .select('id')
      .single();

    if (insertError || !inserted) {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to register this school lab workstation right now.',
      };
    }

    const cookieValue = signLabWorkstationCookieValue({
      workstationId: inserted.id,
      schoolId: school.id,
      rawToken,
    });

    return {
      ok: true,
      workstationId: inserted.id,
      schoolId: school.id,
      schoolCode: school.code,
      schoolName: school.name,
      stationLabel,
      cookieValue,
    };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to authorize this school lab computer right now.',
    };
  }
}

export interface VerifiedLabWorkstation {
  workstationId: string;
  schoolId: string;
  stationLabel: string;
}

export async function verifyActiveLabWorkstationFromCookie(params: {
  labCookieValue: string | null | undefined;
  expectedSchoolId?: string;
  useDevPreviewStore?: boolean;
}): Promise<VerifiedLabWorkstation | null> {
  const claims = verifyLabWorkstationCookieValue(params.labCookieValue);
  if (!claims) return null;

  // Cross-school spoof defense: lab cookie must belong to the student's school
  if (params.expectedSchoolId && claims.schoolId !== params.expectedSchoolId) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const usePreview =
    Boolean(params.useDevPreviewStore) || !isLiveServiceRoleConfigured();

  if (usePreview) {
    const store = getDevPreviewAdminStore();
    const row = store.labWorkstations.find(
      (w) =>
        w.id === claims.workstationId &&
        w.schoolId === claims.schoolId &&
        w.revokedAt === null
    );
    if (!row || !constantTimeHexEqual(row.tokenSha256, claims.tokenSha256)) {
      return null;
    }
    row.lastSeenAt = nowIso;
    return {
      workstationId: row.id,
      schoolId: row.schoolId,
      stationLabel: row.stationLabel,
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: row, error } = await supabaseAdmin
      .from('school_lab_workstations')
      .select('id, school_id, station_label, token_sha256, revoked_at')
      .eq('id', claims.workstationId)
      .maybeSingle();

    if (error || !row || row.revoked_at !== null) {
      return null;
    }

    if (
      row.school_id !== claims.schoolId ||
      !constantTimeHexEqual(row.token_sha256, claims.tokenSha256)
    ) {
      return null;
    }

    // Best-effort heartbeat update
    try {
      await supabaseAdmin
        .from('school_lab_workstations')
        .update({ last_seen_at: nowIso })
        .eq('id', row.id);
    } catch {
      // Non-fatal heartbeat update failure.
    }

    return {
      workstationId: row.id,
      schoolId: row.school_id,
      stationLabel: row.station_label,
    };
  } catch {
    return null;
  }
}

// ============================================================================
// 4. School Student Single Personal Device Enforcement & Binding
// ============================================================================

function buildPersonalDeviceBlockedError(boundDeviceLabel: string): string {
  return `Personal device limit reached. Your school account is already linked to one personal device (${boundDeviceLabel}). You can sign in freely on any authorized School Computer Lab PC, or ask the Mualim administrator to reset your personal device.`;
}

export async function verifyOrBindSchoolStudentDevice(params: {
  session: AuthenticatedSessionContext;
  labCookieValue?: string | null;
  personalCookieValue?: string | null;
  userAgent?: string | null;
  useDevPreviewStore?: boolean;
}): Promise<DeviceAccessDecision> {
  const { session } = params;

  // Exemptions: Teachers, Coordinators, Mualim Staff, Super Admin
  if (session.role !== 'student') {
    return { allowed: true, mode: 'exempt_staff' };
  }

  // Exemptions: Independent Learners & Mualim HQ accounts
  if (session.tenantKind !== 'school') {
    return { allowed: true, mode: 'exempt_independent' };
  }

  // Step A: Authorized School Computer Lab PC always passes without touching personal slot
  const verifiedLab = await verifyActiveLabWorkstationFromCookie({
    labCookieValue: params.labCookieValue,
    expectedSchoolId: session.schoolId,
    useDevPreviewStore: params.useDevPreviewStore,
  });

  if (verifiedLab) {
    return {
      allowed: true,
      mode: 'authorized_school_lab_pc',
      stationLabel: verifiedLab.stationLabel,
    };
  }

  // Stateless local preview bypass when Supabase env is unconfigured and unit tests
  // haven't explicitly opted into dev-preview DB table enforcement.
  if (
    !params.useDevPreviewStore &&
    (session.isDevPreview || !isLiveServiceRoleConfigured())
  ) {
    return { allowed: true, mode: 'exempt_dev_preview' };
  }

  const deviceLabel = parseHumanDeviceLabel(params.userAgent);
  const parsedPersonal = verifyPersonalDeviceCookieValue(
    params.personalCookieValue
  );
  const nowIso = new Date().toISOString();

  // Deterministic dev-preview table mode (used by automated tests)
  if (params.useDevPreviewStore) {
    const store = getDevPreviewAdminStore();
    const existing = store.personalDevices.find(
      (d) => d.userId === session.userId
    );

    if (!existing) {
      const rawToken = randomBytes(32).toString('hex');
      const tokenSha256 = sha256Hex(rawToken);
      store.personalDevices.push({
        userId: session.userId,
        studentName: session.fullName,
        studentEmail: session.email,
        cohortLabel: 'Cohort A',
        schoolId: session.schoolId,
        deviceTokenSha256: tokenSha256,
        deviceLabel,
        boundAt: nowIso,
        lastSeenAt: nowIso,
        resetCount: 0,
        lastResetAt: null,
        lastResetBy: null,
      });

      return {
        allowed: true,
        mode: 'personal_device_newly_bound',
        deviceLabel,
        setPersonalDeviceCookieValue: signPersonalDeviceCookieValue(rawToken),
      };
    }

    if (existing.deviceTokenSha256 === UNBOUND_RESET_DEVICE_SHA256) {
      const rawToken = randomBytes(32).toString('hex');
      const tokenSha256 = sha256Hex(rawToken);
      existing.deviceTokenSha256 = tokenSha256;
      existing.deviceLabel = deviceLabel;
      existing.boundAt = nowIso;
      existing.lastSeenAt = nowIso;

      return {
        allowed: true,
        mode: 'personal_device_rebound_after_admin_reset',
        deviceLabel,
        setPersonalDeviceCookieValue: signPersonalDeviceCookieValue(rawToken),
      };
    }

    if (
      parsedPersonal &&
      constantTimeHexEqual(
        existing.deviceTokenSha256,
        parsedPersonal.tokenSha256
      )
    ) {
      existing.lastSeenAt = nowIso;
      return {
        allowed: true,
        mode: 'personal_device_verified',
        deviceLabel: existing.deviceLabel,
      };
    }

    return {
      allowed: false,
      code: 'PERSONAL_DEVICE_LIMIT_REACHED',
      boundDeviceLabel: existing.deviceLabel,
      boundAt: existing.boundAt,
      error: buildPersonalDeviceBlockedError(existing.deviceLabel),
    };
  }

  // Live Supabase PostgreSQL enforcement (public.student_personal_devices)
  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: existing, error: lookupError } = await supabaseAdmin
      .from('student_personal_devices')
      .select(
        'user_id, school_id, device_token_sha256, device_label, bound_at, last_seen_at, reset_count, last_reset_at, last_reset_by'
      )
      .eq('user_id', session.userId)
      .maybeSingle();

    if (lookupError) {
      if (isMissingDeviceTableError(lookupError)) {
        return { allowed: true, mode: 'exempt_dev_preview' };
      }
      return { allowed: true, mode: 'exempt_dev_preview' };
    }

    if (!existing) {
      const rawToken = randomBytes(32).toString('hex');
      const tokenSha256 = sha256Hex(rawToken);

      const { error: insertError } = await supabaseAdmin
        .from('student_personal_devices')
        .insert({
          user_id: session.userId,
          school_id: session.schoolId,
          device_token_sha256: tokenSha256,
          device_label: deviceLabel,
          bound_at: nowIso,
          last_seen_at: nowIso,
          reset_count: 0,
        });

      if (insertError) {
        // Handle concurrent first-login race cleanly by re-reading
        const { data: raced } = await supabaseAdmin
          .from('student_personal_devices')
          .select('device_label, bound_at')
          .eq('user_id', session.userId)
          .maybeSingle();

        if (raced) {
          return {
            allowed: false,
            code: 'PERSONAL_DEVICE_LIMIT_REACHED',
            boundDeviceLabel: raced.device_label,
            boundAt: raced.bound_at,
            error: buildPersonalDeviceBlockedError(raced.device_label),
          };
        }
        return { allowed: true, mode: 'exempt_dev_preview' };
      }

      return {
        allowed: true,
        mode: 'personal_device_newly_bound',
        deviceLabel,
        setPersonalDeviceCookieValue: signPersonalDeviceCookieValue(rawToken),
      };
    }

    if (existing.device_token_sha256 === UNBOUND_RESET_DEVICE_SHA256) {
      const rawToken = randomBytes(32).toString('hex');
      const tokenSha256 = sha256Hex(rawToken);

      const { error: updateError } = await supabaseAdmin
        .from('student_personal_devices')
        .update({
          device_token_sha256: tokenSha256,
          device_label: deviceLabel,
          bound_at: nowIso,
          last_seen_at: nowIso,
        })
        .eq('user_id', session.userId);

      if (updateError) {
        return { allowed: true, mode: 'exempt_dev_preview' };
      }

      return {
        allowed: true,
        mode: 'personal_device_rebound_after_admin_reset',
        deviceLabel,
        setPersonalDeviceCookieValue: signPersonalDeviceCookieValue(rawToken),
      };
    }

    if (
      parsedPersonal &&
      constantTimeHexEqual(
        existing.device_token_sha256,
        parsedPersonal.tokenSha256
      )
    ) {
      try {
        await supabaseAdmin
          .from('student_personal_devices')
          .update({ last_seen_at: nowIso })
          .eq('user_id', session.userId);
      } catch {
        // Non-fatal last_seen heartbeat error.
      }

      return {
        allowed: true,
        mode: 'personal_device_verified',
        deviceLabel: existing.device_label,
      };
    }

    return {
      allowed: false,
      code: 'PERSONAL_DEVICE_LIMIT_REACHED',
      boundDeviceLabel: existing.device_label,
      boundAt: existing.bound_at,
      error: buildPersonalDeviceBlockedError(existing.device_label),
    };
  } catch {
    return { allowed: true, mode: 'exempt_dev_preview' };
  }
}

/**
 * Read-only Server Component companion used in `src/app/(student)/layout.tsx`.
 * Prevents a 2nd personal browser with a pre-existing session cookie from
 * rendering protected student routes while avoiding cookie writes during RSC render.
 */
export async function inspectActiveStudentDeviceAccess(): Promise<DeviceAccessDecision> {
  if (!isLiveServiceRoleConfigured()) {
    return { allowed: true, mode: 'exempt_dev_preview' };
  }

  const session = await resolveAuthenticatedSessionContext();
  if (!session) {
    return { allowed: true, mode: 'exempt_dev_preview' };
  }

  if (session.role !== 'student') {
    return { allowed: true, mode: 'exempt_staff' };
  }

  if (session.tenantKind !== 'school') {
    return { allowed: true, mode: 'exempt_independent' };
  }

  const { cookies } = await import('next/headers');
  const cookieStore = await cookies();
  const labCookieValue = cookieStore.get(LAB_STATION_COOKIE_NAME)?.value;
  const personalCookieValue = cookieStore.get(
    PERSONAL_DEVICE_COOKIE_NAME
  )?.value;

  const verifiedLab = await verifyActiveLabWorkstationFromCookie({
    labCookieValue,
    expectedSchoolId: session.schoolId,
  });

  if (verifiedLab) {
    return {
      allowed: true,
      mode: 'authorized_school_lab_pc',
      stationLabel: verifiedLab.stationLabel,
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: existing, error } = await supabaseAdmin
      .from('student_personal_devices')
      .select('device_token_sha256, device_label, bound_at')
      .eq('user_id', session.userId)
      .maybeSingle();

    if (error) {
      if (isMissingDeviceTableError(error)) {
        return { allowed: true, mode: 'exempt_dev_preview' };
      }
      return { allowed: true, mode: 'exempt_dev_preview' };
    }

    if (
      !existing ||
      existing.device_token_sha256 === UNBOUND_RESET_DEVICE_SHA256
    ) {
      return { allowed: true, mode: 'personal_device_needs_cookie_claim' };
    }

    const parsedPersonal = verifyPersonalDeviceCookieValue(personalCookieValue);
    if (
      parsedPersonal &&
      constantTimeHexEqual(
        existing.device_token_sha256,
        parsedPersonal.tokenSha256
      )
    ) {
      return {
        allowed: true,
        mode: 'personal_device_verified',
        deviceLabel: existing.device_label,
      };
    }

    return {
      allowed: false,
      code: 'PERSONAL_DEVICE_LIMIT_REACHED',
      boundDeviceLabel: existing.device_label,
      boundAt: existing.bound_at,
      error: buildPersonalDeviceBlockedError(existing.device_label),
    };
  } catch {
    return { allowed: true, mode: 'exempt_dev_preview' };
  }
}
