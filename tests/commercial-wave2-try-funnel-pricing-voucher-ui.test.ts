import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { evaluateVerticalContentAccess } from '../src/lib/commercial/entitlement-kernel.ts';
import {
  DEV_PREVIEW_DEMO_VOUCHERS,
  loadStudentEntitlementPassport,
  redeemVoucherInDevPreviewStore,
  resetDevPreviewCommercialStore,
} from '../src/lib/commercial/queries.ts';
import {
  PUBLIC_TRY_PILLAR_CHALLENGES,
  evaluatePublicTryAttempt,
  summarizePublicTrySession,
  type PublicTryEvaluationResult,
} from '../src/lib/commercial/try-demo-engine.ts';
import {
  ALL_CURRICULUM_PILLARS,
  COMMERCIAL_VOUCHER_BUNDLES,
  DIRECT_POOL_SCHOOL_CODE,
  INSTITUTIONAL_LICENSE_PACKAGES,
  type CurriculumPillarId,
} from '../src/types/commercial.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave COM-2 — Public /try Demo Studio, /pricing Campus Calculator, /login Direct Access & /progress Voucher Passport UI', () => {
  it('Test 1 — Deterministic 5-Pillar Public Try Demo Engine (< 2ms, zero Groq/DB imports, weak < developing < mastery monotonicity & Urdu Nastaliq coaching)', () => {
    assert.equal(PUBLIC_TRY_PILLAR_CHALLENGES.length, 5);
    assert.deepEqual(
      PUBLIC_TRY_PILLAR_CHALLENGES.map((c) => c.pillar),
      [...ALL_CURRICULUM_PILLARS]
    );

    const startMs = performance.now();
    const masteryResults: Partial<
      Record<CurriculumPillarId, PublicTryEvaluationResult>
    > = {};

    for (const challenge of PUBLIC_TRY_PILLAR_CHALLENGES) {
      assert.match(
        challenge.urduCoachTip,
        /[\u0600-\u06FF]/,
        `${challenge.pillar} must include authentic Urdu Nastaliq coaching script`
      );

      const weakRes = evaluatePublicTryAttempt(
        challenge.pillar,
        challenge.calibratedPresets.weak
      );
      const devRes = evaluatePublicTryAttempt(
        challenge.pillar,
        challenge.calibratedPresets.developing
      );
      const masteryRes = evaluatePublicTryAttempt(
        challenge.pillar,
        challenge.calibratedPresets.mastery
      );

      assert.ok(
        weakRes.scorePercent < devRes.scorePercent,
        `${challenge.pillar}: expected weak (${weakRes.scorePercent}) < developing (${devRes.scorePercent})`
      );
      assert.ok(
        devRes.scorePercent < masteryRes.scorePercent,
        `${challenge.pillar}: expected developing (${devRes.scorePercent}) < mastery (${masteryRes.scorePercent})`
      );
      assert.ok(
        masteryRes.scorePercent >= 82,
        `${challenge.pillar}: expected mastery >= 82, got ${masteryRes.scorePercent}`
      );
      assert.ok(weakRes.upgrades.length >= 1);
      assert.ok(masteryRes.strengths.length >= 1);
      assert.equal(
        masteryRes.recommendedSignupHref,
        `/login?mode=signup&school=${DIRECT_POOL_SCHOOL_CODE}`
      );

      masteryResults[challenge.pillar] = masteryRes;
    }

    const avgRunMs = (performance.now() - startMs) / 15;
    assert.ok(
      avgRunMs < 2,
      `Deterministic evaluation should average < 2ms per call (got ${avgRunMs.toFixed(3)}ms)`
    );

    // Pillar-specific diagnostic penalties
    const olevelCalque = evaluatePublicTryAttempt(
      'olevel',
      'Respected Principal, kindly do the needful and revert back. Secondary schools that installed rooftop solar micro-grids eliminated afternoon classroom blackouts and recovered their costs within thirty months through lower grid tariffs.'
    );
    assert.ok(
      olevelCalque.upgrades.some((u) => /outdated phrasing/i.test(u)),
      'O-Level evaluator must penalize colonial calques'
    );
    assert.ok(
      olevelCalque.upgrades.some((u) => /verbatim 4-word lift/i.test(u)),
      'O-Level evaluator must detect verbatim 4-gram lifts'
    );

    const ieltsCliche = evaluatePublicTryAttempt(
      'ielts',
      'Nowadays technology is a double-edged sword and every coin has two sides in education.'
    );
    assert.ok(
      ieltsCliche.upgrades.some((u) => /clichés/i.test(u)),
      'IELTS evaluator must flag Band 6.0 template clichés'
    );

    const oetJargon = evaluatePublicTryAttempt(
      'oet',
      'You had hypertensive urgency because of non-adherence while asymptomatic.'
    );
    assert.ok(
      oetJargon.upgrades.some((u) => /biomedical jargon/i.test(u)),
      'OET evaluator must penalize biomedical jargon'
    );

    const careerWe = evaluatePublicTryAttempt(
      'career',
      'We worked hard on the API and our team helped improve latency a lot.'
    );
    const careerQuantifiedI = evaluatePublicTryAttempt(
      'career',
      'I redesigned the checkout cache, cutting p95 latency by 42% and recovering 18% of mobile orders.'
    );
    assert.ok(careerQuantifiedI.scorePercent - careerWe.scorePercent >= 45);

    const coreSlips = evaluatePublicTryAttempt(
      'core_fluency',
      "I am having two younger brothers and yesterday I didn't went to the lab."
    );
    const coreFixed = evaluatePublicTryAttempt(
      'core_fluency',
      "I have two younger brothers and yesterday I didn't go to the university lab because I helped them study."
    );
    assert.ok(coreFixed.scorePercent - coreSlips.scorePercent >= 50);

    // Session summary aggregation
    const emptySummary = summarizePublicTrySession({});
    assert.equal(emptySummary.pillarsSampledCount, 0);
    assert.equal(emptySummary.totalPillarsCount, 5);

    const fullSummary = summarizePublicTrySession(masteryResults);
    assert.equal(fullSummary.pillarsSampledCount, 5);
    assert.ok(fullSummary.averageScorePercent >= 85);
    assert.equal(
      fullSummary.directSignupHref,
      `/login?mode=signup&school=${DIRECT_POOL_SCHOOL_CODE}`
    );

    // Zero Groq / Supabase / service_role imports in try-demo-engine.ts
    const engineSrc = readRepoFile('src/lib/commercial/try-demo-engine.ts');
    assert.doesNotMatch(
      engineSrc,
      /groq-sdk|createSupabase|service_role|SUPABASE_SERVICE_ROLE_KEY|fetch\(/i,
      'try-demo-engine.ts must be 100% pure with zero Groq, Supabase, or network calls'
    );
  });

  it('Test 2 — Public Marketing Middleware Bypass & /try + /pricing Route Contracts', () => {
    const middlewareSrc = readRepoFile('src/lib/supabase/middleware.ts');
    assert.match(
      middlewareSrc,
      /export const PUBLIC_MARKETING_PREFIXES\s*=\s*\['\/try',\s*'\/pricing'\]/
    );
    assert.match(middlewareSrc, /export function isPublicMarketingRoute\(/);
    assert.match(
      middlewareSrc,
      /if\s*\(pathname\.startsWith\('\/api\/'\)\s*\|\|\s*isPublicMarketingRoute\(pathname\)\)\s*\{\s*return NextResponse\.next\(\{ request \}\);/
    );
    for (const protectedRoute of [
      "'/dashboard'",
      "'/ielts'",
      "'/oet'",
      "'/career'",
      "'/olevel'",
      "'/teacher'",
      "'/progress'",
    ]) {
      assert.ok(
        middlewareSrc.includes(protectedRoute),
        `PROTECTED_ROUTE_PREFIXES must preserve ${protectedRoute}`
      );
    }

    const publicLayoutSrc = readRepoFile('src/app/(public)/layout.tsx');
    assert.match(publicLayoutSrc, /import '\.\/commercial\.css';/);
    assert.match(publicLayoutSrc, /<BrandLogo\b/);
    assert.match(publicLayoutSrc, /href="\/try"/);
    assert.match(publicLayoutSrc, /href="\/pricing"/);
    assert.match(publicLayoutSrc, /href="\/login"/);

    const tryPageSrc = readRepoFile('src/app/(public)/try/page.tsx');
    assert.match(tryPageSrc, /3-Minute Interactive Demo \| SpeakUp by Mualim/);

    const tryClientSrc = readRepoFile(
      'src/components/features/commercial/PublicTryStudioClient.tsx'
    );
    assert.match(tryClientSrc, /role="tablist"/);
    assert.match(tryClientSrc, /window\.speechSynthesis/);
    assert.doesNotMatch(
      tryClientSrc,
      /\/api\/speech\/tts|\/api\/speaking|fetch\(/,
      'Public /try client must never call authenticated TTS or speaking APIs'
    );
    assert.doesNotMatch(tryClientSrc, /<h3[\s>]/i);

    const pricingPageSrc = readRepoFile('src/app/(public)/pricing/page.tsx');
    assert.match(
      pricingPageSrc,
      /Plans, Exam Passes & Campus Licensing \| SpeakUp by Mualim/
    );

    const pricingClientSrc = readRepoFile(
      'src/components/features/commercial/PublicPricingClient.tsx'
    );
    assert.match(pricingClientSrc, /COMMERCIAL_VOUCHER_BUNDLES/);
    assert.match(pricingClientSrc, /INSTITUTIONAL_LICENSE_PACKAGES/);
    assert.match(pricingClientSrc, /CURRICULUM_PILLAR_LABELS/);
    assert.match(pricingClientSrc, /PKR — Pakistan/);
    assert.match(pricingClientSrc, /USD — International/);
    assert.match(pricingClientSrc, /clampedSeats \* perSeatRate/);
    assert.doesNotMatch(pricingClientSrc, /<h3[\s>]/i);

    // Verify catalog data matches calculator assumptions
    for (const tier of [
      'school_olevel_core',
      'medical_college_oet',
      'university_career_ielts',
      'enterprise_all_pillars',
    ] as const) {
      const pkg = INSTITUTIONAL_LICENSE_PACKAGES[tier];
      assert.ok(pkg.annualPricePerSeatPkr > 0);
      assert.ok(pkg.annualPricePerSeatUsd > 0);
      assert.ok(pkg.recommendedMinSeats >= 100);
    }
    assert.equal(Object.keys(COMMERCIAL_VOUCHER_BUNDLES).length, 5);
  });

  it('Test 3 — /login Query-Param Prefill, Independent Learners Zero-Code Mode & Legacy Login Guardrails', () => {
    const loginSrc = readRepoFile('src/app/(auth)/login/page.tsx');

    // Wave COM-2 + Wave ADM-1 zero-code independent learner wiring
    assert.match(loginSrc, /DIRECT_POOL_SCHOOL_CODE/);
    assert.match(loginSrc, /new URLSearchParams\(window\.location\.search\)/);
    assert.doesNotMatch(
      loginSrc,
      /\buseSearchParams\b/,
      'login/page.tsx must not use Next.js useSearchParams() to keep static build clean without Suspense wrappers'
    );
    assert.match(loginSrc, /params\.get\('independent'\)\s*===\s*'1'/);
    assert.match(loginSrc, /<span>Independent learners<\/span>/);
    assert.match(
      loginSrc,
      /\{signupRole === 'school_student' \? \([\s\S]*?id="schoolCodeInput"/
    );
    assert.match(loginSrc, /href="\/try"/);
    assert.match(loginSrc, /href="\/pricing"/);

    // Public layout & Try Studio independent CTA links
    const publicLayoutSrc = readRepoFile('src/app/(public)/layout.tsx');
    const tryClientSrc = readRepoFile(
      'src/components/features/commercial/PublicTryStudioClient.tsx'
    );
    assert.match(publicLayoutSrc, /\/login\?mode=signup&independent=1/);
    assert.match(tryClientSrc, /\/login\?mode=signup&independent=1/);

    // Legacy /login regex protection across all existing suites
    assert.doesNotMatch(
      loginSrc,
      /\/olevel\b|\/board-prep\b|O-Level|\/career\b|Career\s*&\s*Interviews|\/pte\b|\/duolingo\b|Coming\s+Soon/i,
      'login/page.tsx must never introduce forbidden vertical strings'
    );
    assert.doesNotMatch(
      loginSrc,
      /redeemAccessVoucherAction|SPK-XXXX-XXXX-XXXX|IND-DIRECT/,
      'login/page.tsx must keep Wave COM-1 Test 6 regex invariants 100% clean'
    );
    assert.doesNotMatch(loginSrc, /<h3[\s>]/i);

    // Preserved 3-pillar hero architecture
    assert.equal(
      (loginSrc.match(/className="login-pillar-row"/g) ?? []).length,
      3
    );
    assert.match(loginSrc, /24-Unit Spoken Fluency Path/);
    assert.match(loginSrc, /Academic, Healthcare &amp; Hiring Studios/);
    assert.match(loginSrc, /Diagnostic &amp; Spaced Recall Engine/);
  });

  it('Test 4 — In-App StudentPlanPassportCard & VoucherRedeemModal Wiring on /progress', () => {
    const progressSrc = readRepoFile('src/app/(student)/progress/page.tsx');
    const passportSrc = readRepoFile(
      'src/components/features/commercial/StudentPlanPassportCard.tsx'
    );
    const modalSrc = readRepoFile(
      'src/components/features/commercial/VoucherRedeemModal.tsx'
    );

    assert.match(progressSrc, /loadStudentEntitlementPassport\(\)/);
    assert.match(
      progressSrc,
      /<StudentPlanPassportCard\s+initialPassport=\{entitlementPassport\}\s*\/>/
    );
    assert.match(progressSrc, /\/olevel\/simulations\/ob8-m1/);

    assert.match(passportSrc, /<h2>Your Access Plan &amp; Unlocked Studios<\/h2>/);
    assert.match(passportSrc, /Activate Access Voucher/);
    assert.match(passportSrc, /Compare Exam Passes/);
    assert.match(passportSrc, /<VoucherRedeemModal\b/);

    assert.match(modalSrc, /<Modal\b/);
    assert.match(modalSrc, /title="Activate Access Voucher"/);
    assert.match(modalSrc, /validateVoucherCodeChecksum/);
    assert.match(modalSrc, /redeemAccessVoucherAction/);
    assert.match(modalSrc, /Checksum verified — ready to activate/);
    assert.doesNotMatch(
      modalSrc,
      /node:crypto/,
      'Client VoucherRedeemModal must never pull node:crypto into browser bundles'
    );

    // Zero <h3> tags and zero service_role across progress + commercial components
    for (const [label, src] of [
      ['progress/page.tsx', progressSrc],
      ['StudentPlanPassportCard.tsx', passportSrc],
      ['VoucherRedeemModal.tsx', modalSrc],
    ] as const) {
      assert.doesNotMatch(src, /<h3[\s>]/i, `${label} must contain zero <h3> tags`);
      assert.doesNotMatch(
        src,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient/i,
        `${label} must never reference service_role`
      );
    }
  });

  it('Test 5 — End-to-End Dev-Preview Funnel Simulation (IND-DIRECT Passport -> Locked Lesson 2 -> Voucher Activation -> Unlocked)', async () => {
    resetDevPreviewCommercialStore();
    try {
      // 1. New direct independent learner starts on IND-DIRECT with only core_fluency unlocked
      const initialPassport = await loadStudentEntitlementPassport({
        schoolCodeOverride: DIRECT_POOL_SCHOOL_CODE,
      });
      assert.equal(initialPassport.planTier, 'direct_b2c_pool');
      assert.deepEqual([...initialPassport.unlockedPillars], ['core_fluency']);

      // 2. Taste-Before-Paywall: Lesson 1 free preview, Lesson 2 requires voucher
      const lesson1Decision = evaluateVerticalContentAccess(initialPassport, {
        pillar: 'olevel',
        kind: 'lesson',
        lessonId: 'ob1-l1',
      });
      assert.equal(lesson1Decision.allowed, true);
      assert.equal(lesson1Decision.accessMode, 'free_preview_sample');

      const lesson2Before = evaluateVerticalContentAccess(initialPassport, {
        pillar: 'olevel',
        kind: 'lesson',
        lessonId: 'ob1-l2',
      });
      assert.equal(lesson2Before.allowed, false);
      assert.equal(
        lesson2Before.accessMode,
        'requires_voucher_or_school_upgrade'
      );

      // 3. Activate O-Level demo voucher -> Lesson 2 immediately full_entitled
      const redemption = redeemVoucherInDevPreviewStore({
        rawCode: DEV_PREVIEW_DEMO_VOUCHERS.olevel_board_pass,
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
      });
      assert.equal(redemption.ok, true);
      if (redemption.ok) {
        assert.deepEqual([...redemption.passport.unlockedPillars], [
          'core_fluency',
          'olevel',
        ]);
        const lesson2After = evaluateVerticalContentAccess(redemption.passport, {
          pillar: 'olevel',
          kind: 'lesson',
          lessonId: 'ob1-l2',
        });
        assert.equal(lesson2After.allowed, true);
        assert.equal(lesson2After.accessMode, 'full_entitled');
      }

      // 4. Reloaded server passport reflects active grant for StudentPlanPassportCard
      const refreshedPassport = await loadStudentEntitlementPassport({
        schoolCodeOverride: DIRECT_POOL_SCHOOL_CODE,
      });
      assert.equal(refreshedPassport.activeGrants.length, 1);
      assert.ok(refreshedPassport.unlockedPillars.includes('olevel'));
    } finally {
      resetDevPreviewCommercialStore();
    }
  });

  it('Test 6 — CSS Budget, Balanced Braces, Font-Floor (>= 12px) & Zero Cobalt/Purple Guardrail Across All 14 Wave COM-2 Files', () => {
    const globalsCss = readRepoFile('src/app/globals.css');
    const globalsLines = globalsCss.split('\n').length;
    assert.ok(
      globalsLines < 14450,
      `globals.css must stay strictly < 14,450 lines (currently ${globalsLines})`
    );
    assert.equal(
      (globalsCss.match(/\{/g) ?? []).length,
      (globalsCss.match(/\}/g) ?? []).length,
      'globals.css must have balanced braces'
    );

    const commercialCss = readRepoFile('src/app/(public)/commercial.css');
    assert.equal(
      (commercialCss.match(/\{/g) ?? []).length,
      (commercialCss.match(/\}/g) ?? []).length,
      'commercial.css must have balanced braces'
    );
    assert.match(commercialCss, /@media print\s*\{/);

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

    const forbiddenColorRe =
      /#(?:1D4ED8|2563EB|3B82F6|60A5FA|7C3AED|8B5CF6|9333EA|6366F1|4F46E5)\b/i;

    const waveFiles = [
      'src/lib/supabase/middleware.ts',
      'src/app/(auth)/login/page.tsx',
      'src/app/(student)/progress/page.tsx',
      'src/app/(public)/commercial.css',
      'src/app/(public)/layout.tsx',
      'src/app/(public)/try/page.tsx',
      'src/app/(public)/pricing/page.tsx',
      'src/lib/commercial/try-demo-engine.ts',
      'src/components/features/commercial/PublicTryStudioClient.tsx',
      'src/components/features/commercial/PublicPricingClient.tsx',
      'src/components/features/commercial/VoucherRedeemModal.tsx',
      'src/components/features/commercial/StudentPlanPassportCard.tsx',
    ];

    for (const rel of waveFiles) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        forbiddenColorRe,
        `Forbidden Cobalt/purple hex token found in ${rel}`
      );
    }

    // Zero capital-P "Prompt" jargon or dropped DET/PTE mentions in new commercial UI
    for (const uiFile of [
      'src/lib/commercial/try-demo-engine.ts',
      'src/components/features/commercial/PublicTryStudioClient.tsx',
      'src/components/features/commercial/PublicPricingClient.tsx',
      'src/components/features/commercial/VoucherRedeemModal.tsx',
      'src/components/features/commercial/StudentPlanPassportCard.tsx',
      'src/app/(public)/layout.tsx',
    ]) {
      const src = readRepoFile(uiFile);
      assert.doesNotMatch(
        src,
        /\bPrompt\b/,
        `Forbidden capital-P "Prompt" jargon found in ${uiFile}`
      );
      assert.doesNotMatch(
        src,
        /\b(?:Duolingo|DET|PTE)\b/i,
        `Dropped exam vertical referenced in ${uiFile}`
      );
    }
  });
});
