import { randomUUID } from 'node:crypto';
import {
  DIRECT_POOL_SCHOOL_CODE,
  MUALIM_HQ_SCHOOL_CODE,
  MUALIM_HQ_SCHOOL_ID,
  MUALIM_HQ_SCHOOL_NAME,
  type SystemUserRole,
  type TenantKind,
} from '../../types/commercial.ts';
import { validateDirectEmailAddress } from '../auth/student-identifier.ts';
import { getDevPreviewAdminStore } from './queries.ts';

export type SessionDestinationPath = '/admin' | '/teacher' | '/dashboard';

export interface AuthenticatedSessionContext {
  userId: string;
  email: string;
  fullName: string;
  role: SystemUserRole;
  schoolId: string;
  schoolCode: string;
  schoolName: string;
  tenantKind: TenantKind;
  isSchoolActive: boolean;
  destination: SessionDestinationPath;
  isDevPreview: boolean;
}

const VALID_SYSTEM_ROLES = new Set<SystemUserRole>([
  'student',
  'teacher',
  'coordinator',
  'mualim_staff',
  'super_admin',
]);

const VALID_TENANT_KINDS = new Set<TenantKind>([
  'school',
  'independent_pool',
  'mualim_hq',
]);

export function parseSuperAdminEmailAllowlist(rawEnv?: string): Set<string> {
  const source = rawEnv ?? process.env.MUALIM_SUPER_ADMIN_EMAILS ?? '';
  const result = new Set<string>();

  for (const part of source.split(/[,;\n\r]+/)) {
    const email = part.trim().toLowerCase();
    if (email && email.includes('@')) {
      result.add(email);
    }
  }

  return result;
}

const SERVER_PROVISIONED_ROLES = new Set<SystemUserRole>([
  'super_admin',
  'mualim_staff',
  'teacher',
  'coordinator',
]);

/**
 * Extracts a server-provisioned role strictly from Supabase's server-only
 * `app_metadata.mualim_role` field (writable ONLY via service_role).
 * NEVER reads or trusts client-writable `user_metadata.role`.
 */
export function extractTrustedAppMetadataRole(
  appMetadata: Record<string, unknown> | null | undefined
): SystemUserRole | null {
  if (!appMetadata || typeof appMetadata !== 'object') {
    return null;
  }
  const raw = appMetadata.mualim_role;
  if (typeof raw !== 'string') {
    return null;
  }
  const normalized = raw.trim().toLowerCase() as SystemUserRole;
  return SERVER_PROVISIONED_ROLES.has(normalized) ? normalized : null;
}

export function resolveDestinationForRole(
  role: SystemUserRole
): SessionDestinationPath {
  if (role === 'super_admin') {
    return '/admin';
  }
  if (role === 'teacher' || role === 'coordinator') {
    return '/teacher';
  }
  return '/dashboard';
}

function normalizeSystemUserRole(rawRole: unknown): SystemUserRole {
  if (typeof rawRole === 'string') {
    const candidate = rawRole.trim().toLowerCase() as SystemUserRole;
    if (VALID_SYSTEM_ROLES.has(candidate)) {
      return candidate;
    }
  }
  return 'student';
}

function inferTenantKind(rawKind: unknown, schoolCode: string): TenantKind {
  if (typeof rawKind === 'string') {
    const candidate = rawKind.trim().toLowerCase() as TenantKind;
    if (VALID_TENANT_KINDS.has(candidate)) {
      return candidate;
    }
  }
  const upperCode = schoolCode.trim().toUpperCase();
  if (upperCode === DIRECT_POOL_SCHOOL_CODE) {
    return 'independent_pool';
  }
  if (upperCode === MUALIM_HQ_SCHOOL_CODE) {
    return 'mualim_hq';
  }
  return 'school';
}

function isMissingColumnError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const code = String(error.code ?? '');
  const message = String(error.message ?? '').toLowerCase();
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    message.includes('column') ||
    message.includes('schema cache')
  );
}

function isSupabaseServerConfiguredEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export interface ResolveSessionContextOptions {
  devPreviewRole?: SystemUserRole;
}

export async function resolveAuthenticatedSessionContext(
  options?: ResolveSessionContextOptions
): Promise<AuthenticatedSessionContext | null> {
  if (!isSupabaseServerConfiguredEnv()) {
    if (process.env.NODE_ENV === 'production') {
      return null;
    }

    const previewRole: SystemUserRole = options?.devPreviewRole ?? 'student';
    if (previewRole === 'super_admin') {
      return {
        userId: 'dev-preview-super-admin',
        email: 'founder@mualim.app',
        fullName: 'Mualim Super Admin',
        role: 'super_admin',
        schoolId: MUALIM_HQ_SCHOOL_ID,
        schoolCode: MUALIM_HQ_SCHOOL_CODE,
        schoolName: MUALIM_HQ_SCHOOL_NAME,
        tenantKind: 'mualim_hq',
        isSchoolActive: true,
        destination: '/admin',
        isDevPreview: true,
      };
    }

    const isMualimStaff = previewRole === 'mualim_staff';
    return {
      userId: `dev-preview-${previewRole}`,
      email: isMualimStaff ? 'staff@mualim.app' : 'pilot@mualim.edu.pk',
      fullName: isMualimStaff ? 'Mualim Staff Member' : 'Amina Tariq',
      role: previewRole,
      schoolId: isMualimStaff
        ? MUALIM_HQ_SCHOOL_ID
        : '00000000-0000-4000-8000-000000000094',
      schoolCode: isMualimStaff ? MUALIM_HQ_SCHOOL_CODE : 'LHR-094',
      schoolName: isMualimStaff
        ? MUALIM_HQ_SCHOOL_NAME
        : 'Model Secondary School, Lahore',
      tenantKind: isMualimStaff ? 'mualim_hq' : 'school',
      isSchoolActive: true,
      destination: resolveDestinationForRole(previewRole),
      isDevPreview: true,
    };
  }

  const { createSupabaseServerClient, createSupabaseServiceRoleClient } =
    await import('../supabase/server');

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const normalizedEmail = (user.email ?? '').trim().toLowerCase();
  const allowlist = parseSuperAdminEmailAllowlist();
  const isAllowlistedSuperAdmin = Boolean(
    normalizedEmail && allowlist.has(normalizedEmail)
  );

  // Read profile (with zero-downtime fallback if role column is missing pre-0006)
  let profile: {
    id: string;
    role?: string | null;
    school_id: string;
    full_name: string;
  } | null = null;

  const profileQuery = await supabase
    .from('profiles')
    .select('id, role, school_id, full_name')
    .eq('id', user.id)
    .maybeSingle();

  if (profileQuery.error && isMissingColumnError(profileQuery.error)) {
    const legacyProfile = await supabase
      .from('profiles')
      .select('id, school_id, full_name')
      .eq('id', user.id)
      .maybeSingle();
    profile = legacyProfile.data
      ? {
          id: legacyProfile.data.id,
          role: 'student',
          school_id: legacyProfile.data.school_id,
          full_name: legacyProfile.data.full_name,
        }
      : null;
  } else if (!profileQuery.error && profileQuery.data) {
    profile = profileQuery.data;
  }

  let resolvedRole: SystemUserRole = normalizeSystemUserRole(profile?.role);
  let resolvedSchoolId = profile?.school_id ?? '';
  let resolvedFullName =
    profile?.full_name?.trim() ||
    (typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim()
      : '') ||
    (isAllowlistedSuperAdmin ? 'Mualim Super Admin' : 'SpeakUp Learner');

  let schoolCode = '';
  let schoolName = '';
  let tenantKind: TenantKind = 'school';
  let isSchoolActive = true;

  // Auto-Bootstrap Law: allowlisted founder/super-admin email is automatically
  // promoted to super_admin on MUALIM-HQ via service_role so admin access is
  // never locked out even right after a fresh database reset.
  if (
    isAllowlistedSuperAdmin &&
    resolvedRole !== 'super_admin' &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  ) {
    try {
      const supabaseAdmin = createSupabaseServiceRoleClient();

      let hqSchoolId: string = MUALIM_HQ_SCHOOL_ID;
      let hqSchoolName: string = MUALIM_HQ_SCHOOL_NAME;

      const hqUpsert = await supabaseAdmin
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
        .maybeSingle();

      if (hqUpsert.error && isMissingColumnError(hqUpsert.error)) {
        const legacyHqUpsert = await supabaseAdmin
          .from('schools')
          .upsert(
            {
              id: MUALIM_HQ_SCHOOL_ID,
              code: MUALIM_HQ_SCHOOL_CODE,
              name: MUALIM_HQ_SCHOOL_NAME,
              city: 'Pakistan',
              shared_lab_timeout_sec: 3600,
            },
            { onConflict: 'code' }
          )
          .select('id, code, name')
          .maybeSingle();

        if (legacyHqUpsert.data) {
          hqSchoolId = legacyHqUpsert.data.id;
          hqSchoolName = legacyHqUpsert.data.name;
        }
      } else if (hqUpsert.data) {
        hqSchoolId = hqUpsert.data.id;
        hqSchoolName = hqUpsert.data.name;
      }

      const bootstrapFullName =
        profile?.full_name?.trim() ||
        (typeof user.user_metadata?.full_name === 'string'
          ? user.user_metadata.full_name.trim()
          : '') ||
        'Mualim Super Admin';

      const { error: upsertProfileError } = await supabaseAdmin
        .from('profiles')
        .upsert(
          {
            id: user.id,
            school_id: hqSchoolId,
            role: 'super_admin',
            full_name: bootstrapFullName,
            cohort_label: 'Administration',
            urdu_support: false,
          },
          { onConflict: 'id' }
        );

      if (!upsertProfileError) {
        resolvedRole = 'super_admin';
        resolvedSchoolId = hqSchoolId;
        resolvedFullName = bootstrapFullName;
        schoolCode = MUALIM_HQ_SCHOOL_CODE;
        schoolName = hqSchoolName;
        tenantKind = 'mualim_hq';
        isSchoolActive = true;
      }
    } catch {
      // Fall through cleanly; allowlisted admin still receives super_admin role below.
    }
  }

  if (isAllowlistedSuperAdmin) {
    resolvedRole = 'super_admin';
    if (!schoolCode) {
      schoolCode = MUALIM_HQ_SCHOOL_CODE;
      schoolName = MUALIM_HQ_SCHOOL_NAME;
      tenantKind = 'mualim_hq';
      isSchoolActive = true;
    }
  }

  // Server-only app_metadata.mualim_role self-healing (never trusts user_metadata.role).
  const trustedAppRole = extractTrustedAppMetadataRole(
    user.app_metadata as Record<string, unknown> | undefined
  );
  if (
    trustedAppRole &&
    (!profile || normalizeSystemUserRole(profile.role) === 'student') &&
    !isAllowlistedSuperAdmin
  ) {
    const appMetaSchoolId =
      typeof user.app_metadata?.school_id === 'string'
        ? user.app_metadata.school_id.trim()
        : '';
    const targetSchoolId =
      profile?.school_id ||
      appMetaSchoolId ||
      (trustedAppRole === 'mualim_staff' || trustedAppRole === 'super_admin'
        ? MUALIM_HQ_SCHOOL_ID
        : '');

    resolvedRole = trustedAppRole;
    if (targetSchoolId) {
      resolvedSchoolId = targetSchoolId;
    }

    if (Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY) && resolvedSchoolId) {
      try {
        const supabaseAdmin = createSupabaseServiceRoleClient();
        await supabaseAdmin.from('profiles').upsert(
          {
            id: user.id,
            school_id: resolvedSchoolId,
            role: trustedAppRole,
            full_name: resolvedFullName,
            cohort_label:
              trustedAppRole === 'mualim_staff'
                ? 'Mualim Staff'
                : trustedAppRole === 'super_admin'
                  ? 'Administration'
                  : 'Faculty',
            urdu_support: false,
          },
          { onConflict: 'id' }
        );
      } catch {
        // Non-fatal profile self-heal failure; session still resolves trusted role.
      }
    }
  }

  // Load school metadata when not already resolved by MUALIM-HQ bootstrap
  if (resolvedSchoolId && !schoolCode) {
    const schoolQuery = await supabase
      .from('schools')
      .select('code, name, tenant_kind, is_active')
      .eq('id', resolvedSchoolId)
      .maybeSingle();

    if (schoolQuery.error && isMissingColumnError(schoolQuery.error)) {
      const legacySchool = await supabase
        .from('schools')
        .select('code, name')
        .eq('id', resolvedSchoolId)
        .maybeSingle();

      if (legacySchool.data) {
        schoolCode = legacySchool.data.code;
        schoolName = legacySchool.data.name;
        tenantKind = inferTenantKind(undefined, legacySchool.data.code);
        isSchoolActive = true;
      }
    } else if (!schoolQuery.error && schoolQuery.data) {
      schoolCode = schoolQuery.data.code;
      schoolName = schoolQuery.data.name;
      tenantKind = inferTenantKind(
        schoolQuery.data.tenant_kind,
        schoolQuery.data.code
      );
      isSchoolActive = schoolQuery.data.is_active !== false;
    }
  }

  return {
    userId: user.id,
    email: normalizedEmail,
    fullName: resolvedFullName,
    role: resolvedRole,
    schoolId: resolvedSchoolId,
    schoolCode,
    schoolName,
    tenantKind,
    isSchoolActive,
    destination: resolveDestinationForRole(resolvedRole),
    isDevPreview: false,
  };
}

export async function requireSuperAdminPageSession(): Promise<AuthenticatedSessionContext> {
  const { redirect } = await import('next/navigation');

  const isLocalPreview =
    !isSupabaseServerConfiguredEnv() && process.env.NODE_ENV !== 'production';

  const ctx = await resolveAuthenticatedSessionContext(
    isLocalPreview ? { devPreviewRole: 'super_admin' } : undefined
  );

  if (!ctx) {
    return redirect('/login?next=/admin');
  }

  if (ctx.role !== 'super_admin') {
    return redirect(resolveDestinationForRole(ctx.role));
  }

  return ctx;
}

export type RequireSuperAdminActionResult =
  | { ok: true; session: AuthenticatedSessionContext }
  | {
      ok: false;
      errorCode: 'UNAUTHENTICATED' | 'FORBIDDEN_SUPER_ADMIN_ONLY';
      error: string;
    };

export async function requireSuperAdminActionSession(
  options?: ResolveSessionContextOptions
): Promise<RequireSuperAdminActionResult> {
  const isLocalPreview =
    !isSupabaseServerConfiguredEnv() && process.env.NODE_ENV !== 'production';

  const ctx = await resolveAuthenticatedSessionContext(
    isLocalPreview
      ? { devPreviewRole: options?.devPreviewRole ?? 'super_admin' }
      : undefined
  );

  if (!ctx) {
    return {
      ok: false,
      errorCode: 'UNAUTHENTICATED',
      error: 'Please sign in as a Mualim Super Admin to continue.',
    };
  }

  if (ctx.role !== 'super_admin') {
    return {
      ok: false,
      errorCode: 'FORBIDDEN_SUPER_ADMIN_ONLY',
      error:
        'This action is restricted strictly to Mualim Super Administrators.',
    };
  }

  return { ok: true, session: ctx };
}

// ============================================================================
// Wave ADM-5: Dedicated /admin Self-Auth Gate & One-Time First-Admin Bootstrap
// ============================================================================

export interface SuperAdminExistenceCheck {
  exists: boolean;
  migration0018Ready: boolean;
}

export async function checkAnySuperAdminExists(options?: {
  devPreviewSuperAdminCount?: number;
  useDevPreviewStore?: boolean;
}): Promise<SuperAdminExistenceCheck> {
  const isLocalPreview =
    Boolean(options?.useDevPreviewStore) ||
    (!isSupabaseServerConfiguredEnv() && process.env.NODE_ENV !== 'production');

  if (isLocalPreview) {
    if (options?.devPreviewSuperAdminCount !== undefined) {
      return {
        exists: options.devPreviewSuperAdminCount > 0,
        migration0018Ready: true,
      };
    }
    const store = getDevPreviewAdminStore();
    const exists = store.mualimStaff.some((m) => m.role === 'super_admin');
    return { exists, migration0018Ready: true };
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    // Fail closed if service_role is absent in live mode so bootstrap never opens unsafely.
    return { exists: true, migration0018Ready: true };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    const { count, error } = await supabaseAdmin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'super_admin');

    if (error) {
      if (isMissingColumnError(error)) {
        return { exists: false, migration0018Ready: false };
      }
      return { exists: true, migration0018Ready: true };
    }

    return {
      exists: (count ?? 0) > 0,
      migration0018Ready: true,
    };
  } catch {
    return { exists: true, migration0018Ready: true };
  }
}

export type SuperAdminPortalGateResult =
  | {
      status: 'authorized';
      session: AuthenticatedSessionContext;
    }
  | {
      status: 'unauthenticated';
      allowFirstTimeBootstrap: boolean;
      migration0018Ready: boolean;
    }
  | {
      status: 'forbidden_role';
      session: AuthenticatedSessionContext;
      allowFirstTimeBootstrap: boolean;
    };

export type DevPreviewAdminGateMode =
  | 'authorized'
  | 'unauthenticated_empty'
  | 'unauthenticated_locked'
  | 'forbidden_student';

export async function resolveSuperAdminPortalGateState(options?: {
  devPreviewMode?: DevPreviewAdminGateMode;
}): Promise<SuperAdminPortalGateResult> {
  const isLocalPreview =
    !isSupabaseServerConfiguredEnv() && process.env.NODE_ENV !== 'production';

  if (isLocalPreview) {
    const mode: DevPreviewAdminGateMode =
      options?.devPreviewMode ?? 'authorized';

    if (mode === 'authorized') {
      const session = await resolveAuthenticatedSessionContext({
        devPreviewRole: 'super_admin',
      });
      if (session) {
        return { status: 'authorized', session };
      }
    }

    if (mode === 'unauthenticated_empty') {
      return {
        status: 'unauthenticated',
        allowFirstTimeBootstrap: true,
        migration0018Ready: true,
      };
    }

    if (mode === 'unauthenticated_locked') {
      return {
        status: 'unauthenticated',
        allowFirstTimeBootstrap: false,
        migration0018Ready: true,
      };
    }

    const studentSession = await resolveAuthenticatedSessionContext({
      devPreviewRole: 'student',
    });
    const check = await checkAnySuperAdminExists({ useDevPreviewStore: true });
    if (studentSession) {
      return {
        status: 'forbidden_role',
        session: studentSession,
        allowFirstTimeBootstrap: !check.exists,
      };
    }

    return {
      status: 'unauthenticated',
      allowFirstTimeBootstrap: !check.exists,
      migration0018Ready: check.migration0018Ready,
    };
  }

  const ctx = await resolveAuthenticatedSessionContext();
  if (ctx && ctx.role === 'super_admin') {
    return { status: 'authorized', session: ctx };
  }

  const check = await checkAnySuperAdminExists();

  if (!ctx) {
    return {
      status: 'unauthenticated',
      allowFirstTimeBootstrap: !check.exists,
      migration0018Ready: check.migration0018Ready,
    };
  }

  return {
    status: 'forbidden_role',
    session: ctx,
    allowFirstTimeBootstrap: !check.exists,
  };
}

export type BootstrapFirstSuperAdminResult =
  | { ok: true; email: string }
  | {
      ok: false;
      errorCode:
        | 'VALIDATION_ERROR'
        | 'BOOTSTRAP_LOCKED'
        | 'EXISTING_EMAIL_PASSWORD_MISMATCH'
        | 'MIGRATION_0018_REQUIRED'
        | 'SERVER_ERROR';
      error: string;
    };

function isDuplicateEmailAuthError(error: {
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

export async function bootstrapFirstSuperAdminAccount(input: {
  fullName: string;
  email: string;
  password: string;
  useDevPreviewStore?: boolean;
}): Promise<BootstrapFirstSuperAdminResult> {
  const fullName = (input.fullName ?? '').trim();
  if (fullName.length < 2 || fullName.length > 80) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: 'Full name must be between 2 and 80 characters.',
    };
  }

  let normalizedEmail: string;
  try {
    normalizedEmail = validateDirectEmailAddress(input.email ?? '');
  } catch (err) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error:
        err instanceof Error
          ? err.message
          : 'Please enter a valid email address.',
    };
  }

  const password = input.password ?? '';
  if (password.length < 8 || password.length > 72) {
    return {
      ok: false,
      errorCode: 'VALIDATION_ERROR',
      error: 'Password must be between 8 and 72 characters.',
    };
  }

  const usePreview =
    Boolean(input.useDevPreviewStore) ||
    (!isSupabaseServerConfiguredEnv() && process.env.NODE_ENV !== 'production');

  const existenceCheck = await checkAnySuperAdminExists({
    useDevPreviewStore: usePreview,
  });

  if (existenceCheck.exists) {
    return {
      ok: false,
      errorCode: 'BOOTSTRAP_LOCKED',
      error:
        'Initial Super Admin setup is permanently locked because a Super Admin account already exists. Please sign in.',
    };
  }

  const nowIso = new Date().toISOString();

  if (usePreview) {
    const store = getDevPreviewAdminStore();
    const hasHq = store.schools.some(
      (s) => s.code.toUpperCase() === MUALIM_HQ_SCHOOL_CODE
    );
    if (!hasHq) {
      store.schools.push({
        id: MUALIM_HQ_SCHOOL_ID,
        code: MUALIM_HQ_SCHOOL_CODE,
        name: MUALIM_HQ_SCHOOL_NAME,
        city: 'Pakistan',
        sharedLabTimeoutSec: 3600,
        tenantKind: 'mualim_hq',
        isActive: true,
        labSetupPinSha256: null,
        labSetupPinHint: null,
        createdAt: nowIso,
      });
    }

    const existingStaff = store.mualimStaff.find(
      (m) => m.email.toLowerCase() === normalizedEmail
    );
    if (existingStaff) {
      existingStaff.fullName = fullName;
      existingStaff.role = 'super_admin';
    } else {
      store.mualimStaff.unshift({
        userId: randomUUID(),
        fullName,
        email: normalizedEmail,
        role: 'super_admin',
        createdAt: nowIso,
      });
    }

    return { ok: true, email: normalizedEmail };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Server authentication credentials are not configured.',
    };
  }

  try {
    const { createSupabaseServiceRoleClient } = await import(
      '../supabase/server'
    );
    const supabaseAdmin = createSupabaseServiceRoleClient();

    // Atomic re-check right before mutation
    const { count: currentAdminCount, error: recountError } =
      await supabaseAdmin
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'super_admin');

    if (recountError && isMissingColumnError(recountError)) {
      return {
        ok: false,
        errorCode: 'MIGRATION_0018_REQUIRED',
        error:
          'Database migration 0018 has not been applied yet. Paste supabase/migrations/0018_admin_portal_trials_subscriptions_and_devices.sql into your Supabase SQL Editor once, then click Create Super Admin Account again.',
      };
    }

    if ((currentAdminCount ?? 0) > 0) {
      return {
        ok: false,
        errorCode: 'BOOTSTRAP_LOCKED',
        error:
          'Initial Super Admin setup is permanently locked because a Super Admin account already exists. Please sign in.',
      };
    }

    // Ensure MUALIM-HQ exists in public.schools
    let hqSchoolId: string = MUALIM_HQ_SCHOOL_ID;
    const hqUpsert = await supabaseAdmin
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
      .select('id')
      .maybeSingle();

    if (hqUpsert.error && isMissingColumnError(hqUpsert.error)) {
      const legacyHq = await supabaseAdmin
        .from('schools')
        .upsert(
          {
            id: MUALIM_HQ_SCHOOL_ID,
            code: MUALIM_HQ_SCHOOL_CODE,
            name: MUALIM_HQ_SCHOOL_NAME,
            city: 'Pakistan',
            shared_lab_timeout_sec: 3600,
          },
          { onConflict: 'code' }
        )
        .select('id')
        .maybeSingle();

      if (legacyHq.data?.id) {
        hqSchoolId = legacyHq.data.id;
      }
    } else if (hqUpsert.data?.id) {
      hqSchoolId = hqUpsert.data.id;
    }

    let targetUserId = '';
    let createdNewAuthUser = false;

    const { data: createdData, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email: normalizedEmail,
        password,
        email_confirm: true,
        app_metadata: {
          mualim_role: 'super_admin',
          school_id: hqSchoolId,
          school_code: MUALIM_HQ_SCHOOL_CODE,
        },
        user_metadata: {
          full_name: fullName,
          role: 'super_admin',
          school_id: hqSchoolId,
          school_code: MUALIM_HQ_SCHOOL_CODE,
          cohort_label: 'Administration',
        },
      });

    if (!createError && createdData.user) {
      targetUserId = createdData.user.id;
      createdNewAuthUser = true;
    } else if (createError && isDuplicateEmailAuthError(createError)) {
      // Email already exists in auth.users while 0 super_admins exist.
      // Verify password ownership via throwaway stateless anon client before promoting.
      const { createClient } = await import('@supabase/supabase-js');
      const verifierClient = createClient(url, anonKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data: signInData, error: signInError } =
        await verifierClient.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (signInError || !signInData.user?.id) {
        return {
          ok: false,
          errorCode: 'EXISTING_EMAIL_PASSWORD_MISMATCH',
          error:
            'An account with this email already exists. Enter its existing password to promote it to Super Admin, or choose another email address.',
        };
      }

      targetUserId = signInData.user.id;
      await supabaseAdmin.auth.admin
        .updateUserById(targetUserId, {
          email_confirm: true,
          app_metadata: {
            mualim_role: 'super_admin',
            school_id: hqSchoolId,
            school_code: MUALIM_HQ_SCHOOL_CODE,
          },
          user_metadata: {
            full_name: fullName,
            role: 'super_admin',
            school_id: hqSchoolId,
            school_code: MUALIM_HQ_SCHOOL_CODE,
            cohort_label: 'Administration',
          },
        })
        .catch(() => null);
    } else {
      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error:
          createError?.message ??
          'Unable to create Super Admin account right now. Please retry.',
      };
    }

    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert(
        {
          id: targetUserId,
          school_id: hqSchoolId,
          role: 'super_admin',
          full_name: fullName,
          cohort_label: 'Administration',
          urdu_support: false,
        },
        { onConflict: 'id' }
      );

    if (profileError) {
      if (createdNewAuthUser) {
        try {
          await supabaseAdmin.auth.admin.deleteUser(targetUserId);
        } catch {
          // Non-fatal rollback cleanup failure.
        }
      }

      const pgCode = String(profileError.code ?? '');
      const pgMsg = String(profileError.message ?? '').toLowerCase();
      if (
        pgCode === '23514' ||
        pgMsg.includes('profiles_role_check') ||
        isMissingColumnError(profileError)
      ) {
        return {
          ok: false,
          errorCode: 'MIGRATION_0018_REQUIRED',
          error:
            'Database migration 0018 has not been applied yet. Paste supabase/migrations/0018_admin_portal_trials_subscriptions_and_devices.sql into your Supabase SQL Editor once, then click Create Super Admin Account again.',
        };
      }

      return {
        ok: false,
        errorCode: 'SERVER_ERROR',
        error:
          'Unable to save Super Admin profile right now. Please check database permissions and retry.',
      };
    }

    return { ok: true, email: normalizedEmail };
  } catch {
    return {
      ok: false,
      errorCode: 'SERVER_ERROR',
      error: 'Unable to complete Super Admin bootstrap right now.',
    };
  }
}

// ============================================================================
// Wave ADM-7: Deterministic Staff & Teacher Sign-In Diagnostic Classifier
// ============================================================================

export type StaffSignInAudience =
  | 'mualim_staff'
  | 'teacher'
  | 'auto_email_fallback';

export type StaffSignInDiagnosticStatus =
  | 'account_not_found'
  | 'wrong_portal_role'
  | 'needs_confirmation_repair'
  | 'password_mismatch';

export interface ClassifyStaffSignInAccountInput {
  audience: StaffSignInAudience;
  email: string;
  authExists: boolean;
  emailConfirmed: boolean;
  effectiveRole: SystemUserRole | null;
  tenantKind: TenantKind | null;
}

export interface StaffSignInDiagnosticDecision {
  status: StaffSignInDiagnosticStatus;
  message: string;
}

export function classifyStaffSignInAccountState(
  input: ClassifyStaffSignInAccountInput
): StaffSignInDiagnosticDecision {
  const email = input.email.trim().toLowerCase();

  if (!input.authExists) {
    if (input.audience === 'mualim_staff') {
      return {
        status: 'account_not_found',
        message: `No Mualim Staff account exists for ${email} yet. Open /admin → Mualim Staff to create this staff account.`,
      };
    }
    if (input.audience === 'teacher') {
      return {
        status: 'account_not_found',
        message: `No Teacher account exists for ${email} yet. Open /admin → Schools & Teachers to provision this teacher account.`,
      };
    }
    return {
      status: 'account_not_found',
      message: `No SpeakUp account exists for ${email}. Check the email address or switch to Create Account.`,
    };
  }

  const isStaffRole =
    input.effectiveRole === 'mualim_staff' ||
    input.effectiveRole === 'super_admin';
  const isTeacherRole =
    input.effectiveRole === 'teacher' || input.effectiveRole === 'coordinator';

  if (input.audience === 'mualim_staff' && !isStaffRole) {
    return {
      status: 'wrong_portal_role',
      message: isTeacherRole
        ? `This email (${email}) is registered as a School Teacher, not Mualim Staff. Select "Teacher" above to sign in.`
        : `This email (${email}) is currently a learner account, not Mualim Staff. Open /admin → Mualim Staff and submit ${email} under Register Mualim Staff to grant staff access and set its password.`,
    };
  }

  if (input.audience === 'teacher' && !isTeacherRole && !isStaffRole) {
    return {
      status: 'wrong_portal_role',
      message: `This email (${email}) is a learner account, not a School Teacher. Select "Independent learners" or "School Student" above, or provision this teacher email in /admin → Schools & Teachers.`,
    };
  }

  if (!input.emailConfirmed && (isStaffRole || isTeacherRole)) {
    return {
      status: 'needs_confirmation_repair',
      message: `Confirming authentication status for ${email} and retrying sign-in…`,
    };
  }

  if (input.audience === 'mualim_staff' || isStaffRole) {
    return {
      status: 'password_mismatch',
      message: `Mualim Staff account found for ${email}, but the password did not match. Open /admin → Mualim Staff and click "Reset Password" next to ${email} to set a fresh verified password.`,
    };
  }

  if (input.audience === 'teacher' || isTeacherRole) {
    return {
      status: 'password_mismatch',
      message: `Teacher account found for ${email}, but the password did not match. Open /admin → Schools & Teachers and click "Reset Password" next to ${email} to set a fresh verified password.`,
    };
  }

  return {
    status: 'password_mismatch',
    message: `Invalid password for ${email}. Please check your password or use Forgot password?`,
  };
}
