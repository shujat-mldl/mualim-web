import {
  DIRECT_POOL_SCHOOL_CODE,
  MUALIM_HQ_SCHOOL_CODE,
  MUALIM_HQ_SCHOOL_ID,
  MUALIM_HQ_SCHOOL_NAME,
  type SystemUserRole,
  type TenantKind,
} from '../../types/commercial.ts';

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
