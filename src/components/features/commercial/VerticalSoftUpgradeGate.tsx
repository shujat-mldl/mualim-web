'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  KeyRound,
  Lock,
  Sparkles,
} from 'lucide-react';
import '@/app/(public)/commercial.css';
import {
  VoucherRedeemModal,
  type SuccessfulVoucherRedemption,
} from '@/components/features/commercial/VoucherRedeemModal';
import {
  evaluateVerticalContentAccess,
  getRecommendedBundleForPillar,
} from '@/lib/commercial/entitlement-kernel';
import {
  ALL_CURRICULUM_PILLARS,
  COMMERCIAL_VOUCHER_BUNDLES,
  CURRICULUM_PILLAR_LABELS,
  INDEPENDENT_MONTHLY_PRICE_PKR,
  type CurriculumPillarId,
  type EffectiveEntitlementPassport,
  type StudentEntitlementGrant,
  type VerticalContentAccessTarget,
} from '@/types/commercial';

function mergeRedeemedGrantIntoPassport(
  current: EffectiveEntitlementPassport,
  redemption: SuccessfulVoucherRedemption
): EffectiveEntitlementPassport {
  const nextGrant: StudentEntitlementGrant = {
    id: redemption.voucherId ?? `grant-${Date.now()}`,
    userId: '',
    voucherId: redemption.voucherId ?? null,
    sourceType: 'voucher',
    bundleId: redemption.bundleId,
    grantedPillars: [...redemption.grantedPillars],
    activatedAt: redemption.activatedAt,
    expiresAt: redemption.expiresAt,
  };

  const voucherSet = new Set<CurriculumPillarId>([
    ...current.voucherPillars,
    ...redemption.grantedPillars,
  ]);
  const unlockedSet = new Set<CurriculumPillarId>([
    ...current.unlockedPillars,
    ...redemption.grantedPillars,
  ]);

  return {
    ...current,
    unlockedPillars: ALL_CURRICULUM_PILLARS.filter((p) => unlockedSet.has(p)),
    lockedPillars: ALL_CURRICULUM_PILLARS.filter((p) => !unlockedSet.has(p)),
    voucherPillars: ALL_CURRICULUM_PILLARS.filter((p) => voucherSet.has(p)),
    activeGrants: [...current.activeGrants, nextGrant],
    evaluatedAt: new Date().toISOString(),
  };
}

export interface VerticalSoftUpgradeGateProps {
  initialPassport: EffectiveEntitlementPassport;
  target: VerticalContentAccessTarget;
  contentTitle: string;
  hubHref: string;
  sampleLessonHref: string;
  children: ReactNode;
}

export function VerticalSoftUpgradeGate({
  initialPassport,
  target,
  contentTitle,
  hubHref,
  sampleLessonHref,
  children,
}: VerticalSoftUpgradeGateProps) {
  const [optimisticRedemptions, setOptimisticRedemptions] = useState<
    SuccessfulVoucherRedemption[]
  >([]);
  const [currency, setCurrency] = useState<'PKR' | 'USD'>('PKR');
  const [modalOpen, setModalOpen] = useState(false);

  const effectivePassport = useMemo(() => {
    let resolved = initialPassport;
    for (const item of optimisticRedemptions) {
      const alreadyApplied =
        Boolean(item.voucherId) &&
        resolved.activeGrants.some((g) => g.voucherId === item.voucherId);
      if (!alreadyApplied) {
        resolved = mergeRedeemedGrantIntoPassport(resolved, item);
      }
    }
    return resolved;
  }, [initialPassport, optimisticRedemptions]);

  const decision = useMemo(
    () => evaluateVerticalContentAccess(effectivePassport, target),
    [effectivePassport, target]
  );

  // Zero visual or DOM shift for entitled/pilot campuses (LHR-094 & E2E suites)
  if (decision.allowed && decision.accessMode === 'full_entitled') {
    return <>{children}</>;
  }

  const isPostTrialIndependent =
    effectivePassport.independentAccessTier === 'post_trial_unit1_only';
  const monthlyPricePkr =
    effectivePassport.monthlyPricePkr ?? INDEPENDENT_MONTHLY_PRICE_PKR;
  const recommendedBundleId =
    decision.recommendedBundleId ??
    getRecommendedBundleForPillar(target.pillar);
  const recommendedBundle = COMMERCIAL_VOUCHER_BUNDLES[recommendedBundleId];
  const allAccessBundle = COMMERCIAL_VOUCHER_BUNDLES.all_access_pass;
  const pillarLabel = CURRICULUM_PILLAR_LABELS[target.pillar];

  if (decision.allowed && decision.accessMode === 'free_preview_sample') {
    return (
      <>
        <div
          className="soft-preview-ribbon"
          role="region"
          aria-label="Free Sample Preview Banner"
        >
          <div className="soft-preview-ribbon-copy">
            <Sparkles size={15} aria-hidden="true" />
            <span>
              {isPostTrialIndependent
                ? 'Free Unit-1 Access · Full interactive access to this starter unit (PKR 5,000/mo unlocks all units)'
                : 'Free Sample Preview · Full interactive access to this starter unit'}
            </span>
          </div>

          <div className="soft-preview-ribbon-actions">
            <button
              type="button"
              className="soft-preview-ribbon-btn"
              onClick={() => setModalOpen(true)}
            >
              <KeyRound size={14} aria-hidden="true" />
              <span>Activate Exam Pass</span>
            </button>
            <Link
              href="/pricing"
              target="_blank"
              rel="noopener noreferrer"
              className="soft-preview-ribbon-link"
            >
              <span>Compare Plans</span>
              <ExternalLink size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {children}

        <VoucherRedeemModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onRedeemed={(result) => {
            setOptimisticRedemptions((prev) => [...prev, result]);
          }}
        />
      </>
    );
  }

  const upgradeHeadline =
    decision.upgradeHeadline ?? recommendedBundle.upgradeHeadline;
  const upgradeSubcopy =
    decision.upgradeSubcopy ?? recommendedBundle.upgradeSubcopy;

  return (
    <>
      <section
        className="soft-upgrade-drawer-card"
        aria-label={upgradeHeadline}
      >
        <div className="soft-upgrade-top">
          <div>
            <div className="soft-upgrade-eyebrow">
              <Lock size={13} aria-hidden="true" />
              <span>
                {isPostTrialIndependent
                  ? `${pillarLabel} · 15-Day Trial Ended`
                  : `${pillarLabel} Studio · Exam Pass Required`}
              </span>
            </div>
            <h2 className="soft-upgrade-title">{upgradeHeadline}</h2>
            <div className="soft-upgrade-target-chip">
              <BookOpen size={14} aria-hidden="true" />
              <span>Locked module: {contentTitle}</span>
            </div>
            <p className="soft-upgrade-subcopy">{upgradeSubcopy}</p>
          </div>

          <div
            className="soft-upgrade-currency-toggle"
            role="group"
            aria-label="Select display currency"
          >
            <button
              type="button"
              className={`soft-upgrade-currency-btn${currency === 'PKR' ? ' is-active' : ''}`}
              onClick={() => setCurrency('PKR')}
              aria-pressed={currency === 'PKR'}
            >
              PKR
            </button>
            <button
              type="button"
              className={`soft-upgrade-currency-btn${currency === 'USD' ? ' is-active' : ''}`}
              onClick={() => setCurrency('USD')}
              aria-pressed={currency === 'USD'}
            >
              USD
            </button>
          </div>
        </div>

        <div className="soft-upgrade-passes-grid">
          {isPostTrialIndependent ? (
            <div className="soft-upgrade-pass-card is-featured">
              <div className="soft-upgrade-pass-kicker">
                Recommended · Independent Monthly Plan
              </div>
              <div className="soft-upgrade-pass-name">
                Full All-Modules Monthly Subscription
              </div>
              <div className="soft-upgrade-pass-price mono">
                {currency === 'PKR'
                  ? `PKR ${monthlyPricePkr.toLocaleString('en-US')} / month`
                  : '$18 USD / month'}
              </div>
              <div className="soft-upgrade-pass-duration">
                30-day rolling full access across all 5 modules
              </div>
              <p className="soft-upgrade-pass-desc">
                Unlocks all 24 Core Spoken Fluency units plus full IELTS, OET
                Healthcare, Career &amp; Interviews, and O-Level &amp; Board
                lessons, dossiers, and timed mock simulators.
              </p>
            </div>
          ) : (
            <div className="soft-upgrade-pass-card">
              <div className="soft-upgrade-pass-kicker">
                Recommended Single Studio
              </div>
              <div className="soft-upgrade-pass-name">
                {recommendedBundle.displayName}
              </div>
              <div className="soft-upgrade-pass-price mono">
                {currency === 'PKR'
                  ? `PKR ${recommendedBundle.pricePkr.toLocaleString()}`
                  : `$${recommendedBundle.priceUsd}`}
              </div>
              <div className="soft-upgrade-pass-duration">
                {recommendedBundle.defaultDurationDays}-day full studio pass
              </div>
              <p className="soft-upgrade-pass-desc">
                {recommendedBundle.tagline}
              </p>
            </div>
          )}

          <div
            className={`soft-upgrade-pass-card${
              isPostTrialIndependent ? '' : ' is-featured'
            }`}
          >
            <div className="soft-upgrade-pass-kicker">
              {isPostTrialIndependent
                ? 'Voucher Pass · Full Year'
                : 'Best Value · Full Year'}
            </div>
            <div className="soft-upgrade-pass-name">
              {allAccessBundle.displayName}
            </div>
            <div className="soft-upgrade-pass-price mono">
              {currency === 'PKR'
                ? `PKR ${allAccessBundle.pricePkr.toLocaleString()}`
                : `$${allAccessBundle.priceUsd}`}
            </div>
            <div className="soft-upgrade-pass-duration">
              {allAccessBundle.defaultDurationDays}-day access across all 5
              pillars
            </div>
            <p className="soft-upgrade-pass-desc">{allAccessBundle.tagline}</p>
          </div>
        </div>

        <div className="soft-upgrade-cta-row">
          <button
            type="button"
            className="coord-primary-btn"
            onClick={() => setModalOpen(true)}
          >
            <KeyRound size={15} aria-hidden="true" />
            <span>Activate Access Voucher</span>
          </button>

          <Link
            href="/pricing"
            target="_blank"
            rel="noopener noreferrer"
            className="coord-secondary-btn"
          >
            <span>
              {isPostTrialIndependent
                ? `Subscribe Monthly (PKR ${monthlyPricePkr.toLocaleString('en-US')}/mo)`
                : 'Compare Exam Passes & Campus Plans'}
            </span>
            <ExternalLink size={14} aria-hidden="true" />
          </Link>
        </div>

        <div className="soft-upgrade-nav-links">
          <Link href={hubHref} className="soft-upgrade-nav-link">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to {pillarLabel} Studio</span>
          </Link>
          <Link href={sampleLessonHref} className="soft-upgrade-nav-link">
            <Sparkles size={14} aria-hidden="true" />
            <span>
              {isPostTrialIndependent
                ? 'Open Free Unit 1'
                : 'Try Free Starter Lesson'}
            </span>
          </Link>
          <Link
            href="/pricing"
            target="_blank"
            rel="noopener noreferrer"
            className="soft-upgrade-nav-link"
          >
            <span>View Full Pricing</span>
            <ExternalLink size={13} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <VoucherRedeemModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onRedeemed={(result) => {
          setOptimisticRedemptions((prev) => [...prev, result]);
        }}
      />
    </>
  );
}
