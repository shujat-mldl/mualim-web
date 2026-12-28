'use client';

import Link from 'next/link';
import { CheckCircle2, Clock, Lock, Sparkles } from 'lucide-react';
import '@/app/(public)/commercial.css';
import {
  INDEPENDENT_MONTHLY_PRICE_PKR,
  type EffectiveEntitlementPassport,
} from '@/types/commercial';

interface IndependentTrialStatusBannerProps {
  passport: EffectiveEntitlementPassport;
}

function formatReadableDate(iso: string | null | undefined): string {
  if (!iso) return 'active billing cycle';
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return 'active billing cycle';
  return new Date(parsed).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function IndependentTrialStatusBanner({
  passport,
}: IndependentTrialStatusBannerProps) {
  if (
    !passport.isDirectPool ||
    !passport.independentAccessTier ||
    passport.independentAccessTier === 'school_unrestricted' ||
    passport.independentAccessTier === 'staff_unrestricted'
  ) {
    return null;
  }

  const pricePkr = (
    passport.monthlyPricePkr ?? INDEPENDENT_MONTHLY_PRICE_PKR
  ).toLocaleString('en-US');

  if (passport.independentAccessTier === 'trial_active') {
    const days = Math.max(1, passport.trialDaysRemaining ?? 1);
    return (
      <div
        className="trial-status-strip is-trial"
        role="region"
        aria-label="Independent 15-day full-access trial status"
      >
        <div className="trial-status-strip-main">
          <span className="trial-status-pill is-trial">
            <Sparkles size={13} aria-hidden="true" />
            <span>
              15-Day Full-Access Trial · {days} day{days === 1 ? '' : 's'}{' '}
              remaining
            </span>
          </span>
          <span className="trial-status-copy">
            All 24 Fluency Units &amp; 4 Exam Studios are unlocked during your
            trial
          </span>
        </div>

        <div className="trial-status-actions">
          <Link href="/pricing" className="trial-status-link">
            Monthly Plan (PKR {pricePkr}/mo)
          </Link>
        </div>
      </div>
    );
  }

  if (passport.independentAccessTier === 'post_trial_unit1_only') {
    return (
      <div
        className="trial-status-strip is-post-trial"
        role="region"
        aria-label="Post-trial Unit 1 free plan status"
      >
        <div className="trial-status-strip-main">
          <span className="trial-status-pill is-post-trial">
            <Lock size={13} aria-hidden="true" />
            <span>15-Day Trial Ended · Free Unit-1 Plan Active</span>
          </span>
          <span className="trial-status-copy">
            Unit 1 of every module is open. Unlock all units &amp; mock exams
            for PKR {pricePkr}/month
          </span>
        </div>

        <div className="trial-status-actions">
          <Link href="/pricing" className="trial-status-cta">
            Subscribe (PKR {pricePkr}/mo)
          </Link>
          <Link href="/progress" className="trial-status-link">
            Progress &amp; Plan
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className="trial-status-strip is-subscribed"
      role="region"
      aria-label="Monthly subscription active status"
    >
      <div className="trial-status-strip-main">
        <span className="trial-status-pill is-subscribed">
          <CheckCircle2 size={13} aria-hidden="true" />
          <span>Monthly Subscription Active (PKR {pricePkr}/mo)</span>
        </span>
        <span className="trial-status-copy">
          <Clock size={13} aria-hidden="true" />
          <span>
            Full unrestricted access active through{' '}
            {formatReadableDate(passport.subscriptionEndsAt)}
          </span>
        </span>
      </div>

      <div className="trial-status-actions">
        <Link href="/progress" className="trial-status-link">
          Plan Details
        </Link>
      </div>
    </div>
  );
}
