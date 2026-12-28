import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { computeHasZeroLearningProgress } from '../src/lib/dashboard/metrics.ts';
import { shouldAutoOpenContextualTour } from '../src/lib/onboarding/onboarding-state.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave ADM-6 — Dedicated Mualim Staff /login Flow, Empty-Code Email Fallback & Shell Role Preservation', () => {
  it('Test 1 — /login 2x2 Sign-In Audience Grid Includes Dedicated "Mualim Staff" Button & Hides School Code', () => {
    const loginSrc = readRepoFile('src/app/(auth)/login/page.tsx');

    // LoginAudience union includes mualim_staff
    assert.match(loginSrc, /type LoginAudience\s*=[\s\S]*?'mualim_staff'/);

    // 2x2 grid class and all 4 exact audience labels
    assert.match(loginSrc, /login-audience-grid-4/);
    assert.match(loginSrc, /<span>School Student<\/span>/);
    assert.match(loginSrc, /<span>Independent learners<\/span>/);
    assert.match(loginSrc, /<span>Teacher<\/span>/);
    assert.match(loginSrc, /<span>Mualim Staff<\/span>/);

    // Query param support for ?role=mualim_staff / ?role=staff
    assert.match(loginSrc, /roleParam === 'mualim_staff' \|\| roleParam === 'staff'/);

    // School Code strictly gated to school_student (completely omitted when signupRole === 'mualim_staff')
    assert.match(
      loginSrc,
      /\{signupRole === 'school_student' \? \([\s\S]*?id="schoolCodeInput"/
    );

    // Lab Workstation setup trigger strictly gated to isTeacher (omitted when isMualimStaff)
    assert.match(
      loginSrc,
      /\{authMode === 'signin' && isTeacher \? \([\s\S]*?Authorize Lab Workstation/
    );
    assert.match(
      loginSrc,
      /\{authMode === 'signin' && isMualimStaff \? \([\s\S]*?Sign in with your Mualim Staff email for unrestricted Day-1/
    );

    // Mualim Staff email field labels & hints
    assert.match(loginSrc, /'Mualim Staff Email'/);
    assert.match(loginSrc, /'Staff email e\.g\. staff@mualim\.app'/);
    assert.match(loginSrc, /'staff@mualim\.app'/);

    // Direct shortcuts from Create Account into Teacher & Mualim Staff sign-in
    assert.match(loginSrc, /login-staff-footer-links/);
    assert.match(loginSrc, /Teacher\? Sign in →/);
    assert.match(loginSrc, /Mualim Staff\? Sign in →/);
    assert.match(loginSrc, /setSignupRole\('mualim_staff'\)/);
  });

  it('Test 2 — Smart Empty-School-Code Email Sign-In Fallback & Role Mismatch Guidance', () => {
    const loginSrc = readRepoFile('src/app/(auth)/login/page.tsx');

    // Smart fallback in handleSubmit when School Code is empty and identifier has '@'
    assert.match(
      loginSrc,
      /authMode === 'signin'\s*&&\s*!schoolCode\.trim\(\)\s*&&\s*identifier\.trim\(\)\.includes\('@'\)/
    );
    assert.match(
      loginSrc,
      /await handleDirectEmailSignIn\('auto_email_fallback'\)/
    );

    // Partner-school students who omitted School Code are still cleanly guided back to School Student
    assert.match(
      loginSrc,
      /\(signupRole === 'independent'\s*\|\|\s*sourceMode === 'auto_email_fallback'\)\s*&&\s*tenantKind === 'school'\s*&&\s*role === 'student'/
    );

    // Mualim Staff tab rejects non-staff accounts with clear role-matched guidance
    assert.match(
      loginSrc,
      /signupRole === 'mualim_staff'\s*&&\s*role !== 'mualim_staff'\s*&&\s*role !== 'super_admin'/
    );
    assert.match(
      loginSrc,
      /This email is a School Teacher account\. Select "Teacher" above to sign in\./
    );
    assert.match(
      loginSrc,
      /Welcome back — Mualim Staff full access active/
    );
  });

  it('Test 3 — Mualim Staff & Super Admin Shell Role Preservation & Zero-Onboarding/Zero-Placement Gate', () => {
    const zeroBase = {
      hasLessonProgress: false,
      practicedVocabCount: 0,
      completedSpeakingSessionsCount: 0,
      totalVerifiedSpeakingSec: 0,
      verifiedSpeakingTurnsCount: 0,
      evaluatedWritingCount: 0,
    };

    // Zero-progress student still receives onboarding
    assert.equal(
      computeHasZeroLearningProgress({ ...zeroBase, role: 'student' }),
      true
    );

    // Mualim Staff and Super Admin NEVER trigger student zero-progress onboarding
    assert.equal(
      computeHasZeroLearningProgress({ ...zeroBase, role: 'mualim_staff' }),
      false
    );
    assert.equal(
      computeHasZeroLearningProgress({ ...zeroBase, role: 'super_admin' }),
      false
    );

    // Contextual tour auto-open predicate also excludes mualim_staff and super_admin
    assert.equal(
      shouldAutoOpenContextualTour({
        isTeacherRoute: false,
        role: 'mualim_staff',
        hasZeroProgress: true,
        forcePreview: true,
        dismissedInSession: false,
      }),
      false
    );
    assert.equal(
      shouldAutoOpenContextualTour({
        isTeacherRoute: false,
        role: 'super_admin',
        hasZeroProgress: true,
        forcePreview: true,
        dismissedInSession: false,
      }),
      false
    );

    // Domain type, dashboard loader & learning-path page preserve mualim_staff & super_admin
    const domainTypesSrc = readRepoFile('src/types/domain.ts');
    assert.match(
      domainTypesSrc,
      /role\?:\s*'student'\s*\|\s*'teacher'\s*\|\s*'coordinator'\s*\|\s*'mualim_staff'\s*\|\s*'super_admin'/
    );

    const loaderSrc = readRepoFile('src/lib/dashboard/loader.ts');
    assert.match(loaderSrc, /profile\.role === 'mualim_staff'/);
    assert.match(loaderSrc, /profile\.role === 'super_admin'/);
    assert.match(loaderSrc, /resolvedRole !== 'mualim_staff'/);
    assert.match(loaderSrc, /resolvedRole !== 'super_admin'/);
    assert.doesNotMatch(
      loaderSrc,
      /created_at/,
      'loader.ts must NEVER contain created_at (onboarding invariant)'
    );

    const learningPathSrc = readRepoFile('src/app/(student)/learning-path/page.tsx');
    assert.match(learningPathSrc, /student\.role === 'mualim_staff'/);
    assert.match(learningPathSrc, /student\.role === 'super_admin'/);
  });

  it('Test 4 — Legacy /login Invariants Preserved', () => {
    const loginSrc = readRepoFile('src/app/(auth)/login/page.tsx');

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

    // Default initial state remains signin + school_student for E2E Test 1
    assert.match(loginSrc, /useState<AuthMode>\('signin'\)/);
    assert.match(loginSrc, /useState<LoginAudience>\('school_student'\)/);
  });

  it('Test 5 — CSS Budget, Balanced Braces, Font Floor (>= 12px) & Zero Cobalt/Purple Audit', () => {
    // 1. globals.css untouched, < 14,450 lines, balanced braces
    const globalsDiff = execSync('git diff -- src/app/globals.css', {
      encoding: 'utf8',
    }).trim();
    assert.equal(globalsDiff, '', 'src/app/globals.css must remain untouched');
    const globalsCss = readRepoFile('src/app/globals.css');
    const globalsLines = globalsCss.split('\n').length;
    assert.ok(
      globalsLines < 14450,
      `globals.css must stay < 14,450 lines (got ${globalsLines})`
    );
    assert.equal(
      (globalsCss.match(/\{/g) ?? []).length,
      (globalsCss.match(/\}/g) ?? []).length,
      'globals.css braces must be balanced'
    );

    // 2. commercial.css balanced braces & >= 12px / >= 0.75rem font floor
    const commercialCss = readRepoFile('src/app/(public)/commercial.css');
    assert.match(commercialCss, /\.login-audience-grid-4\s*\{/);
    assert.match(commercialCss, /\.login-staff-footer-links\s*\{/);
    assert.equal(
      (commercialCss.match(/\{/g) ?? []).length,
      (commercialCss.match(/\}/g) ?? []).length,
      'commercial.css braces must be balanced'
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

    // 3. Zero Cobalt/purple hex tokens, zero <h3>, zero style={{ across all scoped non-test files
    const forbiddenHexRe =
      /#(?:1D4ED8|2563EB|3B82F6|60A5FA|7C3AED|8B5CF6|9333EA|6366F1|4F46E5)\b/i;
    const scopedFiles = [
      'src/types/domain.ts',
      'src/lib/onboarding/onboarding-state.ts',
      'src/lib/dashboard/metrics.ts',
      'src/lib/dashboard/loader.ts',
      'src/app/(student)/learning-path/page.tsx',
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
      if (relPath.endsWith('.tsx')) {
        assert.doesNotMatch(src, /<h3\b/i, `${relPath} must contain zero <h3> tags`);
        assert.doesNotMatch(
          src,
          /style=\{\{/,
          `${relPath} must contain zero inline style={{...}} objects`
        );
      }
    }
  });
});
