import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  parseSuperAdminEmailAllowlist,
  resolveDestinationForRole,
} from '../src/lib/admin/auth.ts';
import {
  registerStudentRequestSchema,
  validateDirectEmailAddress,
} from '../src/lib/auth/student-identifier.ts';
import {
  INDEPENDENT_MONTHLY_PRICE_PKR,
  INDEPENDENT_TRIAL_DAYS,
  MUALIM_HQ_SCHOOL_CODE,
  MUALIM_HQ_SCHOOL_ID,
  type SystemUserRole,
} from '../src/types/commercial.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

function stripSqlLineComments(sql: string): string {
  return sql
    .split('\n')
    .map((line) => line.replace(/--.*$/, ''))
    .join('\n');
}

describe('Wave ADM-1 — Migration 0018, Super-Admin Auth, Zero-500 School Verify & Intuitive /login Flow', () => {
  it('Test 1 — Migration 0018 Schema, 5-Role Constraint, 3 Tenant Kinds, 15-Day Trial (PKR 5,000), 1-Personal-Device PK & service_role Grant Repair', () => {
    const sql = readRepoFile(
      'supabase/migrations/0018_admin_portal_trials_subscriptions_and_devices.sql'
    );
    const activeSql = stripSqlLineComments(sql);

    // 1. Tenant columns & constraints on public.schools
    assert.match(
      activeSql,
      /ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+tenant_kind\s+text\s+NOT\s+NULL\s+DEFAULT\s+'school'/i
    );
    assert.match(
      activeSql,
      /ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+is_active\s+boolean\s+NOT\s+NULL\s+DEFAULT\s+true/i
    );
    assert.match(
      activeSql,
      /ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+lab_setup_pin_sha256\s+text/i
    );
    assert.match(
      activeSql,
      /ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+lab_setup_pin_hint\s+text/i
    );
    assert.match(
      activeSql,
      /schools_tenant_kind_check[\s\S]*?CHECK\s*\(\s*tenant_kind\s+IN\s*\(\s*'school'\s*,\s*'independent_pool'\s*,\s*'mualim_hq'\s*\)\s*\)/i
    );
    assert.match(
      activeSql,
      /schools_lab_setup_pin_sha256_check[\s\S]*?\^\[0-9a-f\]\{64\}\$/i
    );

    // 2. Clean-slate-safe upserts for IND-DIRECT & MUALIM-HQ
    assert.match(
      activeSql,
      /'00000000-0000-4000-8000-000000000001'[\s\S]*?'IND-DIRECT'[\s\S]*?'independent_pool'[\s\S]*?ON\s+CONFLICT\s*\(\s*code\s*\)\s+DO\s+UPDATE/i
    );
    assert.match(
      activeSql,
      /'00000000-0000-4000-8000-000000000002'[\s\S]*?'MUALIM-HQ'[\s\S]*?'mualim_hq'[\s\S]*?ON\s+CONFLICT\s*\(\s*code\s*\)\s+DO\s+UPDATE/i
    );

    // 3. 5-role constraint & tenant-role guard trigger
    assert.match(
      activeSql,
      /profiles_role_check[\s\S]*?CHECK\s*\(\s*role\s+IN\s*\(\s*'student'\s*,\s*'teacher'\s*,\s*'coordinator'\s*,\s*'mualim_staff'\s*,\s*'super_admin'\s*\)\s*\)/i
    );
    assert.match(
      activeSql,
      /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.guard_direct_pool_no_staff\s*\(\s*\)[\s\S]*?independent_pool[\s\S]*?mualim_staff[\s\S]*?super_admin/i
    );

    // 4. independent_learner_subscriptions (15-day full trial, PKR 5,000/month)
    assert.match(
      activeSql,
      /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.independent_learner_subscriptions[\s\S]*?user_id\s+uuid\s+PRIMARY\s+KEY\s+REFERENCES\s+public\.profiles\(id\)\s+ON\s+DELETE\s+CASCADE[\s\S]*?interval\s+'15\s+days'[\s\S]*?monthly_price_pkr\s+integer\s+NOT\s+NULL\s+DEFAULT\s+5000/i
    );
    assert.match(
      activeSql,
      /ALTER\s+TABLE\s+public\.independent_learner_subscriptions\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY;/i
    );
    assert.match(
      activeSql,
      /ALTER\s+TABLE\s+public\.independent_learner_subscriptions\s+FORCE\s+ROW\s+LEVEL\s+SECURITY;/i
    );

    // 5. school_lab_workstations & student_personal_devices (PRIMARY KEY user_id, Admin-only reset)
    assert.match(
      activeSql,
      /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.school_lab_workstations[\s\S]*?token_sha256\s+text\s+NOT\s+NULL\s+UNIQUE/i
    );
    assert.match(
      activeSql,
      /ALTER\s+TABLE\s+public\.school_lab_workstations\s+FORCE\s+ROW\s+LEVEL\s+SECURITY;/i
    );
    assert.match(
      activeSql,
      /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.student_personal_devices[\s\S]*?user_id\s+uuid\s+PRIMARY\s+KEY\s+REFERENCES\s+public\.profiles\(id\)\s+ON\s+DELETE\s+CASCADE[\s\S]*?reset_count\s+integer\s+NOT\s+NULL\s+DEFAULT\s+0/i
    );
    assert.match(
      activeSql,
      /ALTER\s+TABLE\s+public\.student_personal_devices\s+FORCE\s+ROW\s+LEVEL\s+SECURITY;/i
    );

    // Strictly zero teacher/coordinator policies or client write policies on student_personal_devices
    assert.doesNotMatch(
      activeSql,
      /get_my_teacher_school_id/i,
      'Migration 0018 must grant ZERO teacher/coordinator access to student_personal_devices'
    );
    assert.doesNotMatch(
      activeSql,
      /FOR\s+(INSERT|UPDATE|DELETE|ALL)\b/i,
      'Migration 0018 must create ZERO client write RLS policies'
    );

    // 6. Permanent service_role table/sequence/function grant repair (eliminates 42501)
    assert.match(
      activeSql,
      /GRANT\s+USAGE\s+ON\s+SCHEMA\s+public\s+TO\s+anon\s*,\s*authenticated\s*,\s*service_role;/i
    );
    assert.match(
      activeSql,
      /GRANT\s+ALL\s+PRIVILEGES\s+ON\s+ALL\s+TABLES\s+IN\s+SCHEMA\s+public\s+TO\s+service_role;/i
    );
    assert.match(
      activeSql,
      /GRANT\s+ALL\s+PRIVILEGES\s+ON\s+ALL\s+SEQUENCES\s+IN\s+SCHEMA\s+public\s+TO\s+service_role;/i
    );
    assert.match(
      activeSql,
      /GRANT\s+EXECUTE\s+ON\s+ALL\s+FUNCTIONS\s+IN\s+SCHEMA\s+public\s+TO\s+service_role;/i
    );

    // 7. Commercial & database type parity
    assert.equal(MUALIM_HQ_SCHOOL_CODE, 'MUALIM-HQ');
    assert.equal(
      MUALIM_HQ_SCHOOL_ID,
      '00000000-0000-4000-8000-000000000002'
    );
    assert.equal(INDEPENDENT_TRIAL_DAYS, 15);
    assert.equal(INDEPENDENT_MONTHLY_PRICE_PKR, 5000);

    const dbTypes = readRepoFile('src/types/database.ts');
    for (const token of [
      "'mualim_staff'",
      "'super_admin'",
      'TenantKindDb',
      'independent_learner_subscriptions:',
      'school_lab_workstations:',
      'student_personal_devices:',
    ]) {
      assert.ok(dbTypes.includes(token), `database.ts missing ${token}`);
    }
  });

  it('Test 2 — registerStudentRequestSchema & validateDirectEmailAddress (Zero-Code Independent Learner vs School Student Backward Compatibility)', () => {
    // 1. Direct email validator
    assert.equal(
      validateDirectEmailAddress('  Sara.Khan@Example.COM '),
      'sara.khan@example.com'
    );
    for (const badEmail of ['', '   ', '2026-042', 'no-at-sign', '@a.com', 'a@b']) {
      assert.throws(
        () => validateDirectEmailAddress(badEmail),
        /valid email address/i,
        `Expected invalid email "${badEmail}" to throw`
      );
    }

    // 2. Legacy school-student payload omitting accountType preserves exact backward compatibility
    const legacyParsed = registerStudentRequestSchema.safeParse({
      schoolCode: '  lhr-094 ',
      fullName: 'Amina Tariq',
      identifier: '2026-042',
      password: 'strong-password-2026',
    });
    assert.equal(legacyParsed.success, true);
    if (legacyParsed.success) {
      assert.deepEqual(legacyParsed.data, {
        schoolCode: 'LHR-094',
        fullName: 'Amina Tariq',
        cohortLabel: 'Cohort A',
        identifier: '2026-042',
        password: 'strong-password-2026',
      });
    }

    const legacyShortCode = registerStudentRequestSchema.safeParse({
      schoolCode: 'LH',
      fullName: 'Amina Tariq',
      identifier: '2026-042',
      password: 'strong-password-2026',
    });
    assert.equal(legacyShortCode.success, false);

    // 3. Independent learner succeeds with ZERO schoolCode + valid email
    const independentValid = registerStudentRequestSchema.safeParse({
      accountType: 'independent_learner',
      fullName: 'Sara Khan',
      identifier: '  Sara.Khan@gmail.com ',
      password: 'independent-password-2026',
    });
    assert.equal(independentValid.success, true);
    if (independentValid.success) {
      assert.equal(independentValid.data.accountType, 'independent_learner');
      assert.equal(independentValid.data.schoolCode, undefined);
    }

    // Independent learner rejects Roll ID without '@'
    const independentRollId = registerStudentRequestSchema.safeParse({
      accountType: 'independent_learner',
      fullName: 'Sara Khan',
      identifier: '2026-042',
      password: 'independent-password-2026',
    });
    assert.equal(independentRollId.success, false);

    // 4. Explicit school_student requires schoolCode >= 3 chars
    const schoolMissingCode = registerStudentRequestSchema.safeParse({
      accountType: 'school_student',
      fullName: 'Bilal Ahmed',
      identifier: '2026-099',
      password: 'school-password-2026',
    });
    assert.equal(schoolMissingCode.success, false);

    const schoolValid = registerStudentRequestSchema.safeParse({
      accountType: 'school_student',
      schoolCode: 'LHR-094',
      fullName: 'Bilal Ahmed',
      identifier: '2026-099',
      password: 'school-password-2026',
    });
    assert.equal(schoolValid.success, true);
  });

  it('Test 3 — Super-Admin Email Allowlist & Role Destination Resolver (src/lib/admin/auth.ts & middleware /admin protection)', () => {
    // 1. Allowlist parsing
    const allowlist = parseSuperAdminEmailAllowlist(
      ' Founder@Mualim.App ; ops@mualim.app ,  , invalid-token , ADMIN@MUALIM.PK '
    );
    assert.deepEqual([...allowlist], [
      'founder@mualim.app',
      'ops@mualim.app',
      'admin@mualim.pk',
    ]);
    assert.equal(parseSuperAdminEmailAllowlist('').size, 0);

    // 2. Destination routing across all 5 roles
    const expectedRoutes: ReadonlyArray<[SystemUserRole, string]> = [
      ['super_admin', '/admin'],
      ['teacher', '/teacher'],
      ['coordinator', '/teacher'],
      ['mualim_staff', '/dashboard'],
      ['student', '/dashboard'],
    ];
    for (const [role, expected] of expectedRoutes) {
      assert.equal(
        resolveDestinationForRole(role),
        expected,
        `Role ${role} must route to ${expected}`
      );
    }

    // 3. Static contracts for admin auth, session-destination, middleware, HomePage, and /admin shell
    const adminAuthSrc = readRepoFile('src/lib/admin/auth.ts');
    assert.match(adminAuthSrc, /MUALIM_SUPER_ADMIN_EMAILS/);
    assert.match(adminAuthSrc, /createSupabaseServiceRoleClient/);
    assert.match(adminAuthSrc, /MUALIM_HQ_SCHOOL_CODE/);
    assert.match(adminAuthSrc, /requireSuperAdminPageSession/);

    const sessionDestSrc = readRepoFile(
      'src/app/api/auth/session-destination/route.ts'
    );
    assert.match(sessionDestSrc, /resolveAuthenticatedSessionContext/);
    assert.match(sessionDestSrc, /resolveDestinationForRole/);
    assert.match(sessionDestSrc, /status:\s*401/);
    assert.match(sessionDestSrc, /status:\s*403/);
    assert.match(sessionDestSrc, /SCHOOL_INACTIVE/);

    const middlewareSrc = readRepoFile('src/lib/supabase/middleware.ts');
    assert.match(middlewareSrc, /'\/admin'/);

    const homePageSrc = readRepoFile('src/app/page.tsx');
    assert.match(homePageSrc, /resolveAuthenticatedSessionContext/);
    assert.match(homePageSrc, /resolveDestinationForRole/);

    const adminPageSrc = readRepoFile('src/app/admin/page.tsx');
    assert.match(adminPageSrc, /export const dynamic = 'force-dynamic';/);
    assert.match(adminPageSrc, /resolveSuperAdminPortalGateState\(\)/);
    assert.match(adminPageSrc, /<h1>Mualim Administration Portal<\/h1>/);
    assert.match(adminPageSrc, /href="\/dashboard"/);
    assert.match(adminPageSrc, /href="\/teacher"/);
  });

  it('Test 4 — SS1/SS2 Fix in /api/auth/verify-school & /api/auth/register', () => {
    const verifySchoolSrc = readRepoFile(
      'src/app/api/auth/verify-school/route.ts'
    );

    // Never returns HTTP 500 for optional school_licenses errors (fixes SS1/SS2 42501)
    assert.doesNotMatch(
      verifySchoolSrc,
      /Unable to verify institution license status right now/,
      'verify-school must never return HTTP 500 when optional school_licenses query errors'
    );
    assert.match(verifySchoolSrc, /data\.is_active === false/);
    assert.match(verifySchoolSrc, /MUALIM_HQ_SCHOOL_CODE/);
    assert.doesNotMatch(
      verifySchoolSrc,
      /lab teacher/i,
      'verify-school must rename "lab teacher" to "teacher"'
    );
    assert.match(verifySchoolSrc, /Check with your teacher\./);

    const registerSrc = readRepoFile('src/app/api/auth/register/route.ts');
    assert.match(registerSrc, /accountType === 'independent_learner'/);
    assert.match(registerSrc, /validateDirectEmailAddress/);
    assert.match(registerSrc, /from\('independent_learner_subscriptions'\)/);
    assert.match(registerSrc, /INDEPENDENT_TRIAL_DAYS/);
    assert.match(registerSrc, /INDEPENDENT_MONTHLY_PRICE_PKR/);
    assert.match(registerSrc, /subscription_status:\s*'trialing'/);
    assert.match(registerSrc, /school\.is_active === false/);
    assert.match(registerSrc, /42501/);
    assert.doesNotMatch(
      registerSrc,
      /lab teacher/i,
      'register route must rename "lab teacher" to "teacher"'
    );
  });

  it('Test 5 — Intuitive /login Flow ("Independent learners" Button Hides School Code, "Lab Teacher" Renamed to "Teacher", Zero Dead-End Signup Loop)', () => {
    const loginSrc = readRepoFile('src/app/(auth)/login/page.tsx');

    // Exact audience selector labels & renamed Teacher role
    assert.match(loginSrc, /<span>School Student<\/span>/);
    assert.match(loginSrc, /<span>Independent learners<\/span>/);
    assert.match(loginSrc, /<span>Teacher<\/span>/);
    assert.doesNotMatch(
      loginSrc,
      /Lab Teacher/i,
      'login/page.tsx must contain ZERO "Lab Teacher" occurrences'
    );
    assert.doesNotMatch(
      loginSrc,
      /login-teacher-provision-card/,
      'login/page.tsx must eliminate the dead-end Teacher signup card'
    );

    // School Code is strictly rendered only when signupRole === 'school_student'
    assert.match(
      loginSrc,
      /\{signupRole === 'school_student' \? \([\s\S]*?id="schoolCodeInput"/
    );
    // Direct switch from Create Account -> Sign In (Teacher)
    assert.match(
      loginSrc,
      /Teacher or Mualim Staff\? Sign in with your email →/
    );
    assert.match(loginSrc, /setAuthMode\('signin'\)/);
    assert.match(loginSrc, /setSignupRole\('teacher'\)/);

    // Independent 15-day full-access trial callout & direct registration payload
    assert.match(loginSrc, /login-independent-trial-callout/);
    assert.match(loginSrc, /accountType:\s*'independent_learner'/);
    assert.match(loginSrc, /\/api\/auth\/session-destination/);
    assert.match(loginSrc, /validateDirectEmailAddress/);

    // Preserved legacy accessibility, E2E & single-flight contracts
    for (const requiredToken of [
      'signupRole',
      'className="skip-link"',
      'id="login-form-panel"',
      'login-mobile-brand-strip',
      'login-pillars-list',
      'login-feature-grid',
      'login-inline-verify-btn',
      'login-forgot-help-box',
      'id="schoolCodeInput"',
      'id="fullNameInput"',
      'id="cohortLabelInput"',
      'id="studentIdInput"',
      'id="studentIdHint"',
      'aria-describedby="studentIdHint"',
      'id="passwordInput"',
      'id="loginFormError"',
      'Create Student Account',
      'normalizeStudentLoginEmail',
      'shouldSkipBlurSchoolVerify',
      'inFlightVerifyRef',
      'new AbortController()',
      'ArrowLeft',
      'ArrowRight',
    ]) {
      assert.ok(
        loginSrc.includes(requiredToken),
        `login/page.tsx missing preserved contract token: ${requiredToken}`
      );
    }

    // Public funnel CTA links use zero-code independent query param
    assert.match(
      readRepoFile('src/app/(public)/layout.tsx'),
      /\/login\?mode=signup&independent=1/
    );
    assert.match(
      readRepoFile('src/components/features/commercial/PublicTryStudioClient.tsx'),
      /\/login\?mode=signup&independent=1/
    );
  });

  it('Test 6 — CSS Budget, Balanced Braces, Font Floor (>= 12px) & Zero Cobalt/Purple/h3 Audit', () => {
    // 1. globals.css untouched and under budget
    const globalsDiff = execSync(
      'git status --porcelain -- src/app/globals.css',
      { encoding: 'utf8' }
    ).trim();
    assert.equal(globalsDiff, '', 'src/app/globals.css must remain untouched');

    const globalsCss = readRepoFile('src/app/globals.css');
    assert.ok(globalsCss.split('\n').length < 14450);
    assert.equal(
      (globalsCss.match(/\{/g) ?? []).length,
      (globalsCss.match(/\}/g) ?? []).length
    );

    // 2. commercial.css balanced braces & >= 12px font floor
    const commercialCss = readRepoFile('src/app/(public)/commercial.css');
    assert.equal(
      (commercialCss.match(/\{/g) ?? []).length,
      (commercialCss.match(/\}/g) ?? []).length,
      'commercial.css must have balanced braces'
    );
    for (const match of commercialCss.matchAll(
      /font-size\s*:\s*([0-9.]+)(px|rem)/gi
    )) {
      const value = Number(match[1]);
      const unit = (match[2] ?? '').toLowerCase();
      if (unit === 'px') {
        assert.ok(value >= 12, `Sub-12px font in commercial.css: ${match[0]}`);
      }
      if (unit === 'rem') {
        assert.ok(
          value >= 0.75,
          `Sub-0.75rem font in commercial.css: ${match[0]}`
        );
      }
    }

    // 3. Zero Cobalt/purple hex tokens and zero h3 tags across all scoped files
    const forbiddenHexPattern = new RegExp(
      '#(?:' +
        [
          '1D4ED8',
          '2563EB',
          '3B82F6',
          '60A5FA',
          '7C3AED',
          '8B5CF6',
          '9333EA',
          '6366F1',
          '4F46E5',
        ].join('|') +
        ')\\b',
      'i'
    );
    const forbiddenH3Pattern = new RegExp('<' + 'h3[\\s>]', 'i');

    const scopedFiles = [
      'package.json',
      'src/types/database.ts',
      'src/types/commercial.ts',
      'src/lib/auth/student-identifier.ts',
      'src/app/api/auth/verify-school/route.ts',
      'src/app/api/auth/register/route.ts',
      'src/lib/supabase/middleware.ts',
      'src/app/page.tsx',
      'src/app/(auth)/login/page.tsx',
      'src/app/(public)/commercial.css',
      'src/app/(public)/layout.tsx',
      'src/components/features/commercial/PublicTryStudioClient.tsx',
      'tests/commercial-wave2-try-funnel-pricing-voucher-ui.test.ts',
      'supabase/migrations/0018_admin_portal_trials_subscriptions_and_devices.sql',
      'src/lib/admin/auth.ts',
      'src/app/api/auth/session-destination/route.ts',
      'src/app/admin/page.tsx',
    ];

    for (const rel of scopedFiles) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        forbiddenHexPattern,
        `Forbidden Cobalt/purple hex token found in ${rel}`
      );
      if (!rel.startsWith('tests/')) {
        assert.doesNotMatch(
          src,
          forbiddenH3Pattern,
          `Forbidden h3 tag found in ${rel}`
        );
      }
    }
  });
});
