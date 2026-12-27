import {
  ALL_CURRICULUM_PILLARS,
  COMMERCIAL_VOUCHER_BUNDLES,
  DIRECT_POOL_SCHOOL_CODE,
  type CommercialPlanTier,
  type CurriculumPillarId,
  type EffectiveEntitlementPassport,
  type LicenseStatus,
  type SchoolLicenseSnapshot,
  type StudentEntitlementGrant,
  type VerticalContentAccessTarget,
  type VerticalRouteAccessDecision,
  type VoucherBundleId,
} from '../../types/commercial.ts';

const VALID_PILLARS_SET = new Set<string>(ALL_CURRICULUM_PILLARS);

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

export interface ResolveEntitlementPassportInput {
  schoolCode?: string | null;
  license?: SchoolLicenseSnapshot | null;
  activeGrants?: readonly StudentEntitlementGrant[] | null;
  nowMs?: number;
}

/**
 * Pure deterministic 5-pillar entitlement resolver.
 *
 * Guarantees:
 * 1. Zero-Downtime Pilot Law: When `license` is null on any non-`IND-DIRECT`
 *    school, defaults cleanly to `pilot_all_access` with all 5 pillars unlocked.
 * 2. Core Fluency Baseline: `'core_fluency'` is always unlocked on active schools
 *    and on the `IND-DIRECT` direct independent learner tenant.
 * 3. Union Semantics: Combines institutional pillars (when license is `'active'`
 *    and unexpired, or `'grace_period'`) with all non-expired personal voucher /
 *    scholarship grants.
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
  const isDirectPool = schoolCode === DIRECT_POOL_SCHOOL_CODE;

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
 * Evaluates whether a student can access a specific vertical route or asset,
 * enforcing the Taste-Before-Paywall Freemium Rule on locked verticals:
 * - Unlocked pillar -> `full_entitled`
 * - Locked pillar ->
 *     * `hub`, `diagnostic_triage`, Unit-1 Lesson 1 (`ob1-l1`, `o1-l1`, `c1-l1`,
 *       `ielts-m1-l1` / `m1-l1`), and Dossier #1 (`dossierIndex === 1`) are ALWAYS
 *       accessible as `free_preview_sample`.
 *     * Lesson 2+, Dossier 2+, and `simulation_arena` return
 *       `requires_voucher_or_school_upgrade` with bundle upgrade metadata.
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
        'Unlocked via your active institutional license or redeemed SpeakUp access voucher.',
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
