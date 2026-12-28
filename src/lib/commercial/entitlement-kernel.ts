import {
  ALL_CURRICULUM_PILLARS,
  COMMERCIAL_VOUCHER_BUNDLES,
  DIRECT_POOL_SCHOOL_CODE,
  INDEPENDENT_MONTHLY_PRICE_PKR,
  MUALIM_HQ_SCHOOL_CODE,
  type CommercialPlanTier,
  type CurriculumPillarId,
  type EffectiveEntitlementPassport,
  type IndependentAccessTier,
  type IndependentSubscriptionSnapshot,
  type LicenseStatus,
  type SchoolLicenseSnapshot,
  type StudentEntitlementGrant,
  type SystemUserRole,
  type TenantKind,
  type VerticalContentAccessTarget,
  type VerticalRouteAccessDecision,
  type VoucherBundleId,
} from '../../types/commercial.ts';

const VALID_PILLARS_SET = new Set<string>(ALL_CURRICULUM_PILLARS);
const DAY_MS = 24 * 60 * 60 * 1000;

const RECOMMENDED_BUNDLE_BY_PILLAR: Readonly<
  Record<CurriculumPillarId, VoucherBundleId>
> = {
  core_fluency: 'all_access_pass',
  olevel: 'olevel_board_pass',
  ielts: 'ielts_band8_pass',
  oet: 'oet_clinical_pass',
  career: 'career_exec_pass',
};

const FREE_PREVIEW_UNIT1_LESSON_IDS_BY_PILLAR: Readonly<
  Record<CurriculumPillarId, ReadonlySet<string>>
> = {
  core_fluency: new Set(['u1-l1']),
  olevel: new Set(['ob1-l1']),
  ielts: new Set(['ielts-m1-l1', 'm1-l1']),
  oet: new Set(['o1-l1']),
  career: new Set(['c1-l1']),
};

export function sanitizeCurriculumPillars(
  rawPillars: readonly string[] | null | undefined
): CurriculumPillarId[] {
  if (!Array.isArray(rawPillars)) return [];
  const seen = new Set<CurriculumPillarId>();
  for (const candidate of rawPillars) {
    if (VALID_PILLARS_SET.has(candidate)) {
      seen.add(candidate as CurriculumPillarId);
    }
  }
  return ALL_CURRICULUM_PILLARS.filter((pillar) => seen.has(pillar));
}

export function getRecommendedBundleForPillar(
  pillar: CurriculumPillarId
): VoucherBundleId {
  return RECOMMENDED_BUNDLE_BY_PILLAR[pillar];
}

export function isFreePreviewSampleLesson(
  pillar: CurriculumPillarId,
  lessonId: string | null | undefined
): boolean {
  if (!lessonId) return false;
  const normalized = lessonId.trim().toLowerCase();
  return FREE_PREVIEW_UNIT1_LESSON_IDS_BY_PILLAR[pillar].has(normalized);
}

/**
 * Pure Unit-1 matcher across all 5 SpeakUp curriculum modules for post-trial
 * independent learners (`post_trial_unit1_only`):
 * - Core Fluency: Unit 1 (`u1`) and all Unit 1 lessons (`u1-l1`..`u1-l7`)
 * - IELTS: Unit 1 (`m1`) and all Unit 1 lessons (`ielts-m1-l1`..`ielts-m1-l6` / `m1-l*`)
 * - OET Healthcare: Unit 1 (`o1`) and all Unit 1 lessons (`o1-l1`..`o1-l4`)
 * - Career & Interviews: Unit 1 (`c1`) and all Unit 1 lessons (`c1-l1`..`c1-l4`)
 * - O-Level & Board: Unit 1 (`ob1`) and all Unit 1 lessons (`ob1-l1`..`ob1-l5`)
 */
export function isUnitOneContentForPillar(
  pillar: CurriculumPillarId,
  params: { unitId?: string | null; lessonId?: string | null }
): boolean {
  const u = (params.unitId ?? '').trim().toLowerCase();
  const l = (params.lessonId ?? '').trim().toLowerCase();

  if (l) {
    switch (pillar) {
      case 'core_fluency':
        return /^u1-l\d+$/.test(l);
      case 'ielts':
        return /^(?:ielts-)?m1-l\d+$/.test(l);
      case 'oet':
        return /^o1-l\d+$/.test(l);
      case 'career':
        return /^c1-l\d+$/.test(l);
      case 'olevel':
        return /^ob1-l\d+$/.test(l);
    }
  }

  switch (pillar) {
    case 'core_fluency':
      return u === 'u1';
    case 'ielts':
      return u === 'm1';
    case 'oet':
      return u === 'o1';
    case 'career':
      return u === 'c1';
    case 'olevel':
      return u === 'ob1';
  }
}

export interface ResolveEntitlementPassportInput {
  schoolCode?: string | null;
  license?: SchoolLicenseSnapshot | null;
  activeGrants?: readonly StudentEntitlementGrant[] | null;
  nowMs?: number;
  viewerRole?: SystemUserRole;
  tenantKind?: TenantKind;
  independentSubscription?: IndependentSubscriptionSnapshot | null;
}

/**
 * Pure deterministic 5-pillar entitlement resolver.
 *
 * Guarantees:
 * 1. Backward Compatibility: Legacy callers omitting `viewerRole`, `tenantKind`,
 *    and `independentSubscription` retain exact Wave COM-1 licensing/voucher behavior.
 * 2. Phase 3 5-Tier Runtime Model (when any of `viewerRole`, `tenantKind`, or
 *    `independentSubscription` is supplied):
 *    - Mualim Staff (`mualim_staff`, `super_admin`, `mualim_hq`): 100% open Day 1.
 *    - Partner Schools (`tenantKind === 'school'`): 100% open Day 1 (unless school
 *      license is explicitly expired/suspended).
 *    - Independent Learners (`independent_pool`):
 *      * Days 1–15 Trial Active OR Active PKR 5,000/month Subscription -> 100% open.
 *      * Day 16+ Post-Trial without active Subscription -> ONLY Unit 1 of each of
 *        the 5 modules stays open; Units 2+, Dossiers 2+, and Mock Arenas require
 *        PKR 5,000/month subscription (or explicit active voucher grant).
 */
export function resolveEffectiveEntitlementPassport(
  input: ResolveEntitlementPassportInput
): EffectiveEntitlementPassport {
  const now =
    typeof input.nowMs === 'number' && Number.isFinite(input.nowMs)
      ? input.nowMs
      : Date.now();
  const schoolCode = (
    input.schoolCode?.trim() ||
    input.license?.schoolCode?.trim() ||
    'LHR-094'
  ).toUpperCase();
  const isDirectPoolCode = schoolCode === DIRECT_POOL_SCHOOL_CODE;

  const nonExpiredGrants = (input.activeGrants ?? []).filter((grant) => {
    const expiresAtMs = Date.parse(grant.expiresAt);
    return Number.isFinite(expiresAtMs) && expiresAtMs > now;
  });

  const voucherPillarSet = new Set<CurriculumPillarId>();
  for (const grant of nonExpiredGrants) {
    for (const pillar of sanitizeCurriculumPillars(grant.grantedPillars)) {
      voucherPillarSet.add(pillar);
    }
  }
  const voucherPillars = ALL_CURRICULUM_PILLARS.filter((p) =>
    voucherPillarSet.has(p)
  );

  const hasPhase3Signals =
    input.viewerRole !== undefined ||
    input.tenantKind !== undefined ||
    input.independentSubscription !== undefined;

  // ==========================================================================
  // Phase 3 5-Tier Runtime Entitlement Resolution
  // ==========================================================================
  if (hasPhase3Signals) {
    const viewerRole: SystemUserRole = input.viewerRole ?? 'student';
    const inferredTenantKind: TenantKind =
      input.tenantKind ??
      (viewerRole === 'super_admin' ||
      viewerRole === 'mualim_staff' ||
      schoolCode === MUALIM_HQ_SCHOOL_CODE
        ? 'mualim_hq'
        : isDirectPoolCode
          ? 'independent_pool'
          : 'school');

    // Tier 1: Mualim Staff & Super Admin — 100% unrestricted Day 1
    if (
      viewerRole === 'super_admin' ||
      viewerRole === 'mualim_staff' ||
      inferredTenantKind === 'mualim_hq'
    ) {
      return {
        schoolCode: schoolCode || MUALIM_HQ_SCHOOL_CODE,
        isDirectPool: false,
        planTier: 'enterprise_all_pillars',
        licenseStatus: 'active',
        isGracePeriod: false,
        isPilotDefault: false,
        unlockedPillars: [...ALL_CURRICULUM_PILLARS],
        lockedPillars: [],
        institutionalPillars: [...ALL_CURRICULUM_PILLARS],
        voucherPillars,
        activeGrants: nonExpiredGrants,
        licenseExpiresAt: null,
        seatsRemaining: null,
        evaluatedAt: new Date(now).toISOString(),
        viewerRole,
        tenantKind: 'mualim_hq',
        independentAccessTier: 'staff_unrestricted',
        isPostTrialUnitOneLocked: false,
        trialDaysRemaining: null,
        trialEndsAt: null,
        subscriptionEndsAt: null,
      };
    }

    // Tier 2: Partner School Credentials — 100% open across all 5 modules from Day 1
    if (inferredTenantKind === 'school' && !isDirectPoolCode) {
      const license = input.license ?? null;
      const parsedExpiresMs = license?.expiresAt
        ? Date.parse(license.expiresAt)
        : null;
      const isPastExpiry =
        parsedExpiresMs !== null &&
        Number.isFinite(parsedExpiresMs) &&
        parsedExpiresMs <= now;
      const isExplicitlyBlocked =
        license !== null &&
        (license.status === 'suspended' ||
          license.status === 'expired' ||
          (isPastExpiry && license.status !== 'grace_period'));

      if (isExplicitlyBlocked && license) {
        const licenseStatus: LicenseStatus =
          license.status === 'suspended' ? 'suspended' : 'expired';
        const unlockedPillars = [...voucherPillars];
        const lockedPillars = ALL_CURRICULUM_PILLARS.filter(
          (p) => !voucherPillarSet.has(p)
        );
        return {
          schoolCode,
          isDirectPool: false,
          planTier: license.planTier,
          licenseStatus,
          isGracePeriod: false,
          isPilotDefault: false,
          unlockedPillars,
          lockedPillars,
          institutionalPillars: [],
          voucherPillars,
          activeGrants: nonExpiredGrants,
          licenseExpiresAt: license.expiresAt,
          seatsRemaining: Math.max(0, license.seatLimit - license.seatsUsed),
          evaluatedAt: new Date(now).toISOString(),
          viewerRole,
          tenantKind: 'school',
          independentAccessTier: 'school_unrestricted',
          isPostTrialUnitOneLocked: false,
          trialDaysRemaining: null,
          trialEndsAt: null,
          subscriptionEndsAt: null,
        };
      }

      const licenseStatus: LicenseStatus =
        license?.status === 'grace_period' ? 'grace_period' : 'active';
      return {
        schoolCode,
        isDirectPool: false,
        planTier: license?.planTier ?? 'pilot_all_access',
        licenseStatus,
        isGracePeriod: licenseStatus === 'grace_period',
        isPilotDefault: license === null,
        unlockedPillars: [...ALL_CURRICULUM_PILLARS],
        lockedPillars: [],
        institutionalPillars: [...ALL_CURRICULUM_PILLARS],
        voucherPillars,
        activeGrants: nonExpiredGrants,
        licenseExpiresAt: license?.expiresAt ?? null,
        seatsRemaining: license
          ? Math.max(0, license.seatLimit - license.seatsUsed)
          : null,
        evaluatedAt: new Date(now).toISOString(),
        viewerRole,
        tenantKind: 'school',
        independentAccessTier: 'school_unrestricted',
        isPostTrialUnitOneLocked: false,
        trialDaysRemaining: null,
        trialEndsAt: null,
        subscriptionEndsAt: null,
      };
    }

    // Tiers 3, 4 & 5: Independent Learner Pool (IND-DIRECT)
    const sub = input.independentSubscription ?? null;
    const monthlyPricePkr =
      sub && sub.monthlyPricePkr > 0
        ? sub.monthlyPricePkr
        : INDEPENDENT_MONTHLY_PRICE_PKR;

    const trialEndMs = sub ? Date.parse(sub.trialEndsAt) : Number.NaN;
    const hasActiveTrial = Number.isFinite(trialEndMs) && trialEndMs > now;
    const trialDaysRemaining = hasActiveTrial
      ? Math.max(1, Math.ceil((trialEndMs - now) / DAY_MS))
      : 0;

    const periodEndMs = sub?.currentPeriodEnd
      ? Date.parse(sub.currentPeriodEnd)
      : Number.NaN;
    const hasActiveSubscription =
      sub !== null &&
      sub.subscriptionStatus === 'active' &&
      Number.isFinite(periodEndMs) &&
      periodEndMs > now;

    if (hasActiveSubscription && sub) {
      return {
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
        isDirectPool: true,
        planTier: 'direct_b2c_pool',
        licenseStatus: 'active',
        isGracePeriod: false,
        isPilotDefault: false,
        unlockedPillars: [...ALL_CURRICULUM_PILLARS],
        lockedPillars: [],
        institutionalPillars: [...ALL_CURRICULUM_PILLARS],
        voucherPillars,
        activeGrants: nonExpiredGrants,
        licenseExpiresAt: sub.currentPeriodEnd,
        seatsRemaining: null,
        evaluatedAt: new Date(now).toISOString(),
        viewerRole,
        tenantKind: 'independent_pool',
        independentAccessTier: 'monthly_subscribed',
        isPostTrialUnitOneLocked: false,
        trialDaysRemaining,
        trialEndsAt: sub.trialEndsAt,
        subscriptionEndsAt: sub.currentPeriodEnd,
        monthlyPricePkr,
      };
    }

    if (hasActiveTrial && sub) {
      return {
        schoolCode: DIRECT_POOL_SCHOOL_CODE,
        isDirectPool: true,
        planTier: 'direct_b2c_pool',
        licenseStatus: 'active',
        isGracePeriod: false,
        isPilotDefault: false,
        unlockedPillars: [...ALL_CURRICULUM_PILLARS],
        lockedPillars: [],
        institutionalPillars: [...ALL_CURRICULUM_PILLARS],
        voucherPillars,
        activeGrants: nonExpiredGrants,
        licenseExpiresAt: sub.trialEndsAt,
        seatsRemaining: null,
        evaluatedAt: new Date(now).toISOString(),
        viewerRole,
        tenantKind: 'independent_pool',
        independentAccessTier: 'trial_active',
        isPostTrialUnitOneLocked: false,
        trialDaysRemaining,
        trialEndsAt: sub.trialEndsAt,
        subscriptionEndsAt: null,
        monthlyPricePkr,
      };
    }

    // Day 16+ Post-Trial without Active Monthly Subscription:
    // ONLY Unit 1 of each of the 5 modules stays open (unless unlocked by voucher)
    const independentAccessTier: IndependentAccessTier =
      'post_trial_unit1_only';
    const unlockedPillars = [...voucherPillars];
    const lockedPillars = ALL_CURRICULUM_PILLARS.filter(
      (p) => !voucherPillarSet.has(p)
    );

    return {
      schoolCode: DIRECT_POOL_SCHOOL_CODE,
      isDirectPool: true,
      planTier: 'direct_b2c_pool',
      licenseStatus: 'active',
      isGracePeriod: false,
      isPilotDefault: false,
      unlockedPillars,
      lockedPillars,
      institutionalPillars: [],
      voucherPillars,
      activeGrants: nonExpiredGrants,
      licenseExpiresAt: sub?.trialEndsAt ?? null,
      seatsRemaining: null,
      evaluatedAt: new Date(now).toISOString(),
      viewerRole,
      tenantKind: 'independent_pool',
      independentAccessTier,
      isPostTrialUnitOneLocked: true,
      trialDaysRemaining: 0,
      trialEndsAt: sub?.trialEndsAt ?? null,
      subscriptionEndsAt: sub?.currentPeriodEnd ?? null,
      monthlyPricePkr,
    };
  }

  // ==========================================================================
  // Legacy COM-1 Resolution (100% Backward Compatible for Direct Unit Tests)
  // ==========================================================================
  const isDirectPool = isDirectPoolCode;
  let planTier: CommercialPlanTier;
  let licenseStatus: LicenseStatus;
  let isPilotDefault = false;
  let institutionalPillars: CurriculumPillarId[];
  let licenseExpiresAt: string | null = null;
  let seatsRemaining: number | null = null;

  const license = input.license ?? null;
  if (!license) {
    if (isDirectPool) {
      planTier = 'direct_b2c_pool';
      licenseStatus = 'active';
      institutionalPillars = ['core_fluency'];
    } else {
      planTier = 'pilot_all_access';
      licenseStatus = 'active';
      isPilotDefault = true;
      institutionalPillars = [...ALL_CURRICULUM_PILLARS];
    }
  } else {
    planTier = license.planTier;
    licenseExpiresAt = license.expiresAt;
    seatsRemaining = Math.max(0, license.seatLimit - license.seatsUsed);

    const parsedExpiresMs = license.expiresAt
      ? Date.parse(license.expiresAt)
      : null;
    const isPastExpiry =
      parsedExpiresMs !== null &&
      Number.isFinite(parsedExpiresMs) &&
      parsedExpiresMs <= now;

    if (license.status === 'suspended') {
      licenseStatus = 'suspended';
      institutionalPillars = [];
    } else if (license.status === 'expired') {
      licenseStatus = 'expired';
      institutionalPillars = [];
    } else if (license.status === 'grace_period') {
      licenseStatus = 'grace_period';
      const instSet = new Set<CurriculumPillarId>(
        sanitizeCurriculumPillars(license.allowedPillars)
      );
      instSet.add('core_fluency');
      institutionalPillars = ALL_CURRICULUM_PILLARS.filter((p) =>
        instSet.has(p)
      );
    } else if (isPastExpiry) {
      licenseStatus = 'expired';
      institutionalPillars = isDirectPool ? ['core_fluency'] : [];
    } else {
      licenseStatus = 'active';
      const instSet = new Set<CurriculumPillarId>(
        sanitizeCurriculumPillars(license.allowedPillars)
      );
      instSet.add('core_fluency');
      institutionalPillars = ALL_CURRICULUM_PILLARS.filter((p) =>
        instSet.has(p)
      );
    }
  }

  const unlockedSet = new Set<CurriculumPillarId>([
    ...institutionalPillars,
    ...voucherPillars,
  ]);
  const unlockedPillars = ALL_CURRICULUM_PILLARS.filter((p) =>
    unlockedSet.has(p)
  );
  const lockedPillars = ALL_CURRICULUM_PILLARS.filter(
    (p) => !unlockedSet.has(p)
  );

  return {
    schoolCode,
    isDirectPool,
    planTier,
    licenseStatus,
    isGracePeriod: licenseStatus === 'grace_period',
    isPilotDefault,
    unlockedPillars,
    lockedPillars,
    institutionalPillars,
    voucherPillars,
    activeGrants: nonExpiredGrants,
    licenseExpiresAt,
    seatsRemaining,
    evaluatedAt: new Date(now).toISOString(),
  };
}

/**
 * Evaluates whether a student can access a specific route or asset across all
 * 5 modules:
 * - Unlocked pillar -> `full_entitled`
 * - Post-trial independent learner (`post_trial_unit1_only`) ->
 *     * `hub`, `diagnostic_triage`, ALL of Unit 1 (`isUnitOneContentForPillar`),
 *       and Dossier #1 (`dossierIndex === 1`) remain open (`free_preview_sample`).
 *     * Units 2+, Lessons in Units 2+, Dossiers 2+, and ALL `simulation_arena`
 *       routes require PKR 5,000/month subscription (`requires_voucher_or_school_upgrade`).
 * - Legacy locked pillar -> Taste-Before-Paywall sample rule (`hub`,
 *   `diagnostic_triage`, Lesson 1, Dossier #1).
 */
export function evaluateVerticalContentAccess(
  passport: EffectiveEntitlementPassport,
  target: VerticalContentAccessTarget
): VerticalRouteAccessDecision {
  const recommendedBundleId = getRecommendedBundleForPillar(target.pillar);
  const bundleMeta = COMMERCIAL_VOUCHER_BUNDLES[recommendedBundleId];

  if (passport.unlockedPillars.includes(target.pillar)) {
    return {
      allowed: true,
      pillar: target.pillar,
      accessMode: 'full_entitled',
      reason:
        'Unlocked via your active access plan, trial, subscription, or redeemed voucher.',
    };
  }

  if (passport.independentAccessTier === 'post_trial_unit1_only') {
    const monthlyPrice =
      passport.monthlyPricePkr ?? INDEPENDENT_MONTHLY_PRICE_PKR;
    const formattedPrice = monthlyPrice.toLocaleString('en-US');
    const upgradeHeadline = `Unlock All 5 Modules with a Monthly Subscription (PKR ${formattedPrice} / month)`;
    const upgradeSubcopy = `Your 15-day full-access trial has ended. Unit 1 of each module stays open for free — activate your PKR ${formattedPrice}/month subscription to unlock all 24 Fluency Units, Exam Studios, Dossiers, and Timed Mock Simulators.`;

    if (target.kind === 'hub' || target.kind === 'diagnostic_triage') {
      return {
        allowed: true,
        pillar: target.pillar,
        accessMode: 'free_preview_sample',
        reason:
          'Module hubs and diagnostic triage remain open for free after your 15-day trial.',
        recommendedBundleId: 'all_access_pass',
        upgradeHeadline,
        upgradeSubcopy,
      };
    }

    if (
      (target.kind === 'unit' || target.kind === 'lesson') &&
      isUnitOneContentForPillar(target.pillar, {
        unitId: target.unitId,
        lessonId: target.lessonId,
      })
    ) {
      return {
        allowed: true,
        pillar: target.pillar,
        accessMode: 'free_preview_sample',
        reason:
          'Unit 1 of every module remains open after your 15-day trial.',
        recommendedBundleId: 'all_access_pass',
        upgradeHeadline,
        upgradeSubcopy,
      };
    }

    if (target.kind === 'dossier' && target.dossierIndex === 1) {
      return {
        allowed: true,
        pillar: target.pillar,
        accessMode: 'free_preview_sample',
        reason:
          'Dossier #1 remains open as part of Unit 1 after your 15-day trial.',
        recommendedBundleId: 'all_access_pass',
        upgradeHeadline,
        upgradeSubcopy,
      };
    }

    return {
      allowed: false,
      pillar: target.pillar,
      accessMode: 'requires_voucher_or_school_upgrade',
      reason: `Your 15-day full-access trial has ended. Activate a PKR ${formattedPrice}/month subscription to unlock Units 2+, Dossiers 2+, and timed mock simulations.`,
      recommendedBundleId: 'all_access_pass',
      upgradeHeadline,
      upgradeSubcopy,
    };
  }

  if (target.kind === 'hub') {
    return {
      allowed: true,
      pillar: target.pillar,
      accessMode: 'free_preview_sample',
      reason:
        'Studio hub overview and curriculum roadmap are always open to explore.',
      recommendedBundleId,
      upgradeHeadline: bundleMeta.upgradeHeadline,
      upgradeSubcopy: bundleMeta.upgradeSubcopy,
    };
  }

  if (target.kind === 'diagnostic_triage') {
    return {
      allowed: true,
      pillar: target.pillar,
      accessMode: 'free_preview_sample',
      reason:
        'Baseline diagnostic triage is open as a free preview before unlocking the full studio.',
      recommendedBundleId,
      upgradeHeadline: bundleMeta.upgradeHeadline,
      upgradeSubcopy: bundleMeta.upgradeSubcopy,
    };
  }

  if (
    target.kind === 'lesson' &&
    isFreePreviewSampleLesson(target.pillar, target.lessonId)
  ) {
    return {
      allowed: true,
      pillar: target.pillar,
      accessMode: 'free_preview_sample',
      reason:
        'Unit 1 Lesson 1 is open as a free Taste-Before-Paywall interactive preview.',
      recommendedBundleId,
      upgradeHeadline: bundleMeta.upgradeHeadline,
      upgradeSubcopy: bundleMeta.upgradeSubcopy,
    };
  }

  if (target.kind === 'dossier' && target.dossierIndex === 1) {
    return {
      allowed: true,
      pillar: target.pillar,
      accessMode: 'free_preview_sample',
      reason: 'Dossier #1 is open as a free reference sample.',
      recommendedBundleId,
      upgradeHeadline: bundleMeta.upgradeHeadline,
      upgradeSubcopy: bundleMeta.upgradeSubcopy,
    };
  }

  return {
    allowed: false,
    pillar: target.pillar,
    accessMode: 'requires_voucher_or_school_upgrade',
    reason:
      'This full studio lesson, dossier, or timed mock simulation requires an active access voucher or institutional pillar license.',
    recommendedBundleId,
    upgradeHeadline: bundleMeta.upgradeHeadline,
    upgradeSubcopy: bundleMeta.upgradeSubcopy,
  };
}
