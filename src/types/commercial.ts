export type CurriculumPillarId =
  | 'core_fluency'
  | 'olevel'
  | 'ielts'
  | 'oet'
  | 'career';

export const ALL_CURRICULUM_PILLARS: readonly CurriculumPillarId[] = [
  'core_fluency',
  'olevel',
  'ielts',
  'oet',
  'career',
] as const;

export const CURRICULUM_PILLAR_LABELS: Readonly<
  Record<CurriculumPillarId, string>
> = {
  core_fluency: 'Core Fluency',
  olevel: 'O-Level & Board',
  ielts: 'IELTS',
  oet: 'OET Healthcare',
  career: 'Career & Interviews',
};

export type CommercialPlanTier =
  | 'pilot_all_access'
  | 'school_olevel_core'
  | 'medical_college_oet'
  | 'university_career_ielts'
  | 'enterprise_all_pillars'
  | 'direct_b2c_pool';

export type LicenseStatus =
  | 'active'
  | 'grace_period'
  | 'expired'
  | 'suspended';

export type VoucherBundleId =
  | 'olevel_board_pass'
  | 'ielts_band8_pass'
  | 'oet_clinical_pass'
  | 'career_exec_pass'
  | 'all_access_pass';

export type VoucherStatus = 'active' | 'exhausted' | 'revoked';

export type EntitlementSourceType =
  | 'voucher'
  | 'scholarship'
  | 'institutional_addon';

export type SystemUserRole =
  | 'student'
  | 'teacher'
  | 'coordinator'
  | 'mualim_staff'
  | 'super_admin';

export type TenantKind = 'school' | 'independent_pool' | 'mualim_hq';

export type IndependentSubscriptionStatus =
  | 'trialing'
  | 'active'
  | 'expired'
  | 'cancelled';

export type IndependentAccessTier =
  | 'staff_unrestricted'
  | 'school_unrestricted'
  | 'trial_active'
  | 'monthly_subscribed'
  | 'post_trial_unit1_only';

export const DIRECT_POOL_SCHOOL_CODE = 'IND-DIRECT' as const;
export const DIRECT_POOL_SCHOOL_ID =
  '00000000-0000-4000-8000-000000000001' as const;
export const DIRECT_POOL_SCHOOL_NAME =
  'SpeakUp Direct Independent Learners' as const;

export const MUALIM_HQ_SCHOOL_CODE = 'MUALIM-HQ' as const;
export const MUALIM_HQ_SCHOOL_ID =
  '00000000-0000-4000-8000-000000000002' as const;
export const MUALIM_HQ_SCHOOL_NAME = 'Mualim Staff & Administration' as const;

export const INDEPENDENT_TRIAL_DAYS = 15 as const;
export const INDEPENDENT_MONTHLY_PRICE_PKR = 5000 as const;

export const UNBOUND_RESET_DEVICE_SHA256 =
  '0000000000000000000000000000000000000000000000000000000000000000' as const;

export const LAB_STATION_COOKIE_NAME = 'mualim_lab_station' as const;
export const PERSONAL_DEVICE_COOKIE_NAME = 'mualim_personal_device' as const;

export type DeviceEnforcementMode =
  | 'exempt_staff'
  | 'exempt_independent'
  | 'exempt_dev_preview'
  | 'authorized_school_lab_pc'
  | 'personal_device_newly_bound'
  | 'personal_device_rebound_after_admin_reset'
  | 'personal_device_verified'
  | 'personal_device_needs_cookie_claim';

export type DeviceAccessDecision =
  | {
      allowed: true;
      mode: DeviceEnforcementMode;
      deviceLabel?: string;
      stationLabel?: string;
      setPersonalDeviceCookieValue?: string;
    }
  | {
      allowed: false;
      code: 'PERSONAL_DEVICE_LIMIT_REACHED';
      boundDeviceLabel: string;
      boundAt: string;
      error: string;
    };

export type IndependentLearnerEffectiveTier =
  | 'trial_active'
  | 'post_trial_unit1_only'
  | 'monthly_subscribed';

export interface AdminSchoolSummaryRow {
  id: string;
  code: string;
  name: string;
  city: string;
  sharedLabTimeoutSec: number;
  isActive: boolean;
  labSetupPinHint: string | null;
  studentCount: number;
  teacherCount: number;
  activeLabWorkstationCount: number;
  boundPersonalDeviceCount: number;
  createdAt: string;
}

export interface AdminSchoolTeacherRow {
  userId: string;
  fullName: string;
  email: string;
  role: 'teacher' | 'coordinator';
  schoolId: string;
  schoolCode: string;
  schoolName: string;
  authConfirmed?: boolean;
  createdAt: string;
}

export interface AdminMualimStaffRow {
  userId: string;
  fullName: string;
  email: string;
  role: 'mualim_staff' | 'super_admin';
  authConfirmed?: boolean;
  createdAt: string;
}

export interface AdminIndependentLearnerRow {
  userId: string;
  fullName: string;
  email: string;
  trialStartedAt: string;
  trialEndsAt: string;
  trialDaysRemaining: number;
  effectiveTier: IndependentLearnerEffectiveTier;
  subscriptionStatus: IndependentSubscriptionStatus;
  monthlyPricePkr: number;
  currentPeriodEnd: string | null;
  billingNotes: string;
  createdAt: string;
}

export interface AdminStudentPersonalDeviceRow {
  userId: string;
  studentName: string;
  studentEmail: string;
  cohortLabel: string;
  schoolId: string;
  schoolCode: string;
  schoolName: string;
  isCurrentlyBound: boolean;
  deviceLabel: string;
  boundAt: string;
  lastSeenAt: string;
  resetCount: number;
  lastResetAt: string | null;
}

export interface AdminLabWorkstationRow {
  id: string;
  schoolId: string;
  schoolCode: string;
  schoolName: string;
  stationLabel: string;
  isRevoked: boolean;
  revokedAt: string | null;
  lastSeenAt: string;
  createdAt: string;
}

export interface AdminPortalDashboardData {
  kpis: {
    activeSchoolCount: number;
    totalSchoolStudents: number;
    totalTeachers: number;
    mualimStaffCount: number;
    independentTotalCount: number;
    independentTrialActiveCount: number;
    independentSubscribedCount: number;
    boundPersonalDevicesCount: number;
    activeLabWorkstationsCount: number;
  };
  schools: AdminSchoolSummaryRow[];
  teachers: AdminSchoolTeacherRow[];
  mualimStaff: AdminMualimStaffRow[];
  independentLearners: AdminIndependentLearnerRow[];
  personalDevices: AdminStudentPersonalDeviceRow[];
  labWorkstations: AdminLabWorkstationRow[];
  isDevPreview: boolean;
}

export interface IndependentSubscriptionSnapshot {
  userId: string;
  trialStartedAt: string;
  trialEndsAt: string;
  subscriptionStatus: IndependentSubscriptionStatus;
  monthlyPricePkr: number;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  activatedBy: string | null;
  billingNotes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SchoolLicenseSnapshot {
  id: string;
  schoolId: string;
  schoolCode: string;
  planTier: CommercialPlanTier;
  status: LicenseStatus;
  allowedPillars: readonly CurriculumPillarId[];
  seatLimit: number;
  seatsUsed: number;
  startsAt: string;
  expiresAt: string | null;
  billingNotes?: string;
  updatedAt?: string;
}

export interface StudentEntitlementGrant {
  id: string;
  userId: string;
  voucherId: string | null;
  sourceType: EntitlementSourceType;
  bundleId: VoucherBundleId;
  grantedPillars: readonly CurriculumPillarId[];
  activatedAt: string;
  expiresAt: string;
}

export interface EffectiveEntitlementPassport {
  schoolCode: string;
  isDirectPool: boolean;
  planTier: CommercialPlanTier;
  licenseStatus: LicenseStatus;
  isGracePeriod: boolean;
  isPilotDefault: boolean;
  unlockedPillars: readonly CurriculumPillarId[];
  lockedPillars: readonly CurriculumPillarId[];
  institutionalPillars: readonly CurriculumPillarId[];
  voucherPillars: readonly CurriculumPillarId[];
  activeGrants: readonly StudentEntitlementGrant[];
  licenseExpiresAt: string | null;
  seatsRemaining: number | null;
  evaluatedAt: string;
  viewerRole?: SystemUserRole;
  tenantKind?: TenantKind;
  independentAccessTier?: IndependentAccessTier;
  isPostTrialUnitOneLocked?: boolean;
  trialDaysRemaining?: number | null;
  trialEndsAt?: string | null;
  subscriptionEndsAt?: string | null;
  monthlyPricePkr?: number;
}

export type VerticalContentTargetKind =
  | 'hub'
  | 'diagnostic_triage'
  | 'unit'
  | 'lesson'
  | 'dossier'
  | 'simulation_arena';

export interface VerticalContentAccessTarget {
  pillar: CurriculumPillarId;
  kind: VerticalContentTargetKind;
  unitId?: string | null;
  lessonId?: string | null;
  dossierIndex?: number | null;
  slotId?: string | null;
}

export type VerticalAccessMode =
  | 'full_entitled'
  | 'free_preview_sample'
  | 'requires_voucher_or_school_upgrade';

export interface VerticalRouteAccessDecision {
  allowed: boolean;
  pillar: CurriculumPillarId;
  accessMode: VerticalAccessMode;
  reason: string;
  recommendedBundleId?: VoucherBundleId;
  upgradeHeadline?: string;
  upgradeSubcopy?: string;
}

export interface CommercialVoucherBundleMetadata {
  bundleId: VoucherBundleId;
  displayName: string;
  shortLabel: string;
  tagline: string;
  grantedPillars: readonly CurriculumPillarId[];
  defaultDurationDays: number;
  pricePkr: number;
  priceUsd: number;
  upgradeHeadline: string;
  upgradeSubcopy: string;
}

export const COMMERCIAL_VOUCHER_BUNDLES: Readonly<
  Record<VoucherBundleId, CommercialVoucherBundleMetadata>
> = {
  olevel_board_pass: {
    bundleId: 'olevel_board_pass',
    displayName: 'O-Level & Board Mastery Pass',
    shortLabel: 'O-Level & Board',
    tagline:
      'Full access to Cambridge 1123, IGCSE 0500/0510 & Pakistani Board (FBISE/BISE) reading, composition, dossiers, and mock exam arena.',
    grantedPillars: ['olevel'],
    defaultDurationDays: 180,
    pricePkr: 4500,
    priceUsd: 19,
    upgradeHeadline: 'Unlock Full O-Level & Board Exam Studio',
    upgradeSubcopy:
      'Redeem an O-Level & Board Pass voucher or ask your school coordinator to enable full lessons, genre dossiers, and timed past-paper mocks.',
  },
  ielts_band8_pass: {
    bundleId: 'ielts_band8_pass',
    displayName: 'IELTS Band 8+ Mastery Pass',
    shortLabel: 'IELTS Band 8+',
    tagline:
      'Full Academic & General Training IELTS studio covering reading, writing, listening, speaking viva, dossiers, and full mock exams.',
    grantedPillars: ['ielts'],
    defaultDurationDays: 180,
    pricePkr: 6500,
    priceUsd: 29,
    upgradeHeadline: 'Unlock Full IELTS Band 8+ Studio',
    upgradeSubcopy:
      'Redeem an IELTS Band 8+ Pass voucher or upgrade your institutional plan for full lessons, dossiers, and timed full-length IELTS simulations.',
  },
  oet_clinical_pass: {
    bundleId: 'oet_clinical_pass',
    displayName: 'OET Healthcare Clinical Pass',
    shortLabel: 'OET Healthcare',
    tagline:
      'Complete OET preparation for Medicine, Nursing, Pharmacy, Dentistry & Physiotherapy across GMC, NMC, AHPRA & ECFMG pathways.',
    grantedPillars: ['oet'],
    defaultDurationDays: 180,
    pricePkr: 8500,
    priceUsd: 39,
    upgradeHeadline: 'Unlock Full OET Healthcare Clinical Studio',
    upgradeSubcopy:
      'Redeem an OET Clinical Pass voucher or link your medical college license to access all clinical roleplays, referral letters, dossiers, and OSCE mocks.',
  },
  career_exec_pass: {
    bundleId: 'career_exec_pass',
    displayName: 'Career & Executive Interview Pass',
    shortLabel: 'Career & Interviews',
    tagline:
      'Full behavioral story vault, panel probing drills, executive writing, dossiers, and timed hiring-loop simulations.',
    grantedPillars: ['career'],
    defaultDurationDays: 180,
    pricePkr: 5500,
    priceUsd: 24,
    upgradeHeadline: 'Unlock Full Career & Interviews Studio',
    upgradeSubcopy:
      'Redeem a Career Executive Pass voucher or university career-center seat to unlock every interview lesson, dossier, and timed panel simulation.',
  },
  all_access_pass: {
    bundleId: 'all_access_pass',
    displayName: 'SpeakUp All-Access Scholar Pass',
    shortLabel: 'All 5 Pillars',
    tagline:
      'Unlocks Core Fluency, O-Level & Board, IELTS, OET Healthcare, and Career & Interviews for a full year.',
    grantedPillars: ['core_fluency', 'olevel', 'ielts', 'oet', 'career'],
    defaultDurationDays: 365,
    pricePkr: 14500,
    priceUsd: 65,
    upgradeHeadline: 'Unlock All 5 SpeakUp Mastery Studios',
    upgradeSubcopy:
      'Redeem an All-Access Scholar Pass voucher to unlock Core Fluency plus every exam and career vertical on your account.',
  },
};

export interface InstitutionalLicensePackageMetadata {
  planTier: CommercialPlanTier;
  displayName: string;
  institutionSegment: string;
  description: string;
  defaultAllowedPillars: readonly CurriculumPillarId[];
  annualPricePerSeatPkr: number;
  annualPricePerSeatUsd: number;
  recommendedMinSeats: number;
  maxSeatLimit: number;
}

export const INSTITUTIONAL_LICENSE_PACKAGES: Readonly<
  Record<CommercialPlanTier, InstitutionalLicensePackageMetadata>
> = {
  pilot_all_access: {
    planTier: 'pilot_all_access',
    displayName: 'Pilot All-Access Grant',
    institutionSegment: 'Founding Pilot Institutions',
    description:
      'Zero-downtime founding pilot license with all 5 curriculum pillars enabled across school computer labs and cohorts.',
    defaultAllowedPillars: ['core_fluency', 'olevel', 'ielts', 'oet', 'career'],
    annualPricePerSeatPkr: 0,
    annualPricePerSeatUsd: 0,
    recommendedMinSeats: 50,
    maxSeatLimit: 5000,
  },
  school_olevel_core: {
    planTier: 'school_olevel_core',
    displayName: 'School Core + O-Level & Board License',
    institutionSegment: 'O-Level / IGCSE / Matric Schools & Academies',
    description:
      'Built for secondary schools and academies combining the 24-unit Core Fluency pathway with Cambridge 1123, IGCSE & FBISE/BISE Board mastery.',
    defaultAllowedPillars: ['core_fluency', 'olevel'],
    annualPricePerSeatPkr: 2400,
    annualPricePerSeatUsd: 12,
    recommendedMinSeats: 100,
    maxSeatLimit: 20000,
  },
  medical_college_oet: {
    planTier: 'medical_college_oet',
    displayName: 'Medical & Nursing College OET License',
    institutionSegment: 'Medical, Dental & Nursing Colleges',
    description:
      'Tailored for MBBS, BDS, BSN, PharmD & DPT cohorts preparing for OET Healthcare clinical communication and UK/Australia licensing.',
    defaultAllowedPillars: ['core_fluency', 'oet'],
    annualPricePerSeatPkr: 4800,
    annualPricePerSeatUsd: 24,
    recommendedMinSeats: 100,
    maxSeatLimit: 20000,
  },
  university_career_ielts: {
    planTier: 'university_career_ielts',
    displayName: 'University Career Center + IELTS License',
    institutionSegment: 'Universities & Placement Offices',
    description:
      'Equips final-year undergraduates and scholarship applicants with Core Fluency, IELTS Band 8+, and Career & Interview loops.',
    defaultAllowedPillars: ['core_fluency', 'ielts', 'career'],
    annualPricePerSeatPkr: 3600,
    annualPricePerSeatUsd: 18,
    recommendedMinSeats: 200,
    maxSeatLimit: 50000,
  },
  enterprise_all_pillars: {
    planTier: 'enterprise_all_pillars',
    displayName: 'Enterprise All-5-Pillars Campus License',
    institutionSegment: 'School Networks & Multi-Faculty Universities',
    description:
      'Complete institutional license covering Core Fluency, O-Level & Board, IELTS, OET Healthcare, and Career & Interviews with cohort analytics.',
    defaultAllowedPillars: ['core_fluency', 'olevel', 'ielts', 'oet', 'career'],
    annualPricePerSeatPkr: 5800,
    annualPricePerSeatUsd: 28,
    recommendedMinSeats: 250,
    maxSeatLimit: 50000,
  },
  direct_b2c_pool: {
    planTier: 'direct_b2c_pool',
    displayName: 'Direct Independent Learner Pool',
    institutionSegment: 'Individual Students & Parents (IND-DIRECT)',
    description:
      'Self-serve learner tenant with open Core Fluency and Taste-Before-Paywall vertical previews; exam verticals unlock via checksummed access vouchers.',
    defaultAllowedPillars: ['core_fluency'],
    annualPricePerSeatPkr: 0,
    annualPricePerSeatUsd: 0,
    recommendedMinSeats: 1,
    maxSeatLimit: 50000,
  },
};

export interface InstitutionalVoucherLedgerItem {
  id: string;
  codePrefix: string;
  bundleId: VoucherBundleId;
  grantedPillars: readonly CurriculumPillarId[];
  durationDays: number;
  maxRedemptions: number;
  redemptionsCount: number;
  expiresAt: string | null;
  status: VoucherStatus;
  createdAt: string;
}

export interface IssuedOneTimeVoucherRow {
  id: string;
  code: string;
  codePrefix: string;
  bundleId: VoucherBundleId;
  grantedPillars: readonly CurriculumPillarId[];
  durationDays: number;
  maxRedemptions: number;
  expiresAt: string | null;
  createdAt: string;
}

export type InstitutionalCommercialViewerRole = 'coordinator' | 'teacher';

export interface InstitutionalCommercialSummary {
  schoolId: string;
  schoolCode: string;
  schoolName: string;
  viewerRole: InstitutionalCommercialViewerRole;
  canManageVouchers: boolean;
  planTier: CommercialPlanTier;
  licenseStatus: LicenseStatus;
  isGracePeriod: boolean;
  isPilotDefault: boolean;
  allowedPillars: readonly CurriculumPillarId[];
  seatLimit: number;
  seatsUsed: number;
  seatsRemaining: number;
  seatUtilizationPct: number;
  licenseExpiresAt: string | null;
  vouchers: readonly InstitutionalVoucherLedgerItem[];
  activeVoucherCount: number;
  totalVoucherRedemptions: number;
  isPreviewFallback: boolean;
}

const ORDERED_VOUCHER_BUNDLE_IDS: readonly VoucherBundleId[] = [
  'olevel_board_pass',
  'ielts_band8_pass',
  'oet_clinical_pass',
  'career_exec_pass',
  'all_access_pass',
] as const;

const COMMERCIAL_CSV_FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;
const COMMERCIAL_CSV_ESCAPE_TRIGGER_RE = /[",\r\n]/;

export const ISSUED_VOUCHERS_CSV_HEADERS: readonly string[] = [
  'School Code',
  'School Name',
  'Voucher Code',
  'Prefix',
  'Exam Pass Bundle',
  'Unlocked Studios',
  'Duration Days',
  'Max Uses',
  'Expires At',
] as const;

/**
 * Returns every voucher bundle whose granted pillars are fully covered by
 * the institution's licensed pillar set.
 */
export function getAllowedVoucherBundlesForPillars(
  allowedPillars: readonly CurriculumPillarId[]
): CommercialVoucherBundleMetadata[] {
  const allowedSet = new Set<CurriculumPillarId>(allowedPillars);
  return ORDERED_VOUCHER_BUNDLE_IDS.map(
    (bundleId) => COMMERCIAL_VOUCHER_BUNDLES[bundleId]
  ).filter((bundle) =>
    bundle.grantedPillars.every((pillar) => allowedSet.has(pillar))
  );
}

/**
 * Neutralizes spreadsheet formula-injection prefixes (=, +, -, @, \t, \r)
 * and formats values as RFC-4180 CSV cells.
 */
export function sanitizeCommercialCsvCell(
  value: string | number | boolean | null | undefined
): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }

  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }

  let text = value;
  if (
    COMMERCIAL_CSV_FORMULA_PREFIX_RE.test(text) ||
    COMMERCIAL_CSV_FORMULA_PREFIX_RE.test(text.trimStart())
  ) {
    text = `'${text}`;
  }

  if (COMMERCIAL_CSV_ESCAPE_TRIGGER_RE.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

export interface BuildIssuedVouchersCsvParams {
  schoolCode: string;
  schoolName: string;
  rows: readonly IssuedOneTimeVoucherRow[];
}

/**
 * Generates an RFC-4180, formula-injection-safe CSV distribution sheet for a
 * newly issued one-time batch of checksummed SpeakUp access vouchers.
 */
export function buildIssuedVouchersCsv({
  schoolCode,
  schoolName,
  rows,
}: BuildIssuedVouchersCsvParams): string {
  const lines: string[] = [
    ISSUED_VOUCHERS_CSV_HEADERS.map((header) =>
      sanitizeCommercialCsvCell(header)
    ).join(','),
  ];

  for (const row of rows) {
    const bundleMeta = COMMERCIAL_VOUCHER_BUNDLES[row.bundleId];
    const unlockedStudios = row.grantedPillars
      .map((pillar) => CURRICULUM_PILLAR_LABELS[pillar] ?? pillar)
      .join(' · ');

    const cells = [
      schoolCode,
      schoolName,
      row.code,
      row.codePrefix,
      bundleMeta?.displayName ?? row.bundleId,
      unlockedStudios,
      row.durationDays,
      row.maxRedemptions,
      row.expiresAt ?? 'No Expiration',
    ];

    lines.push(cells.map((cell) => sanitizeCommercialCsvCell(cell)).join(','));
  }

  return lines.join('\r\n');
}
