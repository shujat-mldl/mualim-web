'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Check,
  KeyRound,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  COMMERCIAL_VOUCHER_BUNDLES,
  CURRICULUM_PILLAR_LABELS,
  DIRECT_POOL_SCHOOL_CODE,
  INSTITUTIONAL_LICENSE_PACKAGES,
  type CommercialPlanTier,
  type VoucherBundleId,
} from '@/types/commercial';

type CurrencyCode = 'PKR' | 'USD';

type CampusPackageTier = Extract<
  CommercialPlanTier,
  | 'school_olevel_core'
  | 'medical_college_oet'
  | 'university_career_ielts'
  | 'enterprise_all_pillars'
>;

const BUNDLE_DISPLAY_ORDER: readonly VoucherBundleId[] = [
  'olevel_board_pass',
  'ielts_band8_pass',
  'oet_clinical_pass',
  'career_exec_pass',
  'all_access_pass',
];

const CAMPUS_PACKAGE_ORDER: readonly CampusPackageTier[] = [
  'school_olevel_core',
  'medical_college_oet',
  'university_career_ielts',
  'enterprise_all_pillars',
];

const SEAT_PRESETS: readonly number[] = [100, 250, 500, 1000, 2500];

const DIRECT_SIGNUP_HREF = `/login?mode=signup&school=${DIRECT_POOL_SCHOOL_CODE}`;

function formatMoney(amount: number, currency: CurrencyCode): string {
  if (currency === 'PKR') {
    return `PKR ${amount.toLocaleString('en-US')}`;
  }
  return `$${amount.toLocaleString('en-US')} USD`;
}

export function PublicPricingClient() {
  const [currency, setCurrency] = useState<CurrencyCode>('PKR');
  const [selectedCampusTier, setSelectedCampusTier] =
    useState<CampusPackageTier>('school_olevel_core');
  const [seatCount, setSeatCount] = useState<number>(250);

  const selectedPackage = INSTITUTIONAL_LICENSE_PACKAGES[selectedCampusTier];

  const clampedSeats = useMemo(() => {
    return Math.min(
      selectedPackage.maxSeatLimit,
      Math.max(selectedPackage.recommendedMinSeats, seatCount)
    );
  }, [
    seatCount,
    selectedPackage.maxSeatLimit,
    selectedPackage.recommendedMinSeats,
  ]);

  const perSeatRate =
    currency === 'PKR'
      ? selectedPackage.annualPricePerSeatPkr
      : selectedPackage.annualPricePerSeatUsd;

  const annualCampusTotal = clampedSeats * perSeatRate;

  function handleSelectCampusPackage(tier: CampusPackageTier) {
    setSelectedCampusTier(tier);
    const pkg = INSTITUTIONAL_LICENSE_PACKAGES[tier];
    setSeatCount((current) =>
      Math.min(pkg.maxSeatLimit, Math.max(pkg.recommendedMinSeats, current))
    );
  }

  return (
    <div className="pricing-stack">
      {/* Hero + PKR/USD Currency Switch */}
      <section className="pricing-hero">
        <div>
          <span className="try-studio-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            <span>Transparent Pakistan (PKR) &amp; Global (USD) Pricing</span>
          </span>
          <h1>Exam Passes &amp; Institutional Campus Seat Licensing</h1>
          <p className="pricing-hero-lead">
            Every learner starts free on the full 24-Unit Core Spoken Fluency
            path plus free Unit 1 Lesson 1, Diagnostic Triage, and Dossier 1
            samples across all four exam studios. Upgrade anytime with a
            scratch-card access voucher or campus license.
          </p>
        </div>

        <div
          className="pricing-currency-toggle"
          role="group"
          aria-label="Display currency"
        >
          <button
            type="button"
            className={`pricing-currency-btn${currency === 'PKR' ? ' is-active' : ''}`}
            aria-pressed={currency === 'PKR'}
            onClick={() => setCurrency('PKR')}
          >
            PKR — Pakistan
          </button>
          <button
            type="button"
            className={`pricing-currency-btn${currency === 'USD' ? ' is-active' : ''}`}
            aria-pressed={currency === 'USD'}
            onClick={() => setCurrency('USD')}
          >
            USD — International
          </button>
        </div>
      </section>

      {/* Section 1: Individual Learners & Exam Passes */}
      <section aria-label="Individual Learners and Exam Passes">
        <div className="pricing-section-head">
          <div>
            <h2>Individual Learners &amp; Exam Passes</h2>
            <p className="pricing-section-sub">
              Start free with Direct Independent Access or unlock a dedicated
              exam studio via a checksummed voucher code.
            </p>
          </div>
          <Link href="/try" className="public-shell-cta-ghost">
            Try 3-Minute Demo First
          </Link>
        </div>

        <div className="pricing-bundles-grid">
          {/* Free Direct Starter Card */}
          <article className="pricing-bundle-card is-starter">
            <div>
              <span className="try-studio-badge-teal">
                Always Free Starter
              </span>
              <div className="pricing-card-title" style={{ marginTop: '10px' }}>
                Direct Independent Starter
              </div>
              <div className="pricing-price-line">
                <span className="pricing-price-amount mono">
                  {currency === 'PKR' ? '0 PKR' : '$0 USD'}
                </span>
                <span className="pricing-price-period">forever open</span>
              </div>
              <p className="pricing-card-desc">
                Full 24-Unit Core Spoken Fluency pathway plus free Diagnostic
                Triage, Unit 1 Lesson 1, and Dossier 1 preview inside O-Level
                &amp; Board, IELTS, OET Healthcare, and Career &amp; Interviews.
              </p>
            </div>

            <div>
              <div className="pricing-pillar-chips">
                <span className="pricing-pillar-chip">
                  <Check size={12} aria-hidden="true" />
                  <span>{CURRICULUM_PILLAR_LABELS.core_fluency}</span>
                </span>
                <span className="pricing-pillar-chip">
                  <Check size={12} aria-hidden="true" />
                  <span>4 Exam Previews</span>
                </span>
              </div>
              <div style={{ marginTop: '14px' }}>
                <Link
                  href={DIRECT_SIGNUP_HREF}
                  className="public-shell-cta-primary"
                  style={{ width: '100%' }}
                >
                  <span>Start Free Account</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>

          {/* All 5 Canonical Voucher Bundles */}
          {BUNDLE_DISPLAY_ORDER.map((bundleId) => {
            const bundle = COMMERCIAL_VOUCHER_BUNDLES[bundleId];
            const isFeatured = bundleId === 'all_access_pass';
            const displayPrice =
              currency === 'PKR' ? bundle.pricePkr : bundle.priceUsd;
            return (
              <article
                key={bundle.bundleId}
                className={`pricing-bundle-card${isFeatured ? ' is-featured' : ''}`}
              >
                <div>
                  <span
                    className={
                      isFeatured
                        ? 'try-studio-badge-amber'
                        : 'try-studio-badge-teal'
                    }
                  >
                    {isFeatured
                      ? 'Best Value · Full Year (365 Days)'
                      : `${bundle.defaultDurationDays}-Day Exam Pass`}
                  </span>
                  <div
                    className="pricing-card-title"
                    style={{ marginTop: '10px' }}
                  >
                    {bundle.displayName}
                  </div>
                  <div className="pricing-price-line">
                    <span className="pricing-price-amount mono">
                      {formatMoney(displayPrice, currency)}
                    </span>
                    <span className="pricing-price-period">
                      / {bundle.defaultDurationDays} days
                    </span>
                  </div>
                  <p className="pricing-card-desc">{bundle.tagline}</p>
                </div>

                <div>
                  <div className="pricing-pillar-chips">
                    {bundle.grantedPillars.map((pillar) => (
                      <span key={pillar} className="pricing-pillar-chip">
                        <Check size={12} aria-hidden="true" />
                        <span>{CURRICULUM_PILLAR_LABELS[pillar]}</span>
                      </span>
                    ))}
                  </div>
                  <div style={{ marginTop: '14px' }}>
                    <Link
                      href={DIRECT_SIGNUP_HREF}
                      className={
                        isFeatured
                          ? 'public-shell-cta-primary'
                          : 'public-shell-cta-ghost'
                      }
                      style={{ width: '100%' }}
                    >
                      <span>Create Account &amp; Redeem Voucher</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="pricing-voucher-note">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <KeyRound size={18} color="#0f766e" aria-hidden="true" />
            <span>
              <strong>Already have a scratch-card or academy voucher?</strong>{' '}
              Sign in and activate your checksummed{' '}
              <span className="mono">SPK-XXXX-XXXX-XXXX</span> code directly
              inside <strong>My Progress</strong>—zero payment card needed.
            </span>
          </div>
          <Link href="/login" className="login-public-funnel-link">
            Sign In to Activate Voucher →
          </Link>
        </div>
      </section>

      {/* Section 2: Institutional Campus Seat Calculator */}
      <section aria-label="Institutional Campus Seat Calculator">
        <div className="pricing-section-head">
          <div>
            <h2>
              Institutional Campus Seat Calculator (Schools, Medical Colleges
              &amp; Universities)
            </h2>
            <p className="pricing-section-sub">
              Estimate annual campus licensing across secondary schools,
              medical/nursing colleges, and university career centers.
            </p>
          </div>
        </div>

        <div className="pricing-calc-shell">
          <div>
            <div className="pricing-pkg-grid" role="group" aria-label="Choose institutional package">
              {CAMPUS_PACKAGE_ORDER.map((tier) => {
                const pkg = INSTITUTIONAL_LICENSE_PACKAGES[tier];
                const active = tier === selectedCampusTier;
                return (
                  <button
                    key={tier}
                    type="button"
                    className={`pricing-pkg-btn${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => handleSelectCampusPackage(tier)}
                  >
                    <span className="pricing-pkg-title">{pkg.displayName}</span>
                    <span className="pricing-pkg-segment">
                      {pkg.institutionSegment}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pricing-seat-controls">
              <div className="pricing-seat-head">
                <label
                  htmlFor="campusSeatSlider"
                  style={{ fontSize: '14px', fontWeight: 700 }}
                >
                  Licensed Student Seats
                </label>
                <span className="try-studio-badge-teal mono">
                  {clampedSeats.toLocaleString('en-US')} seats
                </span>
              </div>

              <input
                id="campusSeatSlider"
                type="range"
                className="pricing-seat-slider"
                min={selectedPackage.recommendedMinSeats}
                max={Math.min(selectedPackage.maxSeatLimit, 5000)}
                step={50}
                value={Math.min(clampedSeats, 5000)}
                onChange={(event) =>
                  setSeatCount(Number.parseInt(event.target.value, 10))
                }
              />

              <div className="pricing-seat-presets">
                {SEAT_PRESETS.filter(
                  (preset) =>
                    preset >= selectedPackage.recommendedMinSeats &&
                    preset <= selectedPackage.maxSeatLimit
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`pricing-seat-preset-btn mono${
                      clampedSeats === preset ? ' is-active' : ''
                    }`}
                    onClick={() => setSeatCount(preset)}
                  >
                    {preset.toLocaleString('en-US')} seats
                  </button>
                ))}
              </div>
            </div>

            <p className="pricing-card-desc" style={{ marginTop: '14px' }}>
              {selectedPackage.description}
            </p>
          </div>

          <aside className="pricing-quote-card" aria-label="Estimated campus quote">
            <div>
              <span className="try-studio-badge-teal">
                <Building2 size={13} aria-hidden="true" />
                <span>{selectedPackage.institutionSegment}</span>
              </span>
              <div
                className="pricing-quote-total mono"
                style={{ marginTop: '10px' }}
              >
                {formatMoney(annualCampusTotal, currency)}
              </div>
              <div className="pricing-quote-sub mono">
                {formatMoney(perSeatRate, currency)} / student seat / year ×{' '}
                {clampedSeats.toLocaleString('en-US')} seats
              </div>
            </div>

            <div className="pricing-pillar-chips">
              {selectedPackage.defaultAllowedPillars.map((pillar) => (
                <span key={pillar} className="pricing-pillar-chip">
                  <Check size={12} aria-hidden="true" />
                  <span>{CURRICULUM_PILLAR_LABELS[pillar]}</span>
                </span>
              ))}
            </div>

            <ul className="pricing-feature-list">
              <li>
                <ShieldCheck size={16} color="#0f766e" aria-hidden="true" />
                <span>
                  Shared-PC Headset Lab Guard with 10-minute idle auto-sign-out
                </span>
              </li>
              <li>
                <ShieldCheck size={16} color="#0f766e" aria-hidden="true" />
                <span>
                  Teacher &amp; Coordinator Portal with 19-Column Readiness CSV
                  export
                </span>
              </li>
              <li>
                <ShieldCheck size={16} color="#0f766e" aria-hidden="true" />
                <span>
                  Atomic seat-cap protection plus batch student voucher issuance
                </span>
              </li>
            </ul>

            <div className="try-studio-cta-row">
              <Link href="/try" className="public-shell-cta-primary">
                <span>Test 3-Minute Demo First</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link href="/login?mode=signup" className="public-shell-cta-ghost">
                Coordinator / Student Portal
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* Section 3: Taste-Before-Paywall Transparency Matrix */}
      <section aria-label="Taste Before Paywall Transparency Matrix">
        <div className="pricing-section-head">
          <div>
            <h2>Taste-Before-Paywall Transparency</h2>
            <p className="pricing-section-sub">
              Learners always evaluate quality firsthand before activating an
              exam pass or campus seat.
            </p>
          </div>
        </div>

        <div className="pricing-matrix-grid">
          <div className="pricing-matrix-col">
            <div className="pricing-matrix-title">
              Included Free on Every Account
            </div>
            <ul className="pricing-feature-list">
              <li>
                <Check size={16} color="#047857" aria-hidden="true" />
                <span>
                  Full 24-Unit Core Spoken Fluency path (Foundation to Advanced)
                </span>
              </li>
              <li>
                <Check size={16} color="#047857" aria-hidden="true" />
                <span>
                  Complete hub roadmaps and baseline Diagnostic Triage across
                  all 4 exam studios
                </span>
              </li>
              <li>
                <Check size={16} color="#047857" aria-hidden="true" />
                <span>
                  Unit 1 Lesson 1 interactive studio and Dossier #1 sample in
                  O-Level &amp; Board, IELTS, OET Healthcare, and Career &amp;
                  Interviews
                </span>
              </li>
            </ul>
          </div>

          <div className="pricing-matrix-col is-paid">
            <div className="pricing-matrix-title">
              Unlocked via Exam Pass Voucher or Campus License
            </div>
            <ul className="pricing-feature-list">
              <li>
                <Check size={16} color="#0f766e" aria-hidden="true" />
                <span>
                  All 40+ full exam mastery lessons (Unit 1 Lesson 2 through
                  Unit 6) per unlocked vertical
                </span>
              </li>
              <li>
                <Check size={16} color="#0f766e" aria-hidden="true" />
                <span>
                  Complete genre, clinical, and interview reference dossiers
                  (Dossier #2 onward) with audio drill decks
                </span>
              </li>
              <li>
                <Check size={16} color="#0f766e" aria-hidden="true" />
                <span>
                  Timed full-length Form A &amp; Form B mock simulations plus
                  1d / 3d / 7d / 14d spaced error-genome recall vaults
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
