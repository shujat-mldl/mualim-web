import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  bootstrapFirstSuperAdminAccount,
  checkAnySuperAdminExists,
  resolveSuperAdminPortalGateState,
} from '../src/lib/admin/auth.ts';
import {
  getDevPreviewAdminStore,
  resetDevPreviewAdminStore,
} from '../src/lib/admin/queries.ts';
import { MUALIM_HQ_SCHOOL_CODE } from '../src/types/commercial.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave ADM-5 — Dedicated /admin Self-Auth Portal & One-Time First-Admin Bootstrap', () => {
  it('Test 1 — Middleware Self-Authenticating /admin Gate (Zero Redirect to /login?next=/admin)', () => {
    const middlewareSrc = readRepoFile('src/lib/supabase/middleware.ts');

    // Extract and execute the actual exported isSelfAuthenticatingAdminRoute from middleware.ts
    const fnMatch = middlewareSrc.match(
      /export function isSelfAuthenticatingAdminRoute\(pathname:\s*string\):\s*boolean\s*\{([\s\S]*?)\}/
    );
    assert.ok(
      fnMatch && fnMatch[1],
      'middleware.ts must export isSelfAuthenticatingAdminRoute(pathname: string): boolean'
    );
    const isSelfAuthenticatingAdminRoute = new Function(
      'pathname',
      fnMatch[1]
    ) as (pathname: string) => boolean;

    assert.equal(isSelfAuthenticatingAdminRoute('/admin'), true);
    assert.equal(isSelfAuthenticatingAdminRoute('/admin/settings'), true);
    assert.equal(isSelfAuthenticatingAdminRoute('/admin/schools/123'), true);
    assert.equal(isSelfAuthenticatingAdminRoute('/administrator'), false);
    assert.equal(isSelfAuthenticatingAdminRoute('/dashboard'), false);
    assert.equal(isSelfAuthenticatingAdminRoute('/teacher'), false);
    assert.equal(isSelfAuthenticatingAdminRoute('/login'), false);

    // Static contract checks on middleware.ts
    assert.match(
      middlewareSrc,
      /export const PUBLIC_MARKETING_PREFIXES\s*=\s*\['\/try',\s*'\/pricing'\]/
    );
    assert.match(middlewareSrc, /export function isPublicMarketingRoute\(/);
    assert.match(
      middlewareSrc,
      /if\s*\(pathname\.startsWith\('\/api\/'\)\s*\|\|\s*isPublicMarketingRoute\(pathname\)\)\s*\{\s*return NextResponse\.next\(\{ request \}\);/
    );
    assert.match(
      middlewareSrc,
      /!user\s*&&\s*isProtectedRoute\(pathname\)\s*&&\s*!isSelfAuthenticatingAdminRoute\(pathname\)/
    );

    // Protected routes remain guarded (including '/admin' fail-closed 503 when env missing in prod)
    for (const prefix of [
      "'/dashboard'",
      "'/teacher'",
      "'/ielts'",
      "'/oet'",
      "'/career'",
      "'/olevel'",
      "'/admin'",
    ]) {
      assert.ok(
        middlewareSrc.includes(prefix),
        `PROTECTED_ROUTE_PREFIXES must retain ${prefix}`
      );
    }
  });

  it('Test 2 — 4-State resolveSuperAdminPortalGateState Resolution', async () => {
    resetDevPreviewAdminStore();

    // State A: authorized super_admin
    const authorized = await resolveSuperAdminPortalGateState({
      devPreviewMode: 'authorized',
    });
    assert.equal(authorized.status, 'authorized');
    if (authorized.status === 'authorized') {
      assert.equal(authorized.session.role, 'super_admin');
      assert.equal(authorized.session.schoolCode, MUALIM_HQ_SCHOOL_CODE);
    }

    // State B: unauthenticated + fresh DB (0 super admins -> allowFirstTimeBootstrap: true)
    const unauthEmpty = await resolveSuperAdminPortalGateState({
      devPreviewMode: 'unauthenticated_empty',
    });
    assert.equal(unauthEmpty.status, 'unauthenticated');
    if (unauthEmpty.status === 'unauthenticated') {
      assert.equal(unauthEmpty.allowFirstTimeBootstrap, true);
      assert.equal(unauthEmpty.migration0018Ready, true);
    }

    // State C: unauthenticated + >= 1 super admin already exists (allowFirstTimeBootstrap: false)
    const unauthLocked = await resolveSuperAdminPortalGateState({
      devPreviewMode: 'unauthenticated_locked',
    });
    assert.equal(unauthLocked.status, 'unauthenticated');
    if (unauthLocked.status === 'unauthenticated') {
      assert.equal(unauthLocked.allowFirstTimeBootstrap, false);
      assert.equal(unauthLocked.migration0018Ready, true);
    }

    // State D: signed in as a non-admin (student) -> forbidden_role
    const forbidden = await resolveSuperAdminPortalGateState({
      devPreviewMode: 'forbidden_student',
    });
    assert.equal(forbidden.status, 'forbidden_role');
    if (forbidden.status === 'forbidden_role') {
      assert.equal(forbidden.session.role, 'student');
      assert.equal(forbidden.allowFirstTimeBootstrap, false);
    }

    // Also verify checkAnySuperAdminExists explicit count override
    const zeroCheck = await checkAnySuperAdminExists({
      devPreviewSuperAdminCount: 0,
      useDevPreviewStore: true,
    });
    assert.equal(zeroCheck.exists, false);
    const oneCheck = await checkAnySuperAdminExists({
      devPreviewSuperAdminCount: 1,
      useDevPreviewStore: true,
    });
    assert.equal(oneCheck.exists, true);
  });

  it('Test 3 — One-Time First Super-Admin Bootstrap & Permanent Post-Setup Lock', async () => {
    resetDevPreviewAdminStore();
    const store = getDevPreviewAdminStore();

    // Clear seeded super_admin rows to simulate a freshly wiped database
    store.mualimStaff = store.mualimStaff.filter(
      (member) => member.role !== 'super_admin'
    );

    const beforeCheck = await checkAnySuperAdminExists({
      useDevPreviewStore: true,
    });
    assert.equal(
      beforeCheck.exists,
      false,
      'Fresh DB must report 0 super_admins before bootstrap'
    );

    // Invalid inputs rejected cleanly before creating any admin
    const badEmail = await bootstrapFirstSuperAdminAccount({
      fullName: 'Founder Admin',
      email: 'not-an-email',
      password: 'Password123!',
      useDevPreviewStore: true,
    });
    assert.equal(badEmail.ok, false);
    if (!badEmail.ok) assert.equal(badEmail.errorCode, 'VALIDATION_ERROR');

    const shortPass = await bootstrapFirstSuperAdminAccount({
      fullName: 'Founder Admin',
      email: 'founder.fresh@mualim.app',
      password: '123',
      useDevPreviewStore: true,
    });
    assert.equal(shortPass.ok, false);
    if (!shortPass.ok) assert.equal(shortPass.errorCode, 'VALIDATION_ERROR');

    // First bootstrap succeeds and creates MUALIM-HQ super_admin
    const firstBootstrap = await bootstrapFirstSuperAdminAccount({
      fullName: 'Shujat Ali Khan',
      email: 'FOUNDER.FRESH@mualim.app',
      password: 'StrongPassword2026!',
      useDevPreviewStore: true,
    });
    assert.equal(firstBootstrap.ok, true);
    if (!firstBootstrap.ok) return;
    assert.equal(firstBootstrap.email, 'founder.fresh@mualim.app');

    // Super admin now exists on MUALIM-HQ
    const afterCheck = await checkAnySuperAdminExists({
      useDevPreviewStore: true,
    });
    assert.equal(afterCheck.exists, true);
    assert.ok(
      store.schools.some((s) => s.code === MUALIM_HQ_SCHOOL_CODE),
      'MUALIM-HQ school must exist after bootstrap'
    );
    assert.ok(
      store.mualimStaff.some(
        (m) =>
          m.email === 'founder.fresh@mualim.app' && m.role === 'super_admin'
      ),
      'Bootstrapped founder must be stored with role super_admin'
    );

    // Second bootstrap attempt MUST be permanently rejected with BOOTSTRAP_LOCKED
    const secondBootstrap = await bootstrapFirstSuperAdminAccount({
      fullName: 'Attacker Admin',
      email: 'attacker@example.com',
      password: 'AnotherPassword2026!',
      useDevPreviewStore: true,
    });
    assert.equal(secondBootstrap.ok, false);
    if (!secondBootstrap.ok) {
      assert.equal(secondBootstrap.errorCode, 'BOOTSTRAP_LOCKED');
      assert.match(secondBootstrap.error, /permanently locked/i);
    }
  });

  it('Test 4 — Dedicated AdminAuthPortalClient UI Contracts (Zero Student/School-Code Clutter)', () => {
    const authClientSrc = readRepoFile(
      'src/components/features/admin/AdminAuthPortalClient.tsx'
    );
    const adminPageSrc = readRepoFile('src/app/admin/page.tsx');

    // Admin page uses resolveSuperAdminPortalGateState and never redirects logged-out visitors away from /admin
    assert.match(adminPageSrc, /resolveSuperAdminPortalGateState\(\)/);
    assert.match(adminPageSrc, /<AdminAuthPortalClient\b/);
    assert.match(adminPageSrc, /<AdminPortalClient\b/);
    assert.doesNotMatch(adminPageSrc, /redirect\(['"]\/login/);

    // Dedicated Super Admin UI elements
    assert.match(authClientSrc, /<h1>Mualim Administration Portal<\/h1>/);
    assert.match(authClientSrc, /Super Admin Security Gate/);
    assert.match(authClientSrc, /Super Admin Email/);
    assert.match(authClientSrc, /First-Time Admin Setup/);
    assert.match(authClientSrc, /Create Super Admin Account/);
    assert.match(authClientSrc, /Sign Out &amp; Switch to Super-Admin Login/);
    assert.match(authClientSrc, /\/api\/auth\/admin-bootstrap/);
    assert.match(authClientSrc, /\/api\/auth\/session-destination/);
    assert.match(authClientSrc, /href="\/dashboard"/);
    assert.match(authClientSrc, /href="\/teacher"/);
    assert.match(authClientSrc, /href="\/login"/);

    // Zero student/school-code clutter on /admin auth screen
    assert.doesNotMatch(authClientSrc, /schoolCodeInput/);
    assert.doesNotMatch(authClientSrc, /Independent learners/);
    assert.doesNotMatch(authClientSrc, /School Student/);
    assert.doesNotMatch(authClientSrc, /Lab Teacher/);
    assert.doesNotMatch(authClientSrc, /useSearchParams/);
  });

  it('Test 5 — Migration 0018 Actionable Guidance & API Bootstrap Security', () => {
    const bootstrapRouteSrc = readRepoFile(
      'src/app/api/auth/admin-bootstrap/route.ts'
    );
    const adminAuthSrc = readRepoFile('src/lib/admin/auth.ts');

    // Rate limiting & strict status mapping on /api/auth/admin-bootstrap
    assert.match(bootstrapRouteSrc, /checkDistributedRateLimit/);
    assert.match(bootstrapRouteSrc, /admin-bootstrap:/);
    assert.match(bootstrapRouteSrc, /status:\s*429/);
    assert.match(bootstrapRouteSrc, /BOOTSTRAP_LOCKED/);
    assert.match(bootstrapRouteSrc, /\?\s*403/);
    assert.match(bootstrapRouteSrc, /MIGRATION_0018_REQUIRED/);
    assert.match(bootstrapRouteSrc, /status:\s*201/);

    // Ownership verification & Migration 0018 actionable error in src/lib/admin/auth.ts
    assert.match(adminAuthSrc, /EXISTING_EMAIL_PASSWORD_MISMATCH/);
    assert.match(adminAuthSrc, /signInWithPassword/);
    assert.match(adminAuthSrc, /23514/);
    assert.match(adminAuthSrc, /MIGRATION_0018_REQUIRED/);
    assert.match(
      adminAuthSrc,
      /0018_admin_portal_trials_subscriptions_and_devices\.sql/
    );
  });

  it('Test 6 — CSS Budget, Balanced Braces, Font Floor (>= 12px) & Zero Cobalt/Purple/h3/Inline-Styles Audit', () => {
    // 1. globals.css untouched, < 14,450 lines, balanced braces
    const globalsDiff = execSync('git diff -- src/app/globals.css', {
      encoding: 'utf8',
    }).trim();
    assert.equal(
      globalsDiff,
      '',
      'src/app/globals.css must remain completely untouched'
    );
    const globalsCss = readRepoFile('src/app/globals.css');
    const globalsLines = globalsCss.split('\n').length;
    assert.ok(
      globalsLines < 14450,
      `globals.css must stay < 14,450 lines (got ${globalsLines})`
    );
    const gOpen = (globalsCss.match(/\{/g) ?? []).length;
    const gClose = (globalsCss.match(/\}/g) ?? []).length;
    assert.equal(gOpen, gClose, 'globals.css braces must be balanced');

    // 2. commercial.css balanced braces & >= 12px / >= 0.75rem font floor
    const commercialCss = readRepoFile('src/app/(public)/commercial.css');
    const cOpen = (commercialCss.match(/\{/g) ?? []).length;
    const cClose = (commercialCss.match(/\}/g) ?? []).length;
    assert.equal(cOpen, cClose, 'commercial.css braces must be balanced');
    for (const m of commercialCss.matchAll(/font-size:\s*([0-9.]+)(px|rem)/g)) {
      const val = Number(m[1]);
      const unit = m[2];
      if (unit === 'px') {
        assert.ok(val >= 12, `commercial.css font-size ${val}px < 12px`);
      } else {
        assert.ok(val >= 0.75, `commercial.css font-size ${val}rem < 0.75rem`);
      }
    }

    // 3. Zero Cobalt/purple hex tokens, zero <h3>, zero style={{ across all Wave ADM-5 non-test scoped files
    const forbiddenHexRe =
      /#(?:1D4ED8|2563EB|3B82F6|60A5FA|7C3AED|8B5CF6|9333EA|6366F1|4F46E5)\b/i;
    const scopedFiles = [
      'src/lib/supabase/middleware.ts',
      'src/lib/admin/auth.ts',
      'src/app/api/auth/admin-bootstrap/route.ts',
      'src/components/features/admin/AdminAuthPortalClient.tsx',
      'src/app/admin/page.tsx',
      'src/app/(public)/commercial.css',
    ];
    for (const relPath of scopedFiles) {
      const src = readRepoFile(relPath);
      assert.doesNotMatch(
        src,
        forbiddenHexRe,
        `${relPath} must contain zero Cobalt/purple hex tokens`
      );
      if (relPath.endsWith('.tsx')) {
        assert.doesNotMatch(
          src,
          /<h3\b/i,
          `${relPath} must contain zero <h3> tags`
        );
        assert.doesNotMatch(
          src,
          /style=\{\{/,
          `${relPath} must contain zero inline style={{...}} objects`
        );
      }
    }
  });
});
