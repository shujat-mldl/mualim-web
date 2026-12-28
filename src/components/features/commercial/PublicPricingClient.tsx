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
  ALL_CURRICULUM_PILLARS,
  COMMERCIAL_VOUCHER_BUNDLES,
  CURRICULUM_PILLAR_LABELS,
  INDEPENDENT_MONTHLY_PRICE_PKR,
  INDEPENDENT_TRIAL_DAYS,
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

const DIRECT_SIGNUP_HREF = '/login?mode=signup&independent=1';
const INDEPENDENT_MONTHLY_PRICE_USD = 18;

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
          <h1>Independent Subscriptions, Exam Passes &amp; Campus Licensing</h1>
          <p className="pricing-hero-lead">
            Independent learners start with a full {INDEPENDENT_TRIAL_DAYS}-day
            all-modules trial with zero school code required. After Day{' '}
            {INDEPENDENT_TRIAL_DAYS}, Unit 1 of every module stays open free, or
            continue full access for PKR{' '}
            {INDEPENDENT_MONTHLY_PRICE_PKR.toLocaleString('en-US')}/month.
            Partner schools unlock all 5 modules from Day 1.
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

      {/* Featured Independent Learner Plan Hero Card */}
      <section
        className="pricing-independent-featured"
        aria-label="Independent Learner 15-Day Free Trial and Monthly Subscription"
      >
        <div className="pricing-independent-featured-copy">
          <span className="try-studio-badge-amber">
            <Sparkles size={13} aria-hidden="true" />
            <span>
              {INDEPENDENT_TRIAL_DAYS}-Day Full-Access Free Trial · Zero School
              Code
            </span>
          </span>
          <h2>Independent Learner All-Modules Subscription</h2>
          <p className="pricing-independent-featured-lead">
            Sign up in seconds with your personal email. Explore all 24 Spoken
            Fluency units plus IELTS, OET Healthcare, Career &amp; Interviews,
            and O-Level &amp; Board completely free for {INDEPENDENT_TRIAL_DAYS}{' '}
            days. After Day {INDEPENDENT_TRIAL_DAYS}, Unit 1 of every module
            stays free forever — or keep 100% full access with a monthly
            subscription.
          </p>

          <div className="pricing-pillar-chips">
            {ALL_CURRICULUM_PILLARS.map((pillar) => (
              <span key={pillar} className="pricing-pillar-chip">
                <Check size={12} aria-hidden="true" />
                <span>{CURRICULUM_PILLAR_LABELS[pillar]}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="pricing-independent-featured-box">
          <div className="pricing-independent-tier-row">
            <span className="pricing-independent-tier-label">Days 1–15</span>
            <span className="pricing-independent-tier-val mono">
              Free Full Access
            </span>
          </div>
          <div className="pricing-independent-tier-row">
            <span className="pricing-independent-tier-label">
              Day 16+ Free Tier
            </span>
            <span className="pricing-independent-tier-val">
              Unit 1 of Every Module
            </span>
          </div>
          <div className="pricing-independent-price-block">
            <div className="pricing-price-amount mono">
              {currency === 'PKR'
                ? `PKR ${INDEPENDENT_MONTHLY_PRICE_PKR.toLocaleString('en-US')}`
                : `$${INDEPENDENT_MONTHLY_PRICE_USD} USD`}
            </div>
            <div className="pricing-price-period">
              / month · Full All-5-Modules Access
            </div>
          </div>

          <Link
            href={DIRECT_SIGNUP_HREF}
            className="public-shell-cta-primary pricing-cta-full"
          >
            <span>Start {INDEPENDENT_TRIAL_DAYS}-Day Free Trial</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Section 1: Individual Learners & Exam Passes */}
      <section aria-label="Individual Learners and Exam Passes">
        <div className="pricing-section-head">
          <div>
            <h2>Individual Learners &amp; Voucher Exam Passes</h2>
            <p className="pricing-section-sub">
              Prefer a prepaid voucher or single-exam bundle? Unlock a dedicated
              studio anytime with a checksummed scratch-card voucher.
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
                15-Day Trial + Free Unit-1 Tier
              </span>
              <div className="pricing-card-title pricing-mt-10">
                Direct Independent Starter
              </div>
              <div className="pricing-price-line">
                <span className="pricing-price-amount mono">
                  {currency === 'PKR' ? '0 PKR' : '$0 USD'}
                </span>
                <span className="pricing-price-period">
                  15-day full trial · Unit 1 free forever
                </span>
              </div>
              <p className="pricing-card-desc">
                Full 15-day trial across all 5 studios with zero school code.
                After Day 15, Unit 1 of Core Fluency, O-Level &amp; Board,
                IELTS, OET Healthcare, and Career &amp; Interviews stays open
                forever.
              </p>
            </div>

            <div>
              <div className="pricing-pillar-chips">
                <span className="pricing-pillar-chip">
                  <Check size={12} aria-hidden="true" />
                  <span>15-Day Full Trial</span>
                </span>
                <span className="pricing-pillar-chip">
                  <Check size={12} aria-hidden="true" />
                  <span>Unit 1 Across All 5 Modules</span>
                </span>
              </div>
              <div className="pricing-mt-14">
                <Link
                  href={DIRECT_SIGNUP_HREF}
                  className="public-shell-cta-primary pricing-cta-full"
                >
                  <span>Start 15-Day Free Trial</span>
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
                  <div className="pricing-card-title pricing-mt-10">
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
                  <div className="pricing-mt-14">
                    <Link
                      href={DIRECT_SIGNUP_HREF}
                      className={`${
                        isFeatured
                          ? 'public-shell-cta-primary'
                          : 'public-shell-cta-ghost'
                      } pricing-cta-full`}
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
          <div className="pricing-voucher-note-row">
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
            <div
              className="pricing-pkg-grid"
              role="group"
              aria-label="Choose institutional package"
            >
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
                  className="pricing-seat-label"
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

            <p className="pricing-card-desc pricing-mt-14">
              {selectedPackage.description}
            </p>
          </div>

          <aside
            className="pricing-quote-card"
            aria-label="Estimated campus quote"
          >
            <div>
              <span className="try-studio-badge-teal">
                <Building2 size={13} aria-hidden="true" />
                <span>{selectedPackage.institutionSegment}</span>
              </span>
              <div className="pricing-quote-total mono pricing-mt-10">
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
                  100% open across all 5 modules from Day 1 with shared-PC
                  headset lab guard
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
                  Authorized school lab workstations + 1 personal device per
                  student
                </span>
              </li>
            </ul>

            <div className="try-studio-cta-row">
              <Link href="/try" className="public-shell-cta-primary">
                <span>Test 3-Minute Demo First</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link
                href="/login?mode=signup"
                className="public-shell-cta-ghost"
              >
                School &amp; Teacher Portal
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* Section 3: Access Transparency Matrix */}
      <section aria-label="Taste Before Paywall Transparency Matrix">
        <div className="pricing-section-head">
          <div>
            <h2>Access &amp; Free Trial Transparency</h2>
            <p className="pricing-section-sub">
              Every learner evaluates SpeakUp firsthand before committing to a
              monthly subscription or campus seat.
            </p>
          </div>
        </div>

        <div className="pricing-matrix-grid">
          <div className="pricing-matrix-col">
            <div className="pricing-matrix-title">
              Free 15-Day Trial &amp; Forever Unit-1 Tier
            </div>
            <ul className="pricing-feature-list">
              <li>
                <Check size={16} color="#047857" aria-hidden="true" />
                <span>
                  Days 1–15: 100% full unrestricted access across all 24 Core
                  Fluency units and all 4 exam studios
                </span>
              </li>
              <li>
                <Check size={16} color="#047857" aria-hidden="true" />
                <span>
                  Day 16+ Free Tier: Unit 1 of every module (Core Fluency,
                  IELTS, OET, Career &amp; O-Level) stays open forever
                </span>
              </li>
              <li>
                <Check size={16} color="#047857" aria-hidden="true" />
                <span>
                  Complete hub roadmaps, Diagnostic Triage, and Dossier #1
                  samples remain open at 0 PKR
                </span>
              </li>
            </ul>
          </div>

          <div className="pricing-matrix-col is-paid">
            <div className="pricing-matrix-title">
              PKR {INDEPENDENT_MONTHLY_PRICE_PKR.toLocaleString('en-US')}/Month
              Subscription or Partner School Access
            </div>
            <ul className="pricing-feature-list">
              <li>
                <Check size={16} color="#0f766e" aria-hidden="true" />
                <span>
                  All 24 Spoken Fluency units (Units 1–24) plus vocabulary,
                  listening, and writing-grammar labs
                </span>
              </li>
              <li>
                <Check size={16} color="#0f766e" aria-hidden="true" />
                <span>
                  All 40+ mastery lessons and reference dossiers across IELTS,
                  OET Healthcare, Career &amp; Interviews, and O-Level &amp;
                  Board
                </span>
              </li>
              <li>
                <Check size={16} color="#0f766e" aria-hidden="true" />
                <span>
                  Timed full-length Form A &amp; Form B mock simulations plus
                  spaced error-genome recall vaults
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
