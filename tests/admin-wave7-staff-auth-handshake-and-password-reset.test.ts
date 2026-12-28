import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  provisionMualimStaffAction,
  provisionSchoolTeacherAction,
  registerAdminSchoolAction,
  resetAdminManagedAccountPasswordAction,
} from '../src/lib/admin/actions.ts';
import {
  classifyStaffSignInAccountState,
  extractTrustedAppMetadataRole,
} from '../src/lib/admin/auth.ts';
import {
  getDevPreviewAdminStore,
  listAllSupabaseAuthUsers,
  resetDevPreviewAdminStore,
} from '../src/lib/admin/queries.ts';
import type { SystemUserRole } from '../src/types/commercial.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave ADM-7 — End-to-End Staff/Teacher Auth Handshake, GoTrue Password Verification & Inline Reset', () => {
  it('Test 1 — Super-Admin Guard Blocks Non-Admins on resetAdminManagedAccountPasswordAction While Super Admin Succeeds & Handles Unknown Users', async () => {
    resetDevPreviewAdminStore();

    // Provision a staff member and a teacher
    const staffRes = await provisionMualimStaffAction({
      fullName: 'Areeba Khan',
      email: 'areeba.khan@mualim.app',
      password: 'initial-password-1',
    });
    assert.equal(staffRes.ok, true);
    if (!staffRes.ok) return;

    const schoolRes = await registerAdminSchoolAction({
      name: 'Beaconhouse Model Town',
      code: 'BMT-701',
      city: 'Lahore',
    });
    assert.equal(schoolRes.ok, true);
    if (!schoolRes.ok) return;

    const teacherRes = await provisionSchoolTeacherAction({
      schoolId: schoolRes.school.id,
      fullName: 'Sir Tariq Mehmood',
      email: 'tariq.mehmood@bmt.edu.pk',
      password: 'teacher-password-1',
      role: 'teacher',
    });
    assert.equal(teacherRes.ok, true);
    if (!teacherRes.ok) return;

    // Non-admin roles strictly rejected with FORBIDDEN_SUPER_ADMIN_ONLY
    const blockedRoles: readonly SystemUserRole[] = [
      'student',
      'teacher',
      'coordinator',
      'mualim_staff',
    ];
    for (const role of blockedRoles) {
      const blocked = await resetAdminManagedAccountPasswordAction(
        {
          targetUserId: staffRes.staff.userId,
          newPassword: 'hacked-password-999',
        },
        { devPreviewRole: role }
      );
      assert.equal(blocked.ok, false, `Role ${role} must be rejected`);
      if (!blocked.ok) {
        assert.equal(blocked.errorCode, 'FORBIDDEN_SUPER_ADMIN_ONLY');
      }
    }

    // Super Admin succeeds on provisioned staff & teacher accounts
    const staffReset = await resetAdminManagedAccountPasswordAction(
      {
        targetUserId: staffRes.staff.userId,
        newPassword: 'fresh-staff-password-2',
      },
      { devPreviewRole: 'super_admin' }
    );
    assert.equal(staffReset.ok, true);
    if (staffReset.ok) {
      assert.equal(staffReset.userId, staffRes.staff.userId);
      assert.equal(staffReset.email, 'areeba.khan@mualim.app');
    }

    const teacherReset = await resetAdminManagedAccountPasswordAction(
      {
        targetUserId: teacherRes.teacher.userId,
        newPassword: 'fresh-teacher-password-2',
      },
      { devPreviewRole: 'super_admin' }
    );
    assert.equal(teacherReset.ok, true);
    if (teacherReset.ok) {
      assert.equal(teacherReset.userId, teacherRes.teacher.userId);
      assert.equal(teacherReset.email, 'tariq.mehmood@bmt.edu.pk');
    }

    // Unknown user ID returns STAFF_NOT_FOUND
    const missingReset = await resetAdminManagedAccountPasswordAction(
      {
        targetUserId: '00000000-0000-4000-8000-999999999999',
        newPassword: 'fresh-password-3',
      },
      { devPreviewRole: 'super_admin' }
    );
    assert.equal(missingReset.ok, false);
    if (!missingReset.ok) {
      assert.equal(missingReset.errorCode, 'STAFF_NOT_FOUND');
    }
  });

  it('Test 2 — Idempotent Staff & Teacher Upsert-Repair, Super-Admin Protection & Live GoTrue Handshake Contracts', async () => {
    resetDevPreviewAdminStore();

    // 1. Re-submitting an existing Mualim Staff email updates cleanly (idempotent repair)
    const firstStaff = await provisionMualimStaffAction({
      fullName: 'Hira Siddiqui',
      email: 'hira@mualim.app',
      password: 'password-v1-123',
    });
    assert.equal(firstStaff.ok, true);
    if (!firstStaff.ok) return;
    assert.equal(firstStaff.staff.authConfirmed, true);

    const repairedStaff = await provisionMualimStaffAction({
      fullName: 'Hira Siddiqui Updated',
      email: 'HIRA@mualim.app',
      password: 'password-v2-456',
    });
    assert.equal(repairedStaff.ok, true);
    if (!repairedStaff.ok) return;
    assert.equal(repairedStaff.updatedExisting, true);
    assert.equal(repairedStaff.staff.userId, firstStaff.staff.userId);
    assert.equal(repairedStaff.staff.fullName, 'Hira Siddiqui Updated');

    // 2. Attempting to overwrite a super_admin email is strictly rejected with CANNOT_REMOVE_SUPER_ADMIN
    const superAdminEmail =
      getDevPreviewAdminStore().mualimStaff.find(
        (m) => m.role === 'super_admin'
      )?.email ?? 'founder@mualim.app';
    const overwriteAdmin = await provisionMualimStaffAction({
      fullName: 'Downgraded Admin',
      email: superAdminEmail,
      password: 'overwrite-attempt-123',
    });
    assert.equal(overwriteAdmin.ok, false);
    if (!overwriteAdmin.ok) {
      assert.equal(overwriteAdmin.errorCode, 'CANNOT_REMOVE_SUPER_ADMIN');
    }

    // 3. Re-submitting an existing School Teacher email updates cleanly without duplicating
    const school = getDevPreviewAdminStore().schools.find(
      (s) => s.tenantKind === 'school'
    );
    assert.ok(school);
    const firstTeacher = await provisionSchoolTeacherAction({
      schoolId: school.id,
      fullName: 'Ms. Rabia',
      email: 'rabia@school.edu.pk',
      password: 'teacher-pass-v1',
      role: 'teacher',
    });
    assert.equal(firstTeacher.ok, true);
    if (!firstTeacher.ok) return;

    const repairedTeacher = await provisionSchoolTeacherAction({
      schoolId: school.id,
      fullName: 'Ms. Rabia Coordinator',
      email: 'RABIA@school.edu.pk',
      password: 'teacher-pass-v2',
      role: 'coordinator',
    });
    assert.equal(repairedTeacher.ok, true);
    if (!repairedTeacher.ok) return;
    assert.equal(repairedTeacher.updatedExisting, true);
    assert.equal(repairedTeacher.teacher.userId, firstTeacher.teacher.userId);
    assert.equal(repairedTeacher.teacher.role, 'coordinator');
    assert.equal(repairedTeacher.teacher.authConfirmed, true);

    // 4. Multi-page listAllSupabaseAuthUsers paginates and deduplicates cleanly
    const mockAdmin = {
      auth: {
        admin: {
          listUsers: async ({ page }: { page: number; perPage: number }) => {
            if (page === 1) {
              return {
                data: {
                  users: [
                    { id: 'u1', email: 'a@mualim.app', email_confirmed_at: '2026-01-01T00:00:00Z' },
                    { id: 'u2', email: 'b@mualim.app', email_confirmed_at: '2026-01-01T00:00:00Z' },
                  ],
                },
                error: null,
              };
            }
            return {
              data: {
                users: [
                  { id: 'u2', email: 'b@mualim.app', email_confirmed_at: '2026-01-01T00:00:00Z' },
                  { id: 'u3', email: 'c@mualim.app', email_confirmed_at: null },
                ],
              },
              error: null,
            };
          },
        },
      },
    };
    const pagedUsers = await listAllSupabaseAuthUsers(mockAdmin, 5, 2);
    assert.equal(pagedUsers.length, 3);
    assert.deepEqual(
      pagedUsers.map((u) => u.id).sort(),
      ['u1', 'u2', 'u3']
    );

    // 5. Static contracts in src/lib/admin/actions.ts
    const actionsSrc = readRepoFile('src/lib/admin/actions.ts');
    assert.match(actionsSrc, /function verifyAndRepairGoTruePasswordLogin\(/);
    assert.match(actionsSrc, /mualim_role:\s*'mualim_staff'/);
    assert.match(actionsSrc, /mualim_role:\s*role/);
    assert.match(actionsSrc, /function isProductionMissingServiceRole\(/);
    assert.match(actionsSrc, /SUPABASE_SERVICE_ROLE_KEY/);
  });

  it('Test 3 — extractTrustedAppMetadataRole Security Law (Server-Only app_metadata vs Never Client user_metadata)', () => {
    assert.equal(
      extractTrustedAppMetadataRole({ mualim_role: 'super_admin' }),
      'super_admin'
    );
    assert.equal(
      extractTrustedAppMetadataRole({ mualim_role: 'mualim_staff' }),
      'mualim_staff'
    );
    assert.equal(
      extractTrustedAppMetadataRole({ mualim_role: 'teacher' }),
      'teacher'
    );
    assert.equal(
      extractTrustedAppMetadataRole({ mualim_role: 'coordinator' }),
      'coordinator'
    );
    assert.equal(
      extractTrustedAppMetadataRole({ mualim_role: '  MUALIM_STAFF  ' }),
      'mualim_staff'
    );

    // Student, invalid, or absent roles MUST return null
    assert.equal(extractTrustedAppMetadataRole({ mualim_role: 'student' }), null);
    assert.equal(extractTrustedAppMetadataRole({ mualim_role: 'admin' }), null);
    assert.equal(extractTrustedAppMetadataRole({ role: 'super_admin' }), null);
    assert.equal(extractTrustedAppMetadataRole(null), null);
    assert.equal(extractTrustedAppMetadataRole(undefined), null);

    // Verify src/lib/admin/auth.ts uses user.app_metadata and NEVER elevates from user.user_metadata.role
    const authSrc = readRepoFile('src/lib/admin/auth.ts');
    assert.match(authSrc, /extractTrustedAppMetadataRole\(\s*user\.app_metadata/);
    assert.doesNotMatch(
      authSrc,
      /user\.user_metadata\?\.role/,
      'auth.ts must NEVER elevate privileges from client-writable user.user_metadata.role'
    );
  });

  it('Test 4 — classifyStaffSignInAccountState Matrix & /api/auth/staff-signin + /login Wiring', () => {
    // 1. Account not found
    const missingStaff = classifyStaffSignInAccountState({
      audience: 'mualim_staff',
      email: 'new.staff@mualim.app',
      authExists: false,
      emailConfirmed: false,
      effectiveRole: null,
      tenantKind: null,
    });
    assert.equal(missingStaff.status, 'account_not_found');
    assert.match(missingStaff.message, /\/admin → Mualim Staff/);

    const missingTeacher = classifyStaffSignInAccountState({
      audience: 'teacher',
      email: 'new.teacher@school.edu.pk',
      authExists: false,
      emailConfirmed: false,
      effectiveRole: null,
      tenantKind: null,
    });
    assert.equal(missingTeacher.status, 'account_not_found');
    assert.match(missingTeacher.message, /\/admin → Schools & Teachers/);

    // 2. Wrong portal role
    const teacherOnStaffTab = classifyStaffSignInAccountState({
      audience: 'mualim_staff',
      email: 'teacher@school.edu.pk',
      authExists: true,
      emailConfirmed: true,
      effectiveRole: 'teacher',
      tenantKind: 'school',
    });
    assert.equal(teacherOnStaffTab.status, 'wrong_portal_role');
    assert.match(teacherOnStaffTab.message, /Select "Teacher" above/);

    const learnerOnStaffTab = classifyStaffSignInAccountState({
      audience: 'mualim_staff',
      email: 'learner@gmail.com',
      authExists: true,
      emailConfirmed: true,
      effectiveRole: 'student',
      tenantKind: 'independent_pool',
    });
    assert.equal(learnerOnStaffTab.status, 'wrong_portal_role');
    assert.match(learnerOnStaffTab.message, /Register Mualim Staff/);

    const learnerOnTeacherTab = classifyStaffSignInAccountState({
      audience: 'teacher',
      email: 'learner@gmail.com',
      authExists: true,
      emailConfirmed: true,
      effectiveRole: 'student',
      tenantKind: 'independent_pool',
    });
    assert.equal(learnerOnTeacherTab.status, 'wrong_portal_role');
    assert.match(learnerOnTeacherTab.message, /not a School Teacher/);

    // 3. Unconfirmed staff/teacher triggers automatic server confirmation repair
    const unconfirmedStaff = classifyStaffSignInAccountState({
      audience: 'mualim_staff',
      email: 'staff@mualim.app',
      authExists: true,
      emailConfirmed: false,
      effectiveRole: 'mualim_staff',
      tenantKind: 'mualim_hq',
    });
    assert.equal(unconfirmedStaff.status, 'needs_confirmation_repair');

    const unconfirmedTeacher = classifyStaffSignInAccountState({
      audience: 'teacher',
      email: 'teacher@school.edu.pk',
      authExists: true,
      emailConfirmed: false,
      effectiveRole: 'coordinator',
      tenantKind: 'school',
    });
    assert.equal(unconfirmedTeacher.status, 'needs_confirmation_repair');

    // 4. Confirmed account with wrong password returns actionable Reset Password hint
    const wrongStaffPass = classifyStaffSignInAccountState({
      audience: 'mualim_staff',
      email: 'staff@mualim.app',
      authExists: true,
      emailConfirmed: true,
      effectiveRole: 'mualim_staff',
      tenantKind: 'mualim_hq',
    });
    assert.equal(wrongStaffPass.status, 'password_mismatch');
    assert.match(wrongStaffPass.message, /Reset Password/);
    assert.match(wrongStaffPass.message, /\/admin → Mualim Staff/);

    const wrongTeacherPass = classifyStaffSignInAccountState({
      audience: 'teacher',
      email: 'teacher@school.edu.pk',
      authExists: true,
      emailConfirmed: true,
      effectiveRole: 'teacher',
      tenantKind: 'school',
    });
    assert.equal(wrongTeacherPass.status, 'password_mismatch');
    assert.match(wrongTeacherPass.message, /Reset Password/);
    assert.match(wrongTeacherPass.message, /\/admin → Schools & Teachers/);

    // 5. Static contracts for /api/auth/staff-signin and /login wiring
    const routeSrc = readRepoFile('src/app/api/auth/staff-signin/route.ts');
    assert.match(routeSrc, /checkDistributedRateLimit/);
    assert.match(routeSrc, /staff-signin:/);
    assert.match(routeSrc, /status:\s*429/);
    assert.match(routeSrc, /repaired_retry_signin/);
    assert.match(routeSrc, /export\s*\{\s*classifyStaffSignInAccountState\s*\}/);

    const loginSrc = readRepoFile('src/app/(auth)/login/page.tsx');
    assert.match(loginSrc, /\/api\/auth\/staff-signin/);
    assert.match(loginSrc, /repaired_retry_signin/);
  });

  it('Test 5 — /admin UI, Legacy /login Invariants, CSS Budget & Zero Cobalt/Purple Audit', () => {
    const adminClientSrc = readRepoFile(
      'src/components/features/admin/AdminPortalClient.tsx'
    );
    assert.match(adminClientSrc, /autoComplete="new-password"/);
    assert.match(adminClientSrc, /admin-auth-eye-btn/);
    assert.match(adminClientSrc, /resetAdminManagedAccountPasswordAction/);
    assert.match(adminClientSrc, /Reset Password/);
    assert.match(adminClientSrc, /Save Verified Password/);
    assert.match(adminClientSrc, /useEffect\(\(\)\s*=>\s*\{[\s\S]*?initialData\.mualimStaff[\s\S]*?\},\s*\[initialData\]\)/);
    assert.doesNotMatch(adminClientSrc, /<h3\b/i);
    assert.doesNotMatch(adminClientSrc, /style=\{\{/);

    // /login legacy invariants preserved verbatim
    const loginSrc = readRepoFile('src/app/(auth)/login/page.tsx');
    assert.match(loginSrc, /useState<AuthMode>\('signin'\)/);
    assert.match(loginSrc, /useState<LoginAudience>\('school_student'\)/);
    assert.doesNotMatch(loginSrc, /useSearchParams/);
    assert.doesNotMatch(loginSrc, /Lab Teacher/i);
    assert.doesNotMatch(loginSrc, /<h3\b/i);
    assert.doesNotMatch(loginSrc, /style=\{\{/);
    assert.doesNotMatch(
      loginSrc,
      /\/olevel\b|\/board-prep\b|O-Level|\/career\b|Career\s*&\s*Interviews|\/pte\b|\/duolingo\b|Coming\s+Soon/i
    );
    assert.doesNotMatch(
      loginSrc,
      /redeemAccessVoucherAction|SPK-XXXX-XXXX-XXXX|IND-DIRECT/
    );

    // globals.css untouched (< 14,450 lines, balanced braces, 0 diff)
    const globalsDiff = execSync('git diff -- src/app/globals.css', {
      encoding: 'utf8',
    }).trim();
    assert.equal(globalsDiff, '', 'src/app/globals.css must have 0 diff lines');
    const globalsCss = readRepoFile('src/app/globals.css');
    assert.ok(globalsCss.split('\n').length < 14450);
    assert.equal(
      (globalsCss.match(/\{/g) ?? []).length,
      (globalsCss.match(/\}/g) ?? []).length
    );

    // commercial.css balanced braces & >= 12px / >= 0.75rem font floor
    const commercialCss = readRepoFile('src/app/(public)/commercial.css');
    assert.equal(
      (commercialCss.match(/\{/g) ?? []).length,
      (commercialCss.match(/\}/g) ?? []).length
    );
    for (const m of commercialCss.matchAll(/font-size:\s*([0-9.]+)(px|rem)/g)) {
      const value = Number(m[1]);
      const unit = m[2];
      if (unit === 'px') {
        assert.ok(value >= 12, `commercial.css font-size ${value}px < 12px`);
      } else {
        assert.ok(value >= 0.75, `commercial.css font-size ${value}rem < 0.75rem`);
      }
    }

    // Zero Cobalt/purple hex tokens across all Wave ADM-7 non-test scoped files
    const forbiddenHexRe =
      /#(?:1D4ED8|2563EB|3B82F6|60A5FA|7C3AED|8B5CF6|9333EA|6366F1|4F46E5)\b/i;
    const scopedFiles = [
      'src/types/commercial.ts',
      'src/lib/admin/auth.ts',
      'src/lib/admin/queries.ts',
      'src/lib/admin/actions.ts',
      'src/app/api/auth/staff-signin/route.ts',
      'src/components/features/admin/AdminPortalClient.tsx',
      'src/app/(auth)/login/page.tsx',
      'src/app/(public)/commercial.css',
    ];
    for (const relPath of scopedFiles) {
      const src = readRepoFile(relPath);
      assert.doesNotMatch(
        src,
        forbiddenHexRe,
        `${relPath} must contain zero Cobalt/purple hex tokens`
      );
    }
  });
});
