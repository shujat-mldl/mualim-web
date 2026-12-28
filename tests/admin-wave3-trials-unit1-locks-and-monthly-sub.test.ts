import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  evaluateVerticalContentAccess,
  isUnitOneContentForPillar,
  resolveEffectiveEntitlementPassport,
} from '../src/lib/commercial/entitlement-kernel.ts';
import {
  getDevPreviewCommercialStore,
  loadStudentEntitlementPassport,
  resetDevPreviewCommercialStore,
} from '../src/lib/commercial/queries.ts';
import {
  ALL_CURRICULUM_PILLARS,
  DIRECT_POOL_SCHOOL_CODE,
  INDEPENDENT_MONTHLY_PRICE_PKR,
  MUALIM_HQ_SCHOOL_CODE,
  type IndependentSubscriptionSnapshot,
  type VerticalContentAccessTarget,
} from '../src/types/commercial.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

const DAY_MS = 24 * 60 * 60 * 1000;

const FULL_ACCESS_PROBES: readonly VerticalContentAccessTarget[] = [
  { pillar: 'core_fluency', kind: 'unit', unitId: 'u1' },
  { pillar: 'core_fluency', kind: 'lesson', unitId: 'u24', lessonId: 'u24-l7' },
  { pillar: 'ielts', kind: 'simulation_arena', slotId: 'ielts-m8-s1' },
  { pillar: 'oet', kind: 'simulation_arena', slotId: 'o8-m1' },
  { pillar: 'career', kind: 'simulation_arena', slotId: 'c8-m1' },
  { pillar: 'olevel', kind: 'simulation_arena', slotId: 'ob8-m1' },
];

describe('Wave ADM-3 — 5-Tier Entitlement Enforcement, 15-Day Trial, Post-Trial Unit-1 Lock & PKR 5,000 Monthly Subscription', () => {
  it('Test 1 — Mualim Staff, Super Admin & Partner School Accounts Enjoy 100% Day-1 Open Access With Zero Trial Restrictions', () => {
    const fixedNowMs = Date.parse('2026-08-01T12:00:00.000Z');

    const staffPassports = [
      resolveEffectiveEntitlementPassport({
        schoolCode: MUALIM_HQ_SCHOOL_CODE,
        viewerRole: 'mualim_staff',
        tenantKind: 'mualim_hq',
        nowMs: fixedNowMs,
      }),
      resolveEffectiveEntitlementPassport({
        schoolCode: MUALIM_HQ_SCHOOL_CODE,
        viewerRole: 'super_admin',
        tenantKind: 'mualim_hq',
        nowMs: fixedNowMs,
      }),
    ];

    for (const passport of staffPassports) {
      assert.equal(passport.independentAccessTier, 'staff_unrestricted');
      assert.equal(passport.isPostTrialUnitOneLocked, false);
      assert.equal(passport.isDirectPool, false);
      assert.deepEqual([...passport.unlockedPillars], [...ALL_CURRICULUM_PILLARS]);
      assert.deepEqual([...passport.lockedPillars], []);
      for (const probe of FULL_ACCESS_PROBES) {
        const decision = evaluateVerticalContentAccess(passport, probe);
        assert.equal(decision.allowed, true);
        assert.equal(decision.accessMode, 'full_entitled');
      }
    }

    // Partner school accounts (student, teacher, coordinator) unlock all 5 modules Day 1
    for (const role of ['student', 'teacher', 'coordinator'] as const) {
      const schoolPassport = resolveEffectiveEntitlementPassport({
        schoolCode: 'LGS-JT',
        viewerRole: role,
        tenantKind: 'school',
        license: null,
        nowMs: fixedNowMs,
      });
      assert.equal(schoolPassport.independentAccessTier, 'school_unrestricted');
      assert.equal(schoolPassport.isPostTrialUnitOneLocked, false);
      assert.equal(schoolPassport.isDirectPool, false);
      assert.deepEqual(
        [...schoolPassport.unlockedPillars],
        [...ALL_CURRICULUM_PILLARS]
      );
      for (const probe of FULL_ACCESS_PROBES) {
        const decision = evaluateVerticalContentAccess(schoolPassport, probe);
        assert.equal(decision.allowed, true);
        assert.equal(decision.accessMode, 'full_entitled');
      }
    }
  });

  it('Test 2 — Independent Learner 15-Day Full-Access Trial (Days 1–15)', () => {
    const startMs = Date.parse('2026-08-01T00:00:00.000Z');
    const trialEndsMs = startMs + 15 * DAY_MS;

    const trialSub: IndependentSubscriptionSnapshot = {
      userId: 'ind-trial-user',
      trialStartedAt: new Date(startMs).toISOString(),
      trialEndsAt: new Date(trialEndsMs).toISOString(),
      subscriptionStatus: 'trialing',
      monthlyPricePkr: INDEPENDENT_MONTHLY_PRICE_PKR,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      activatedBy: null,
      billingNotes: '',
    };

    // Day 1 -> 15 days remaining, all 5 modules unlocked
    const day1Passport = resolveEffectiveEntitlementPassport({
      schoolCode: DIRECT_POOL_SCHOOL_CODE,
      viewerRole: 'student',
      tenantKind: 'independent_pool',
      independentSubscription: trialSub,
      nowMs: startMs,
    });
    assert.equal(day1Passport.independentAccessTier, 'trial_active');
    assert.equal(day1Passport.trialDaysRemaining, 15);
    assert.equal(day1Passport.isPostTrialUnitOneLocked, false);
    assert.deepEqual(
      [...day1Passport.unlockedPillars],
      [...ALL_CURRICULUM_PILLARS]
    );

    // Day 15 (12 hours before expiry) -> 1 day remaining, still 100% open
    const day15Passport = resolveEffectiveEntitlementPassport({
      schoolCode: DIRECT_POOL_SCHOOL_CODE,
      viewerRole: 'student',
      tenantKind: 'independent_pool',
      independentSubscription: trialSub,
      nowMs: trialEndsMs - 12 * 60 * 60 * 1000,
    });
    assert.equal(day15Passport.independentAccessTier, 'trial_active');
    assert.equal(day15Passport.trialDaysRemaining, 1);
    assert.equal(day15Passport.isPostTrialUnitOneLocked, false);

    for (const target of [
      { pillar: 'core_fluency' as const, kind: 'lesson' as const, unitId: 'u12', lessonId: 'u12-l4' },
      { pillar: 'ielts' as const, kind: 'simulation_arena' as const, slotId: 'ielts-m8-s1' },
      { pillar: 'oet' as const, kind: 'simulation_arena' as const, slotId: 'o8-m1' },
      { pillar: 'career' as const, kind: 'simulation_arena' as const, slotId: 'c8-m1' },
      { pillar: 'olevel' as const, kind: 'simulation_arena' as const, slotId: 'ob8-m1' },
    ]) {
      const decision = evaluateVerticalContentAccess(day15Passport, target);
      assert.equal(decision.allowed, true);
      assert.equal(decision.accessMode, 'full_entitled');
    }
  });

  it('Test 3 — Independent Learner Day 16+ Post-Trial "Only Unit 1 of Each Module Open" Rule Across All 5 Pillars', () => {
    const startMs = Date.parse('2026-08-01T00:00:00.000Z');
    const trialEndsMs = startMs + 15 * DAY_MS;
    const day16Ms = startMs + 16 * DAY_MS;

    const expiredTrialSub: IndependentSubscriptionSnapshot = {
      userId: 'ind-post-trial-user',
      trialStartedAt: new Date(startMs).toISOString(),
      trialEndsAt: new Date(trialEndsMs).toISOString(),
      subscriptionStatus: 'trialing',
      monthlyPricePkr: INDEPENDENT_MONTHLY_PRICE_PKR,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      activatedBy: null,
      billingNotes: '',
    };

    const postTrialPassport = resolveEffectiveEntitlementPassport({
      schoolCode: DIRECT_POOL_SCHOOL_CODE,
      viewerRole: 'student',
      tenantKind: 'independent_pool',
      independentSubscription: expiredTrialSub,
      nowMs: day16Ms,
    });

    assert.equal(
      postTrialPassport.independentAccessTier,
      'post_trial_unit1_only'
    );
    assert.equal(postTrialPassport.isPostTrialUnitOneLocked, true);
    assert.equal(postTrialPassport.trialDaysRemaining, 0);
    assert.deepEqual([...postTrialPassport.unlockedPillars], []);
    assert.deepEqual(
      [...postTrialPassport.lockedPillars],
      [...ALL_CURRICULUM_PILLARS]
    );

    // Pure matcher sanity checks including mismatched unitId/lessonId protection
    assert.equal(
      isUnitOneContentForPillar('core_fluency', { unitId: 'u1', lessonId: 'u2-l1' }),
      false
    );
    assert.equal(
      isUnitOneContentForPillar('ielts', { lessonId: 'ielts-m1-l6' }),
      true
    );

    // 1. Unit 1 of ALL 5 modules + Dossier #1 + Hubs + Diagnostics MUST BE OPEN
    const allowedPostTrialTargets: readonly VerticalContentAccessTarget[] = [
      { pillar: 'core_fluency', kind: 'hub' },
      { pillar: 'core_fluency', kind: 'unit', unitId: 'u1' },
      { pillar: 'core_fluency', kind: 'lesson', unitId: 'u1', lessonId: 'u1-l1' },
      { pillar: 'core_fluency', kind: 'lesson', unitId: 'u1', lessonId: 'u1-l7' },
      { pillar: 'ielts', kind: 'hub' },
      { pillar: 'ielts', kind: 'diagnostic_triage' },
      { pillar: 'ielts', kind: 'lesson', lessonId: 'ielts-m1-l1' },
      { pillar: 'ielts', kind: 'lesson', lessonId: 'ielts-m1-l5' },
      { pillar: 'ielts', kind: 'dossier', dossierIndex: 1 },
      { pillar: 'oet', kind: 'lesson', lessonId: 'o1-l1' },
      { pillar: 'oet', kind: 'lesson', lessonId: 'o1-l4' },
      { pillar: 'oet', kind: 'dossier', dossierIndex: 1 },
      { pillar: 'career', kind: 'lesson', lessonId: 'c1-l1' },
      { pillar: 'career', kind: 'lesson', lessonId: 'c1-l4' },
      { pillar: 'career', kind: 'dossier', dossierIndex: 1 },
      { pillar: 'olevel', kind: 'lesson', lessonId: 'ob1-l1' },
      { pillar: 'olevel', kind: 'lesson', lessonId: 'ob1-l5' },
      { pillar: 'olevel', kind: 'dossier', dossierIndex: 1 },
    ];

    for (const target of allowedPostTrialTargets) {
      const decision = evaluateVerticalContentAccess(postTrialPassport, target);
      assert.equal(
        decision.allowed,
        true,
        `Post-trial Unit 1 / hub / dossier #1 must stay OPEN for ${JSON.stringify(target)}`
      );
      assert.equal(decision.accessMode, 'free_preview_sample');
    }

    // 2. Units 2+, Dossiers 2+, and ALL Mock Arenas MUST BE LOCKED behind PKR 5,000/month upgrade
    const lockedPostTrialTargets: readonly VerticalContentAccessTarget[] = [
      { pillar: 'core_fluency', kind: 'unit', unitId: 'u2' },
      { pillar: 'core_fluency', kind: 'lesson', unitId: 'u2', lessonId: 'u2-l1' },
      { pillar: 'core_fluency', kind: 'lesson', unitId: 'u24', lessonId: 'u24-l7' },
      { pillar: 'ielts', kind: 'lesson', lessonId: 'ielts-m2-l1' },
      { pillar: 'ielts', kind: 'dossier', dossierIndex: 2 },
      { pillar: 'ielts', kind: 'simulation_arena', slotId: 'ielts-m8-s1' },
      { pillar: 'oet', kind: 'lesson', lessonId: 'o2-l1' },
      { pillar: 'oet', kind: 'dossier', dossierIndex: 2 },
      { pillar: 'oet', kind: 'simulation_arena', slotId: 'o8-m1' },
      { pillar: 'career', kind: 'lesson', lessonId: 'c2-l1' },
      { pillar: 'career', kind: 'dossier', dossierIndex: 2 },
      { pillar: 'career', kind: 'simulation_arena', slotId: 'c8-m1' },
      { pillar: 'olevel', kind: 'lesson', lessonId: 'ob2-l1' },
      { pillar: 'olevel', kind: 'dossier', dossierIndex: 2 },
      { pillar: 'olevel', kind: 'simulation_arena', slotId: 'ob8-m1' },
    ];

    for (const target of lockedPostTrialTargets) {
      const decision = evaluateVerticalContentAccess(postTrialPassport, target);
      assert.equal(
        decision.allowed,
        false,
        `Post-trial Unit 2+ / Dossier 2+ / Arena must be LOCKED for ${JSON.stringify(target)}`
      );
      assert.equal(
        decision.accessMode,
        'requires_voucher_or_school_upgrade'
      );
      assert.match(decision.upgradeHeadline ?? '', /PKR 5,000/);
      assert.match(decision.upgradeSubcopy ?? '', /PKR 5,000/);
    }
  });

  it('Test 4 — Independent Learner PKR 5,000 Monthly Subscription Unlock & Expiry Reversion', async () => {
    const fixedNowMs = Date.parse('2026-09-01T12:00:00.000Z');

    const activeMonthlySub: IndependentSubscriptionSnapshot = {
      userId: 'ind-sub-user',
      trialStartedAt: new Date(fixedNowMs - 40 * DAY_MS).toISOString(),
      trialEndsAt: new Date(fixedNowMs - 25 * DAY_MS).toISOString(),
      subscriptionStatus: 'active',
      monthlyPricePkr: INDEPENDENT_MONTHLY_PRICE_PKR,
      currentPeriodStart: new Date(fixedNowMs - 5 * DAY_MS).toISOString(),
      currentPeriodEnd: new Date(fixedNowMs + 25 * DAY_MS).toISOString(),
      activatedBy: 'admin-1',
      billingNotes: 'PKR 5,000 bank transfer',
    };

    // 1. Active monthly subscription unlocks all 5 modules via dev-preview loader
    resetDevPreviewCommercialStore();
    try {
      const store = getDevPreviewCommercialStore();
      store.independentSubscriptionsByUserId['ind-sub-user'] = activeMonthlySub;

      const subPassport = await loadStudentEntitlementPassport({
        schoolCodeOverride: DIRECT_POOL_SCHOOL_CODE,
        userIdOverride: 'ind-sub-user',
        tenantKindOverride: 'independent_pool',
        nowMs: fixedNowMs,
      });

      assert.equal(subPassport.independentAccessTier, 'monthly_subscribed');
      assert.equal(subPassport.isPostTrialUnitOneLocked, false);
      assert.equal(subPassport.monthlyPricePkr, 5000);
      assert.deepEqual(
        [...subPassport.unlockedPillars],
        [...ALL_CURRICULUM_PILLARS]
      );
      for (const probe of FULL_ACCESS_PROBES) {
        assert.equal(
          evaluateVerticalContentAccess(subPassport, probe).accessMode,
          'full_entitled'
        );
      }
    } finally {
      resetDevPreviewCommercialStore();
    }

    // 2. Expired currentPeriodEnd reverts immediately to post_trial_unit1_only
    const expiredSubPassport = resolveEffectiveEntitlementPassport({
      schoolCode: DIRECT_POOL_SCHOOL_CODE,
      viewerRole: 'student',
      tenantKind: 'independent_pool',
      independentSubscription: {
        ...activeMonthlySub,
        currentPeriodEnd: new Date(fixedNowMs - 1000).toISOString(),
      },
      nowMs: fixedNowMs,
    });
    assert.equal(
      expiredSubPassport.independentAccessTier,
      'post_trial_unit1_only'
    );
    assert.equal(expiredSubPassport.isPostTrialUnitOneLocked, true);
    assert.equal(
      evaluateVerticalContentAccess(expiredSubPassport, {
        pillar: 'core_fluency',
        kind: 'unit',
        unitId: 'u2',
      }).allowed,
      false
    );

    // 3. Cancelled subscription reverts immediately to post_trial_unit1_only
    const cancelledSubPassport = resolveEffectiveEntitlementPassport({
      schoolCode: DIRECT_POOL_SCHOOL_CODE,
      viewerRole: 'student',
      tenantKind: 'independent_pool',
      independentSubscription: {
        ...activeMonthlySub,
        subscriptionStatus: 'cancelled',
      },
      nowMs: fixedNowMs,
    });
    assert.equal(
      cancelledSubPassport.independentAccessTier,
      'post_trial_unit1_only'
    );
    assert.equal(cancelledSubPassport.isPostTrialUnitOneLocked, true);
  });

  it('Test 5 — Core Fluency Route Gating, StudentLayout Trial Banner Isolation & /pricing PKR 5,000 Wiring', () => {
    // 1. Units & Lessons call notFound() strictly before <VerticalSoftUpgradeGate
    for (const rel of [
      'src/app/(student)/units/[unitId]/page.tsx',
      'src/app/(student)/lessons/[lessonId]/page.tsx',
    ]) {
      const src = readRepoFile(rel);
      assert.match(src, /loadStudentEntitlementPassport\(\)/);
      const notFoundIdx = src.indexOf('notFound()');
      const gateIdx = src.indexOf('<VerticalSoftUpgradeGate');
      assert.ok(
        notFoundIdx > 0 && gateIdx > notFoundIdx,
        `${rel} must call notFound() strictly before <VerticalSoftUpgradeGate`
      );
    }

    // 2. Speaking Studio gates Unit 2+ for post_trial_unit1_only while keeping u1 open
    const speakingSrc = readRepoFile(
      'src/app/(student)/speaking-studio/page.tsx'
    );
    assert.match(speakingSrc, /loadStudentEntitlementPassport\(\)/);
    assert.match(speakingSrc, /post_trial_unit1_only/);
    assert.match(speakingSrc, /resolvedUnitId !== 'u1'/);
    assert.match(speakingSrc, /<VerticalSoftUpgradeGate/);

    // 3. All 3 Practice labs filter unlocked units to u1 when post_trial_unit1_only
    for (const rel of [
      'src/app/(student)/practice/vocabulary/page.tsx',
      'src/app/(student)/practice/writing-grammar/page.tsx',
      'src/app/(student)/practice/listening/page.tsx',
    ]) {
      const src = readRepoFile(rel);
      assert.match(src, /loadStudentEntitlementPassport\(\)/);
      assert.match(src, /post_trial_unit1_only/);
      assert.match(src, /u\.id === 'u1'/);
    }

    // 4. StudentLayout wires IndependentTrialStatusBanner without touching AppShell.tsx
    const layoutSrc = readRepoFile('src/app/(student)/layout.tsx');
    assert.match(layoutSrc, /loadStudentEntitlementPassport\(\)/);
    assert.match(
      layoutSrc,
      /<IndependentTrialStatusBanner\s+passport=\{entitlementPassport\}\s*\/>/
    );
    const appShellDiff = execSync(
      'git status --porcelain -- src/components/layout/AppShell.tsx',
      { encoding: 'utf8' }
    ).trim();
    assert.equal(appShellDiff, '', 'AppShell.tsx must remain untouched');

    // 5. IndependentTrialStatusBanner returns null for school / staff accounts
    const bannerSrc = readRepoFile(
      'src/components/features/commercial/IndependentTrialStatusBanner.tsx'
    );
    assert.match(bannerSrc, /!passport\.isDirectPool/);
    assert.match(bannerSrc, /school_unrestricted/);
    assert.match(bannerSrc, /staff_unrestricted/);
    assert.match(bannerSrc, /return null;/);
    assert.match(bannerSrc, /15-Day Full-Access Trial/);
    assert.match(bannerSrc, /15-Day Trial Ended/);
    assert.match(bannerSrc, /Monthly Subscription Active/);

    // 6. PublicPricingClient showcases 15-day trial & PKR 5,000 monthly subscription
    const pricingSrc = readRepoFile(
      'src/components/features/commercial/PublicPricingClient.tsx'
    );
    assert.match(pricingSrc, /INDEPENDENT_TRIAL_DAYS/);
    assert.match(pricingSrc, /INDEPENDENT_MONTHLY_PRICE_PKR/);
    assert.match(pricingSrc, /\/login\?mode=signup&independent=1/);
    assert.match(pricingSrc, /Independent Learner All-Modules Subscription/);
  });

  it('Test 6 — CSS Budget, Zero service_role in src/lib/commercial/*, Zero h3/Inline-Styles & Zero Cobalt/Purple Audit', () => {
    // 1. globals.css untouched & under budget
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

    // 2. commercial.css balanced braces, >= 12px font floor & print hiding
    const commercialCss = readRepoFile('src/app/(public)/commercial.css');
    assert.equal(
      (commercialCss.match(/\{/g) ?? []).length,
      (commercialCss.match(/\}/g) ?? []).length,
      'commercial.css must have balanced braces'
    );
    assert.match(
      commercialCss,
      /@media print\s*\{[\s\S]*?\.trial-status-strip[\s\S]*?display:\s*none !important;/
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

    // 3. Zero service_role in commercial modules
    for (const rel of [
      'src/lib/commercial/entitlement-kernel.ts',
      'src/lib/commercial/queries.ts',
      'src/components/features/commercial/IndependentTrialStatusBanner.tsx',
      'src/components/features/commercial/VerticalSoftUpgradeGate.tsx',
      'src/components/features/commercial/StudentPlanPassportCard.tsx',
      'src/components/features/commercial/PublicPricingClient.tsx',
    ]) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i,
        `${rel} must never reference service_role or admin clients`
      );
    }

    // 4. Zero Cobalt/purple hex tokens, zero h3, and zero inline style={{ across all 16 non-test scoped files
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
    const forbiddenInlineStylePattern = /style=\{\{/;

    const scopedFiles = [
      'package.json',
      'src/types/commercial.ts',
      'src/lib/commercial/entitlement-kernel.ts',
      'src/lib/commercial/queries.ts',
      'src/components/features/commercial/IndependentTrialStatusBanner.tsx',
      'src/components/features/commercial/VerticalSoftUpgradeGate.tsx',
      'src/components/features/commercial/StudentPlanPassportCard.tsx',
      'src/components/features/commercial/PublicPricingClient.tsx',
      'src/app/(public)/commercial.css',
      'src/app/(student)/layout.tsx',
      'src/app/(student)/units/[unitId]/page.tsx',
      'src/app/(student)/lessons/[lessonId]/page.tsx',
      'src/app/(student)/speaking-studio/page.tsx',
      'src/app/(student)/practice/vocabulary/page.tsx',
      'src/app/(student)/practice/writing-grammar/page.tsx',
      'src/app/(student)/practice/listening/page.tsx',
    ];

    for (const rel of scopedFiles) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        forbiddenHexPattern,
        `Forbidden Cobalt/purple hex token found in ${rel}`
      );
      assert.doesNotMatch(
        src,
        forbiddenH3Pattern,
        `Forbidden h3 tag found in ${rel}`
      );
      assert.doesNotMatch(
        src,
        forbiddenInlineStylePattern,
        `Forbidden inline style={{...}} found in ${rel}`
      );
    }
  });
});
