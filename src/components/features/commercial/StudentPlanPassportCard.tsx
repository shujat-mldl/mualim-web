'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import '@/app/(public)/commercial.css';
import {
  VoucherRedeemModal,
  type SuccessfulVoucherRedemption,
} from '@/components/features/commercial/VoucherRedeemModal';
import {
  ALL_CURRICULUM_PILLARS,
  COMMERCIAL_VOUCHER_BUNDLES,
  CURRICULUM_PILLAR_LABELS,
  type CommercialPlanTier,
  type CurriculumPillarId,
  type EffectiveEntitlementPassport,
  type StudentEntitlementGrant,
} from '@/types/commercial';

const PLAN_BADGE_LABELS: Readonly<Record<CommercialPlanTier, string>> = {
  pilot_all_access: 'Campus Pilot All-Access',
  direct_b2c_pool: 'Independent Direct Learner',
  school_olevel_core: 'School O-Level & Core License',
  medical_college_oet: 'Medical College OET License',
  university_career_ielts: 'University Career & IELTS License',
  enterprise_all_pillars: 'All-Pillars Enterprise',
};

function formatExpiryDate(iso: string): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return iso;
  return new Date(parsed).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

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

interface StudentPlanPassportCardProps {
  initialPassport: EffectiveEntitlementPassport;
}

export function StudentPlanPassportCard({
  initialPassport,
}: StudentPlanPassportCardProps) {
  const [optimisticRedemptions, setOptimisticRedemptions] = useState<
    SuccessfulVoucherRedemption[]
  >([]);
  const [modalOpen, setModalOpen] = useState(false);

  const passport = useMemo(() => {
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

  const planBadgeLabel = PLAN_BADGE_LABELS[passport.planTier];
  const unlockedCount = passport.unlockedPillars.length;

  return (
    <section
      className="mualim-card plan-passport-card"
      aria-label="Your Access Plan and Unlocked Studios"
    >
      <div className="plan-passport-head">
        <div>
          <h2>Your Access Plan &amp; Unlocked Studios</h2>
          <p className="plan-passport-subtitle">
            {unlockedCount} of {ALL_CURRICULUM_PILLARS.length} mastery studios
            fully unlocked on tenant{' '}
            <span className="mono">{passport.schoolCode}</span>. Locked studios
            still keep Diagnostic Triage, Unit 1 Lesson 1, and Dossier 1 open
            free.
          </p>
        </div>

        <div className="plan-passport-badges">
          <span className="plan-passport-tier-badge">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>{planBadgeLabel}</span>
          </span>
          {passport.isGracePeriod ? (
            <span className="plan-passport-grace-badge">
              <Sparkles size={13} aria-hidden="true" />
              <span>Grace Period</span>
            </span>
          ) : null}
        </div>
      </div>

      <div className="plan-passport-pillars-grid">
        {ALL_CURRICULUM_PILLARS.map((pillar) => {
          const unlocked = passport.unlockedPillars.includes(pillar);
          return (
            <div
              key={pillar}
              className={`plan-passport-pillar-tile${unlocked ? ' is-unlocked' : ''}`}
            >
              <div className="plan-passport-pillar-name">
                {CURRICULUM_PILLAR_LABELS[pillar]}
              </div>
              <span className="plan-passport-pillar-status">
                {unlocked ? (
                  <>
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>Unlocked</span>
                  </>
                ) : (
                  <>
                    <Lock size={13} aria-hidden="true" />
                    <span>Free Sample + Voucher Unlock</span>
                  </>
                )}
              </span>
            </div>
          );
        })}
      </div>

      {passport.activeGrants.length > 0 ? (
        <div className="plan-passport-grants-box">
          <div className="plan-passport-grants-label">
            Active Redeemed Vouchers &amp; Grants
          </div>
          <div className="plan-passport-grants-list">
            {passport.activeGrants.map((grant) => {
              const bundleMeta = COMMERCIAL_VOUCHER_BUNDLES[grant.bundleId];
              return (
                <span key={grant.id} className="plan-passport-grant-pill">
                  <KeyRound size={12} aria-hidden="true" />
                  <span>
                    {bundleMeta.displayName} · Valid through{' '}
                    {formatExpiryDate(grant.expiresAt)}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="plan-passport-actions">
        <button
          type="button"
          className="plan-passport-cta-btn"
          onClick={() => setModalOpen(true)}
        >
          <KeyRound size={15} aria-hidden="true" />
          <span>Activate Access Voucher</span>
        </button>

        <Link
          href="/pricing"
          target="_blank"
          rel="noopener noreferrer"
          className="plan-passport-secondary-link"
        >
          <span>Compare Exam Passes</span>
          <ExternalLink size={14} aria-hidden="true" />
        </Link>
      </div>

      <VoucherRedeemModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onRedeemed={(result) => {
          setOptimisticRedemptions((prev) => [...prev, result]);
        }}
      />
    </section>
  );
}
