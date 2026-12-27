'use client';

import {
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Languages,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  PUBLIC_TRY_PILLAR_CHALLENGES,
  evaluatePublicTryAttempt,
  getPublicTryChallenge,
  summarizePublicTrySession,
  type PublicTryEvaluationResult,
} from '@/lib/commercial/try-demo-engine';
import {
  COMMERCIAL_VOUCHER_BUNDLES,
  DIRECT_POOL_SCHOOL_CODE,
  type CurriculumPillarId,
} from '@/types/commercial';

type PresetTier = 'weak' | 'developing' | 'mastery';

const DIRECT_SIGNUP_HREF = `/login?mode=signup&school=${DIRECT_POOL_SCHOOL_CODE}`;

function buildInitialDrafts(): Record<CurriculumPillarId, string> {
  const drafts = {} as Record<CurriculumPillarId, string>;
  for (const item of PUBLIC_TRY_PILLAR_CHALLENGES) {
    drafts[item.pillar] = item.starterDraft;
  }
  return drafts;
}

export function PublicTryStudioClient() {
  const [activePillar, setActivePillar] =
    useState<CurriculumPillarId>('olevel');
  const [draftsByPillar, setDraftsByPillar] =
    useState<Record<CurriculumPillarId, string>>(buildInitialDrafts);
  const [selectedPresetByPillar, setSelectedPresetByPillar] = useState<
    Partial<Record<CurriculumPillarId, PresetTier>>
  >({});
  const [sampledEvaluations, setSampledEvaluations] = useState<
    Partial<Record<CurriculumPillarId, PublicTryEvaluationResult>>
  >({});
  const [urduTipOpen, setUrduTipOpen] = useState(false);
  const [modelCompareOpen, setModelCompareOpen] = useState(false);
  const [audioStatus, setAudioStatus] = useState<string | null>(null);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeChallenge = useMemo(
    () => getPublicTryChallenge(activePillar),
    [activePillar]
  );

  const activeDraft = draftsByPillar[activePillar] ?? '';

  const liveEvaluation = useMemo(
    () => evaluatePublicTryAttempt(activePillar, activeDraft),
    [activePillar, activeDraft]
  );

  const sessionSummary = useMemo(
    () => summarizePublicTrySession(sampledEvaluations),
    [sampledEvaluations]
  );

  function recordEvaluation(pillar: CurriculumPillarId, text: string) {
    const result = evaluatePublicTryAttempt(pillar, text);
    setSampledEvaluations((prev) => ({
      ...prev,
      [pillar]: result,
    }));
  }

  function handleSelectPillar(pillar: CurriculumPillarId) {
    setActivePillar(pillar);
    setAudioStatus(null);
  }

  function handleTabKeyDown(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    const total = PUBLIC_TRY_PILLAR_CHALLENGES.length;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % total;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + total) % total;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = total - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const target = PUBLIC_TRY_PILLAR_CHALLENGES[nextIndex];
    if (!target) return;
    handleSelectPillar(target.pillar);
    tabRefs.current[nextIndex]?.focus();
  }

  function handleApplyPreset(tier: PresetTier) {
    const text = activeChallenge.calibratedPresets[tier];
    setDraftsByPillar((prev) => ({
      ...prev,
      [activePillar]: text,
    }));
    setSelectedPresetByPillar((prev) => ({
      ...prev,
      [activePillar]: tier,
    }));
    recordEvaluation(activePillar, text);
  }

  function handleDraftChange(nextValue: string) {
    setDraftsByPillar((prev) => ({
      ...prev,
      [activePillar]: nextValue,
    }));
    setSelectedPresetByPillar((prev) => ({
      ...prev,
      [activePillar]: undefined,
    }));
    if (nextValue.trim().length >= 16) {
      recordEvaluation(activePillar, nextValue);
    }
  }

  function handleHearModelAudio() {
    if (
      typeof window === 'undefined' ||
      typeof window.speechSynthesis === 'undefined' ||
      typeof window.SpeechSynthesisUtterance === 'undefined'
    ) {
      setAudioStatus(
        'Browser speech playback is unavailable on this device. Read the model upgrade below or sign in for natural studio audio.'
      );
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(
        activeChallenge.modelAnswer
      );
      utterance.lang = 'en-GB';
      utterance.rate = 0.96;
      utterance.onend = () =>
        setAudioStatus('Finished playing model audio sample.');
      utterance.onerror = () =>
        setAudioStatus(
          'Audio playback was interrupted. You can still inspect the side-by-side model upgrade below.'
        );
      setAudioStatus('Playing model English audio sample…');
      window.speechSynthesis.speak(utterance);
    } catch {
      setAudioStatus(
        'Audio playback could not start in this browser. View the model upgrade below.'
      );
    }
  }

  const scoreToneClass =
    liveEvaluation.scorePercent >= 82
      ? 'is-high'
      : liveEvaluation.scorePercent >= 60
        ? 'is-mid'
        : 'is-low';

  const activeBundleMeta = activeChallenge.recommendedBundleId
    ? COMMERCIAL_VOUCHER_BUNDLES[activeChallenge.recommendedBundleId]
    : null;

  return (
    <div className="try-studio-stack">
      <section className="try-studio-hero">
        <span className="try-studio-eyebrow">
          <Sparkles size={13} aria-hidden="true" />
          <span>Zero Login · Instant Browser Diagnostic</span>
        </span>
        <h1>Try SpeakUp Across All 5 English Mastery Studios in 3 Minutes</h1>
        <p className="try-studio-hero-lead">
          Pick any studio below, test a common learner slip or write your own
          upgrade, and see SpeakUp’s rubric feedback live—before creating an
          account.
        </p>
        <div className="try-studio-hero-chips">
          <span className="try-studio-hero-chip">
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>No credit card or school code needed</span>
          </span>
          <span className="try-studio-hero-chip">
            <BookOpen size={14} aria-hidden="true" />
            <span>O-Level · IELTS · OET · Career · Core Fluency</span>
          </span>
          <span className="try-studio-hero-chip">
            <Languages size={14} aria-hidden="true" />
            <span>Optional Nastaliq Urdu Coaching Tips</span>
          </span>
        </div>
      </section>

      {/* 5-Pillar Keyboard-Accessible Tablist */}
      <div
        className="try-studio-tablist"
        role="tablist"
        aria-label="Choose a SpeakUp studio challenge"
      >
        {PUBLIC_TRY_PILLAR_CHALLENGES.map((challenge, index) => {
          const isSelected = challenge.pillar === activePillar;
          const sampled = sampledEvaluations[challenge.pillar];
          return (
            <button
              key={challenge.pillar}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={`try-tab-${challenge.pillar}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`try-panel-${challenge.pillar}`}
              tabIndex={isSelected ? 0 : -1}
              className={`try-studio-tab${isSelected ? ' is-active' : ''}`}
              onClick={() => handleSelectPillar(challenge.pillar)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              <div className="try-studio-tab-top">
                <span className="try-studio-tab-title">
                  {challenge.tabLabel}
                </span>
                {sampled ? (
                  <span className="try-studio-tab-score mono">
                    {sampled.scorePercent}%
                  </span>
                ) : null}
              </div>
              <span className="try-studio-tab-meta">
                {challenge.timeEstimateLabel} · {challenge.examTag}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live Interactive Workbench + Instant Diagnostic Scorecard */}
      <div
        id={`try-panel-${activeChallenge.pillar}`}
        role="tabpanel"
        aria-labelledby={`try-tab-${activeChallenge.pillar}`}
        className="try-studio-grid"
      >
        <section className="try-studio-card" aria-label="Interactive scenario">
          <div className="try-studio-card-head">
            <h2>{activeChallenge.headline}</h2>
            <span className="try-studio-badge-teal">
              {activeChallenge.examTag}
            </span>
          </div>

          <div className="try-studio-source-box">
            <div className="try-studio-source-label">
              {activeChallenge.sourceLabel}
            </div>
            <p className="try-studio-source-text">
              {activeChallenge.sourceText}
            </p>
          </div>

          <p className="try-studio-brief">
            <strong>Your Task:</strong> {activeChallenge.taskBrief}
          </p>

          <div className="try-studio-preset-row">
            <span className="try-studio-preset-label">Quick presets:</span>
            <button
              type="button"
              className={`try-studio-preset-btn${
                selectedPresetByPillar[activePillar] === 'weak'
                  ? ' is-selected'
                  : ''
              }`}
              onClick={() => handleApplyPreset('weak')}
            >
              Test Common Slip
            </button>
            <button
              type="button"
              className={`try-studio-preset-btn${
                selectedPresetByPillar[activePillar] === 'developing'
                  ? ' is-selected'
                  : ''
              }`}
              onClick={() => handleApplyPreset('developing')}
            >
              Test Developing Draft
            </button>
            <button
              type="button"
              className={`try-studio-preset-btn${
                selectedPresetByPillar[activePillar] === 'mastery'
                  ? ' is-selected'
                  : ''
              }`}
              onClick={() => handleApplyPreset('mastery')}
            >
              Test Top-Band Draft
            </button>
          </div>

          <div>
            <div className="try-studio-textarea-label-row">
              <label htmlFor="publicTryDraftInput">Your Live Draft</label>
              <span className="try-studio-word-counter mono">
                {liveEvaluation.wordCount} word
                {liveEvaluation.wordCount === 1 ? '' : 's'}
                {activePillar === 'olevel' ? ' · Target 20–45 words' : ''}
              </span>
            </div>
            <textarea
              id="publicTryDraftInput"
              className="try-studio-textarea"
              value={activeDraft}
              onChange={(event) => handleDraftChange(event.target.value)}
              placeholder="Edit or write your upgraded response here…"
            />
          </div>

          <div className="try-studio-toolbar">
            <div className="try-studio-toolbar-group">
              <button
                type="button"
                className="try-studio-action-btn"
                onClick={() => recordEvaluation(activePillar, activeDraft)}
              >
                <Sparkles size={15} aria-hidden="true" />
                <span>Check My Draft Instantly</span>
              </button>
              <button
                type="button"
                className="try-studio-action-btn is-secondary"
                onClick={handleHearModelAudio}
              >
                <Volume2 size={15} aria-hidden="true" />
                <span>Hear Model Audio</span>
              </button>
            </div>

            <button
              type="button"
              className="try-studio-action-btn is-secondary"
              aria-pressed={urduTipOpen}
              onClick={() => setUrduTipOpen((prev) => !prev)}
            >
              <Languages size={15} aria-hidden="true" />
              <span>{urduTipOpen ? 'Hide Urdu Tip' : 'Urdu Coach Tip'}</span>
            </button>
          </div>

          {audioStatus ? (
            <div className="try-studio-audio-status" role="status">
              {audioStatus}
            </div>
          ) : null}

          {urduTipOpen ? (
            <div className="try-studio-urdu-box" dir="rtl" lang="ur">
              {activeChallenge.urduCoachTip}
            </div>
          ) : null}
        </section>

        {/* Live Diagnostic Scorecard */}
        <section
          className="try-studio-card"
          aria-label="Instant diagnostic scorecard"
        >
          <div className="try-studio-card-head">
            <h2>Instant Rubric Scorecard</h2>
            <span className="try-studio-badge-amber">
              {liveEvaluation.readinessBadge}
            </span>
          </div>

          <div className="try-studio-score-header">
            <div>
              <div className="try-studio-source-label">Readiness Signal</div>
              <div
                className={`try-studio-score-number mono ${scoreToneClass}`}
              >
                {liveEvaluation.scorePercent}%
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="try-studio-tab-meta">
                {activeBundleMeta
                  ? `Full studio via ${activeBundleMeta.shortLabel} Pass`
                  : '100% Free on Every Account'}
              </div>
              <div className="try-studio-tab-meta">
                Unit 1 Lesson 1 &amp; Dossier 1 free to try
              </div>
            </div>
          </div>

          <div className="try-studio-feedback-section">
            <div className="try-studio-feedback-heading is-strength">
              Strengths Detected
            </div>
            <ul className="try-studio-feedback-list">
              {liveEvaluation.strengths.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="try-studio-feedback-section">
            <div className="try-studio-feedback-heading is-upgrade">
              Targeted Fixes
            </div>
            <ul className="try-studio-feedback-list">
              {liveEvaluation.upgrades.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="try-studio-model-drawer">
            <button
              type="button"
              className="try-studio-action-btn is-secondary"
              aria-expanded={modelCompareOpen}
              onClick={() => setModelCompareOpen((prev) => !prev)}
            >
              {modelCompareOpen ? (
                <ChevronUp size={15} aria-hidden="true" />
              ) : (
                <ChevronDown size={15} aria-hidden="true" />
              )}
              <span>
                {modelCompareOpen
                  ? 'Hide Side-by-Side Model Upgrade'
                  : 'Show Side-by-Side Model Upgrade'}
              </span>
            </button>

            {modelCompareOpen ? (
              <div className="try-studio-model-compare">
                <div className="try-studio-model-col">
                  <div className="try-studio-model-col-title">Your Draft</div>
                  <div>{activeDraft || 'No text entered yet.'}</div>
                </div>
                <div className="try-studio-model-col is-model">
                  <div className="try-studio-model-col-title">
                    Top-Band Model Upgrade
                  </div>
                  <div>{liveEvaluation.modelAnswer}</div>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      {/* Persistent Readiness & Next-Step Conversion Card */}
      <section
        className="try-studio-summary-card"
        aria-label="Your 3-Minute Readiness and Next Step"
      >
        <div className="try-studio-summary-top">
          <h2>Your 3-Minute Readiness &amp; Next Step</h2>
          <div className="try-studio-summary-metrics">
            <span className="try-studio-badge-teal mono">
              {sessionSummary.pillarsSampledCount} /{' '}
              {sessionSummary.totalPillarsCount} studios sampled
            </span>
            {sessionSummary.pillarsSampledCount > 0 ? (
              <span className="try-studio-badge-amber mono">
                Avg Signal: {sessionSummary.averageScorePercent}%
              </span>
            ) : null}
          </div>
        </div>

        <p className="try-studio-summary-copy">
          <strong>Recommended Starting Track:</strong>{' '}
          {sessionSummary.recommendedStartLabel}.{' '}
          {sessionSummary.tailoredCtaCopy}
        </p>

        <div className="try-studio-cta-row">
          <Link
            href={DIRECT_SIGNUP_HREF}
            className="public-shell-cta-primary"
          >
            <span>Create Free Independent Account</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link href="/login?mode=signup" className="public-shell-cta-ghost">
            Join With School / College Code
          </Link>
          <Link href="/pricing" className="login-public-funnel-link">
            View Exam Passes &amp; Campus Seat Plans →
          </Link>
        </div>
      </section>
    </div>
  );
}
