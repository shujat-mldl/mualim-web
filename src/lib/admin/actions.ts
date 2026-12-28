'use server';

import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import {
  ALL_CURRICULUM_PILLARS,
  DIRECT_POOL_SCHOOL_CODE,
  INDEPENDENT_MONTHLY_PRICE_PKR,
  INDEPENDENT_TRIAL_DAYS,
  MUALIM_HQ_SCHOOL_CODE,
  MUALIM_HQ_SCHOOL_ID,
  MUALIM_HQ_SCHOOL_NAME,
  UNBOUND_RESET_DEVICE_SHA256,
  type AdminIndependentLearnerRow,
  type AdminMualimStaffRow,
  type AdminSchoolSummaryRow,
  type AdminSchoolTeacherRow,
  type AdminStudentPersonalDeviceRow,
} from '../../types/commercial.ts';
import { validateDirectEmailAddress } from '../auth/student-identifier.ts';
import { checkDistributedRateLimit } from '../rate-limit.ts';
import {
  requireSuperAdminActionSession,
  type AuthenticatedSessionContext,
  type ResolveSessionContextOptions,
} from './auth.ts';
import {
  computeIndependentLearnerEffectiveState,
  generateSchoolLabSetupPin,
  getDevPreviewAdminStore,
} from './queries.ts';

const ADMIN_ACTION_RATE_LIMIT_MAX = 60;
const ADMIN_ACTION_RATE_LIMIT_WINDOW_MS = 60_000;
const DAY_MS = 24 * 60 * 60 * 1000;
const SCHOOL_CODE_REGEX = /^[A-Z0-9][A-Z0-9_-]{1,22}[A-Z0-9]$/;
const ADMIN_RESET_DEVICE_LABEL =
  'Reset by Admin — awaiting next personal sign-in';

export type AdminActionErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN_SUPER_ADMIN_ONLY'
  | 'RATE_LIMITED'
  | 'VALIDATION_ERROR'
  | 'RESERVED_SYSTEM_CODE'
  | 'RESERVED_SYSTEM_TENANT'
  | 'DUPLICATE_SCHOOL_CODE'
  | 'DUPLICATE_EMAIL'
  | 'SCHOOL_NOT_FOUND'
  | 'STAFF_NOT_FOUND'
  | 'LEARNER_NOT_FOUND'
  | 'DEVICE_NOT_FOUND'
  | 'WORKSTATION_NOT_FOUND'
  | 'CANNOT_REMOVE_SELF'
  | 'CANNOT_REMOVE_SUPER_ADMIN'
  | 'SERVER_ERROR';

export interface AdminActionFailure {
  ok: false;
  errorCode: AdminActionErrorCode;
  error: string;
  retryAfterSec?: number;
}

type AdminGuardResult =
  | { ok: true; session: AuthenticatedSessionContext }
  | AdminActionFailure;

async function enforceSuperAdminGuard(
  authOverride?: ResolveSessionContextOptions
): Promise<AdminGuardResult> {
  const authResult = await requireSuperAdminActionSession(authOverride);
  if (!authResult.ok) {
    return {
      ok: false,
      errorCode: authResult.errorCode,
      error: authResult.error,
    };
  }

  const limit = await checkDistributedRateLimit(
    `admin-action:${authResult.session.userId}`,
    ADMIN_ACTION_RATE_LIMIT_MAX,
    ADMIN_ACTION_RATE_LIMIT_WINDOW_MS
  );
  if (!limit.allowed) {
    return {
      ok: false,
      errorCode: 'RATE_LIMITED',
      error: `Too many admin requests in one minute. Please wait ${limit.retryAfterSec}s and retry.`,
      retryAfterSec: limit.retryAfterSec,
    };
  }

  return { ok: true, session: authResult.session };
}

function isLiveSupabaseAdminMode(session: AuthenticatedSessionContext): boolean {
  return (
    !session.isDevPreview &&
    Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
        process.env.SUPABASE_SERVICE_ROLE_KEY
    )
  );
}

async function revalidateAdminPortalPath(): Promise<void> {
  try {
    const { revalidatePath } = await import('next/cache');
    revalidatePath('/admin');
  } catch {
    // Ignore revalidation calls outside an active Next.js request lifecycle.
  }
}

function isDuplicateAuthEmailError(error: {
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
    message.includes('duplicate')
  );
}

// ============================================================================
// 1. Register New Partner School (Custom Admin Code + One-Time Lab Setup PIN)
// ============================================================================
const registerSchoolSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'School name must be at least 2 characters.')
    .max(100, 'School name must be 100 characters or fewer.'),
  code: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine(
      (v) => v.length >= 3 && v.length <= 24 && SCHOOL_CODE_REGEX.test(v),
      'School code must be 3–24 characters using A–Z, 0–9, hyphens, or underscores (e.g. LGS-JT).'
    ),
  city: z
    .string()
    .trim()
    .max(80, 'City must be 80 characters or fewer.')
    .optional()
    .transform((v) => v || 'Pakistan'),
  sharedLabTimeoutSec: z.coerce
    .number()
    .int()
    .min(180, 'Lab idle timeout must be at least 180 seconds.')
    .max(7200, 'Lab idle timeout must be 7,200 seconds or fewer.')
    .optional()
    .default(600),
});

export interface RegisterAdminSchoolInput {
  name: string;
  code: string;
  city?: string;
  sharedLabTimeoutSec?: number;
}

export type RegisterAdminSchoolResult =
  | {
      ok: true;
      school: AdminSchoolSummaryRow;
      oneTimeLabSetupPin: string;
    }
  | AdminActionFailure;

export async function registerAdminSchoolAction(
  input: RegisterAdminSchoolInput,
  authOverride?: ResolveSessionContextOptions
): Promise<RegisterAdminSchoolResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = registerSchoolSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'Invalid school details.',
    };
  }

  const { name, code, city, sharedLabTimeoutSec } = parsed.data;
  if (code === DIRECT_POOL_SCHOOL_CODE || code === MUALIM_HQ_SCHOOL_CODE) {
    return {
      ok: false,
      errorCode: 'RESERVED_SYSTEM_CODE',
      error: `${code} is a reserved internal system code and cannot be assigned to a school.`,
    };
  }

  const generatedPin = generateSchoolLabSetupPin();
  const nowIso = new Date().toISOString();

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const exists = store.schools.some(
      (s) => s.code.toUpperCase() === code.toUpperCase()
    );
    if (exists) {
      return {
        ok: false,
        errorCode: 'DUPLICATE_SCHOOL_CODE',
        error: `School code ${code} is already registered. Choose a different unique code.`,
      };
    }

    const id = randomUUID();
    store.schools.unshift({
      id,
      code,
      name,
      city,
      sharedLabTimeoutSec,
      tenantKind: 'school',
      isActive: true,
      labSetupPinSha256: generatedPin.pinSha256,
      labSetupPinHint: generatedPin.pinHint,
      createdAt: nowIso,
    });

    await revalidateAdminPortalPath();
    return {
      ok: true,
      school: {
        id,
        code,
        name,
        city,
        sharedLabTimeoutSec,
        isActive: true,
        labSetupPinHint: generatedPin.pinHint,
        studentCount: 0,
        teacherCount: 0,
        activeLabWorkstationCount: 0,
        boundPersonalDeviceCount: 0,
        createdAt: nowIso,
      },
      oneTimeLabSetupPin: generatedPin.plaintextPin,
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: existing } = await supabaseAdmin
      .from('schools')
      .select('id')
      .eq('code', code)
      .maybeSingle();

    if (existing) {
      return {
        ok: false,
        errorCode: 'DUPLICATE_SCHOOL_CODE',
        error: `School code ${code} is already registered. Choose a different unique code.`,
      };
    }

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from('schools')
      .insert({
        code,
        name,
        city,
        shared_lab_timeout_sec: sharedLabTimeoutSec,
        tenant_kind: 'school',
        is_active: true,
        lab_setup_pin_sha256: generatedPin.pinSha256,
        lab_setup_pin_hint: generatedPin.pinHint,
      })
      .select(
        'id, code, name, city, shared_lab_timeout_sec, is_active, lab_setup_pin_hint, created_at'
      )
      .single();

    if (insertError || !inserted) {
      if (insertError?.code === '23505') {
        return {
          ok: false,
          errorCode: 'DUPLICATE_SCHOOL_CODE',
          error: `School code ${code} is already registered.`,
        };
      }
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error:
          insertError?.message ??
          'Unable to register school right now. Please retry.',
      };
    }

    // Best-effort enterprise all-pillars school license upsert (never blocks creation)
    try {
      await supabaseAdmin.from('school_licenses').upsert(
        {
          school_id: inserted.id,
          plan_tier: 'enterprise_all_pillars',
          status: 'active',
          allowed_pillars: [...ALL_CURRICULUM_PILLARS],
          seat_limit: 50000,
          seats_used: 0,
          billing_notes: 'Provisioned via Mualim Administration Portal',
        },
        { onConflict: 'school_id' }
      );
    } catch {
      // Ignore optional license upsert errors when school_licenses is absent.
    }

    await revalidateAdminPortalPath();
    return {
      ok: true,
      school: {
        id: inserted.id,
        code: inserted.code,
        name: inserted.name,
        city: inserted.city ?? city,
        sharedLabTimeoutSec: inserted.shared_lab_timeout_sec,
        isActive: inserted.is_active !== false,
        labSetupPinHint: inserted.lab_setup_pin_hint ?? generatedPin.pinHint,
        studentCount: 0,
        teacherCount: 0,
        activeLabWorkstationCount: 0,
        boundPersonalDeviceCount: 0,
        createdAt: inserted.created_at,
      },
      oneTimeLabSetupPin: generatedPin.plaintextPin,
    };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to register school right now. Please try again.',
    };
  }
}

// ============================================================================
// 2. Pause / Activate Partner School
// ============================================================================
const toggleSchoolActiveSchema = z.object({
  schoolId: z.string().trim().min(1, 'School ID is required.'),
  isActive: z.boolean(),
});

export interface ToggleAdminSchoolActiveInput {
  schoolId: string;
  isActive: boolean;
}

export type ToggleAdminSchoolActiveResult =
  | { ok: true; schoolId: string; isActive: boolean }
  | AdminActionFailure;

export async function toggleAdminSchoolActiveAction(
  input: ToggleAdminSchoolActiveInput,
  authOverride?: ResolveSessionContextOptions
): Promise<ToggleAdminSchoolActiveResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = toggleSchoolActiveSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'Invalid school status update.',
    };
  }

  const { schoolId, isActive } = parsed.data;

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const school = store.schools.find((s) => s.id === schoolId);
    if (!school) {
      return {
        ok: false,
        errorCode: 'SCHOOL_NOT_FOUND',
        error: 'Partner school not found.',
      };
    }
    if (
      school.tenantKind !== 'school' ||
      school.code === DIRECT_POOL_SCHOOL_CODE ||
      school.code === MUALIM_HQ_SCHOOL_CODE
    ) {
      return {
        ok: false,
        errorCode: 'RESERVED_SYSTEM_TENANT',
        error: 'System tenants cannot be paused or deactivated.',
      };
    }

    school.isActive = isActive;
    await revalidateAdminPortalPath();
    return { ok: true, schoolId, isActive };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: school, error: lookupError } = await supabaseAdmin
      .from('schools')
      .select('id, code, tenant_kind')
      .eq('id', schoolId)
      .maybeSingle();

    if (lookupError || !school) {
      return {
        ok: false,
        errorCode: 'SCHOOL_NOT_FOUND',
        error: 'Partner school not found.',
      };
    }

    if (
      school.code === DIRECT_POOL_SCHOOL_CODE ||
      school.code === MUALIM_HQ_SCHOOL_CODE ||
      (school.tenant_kind && school.tenant_kind !== 'school')
    ) {
      return {
        ok: false,
        errorCode: 'RESERVED_SYSTEM_TENANT',
        error: 'System tenants cannot be paused or deactivated.',
      };
    }

    const { error: updateError } = await supabaseAdmin
      .from('schools')
      .update({ is_active: isActive })
      .eq('id', schoolId);

    if (updateError) {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to update school status right now.',
      };
    }

    await revalidateAdminPortalPath();
    return { ok: true, schoolId, isActive };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to update school status right now.',
    };
  }
}

// ============================================================================
// 3. Rotate School Lab Setup PIN
// ============================================================================
const rotateLabPinSchema = z.object({
  schoolId: z.string().trim().min(1, 'School ID is required.'),
});

export interface RotateSchoolLabSetupPinInput {
  schoolId: string;
}

export type RotateSchoolLabSetupPinResult =
  | {
      ok: true;
      schoolId: string;
      schoolCode: string;
      oneTimeLabSetupPin: string;
      pinHint: string;
    }
  | AdminActionFailure;

export async function rotateSchoolLabSetupPinAction(
  input: RotateSchoolLabSetupPinInput,
  authOverride?: ResolveSessionContextOptions
): Promise<RotateSchoolLabSetupPinResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = rotateLabPinSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'School ID is required.',
    };
  }

  const { schoolId } = parsed.data;
  const generatedPin = generateSchoolLabSetupPin();

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const school = store.schools.find((s) => s.id === schoolId);
    if (!school) {
      return {
        ok: false,
        errorCode: 'SCHOOL_NOT_FOUND',
        error: 'Partner school not found.',
      };
    }
    if (school.tenantKind !== 'school') {
      return {
        ok: false,
        errorCode: 'RESERVED_SYSTEM_TENANT',
        error: 'Lab Setup PINs apply only to partner schools.',
      };
    }

    school.labSetupPinSha256 = generatedPin.pinSha256;
    school.labSetupPinHint = generatedPin.pinHint;
    await revalidateAdminPortalPath();
    return {
      ok: true,
      schoolId: school.id,
      schoolCode: school.code,
      oneTimeLabSetupPin: generatedPin.plaintextPin,
      pinHint: generatedPin.pinHint,
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: school, error: lookupError } = await supabaseAdmin
      .from('schools')
      .select('id, code, tenant_kind')
      .eq('id', schoolId)
      .maybeSingle();

    if (lookupError || !school) {
      return {
        ok: false,
        errorCode: 'SCHOOL_NOT_FOUND',
        error: 'Partner school not found.',
      };
    }

    if (
      school.code === DIRECT_POOL_SCHOOL_CODE ||
      school.code === MUALIM_HQ_SCHOOL_CODE ||
      (school.tenant_kind && school.tenant_kind !== 'school')
    ) {
      return {
        ok: false,
        errorCode: 'RESERVED_SYSTEM_TENANT',
        error: 'Lab Setup PINs apply only to partner schools.',
      };
    }

    const { error: updateError } = await supabaseAdmin
      .from('schools')
      .update({
        lab_setup_pin_sha256: generatedPin.pinSha256,
        lab_setup_pin_hint: generatedPin.pinHint,
      })
      .eq('id', schoolId);

    if (updateError) {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to rotate school Lab Setup PIN right now.',
      };
    }

    await revalidateAdminPortalPath();
    return {
      ok: true,
      schoolId: school.id,
      schoolCode: school.code,
      oneTimeLabSetupPin: generatedPin.plaintextPin,
      pinHint: generatedPin.pinHint,
    };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to rotate school Lab Setup PIN right now.',
    };
  }
}

// ============================================================================
// 4. Provision School Teacher / Coordinator
// ============================================================================
const provisionTeacherSchema = z.object({
  schoolId: z.string().trim().min(1, 'Please choose a partner school.'),
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(80, 'Full name must be 80 characters or fewer.'),
  email: z.string().trim().min(5, 'Please enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(72, 'Password must be 72 characters or fewer.'),
  role: z.enum(['teacher', 'coordinator']).optional().default('teacher'),
});

export interface ProvisionSchoolTeacherInput {
  schoolId: string;
  fullName: string;
  email: string;
  password: string;
  role?: 'teacher' | 'coordinator';
}

export type ProvisionSchoolTeacherResult =
  | { ok: true; teacher: AdminSchoolTeacherRow }
  | AdminActionFailure;

export async function provisionSchoolTeacherAction(
  input: ProvisionSchoolTeacherInput,
  authOverride?: ResolveSessionContextOptions
): Promise<ProvisionSchoolTeacherResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = provisionTeacherSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'Invalid teacher details.',
    };
  }

  let email: string;
  try {
    email = validateDirectEmailAddress(parsed.data.email);
  } catch (error) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error:
        error instanceof Error
          ? error.message
          : 'Please enter a valid email address.',
    };
  }

  const { schoolId, fullName, password, role } = parsed.data;
  const nowIso = new Date().toISOString();

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const school = store.schools.find((s) => s.id === schoolId);
    if (!school || school.tenantKind !== 'school') {
      return {
        ok: false,
        errorCode: 'SCHOOL_NOT_FOUND',
        error: 'Selected partner school was not found.',
      };
    }

    const emailTaken =
      store.teachers.some((t) => t.email.toLowerCase() === email) ||
      store.mualimStaff.some((m) => m.email.toLowerCase() === email);
    if (emailTaken) {
      return {
        ok: false,
        errorCode: 'DUPLICATE_EMAIL',
        error: 'An account with this email address already exists.',
      };
    }

    const userId = randomUUID();
    store.teachers.unshift({
      userId,
      fullName,
      email,
      role,
      schoolId: school.id,
      createdAt: nowIso,
    });

    await revalidateAdminPortalPath();
    return {
      ok: true,
      teacher: {
        userId,
        fullName,
        email,
        role,
        schoolId: school.id,
        schoolCode: school.code,
        schoolName: school.name,
        createdAt: nowIso,
      },
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: school, error: schoolError } = await supabaseAdmin
      .from('schools')
      .select('id, code, name, tenant_kind')
      .eq('id', schoolId)
      .maybeSingle();

    if (
      schoolError ||
      !school ||
      school.code === DIRECT_POOL_SCHOOL_CODE ||
      school.code === MUALIM_HQ_SCHOOL_CODE ||
      (school.tenant_kind && school.tenant_kind !== 'school')
    ) {
      return {
        ok: false,
        errorCode: 'SCHOOL_NOT_FOUND',
        error: 'Selected partner school was not found.',
      };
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
          cohort_label: 'Faculty',
          role,
        },
      });

    if (createError || !createdData.user) {
      if (createError && isDuplicateAuthEmailError(createError)) {
        return {
          ok: false,
          errorCode: 'DUPLICATE_EMAIL',
          error: 'An account with this email address already exists.',
        };
      }
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error:
          createError?.message ?? 'Unable to create teacher account right now.',
      };
    }

    const createdUser = createdData.user;
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert(
        {
          id: createdUser.id,
          school_id: school.id,
          role,
          full_name: fullName,
          cohort_label: 'Faculty',
          urdu_support: false,
        },
        { onConflict: 'id' }
      );

    if (profileError) {
      try {
        await supabaseAdmin.auth.admin.deleteUser(createdUser.id);
      } catch {
        // Ignore cleanup failure; server error is returned below.
      }
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error:
          'Unable to finish provisioning the teacher profile. Please retry.',
      };
    }

    await revalidateAdminPortalPath();
    return {
      ok: true,
      teacher: {
        userId: createdUser.id,
        fullName,
        email,
        role,
        schoolId: school.id,
        schoolCode: school.code,
        schoolName: school.name,
        createdAt: createdUser.created_at ?? nowIso,
      },
    };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to provision teacher right now. Please try again.',
    };
  }
}

// ============================================================================
// 5. Provision Mualim Staff Account (Unrestricted MUALIM-HQ Access)
// ============================================================================
const provisionStaffSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(80, 'Full name must be 80 characters or fewer.'),
  email: z.string().trim().min(5, 'Please enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(72, 'Password must be 72 characters or fewer.'),
});

export interface ProvisionMualimStaffInput {
  fullName: string;
  email: string;
  password: string;
}

export type ProvisionMualimStaffResult =
  | { ok: true; staff: AdminMualimStaffRow }
  | AdminActionFailure;

export async function provisionMualimStaffAction(
  input: ProvisionMualimStaffInput,
  authOverride?: ResolveSessionContextOptions
): Promise<ProvisionMualimStaffResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = provisionStaffSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'Invalid Mualim Staff details.',
    };
  }

  let email: string;
  try {
    email = validateDirectEmailAddress(parsed.data.email);
  } catch (error) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error:
        error instanceof Error
          ? error.message
          : 'Please enter a valid email address.',
    };
  }

  const { fullName, password } = parsed.data;
  const nowIso = new Date().toISOString();

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const emailTaken =
      store.mualimStaff.some((m) => m.email.toLowerCase() === email) ||
      store.teachers.some((t) => t.email.toLowerCase() === email);
    if (emailTaken) {
      return {
        ok: false,
        errorCode: 'DUPLICATE_EMAIL',
        error: 'An account with this email address already exists.',
      };
    }

    const userId = randomUUID();
    const newStaff: AdminMualimStaffRow = {
      userId,
      fullName,
      email,
      role: 'mualim_staff',
      createdAt: nowIso,
    };
    store.mualimStaff.push(newStaff);

    await revalidateAdminPortalPath();
    return { ok: true, staff: newStaff };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: hqSchool, error: hqError } = await supabaseAdmin
      .from('schools')
      .upsert(
        {
          id: MUALIM_HQ_SCHOOL_ID,
          code: MUALIM_HQ_SCHOOL_CODE,
          name: MUALIM_HQ_SCHOOL_NAME,
          city: 'Pakistan',
          shared_lab_timeout_sec: 3600,
          tenant_kind: 'mualim_hq',
          is_active: true,
        },
        { onConflict: 'code' }
      )
      .select('id, code, name')
      .single();

    if (hqError || !hqSchool) {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to locate MUALIM-HQ tenant for staff provisioning.',
      };
    }

    const { data: createdData, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          school_id: hqSchool.id,
          school_code: MUALIM_HQ_SCHOOL_CODE,
          full_name: fullName,
          cohort_label: 'Mualim Staff',
          role: 'mualim_staff',
        },
      });

    if (createError || !createdData.user) {
      if (createError && isDuplicateAuthEmailError(createError)) {
        return {
          ok: false,
          errorCode: 'DUPLICATE_EMAIL',
          error: 'An account with this email address already exists.',
        };
      }
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error:
          createError?.message ??
          'Unable to create Mualim Staff account right now.',
      };
    }

    const createdUser = createdData.user;
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert(
        {
          id: createdUser.id,
          school_id: hqSchool.id,
          role: 'mualim_staff',
          full_name: fullName,
          cohort_label: 'Mualim Staff',
          urdu_support: false,
        },
        { onConflict: 'id' }
      );

    if (profileError) {
      try {
        await supabaseAdmin.auth.admin.deleteUser(createdUser.id);
      } catch {
        // Ignore cleanup failure; error returned below.
      }
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to finish setting up Mualim Staff profile.',
      };
    }

    await revalidateAdminPortalPath();
    return {
      ok: true,
      staff: {
        userId: createdUser.id,
        fullName,
        email,
        role: 'mualim_staff',
        createdAt: createdUser.created_at ?? nowIso,
      },
    };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to provision Mualim Staff right now. Please try again.',
    };
  }
}

// ============================================================================
// 6. Remove Mualim Staff (Strictly Blocks Self-Removal & Super-Admin Removal)
// ============================================================================
const removeStaffSchema = z.object({
  targetUserId: z.string().trim().min(1, 'Staff user ID is required.'),
});

export interface RemoveMualimStaffInput {
  targetUserId: string;
}

export type RemoveMualimStaffResult =
  | { ok: true; targetUserId: string }
  | AdminActionFailure;

export async function removeMualimStaffAction(
  input: RemoveMualimStaffInput,
  authOverride?: ResolveSessionContextOptions
): Promise<RemoveMualimStaffResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = removeStaffSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'Target user ID is required.',
    };
  }

  const { targetUserId } = parsed.data;
  if (targetUserId === guard.session.userId) {
    return {
      ok: false,
      errorCode: 'CANNOT_REMOVE_SELF',
      error: 'You cannot remove your own active Super Admin account.',
    };
  }

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const idx = store.mualimStaff.findIndex((m) => m.userId === targetUserId);
    if (idx === -1) {
      return {
        ok: false,
        errorCode: 'STAFF_NOT_FOUND',
        error: 'Mualim Staff member was not found.',
      };
    }
    const target = store.mualimStaff[idx]!;
    if (target.role === 'super_admin') {
      return {
        ok: false,
        errorCode: 'CANNOT_REMOVE_SUPER_ADMIN',
        error: 'Super Admin accounts cannot be removed from this portal.',
      };
    }

    store.mualimStaff.splice(idx, 1);
    await revalidateAdminPortalPath();
    return { ok: true, targetUserId };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: targetProfile, error: lookupError } = await supabaseAdmin
      .from('profiles')
      .select('id, role')
      .eq('id', targetUserId)
      .maybeSingle();

    if (lookupError || !targetProfile) {
      return {
        ok: false,
        errorCode: 'STAFF_NOT_FOUND',
        error: 'Mualim Staff member was not found.',
      };
    }

    if (targetProfile.role === 'super_admin') {
      return {
        ok: false,
        errorCode: 'CANNOT_REMOVE_SUPER_ADMIN',
        error: 'Super Admin accounts cannot be removed from this portal.',
      };
    }

    if (targetProfile.role !== 'mualim_staff') {
      return {
        ok: false,
        errorCode: 'STAFF_NOT_FOUND',
        error: 'Only Mualim Staff accounts can be removed with this action.',
      };
    }

    const { error: deleteError } =
      await supabaseAdmin.auth.admin.deleteUser(targetUserId);
    if (deleteError) {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to remove Mualim Staff account right now.',
      };
    }

    await revalidateAdminPortalPath();
    return { ok: true, targetUserId };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to remove Mualim Staff account right now.',
    };
  }
}

// ============================================================================
// 7. Activate Independent Monthly Subscription (+30 Days · PKR 5,000/month)
// ============================================================================
const activateSubscriptionSchema = z.object({
  userId: z.string().trim().min(1, 'Learner user ID is required.'),
  durationDays: z.coerce
    .number()
    .int()
    .min(1, 'Duration must be at least 1 day.')
    .max(365, 'Duration must be 365 days or fewer.')
    .optional()
    .default(30),
  billingNotes: z
    .string()
    .trim()
    .max(240, 'Billing notes must be 240 characters or fewer.')
    .optional(),
});

export interface ActivateIndependentMonthlySubscriptionInput {
  userId: string;
  durationDays?: number;
  billingNotes?: string;
}

export type IndependentSubscriptionMutationResult =
  | { ok: true; learner: AdminIndependentLearnerRow }
  | AdminActionFailure;

export async function activateIndependentMonthlySubscriptionAction(
  input: ActivateIndependentMonthlySubscriptionInput,
  authOverride?: ResolveSessionContextOptions
): Promise<IndependentSubscriptionMutationResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = activateSubscriptionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'Invalid subscription details.',
    };
  }

  const { userId, durationDays, billingNotes } = parsed.data;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const learner = store.independentLearners.find((l) => l.userId === userId);
    if (!learner) {
      return {
        ok: false,
        errorCode: 'LEARNER_NOT_FOUND',
        error: 'Independent learner account was not found.',
      };
    }

    const existingPeriodEndMs = learner.currentPeriodEnd
      ? Date.parse(learner.currentPeriodEnd)
      : Number.NaN;
    const baseMs =
      Number.isFinite(existingPeriodEndMs) && existingPeriodEndMs > nowMs
        ? existingPeriodEndMs
        : nowMs;
    const nextPeriodEndIso = new Date(
      baseMs + durationDays * DAY_MS
    ).toISOString();

    learner.subscriptionStatus = 'active';
    learner.monthlyPricePkr = INDEPENDENT_MONTHLY_PRICE_PKR;
    learner.currentPeriodStart = nowIso;
    learner.currentPeriodEnd = nextPeriodEndIso;
    learner.activatedBy = guard.session.userId;
    if (billingNotes !== undefined) {
      learner.billingNotes = billingNotes;
    }

    const computed = computeIndependentLearnerEffectiveState({
      trialStartedAt: learner.trialStartedAt,
      trialEndsAt: learner.trialEndsAt,
      subscriptionStatus: learner.subscriptionStatus,
      currentPeriodEnd: learner.currentPeriodEnd,
      nowMs,
    });

    await revalidateAdminPortalPath();
    return {
      ok: true,
      learner: {
        userId: learner.userId,
        fullName: learner.fullName,
        email: learner.email,
        trialStartedAt: learner.trialStartedAt,
        trialEndsAt: learner.trialEndsAt,
        trialDaysRemaining: computed.trialDaysRemaining,
        effectiveTier: computed.effectiveTier,
        subscriptionStatus: learner.subscriptionStatus,
        monthlyPricePkr: learner.monthlyPricePkr,
        currentPeriodEnd: learner.currentPeriodEnd,
        billingNotes: learner.billingNotes,
        createdAt: learner.createdAt,
      },
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, school_id, updated_at')
      .eq('id', userId)
      .maybeSingle();

    if (profileError || !profile) {
      return {
        ok: false,
        errorCode: 'LEARNER_NOT_FOUND',
        error: 'Independent learner account was not found.',
      };
    }

    const { data: school } = await supabaseAdmin
      .from('schools')
      .select('code, tenant_kind')
      .eq('id', profile.school_id)
      .maybeSingle();

    if (
      !school ||
      (school.code !== DIRECT_POOL_SCHOOL_CODE &&
        school.tenant_kind !== 'independent_pool')
    ) {
      return {
        ok: false,
        errorCode: 'LEARNER_NOT_FOUND',
        error: 'Target account is not an independent learner.',
      };
    }

    const { data: existingSub } = await supabaseAdmin
      .from('independent_learner_subscriptions')
      .select(
        'trial_started_at, trial_ends_at, current_period_end, billing_notes, created_at'
      )
      .eq('user_id', userId)
      .maybeSingle();

    const trialStartedAt = existingSub?.trial_started_at ?? nowIso;
    const trialEndsAt =
      existingSub?.trial_ends_at ??
      new Date(nowMs + INDEPENDENT_TRIAL_DAYS * DAY_MS).toISOString();

    const existingPeriodEndMs = existingSub?.current_period_end
      ? Date.parse(existingSub.current_period_end)
      : Number.NaN;
    const baseMs =
      Number.isFinite(existingPeriodEndMs) && existingPeriodEndMs > nowMs
        ? existingPeriodEndMs
        : nowMs;
    const nextPeriodEndIso = new Date(
      baseMs + durationDays * DAY_MS
    ).toISOString();
    const nextBillingNotes =
      billingNotes !== undefined
        ? billingNotes
        : (existingSub?.billing_notes ?? '');

    const { error: upsertError } = await supabaseAdmin
      .from('independent_learner_subscriptions')
      .upsert(
        {
          user_id: userId,
          trial_started_at: trialStartedAt,
          trial_ends_at: trialEndsAt,
          subscription_status: 'active',
          monthly_price_pkr: INDEPENDENT_MONTHLY_PRICE_PKR,
          current_period_start: nowIso,
          current_period_end: nextPeriodEndIso,
          activated_by: guard.session.userId,
          billing_notes: nextBillingNotes,
        },
        { onConflict: 'user_id' }
      );

    if (upsertError) {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to activate monthly subscription right now.',
      };
    }

    const authUserRes = await supabaseAdmin.auth.admin
      .getUserById(userId)
      .catch(() => ({ data: { user: null }, error: null }));

    const computed = computeIndependentLearnerEffectiveState({
      trialStartedAt,
      trialEndsAt,
      subscriptionStatus: 'active',
      currentPeriodEnd: nextPeriodEndIso,
      nowMs,
    });

    await revalidateAdminPortalPath();
    return {
      ok: true,
      learner: {
        userId,
        fullName: profile.full_name,
        email: authUserRes.data?.user?.email ?? '',
        trialStartedAt,
        trialEndsAt,
        trialDaysRemaining: computed.trialDaysRemaining,
        effectiveTier: computed.effectiveTier,
        subscriptionStatus: 'active',
        monthlyPricePkr: INDEPENDENT_MONTHLY_PRICE_PKR,
        currentPeriodEnd: nextPeriodEndIso,
        billingNotes: nextBillingNotes,
        createdAt:
          existingSub?.created_at ??
          authUserRes.data?.user?.created_at ??
          profile.updated_at,
      },
    };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to activate monthly subscription right now.',
    };
  }
}

// ============================================================================
// 8. Extend Independent Trial (+7 Days default, 1..30 bounded)
// ============================================================================
const extendTrialSchema = z.object({
  userId: z.string().trim().min(1, 'Learner user ID is required.'),
  extraDays: z.coerce
    .number()
    .int()
    .min(1, 'Extension must be at least 1 day.')
    .max(30, 'Extension must be 30 days or fewer.')
    .optional()
    .default(7),
});

export interface ExtendIndependentTrialInput {
  userId: string;
  extraDays?: number;
}

export async function extendIndependentTrialAction(
  input: ExtendIndependentTrialInput,
  authOverride?: ResolveSessionContextOptions
): Promise<IndependentSubscriptionMutationResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = extendTrialSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'Invalid trial extension.',
    };
  }

  const { userId, extraDays } = parsed.data;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const learner = store.independentLearners.find((l) => l.userId === userId);
    if (!learner) {
      return {
        ok: false,
        errorCode: 'LEARNER_NOT_FOUND',
        error: 'Independent learner account was not found.',
      };
    }

    const existingTrialEndMs = Date.parse(learner.trialEndsAt);
    const baseMs =
      Number.isFinite(existingTrialEndMs) && existingTrialEndMs > nowMs
        ? existingTrialEndMs
        : nowMs;
    learner.trialEndsAt = new Date(baseMs + extraDays * DAY_MS).toISOString();
    if (learner.subscriptionStatus === 'expired') {
      learner.subscriptionStatus = 'trialing';
    }

    const computed = computeIndependentLearnerEffectiveState({
      trialStartedAt: learner.trialStartedAt,
      trialEndsAt: learner.trialEndsAt,
      subscriptionStatus: learner.subscriptionStatus,
      currentPeriodEnd: learner.currentPeriodEnd,
      nowMs,
    });

    await revalidateAdminPortalPath();
    return {
      ok: true,
      learner: {
        userId: learner.userId,
        fullName: learner.fullName,
        email: learner.email,
        trialStartedAt: learner.trialStartedAt,
        trialEndsAt: learner.trialEndsAt,
        trialDaysRemaining: computed.trialDaysRemaining,
        effectiveTier: computed.effectiveTier,
        subscriptionStatus: learner.subscriptionStatus,
        monthlyPricePkr: learner.monthlyPricePkr,
        currentPeriodEnd: learner.currentPeriodEnd,
        billingNotes: learner.billingNotes,
        createdAt: learner.createdAt,
      },
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, school_id, updated_at')
      .eq('id', userId)
      .maybeSingle();

    if (profileError || !profile) {
      return {
        ok: false,
        errorCode: 'LEARNER_NOT_FOUND',
        error: 'Independent learner account was not found.',
      };
    }

    const { data: school } = await supabaseAdmin
      .from('schools')
      .select('code, tenant_kind')
      .eq('id', profile.school_id)
      .maybeSingle();

    if (
      !school ||
      (school.code !== DIRECT_POOL_SCHOOL_CODE &&
        school.tenant_kind !== 'independent_pool')
    ) {
      return {
        ok: false,
        errorCode: 'LEARNER_NOT_FOUND',
        error: 'Target account is not an independent learner.',
      };
    }

    const { data: existingSub } = await supabaseAdmin
      .from('independent_learner_subscriptions')
      .select(
        'trial_started_at, trial_ends_at, subscription_status, monthly_price_pkr, current_period_end, billing_notes, created_at'
      )
      .eq('user_id', userId)
      .maybeSingle();

    const trialStartedAt = existingSub?.trial_started_at ?? nowIso;
    const existingTrialEndMs = existingSub?.trial_ends_at
      ? Date.parse(existingSub.trial_ends_at)
      : Number.NaN;
    const baseMs =
      Number.isFinite(existingTrialEndMs) && existingTrialEndMs > nowMs
        ? existingTrialEndMs
        : nowMs;
    const nextTrialEndsAt = new Date(baseMs + extraDays * DAY_MS).toISOString();
    const nextStatus =
      existingSub?.subscription_status === 'active' ? 'active' : 'trialing';

    const { error: upsertError } = await supabaseAdmin
      .from('independent_learner_subscriptions')
      .upsert(
        {
          user_id: userId,
          trial_started_at: trialStartedAt,
          trial_ends_at: nextTrialEndsAt,
          subscription_status: nextStatus,
          monthly_price_pkr:
            existingSub?.monthly_price_pkr ?? INDEPENDENT_MONTHLY_PRICE_PKR,
          current_period_end: existingSub?.current_period_end ?? null,
          billing_notes: existingSub?.billing_notes ?? '',
        },
        { onConflict: 'user_id' }
      );

    if (upsertError) {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to extend trial right now.',
      };
    }

    const authUserRes = await supabaseAdmin.auth.admin
      .getUserById(userId)
      .catch(() => ({ data: { user: null }, error: null }));

    const computed = computeIndependentLearnerEffectiveState({
      trialStartedAt,
      trialEndsAt: nextTrialEndsAt,
      subscriptionStatus: nextStatus,
      currentPeriodEnd: existingSub?.current_period_end ?? null,
      nowMs,
    });

    await revalidateAdminPortalPath();
    return {
      ok: true,
      learner: {
        userId,
        fullName: profile.full_name,
        email: authUserRes.data?.user?.email ?? '',
        trialStartedAt,
        trialEndsAt: nextTrialEndsAt,
        trialDaysRemaining: computed.trialDaysRemaining,
        effectiveTier: computed.effectiveTier,
        subscriptionStatus: nextStatus,
        monthlyPricePkr:
          existingSub?.monthly_price_pkr ?? INDEPENDENT_MONTHLY_PRICE_PKR,
        currentPeriodEnd: existingSub?.current_period_end ?? null,
        billingNotes: existingSub?.billing_notes ?? '',
        createdAt:
          existingSub?.created_at ??
          authUserRes.data?.user?.created_at ??
          profile.updated_at,
      },
    };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to extend trial right now.',
    };
  }
}

// ============================================================================
// 9. Cancel Independent Monthly Subscription (Reverts Post-Trial to Unit 1 Only)
// ============================================================================
const cancelSubscriptionSchema = z.object({
  userId: z.string().trim().min(1, 'Learner user ID is required.'),
});

export interface CancelIndependentSubscriptionInput {
  userId: string;
}

export async function cancelIndependentSubscriptionAction(
  input: CancelIndependentSubscriptionInput,
  authOverride?: ResolveSessionContextOptions
): Promise<IndependentSubscriptionMutationResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = cancelSubscriptionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'Learner user ID is required.',
    };
  }

  const { userId } = parsed.data;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const learner = store.independentLearners.find((l) => l.userId === userId);
    if (!learner) {
      return {
        ok: false,
        errorCode: 'LEARNER_NOT_FOUND',
        error: 'Independent learner account was not found.',
      };
    }

    learner.subscriptionStatus = 'cancelled';
    learner.currentPeriodEnd = nowIso;

    const computed = computeIndependentLearnerEffectiveState({
      trialStartedAt: learner.trialStartedAt,
      trialEndsAt: learner.trialEndsAt,
      subscriptionStatus: learner.subscriptionStatus,
      currentPeriodEnd: learner.currentPeriodEnd,
      nowMs,
    });

    await revalidateAdminPortalPath();
    return {
      ok: true,
      learner: {
        userId: learner.userId,
        fullName: learner.fullName,
        email: learner.email,
        trialStartedAt: learner.trialStartedAt,
        trialEndsAt: learner.trialEndsAt,
        trialDaysRemaining: computed.trialDaysRemaining,
        effectiveTier: computed.effectiveTier,
        subscriptionStatus: learner.subscriptionStatus,
        monthlyPricePkr: learner.monthlyPricePkr,
        currentPeriodEnd: learner.currentPeriodEnd,
        billingNotes: learner.billingNotes,
        createdAt: learner.createdAt,
      },
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, school_id, updated_at')
      .eq('id', userId)
      .maybeSingle();

    if (profileError || !profile) {
      return {
        ok: false,
        errorCode: 'LEARNER_NOT_FOUND',
        error: 'Independent learner account was not found.',
      };
    }

    const { data: school } = await supabaseAdmin
      .from('schools')
      .select('code, tenant_kind')
      .eq('id', profile.school_id)
      .maybeSingle();

    if (
      !school ||
      (school.code !== DIRECT_POOL_SCHOOL_CODE &&
        school.tenant_kind !== 'independent_pool')
    ) {
      return {
        ok: false,
        errorCode: 'LEARNER_NOT_FOUND',
        error: 'Target account is not an independent learner.',
      };
    }

    const { data: existingSub } = await supabaseAdmin
      .from('independent_learner_subscriptions')
      .select(
        'trial_started_at, trial_ends_at, monthly_price_pkr, billing_notes, created_at'
      )
      .eq('user_id', userId)
      .maybeSingle();

    const trialStartedAt = existingSub?.trial_started_at ?? nowIso;
    const trialEndsAt = existingSub?.trial_ends_at ?? nowIso;

    const { error: upsertError } = await supabaseAdmin
      .from('independent_learner_subscriptions')
      .upsert(
        {
          user_id: userId,
          trial_started_at: trialStartedAt,
          trial_ends_at: trialEndsAt,
          subscription_status: 'cancelled',
          monthly_price_pkr:
            existingSub?.monthly_price_pkr ?? INDEPENDENT_MONTHLY_PRICE_PKR,
          current_period_end: nowIso,
          billing_notes: existingSub?.billing_notes ?? '',
        },
        { onConflict: 'user_id' }
      );

    if (upsertError) {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to cancel subscription right now.',
      };
    }

    const authUserRes = await supabaseAdmin.auth.admin
      .getUserById(userId)
      .catch(() => ({ data: { user: null }, error: null }));

    const computed = computeIndependentLearnerEffectiveState({
      trialStartedAt,
      trialEndsAt,
      subscriptionStatus: 'cancelled',
      currentPeriodEnd: nowIso,
      nowMs,
    });

    await revalidateAdminPortalPath();
    return {
      ok: true,
      learner: {
        userId,
        fullName: profile.full_name,
        email: authUserRes.data?.user?.email ?? '',
        trialStartedAt,
        trialEndsAt,
        trialDaysRemaining: computed.trialDaysRemaining,
        effectiveTier: computed.effectiveTier,
        subscriptionStatus: 'cancelled',
        monthlyPricePkr:
          existingSub?.monthly_price_pkr ?? INDEPENDENT_MONTHLY_PRICE_PKR,
        currentPeriodEnd: nowIso,
        billingNotes: existingSub?.billing_notes ?? '',
        createdAt:
          existingSub?.created_at ??
          authUserRes.data?.user?.created_at ??
          profile.updated_at,
      },
    };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to cancel subscription right now.',
    };
  }
}

// ============================================================================
// 10. Strictly Admin-Only Personal Device Reset (Preserves & Increments reset_count)
// ============================================================================
const resetDeviceSchema = z.object({
  studentUserId: z.string().trim().min(1, 'Student user ID is required.'),
});

export interface ResetStudentPersonalDeviceInput {
  studentUserId: string;
}

export type ResetStudentPersonalDeviceResult =
  | { ok: true; device: AdminStudentPersonalDeviceRow }
  | AdminActionFailure;

export async function resetStudentPersonalDeviceAction(
  input: ResetStudentPersonalDeviceInput,
  authOverride?: ResolveSessionContextOptions
): Promise<ResetStudentPersonalDeviceResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = resetDeviceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'Student user ID is required.',
    };
  }

  const { studentUserId } = parsed.data;
  const nowIso = new Date().toISOString();

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const record = store.personalDevices.find(
      (d) => d.userId === studentUserId
    );
    if (!record) {
      return {
        ok: false,
        errorCode: 'DEVICE_NOT_FOUND',
        error: 'Personal device record not found for that student.',
      };
    }

    const school = store.schools.find((s) => s.id === record.schoolId);
    record.deviceTokenSha256 = UNBOUND_RESET_DEVICE_SHA256;
    record.deviceLabel = ADMIN_RESET_DEVICE_LABEL;
    record.resetCount += 1;
    record.lastResetAt = nowIso;
    record.lastResetBy = guard.session.userId;

    await revalidateAdminPortalPath();
    return {
      ok: true,
      device: {
        userId: record.userId,
        studentName: record.studentName,
        studentEmail: record.studentEmail,
        cohortLabel: record.cohortLabel,
        schoolId: record.schoolId,
        schoolCode: school?.code ?? 'SCHOOL',
        schoolName: school?.name ?? 'Partner School',
        isCurrentlyBound: false,
        deviceLabel: record.deviceLabel,
        boundAt: record.boundAt,
        lastSeenAt: record.lastSeenAt,
        resetCount: record.resetCount,
        lastResetAt: record.lastResetAt,
      },
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: existing, error: lookupError } = await supabaseAdmin
      .from('student_personal_devices')
      .select('user_id, school_id, bound_at, last_seen_at, reset_count')
      .eq('user_id', studentUserId)
      .maybeSingle();

    if (lookupError || !existing) {
      return {
        ok: false,
        errorCode: 'DEVICE_NOT_FOUND',
        error: 'Personal device record not found for that student.',
      };
    }

    const nextResetCount = (existing.reset_count ?? 0) + 1;
    const { error: updateError } = await supabaseAdmin
      .from('student_personal_devices')
      .update({
        device_token_sha256: UNBOUND_RESET_DEVICE_SHA256,
        device_label: ADMIN_RESET_DEVICE_LABEL,
        reset_count: nextResetCount,
        last_reset_at: nowIso,
        last_reset_by: guard.session.userId,
      })
      .eq('user_id', studentUserId);

    if (updateError) {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error: 'Unable to reset student personal device right now.',
      };
    }

    const [profileRes, schoolRes, authUserRes] = await Promise.all([
      supabaseAdmin
        .from('profiles')
        .select('full_name, cohort_label')
        .eq('id', studentUserId)
        .maybeSingle(),
      supabaseAdmin
        .from('schools')
        .select('code, name')
        .eq('id', existing.school_id)
        .maybeSingle(),
      supabaseAdmin.auth.admin
        .getUserById(studentUserId)
        .catch(() => ({ data: { user: null }, error: null })),
    ]);

    await revalidateAdminPortalPath();
    return {
      ok: true,
      device: {
        userId: studentUserId,
        studentName: profileRes.data?.full_name ?? 'Student',
        studentEmail: authUserRes.data?.user?.email ?? '',
        cohortLabel: profileRes.data?.cohort_label ?? 'Cohort A',
        schoolId: existing.school_id,
        schoolCode: schoolRes.data?.code ?? 'SCHOOL',
        schoolName: schoolRes.data?.name ?? 'Partner School',
        isCurrentlyBound: false,
        deviceLabel: ADMIN_RESET_DEVICE_LABEL,
        boundAt: existing.bound_at,
        lastSeenAt: existing.last_seen_at,
        resetCount: nextResetCount,
        lastResetAt: nowIso,
      },
    };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to reset student personal device right now.',
    };
  }
}

// ============================================================================
// 11. Revoke School Lab Workstation
// ============================================================================
const revokeWorkstationSchema = z.object({
  workstationId: z.string().trim().min(1, 'Workstation ID is required.'),
});

export interface RevokeSchoolLabWorkstationInput {
  workstationId: string;
}

export type RevokeSchoolLabWorkstationResult =
  | { ok: true; workstationId: string; revokedAt: string }
  | AdminActionFailure;

export async function revokeSchoolLabWorkstationAction(
  input: RevokeSchoolLabWorkstationInput,
  authOverride?: ResolveSessionContextOptions
): Promise<RevokeSchoolLabWorkstationResult> {
  const guard = await enforceSuperAdminGuard(authOverride);
  if (!guard.ok) return guard;

  const parsed = revokeWorkstationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message ?? 'Workstation ID is required.',
    };
  }

  const { workstationId } = parsed.data;
  const nowIso = new Date().toISOString();

  if (!isLiveSupabaseAdminMode(guard.session)) {
    const store = getDevPreviewAdminStore();
    const workstation = store.labWorkstations.find(
      (w) => w.id === workstationId
    );
    if (!workstation) {
      return {
        ok: false,
        errorCode: 'WORKSTATION_NOT_FOUND',
        error: 'School lab workstation was not found.',
      };
    }

    workstation.revokedAt = workstation.revokedAt ?? nowIso;
    await revalidateAdminPortalPath();
    return {
      ok: true,
      workstationId: workstation.id,
      revokedAt: workstation.revokedAt,
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { data: existing, error: lookupError } = await supabaseAdmin
      .from('school_lab_workstations')
      .select('id, revoked_at')
      .eq('id', workstationId)
      .maybeSingle();

    if (lookupError || !existing) {
      return {
        ok: false,
        errorCode: 'WORKSTATION_NOT_FOUND',
        error: 'School lab workstation was not found.',
      };
    }

    const revokedAt = existing.revoked_at ?? nowIso;
    if (!existing.revoked_at) {
      const { error: updateError } = await supabaseAdmin
        .from('school_lab_workstations')
        .update({ revoked_at: revokedAt })
        .eq('id', workstationId);

      if (updateError) {
        return {
          ok: false,
          errorCode: 'SERVER_ERROR',
          error: 'Unable to revoke school lab workstation right now.',
        };
      }
    }

    await revalidateAdminPortalPath();
    return { ok: true, workstationId: existing.id, revokedAt };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to revoke school lab workstation right now.',
    };
  }
}
