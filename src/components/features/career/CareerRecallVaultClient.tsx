'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Filter,
  Loader2,
  Mic,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { SpokenRecallRepairWidget } from '@/components/features/speaking/SpokenRecallRepairWidget';
import { useToast } from '@/components/ui/Toast';
import { reviewCareerRecallItemAction } from '@/lib/career/actions';
import {
  permuteCareerRecallOptions,
  summarizeCareerRecallVaultMetrics,
} from '@/lib/career/recall-scheduler';
import type {
  CareerErrorGenomeFamily,
  CareerErrorGenomeId,
  CareerRecallQueueItem,
  CareerSimulationBundle,
} from '@/types/career';

interface CareerRecallVaultClientProps {
  studentFirstName: string;
  bundle: CareerSimulationBundle;
  errorGenomeFamilies: readonly CareerErrorGenomeFamily[];
}

type VaultViewTab = 'due_now' | 'active_queue' | 'baseline_12';

interface DrillReviewFeedback {
  wasCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  nextIntervalDays: number;
  mastered: boolean;
}

export function CareerRecallVaultClient({
  studentFirstName,
  bundle,
  errorGenomeFamilies,
}: CareerRecallVaultClientProps) {
  const { showToast } = useToast();
  const [queueItems, setQueueItems] = useState<CareerRecallQueueItem[]>(
    bundle.recallQueue
  );
  const [activeTab, setActiveTab] = useState<VaultViewTab>(
    bundle.recallMetrics.dueNowCount > 0 ? 'due_now' : 'baseline_12'
  );
  const [familyFilter, setFamilyFilter] = useState<CareerErrorGenomeId | 'all'>(
    'all'
  );
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, string>
  >({});
  const [feedbackByKey, setFeedbackByKey] = useState<
    Record<string, DrillReviewFeedback>
  >({});
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const [repairOpenByKey, setRepairOpenByKey] = useState<
    Record<string, boolean>
  >({});
  const [verifiedRepairByKey, setVerifiedRepairByKey] = useState<
    Record<string, string>
  >({});

  const metrics = useMemo(
    () => summarizeCareerRecallVaultMetrics(queueItems),
    [queueItems]
  );

  const familyMetaById = useMemo(() => {
    const map = {} as Record<CareerErrorGenomeId, CareerErrorGenomeFamily>;
    for (const fam of errorGenomeFamilies) {
      map[fam.id] = fam;
    }
    return map;
  }, [errorGenomeFamilies]);

  const displayedQueue = useMemo(() => {
    let base = queueItems;
    if (activeTab === 'due_now') {
      base = queueItems.filter((it) => it.isDueNow && !it.mastered);
    } else if (activeTab === 'active_queue') {
      base = queueItems.filter((it) => !it.mastered);
    }
    if (familyFilter !== 'all') {
      base = base.filter((it) => it.errorGenomeTag === familyFilter);
    }
    return base;
  }, [queueItems, activeTab, familyFilter]);

  const displayedBaseline = useMemo(() => {
    const list =
      familyFilter === 'all'
        ? bundle.diagnosticBaselineDrills
        : bundle.diagnosticBaselineDrills.filter(
            (d) => d.errorGenomeId === familyFilter
          );
    return list.map((d) => ({
      ...d,
      permutedOptions: permuteCareerRecallOptions(
        d.options,
        `${d.itemKey}::baseline`
      ),
    }));
  }, [bundle.diagnosticBaselineDrills, familyFilter]);

  const handleReviewItem = async (params: {
    key: string;
    lessonId: string;
    itemKey: string;
    errorGenomeTag: CareerErrorGenomeId;
    currentIntervalIndex: number;
  }) => {
    const chosen = selectedAnswers[params.key];
    if (!chosen) return;
    const spokenRepairTranscript = verifiedRepairByKey[params.key];
    if (params.currentIntervalIndex === 3 && !spokenRepairTranscript) {
      showToast(
        'Final 14d Mastery Gate: Speak the 15s repaired line aloud to lock in permanent mastery.',
        'warn'
      );
      return;
    }
    setSubmittingKey(params.key);
    try {
      const res = await reviewCareerRecallItemAction({
        lessonId: params.lessonId,
        itemKey: params.itemKey,
        selectedAnswer: chosen,
        errorGenomeTag: params.errorGenomeTag,
        currentIntervalIndex: params.currentIntervalIndex,
        ...(spokenRepairTranscript ? { spokenRepairTranscript } : {}),
      });

      if (!res.ok) {
        showToast(res.error ?? 'Could not save recall check.', 'warn');
        return;
      }

      setFeedbackByKey((prev) => ({
        ...prev,
        [params.key]: {
          wasCorrect: res.wasCorrect,
          correctAnswer: res.correctAnswer,
          explanation: res.explanation,
          nextIntervalDays: res.nextIntervalDays,
          mastered: res.mastered,
        },
      }));

      setQueueItems((prev) =>
        prev.map((it) =>
          it.lessonId === params.lessonId && it.itemKey === params.itemKey
            ? {
                ...it,
                intervalIndex: res.nextIntervalIndex,
                intervalDays: res.nextIntervalDays,
                nextDueAt: res.nextDueAt,
                mastered: res.mastered,
                isDueNow: false,
              }
            : it
        )
      );

      showToast(
        res.wasCorrect
          ? res.mastered
            ? 'Error-Genome habit mastered (14d ladder complete)!'
            : `Correct — advanced to ${res.nextIntervalDays}-day spaced interval.`
          : 'Reset to 1-day interval for sharper reinforcement tomorrow.',
        res.wasCorrect ? 'success' : 'warn'
      );
    } finally {
      setSubmittingKey(null);
    }
  };

  return (
    <div className="career-hub-shell">
      {/* ── Spaced Vault Hero Banner ── */}
      <section
        className="career-hero-banner"
        data-tour="career-sim-header"
        aria-label="Spaced Career Error-Genome Vault Header"
      >
        <Link
          href={`/career?track=${bundle.activeTrack}`}
          className="career-back-link"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Back to Career Studio
        </Link>
        <div className="career-hero-top">
          <div className="career-hero-identity">
            <span className="career-gold-crest">
              C8-M1 · Spaced Career Error-Genome Vault (1d -&gt; 3d -&gt; 7d
              -&gt; 14d)
            </span>
            <h1 className="career-hero-title">
              Executive Habit Retention Vault for {studentFirstName}
            </h1>
            <p className="career-hero-subtitle">
              Eliminate recurring South Asian / L2 hiring traps across all 12
              EG-CAR families. Correct recalls climb 1d -&gt; 3d -&gt; 7d -&gt;
              14d; misses reset immediately to 1d.
            </p>
          </div>
          <div className="career-pills-row">
            <Link
              href={`/career/simulations/c8-m2?track=${bundle.activeTrack}`}
              className="btn btn-secondary btn-sm"
            >
              Launch Full 45m Loop (Form A)
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="career-hero-kpi-row">
          <div className="career-hero-kpi">
            <span className="career-hero-kpi-label">Due Right Now</span>
            <span className="career-hero-kpi-value">{metrics.dueNowCount}</span>
            <span className="career-hero-kpi-sub">Ready for review</span>
          </div>
          <div className="career-hero-kpi">
            <span className="career-hero-kpi-label">Active Queue</span>
            <span className="career-hero-kpi-value">
              {metrics.activeLearningCount}
            </span>
            <span className="career-hero-kpi-sub">Climbing 1d -&gt; 14d</span>
          </div>
          <div className="career-hero-kpi">
            <span className="career-hero-kpi-label">Mastered Habits</span>
            <span className="career-hero-kpi-value">
              {metrics.masteredCount}
            </span>
            <span className="career-hero-kpi-sub">Cleared 14d gate</span>
          </div>
          <div className="career-hero-kpi">
            <span className="career-hero-kpi-label">Baseline Drills</span>
            <span className="career-hero-kpi-value">12</span>
            <span className="career-hero-kpi-sub">All EG-CAR-01..12</span>
          </div>
        </div>
      </section>

      {/* ── Mode Tabs & 12-Family Error-Genome Filter Pills ── */}
      <section
        className="career-controls-card"
        data-tour="career-sim-nav"
        aria-label="Vault Queue Modes and Error-Genome Filters"
      >
        <div className="career-vault-mode-row" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'due_now'}
            className={`career-vault-mode-btn${activeTab === 'due_now' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('due_now')}
          >
            <Clock size={15} aria-hidden="true" />
            Due Now ({metrics.dueNowCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'active_queue'}
            className={`career-vault-mode-btn${activeTab === 'active_queue' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('active_queue')}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Active Queue ({metrics.activeLearningCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'baseline_12'}
            className={`career-vault-mode-btn${activeTab === 'baseline_12' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('baseline_12')}
          >
            <Award size={15} aria-hidden="true" />
            12-Family Diagnostic Baseline (12)
          </button>
        </div>

        <div className="career-family-filter-wrap">
          <span className="career-scope-pill">
            <Filter size={13} aria-hidden="true" />
            Filter EG-CAR Family:
          </span>
          <button
            type="button"
            className={`career-family-pill${familyFilter === 'all' ? ' is-active' : ''}`}
            onClick={() => setFamilyFilter('all')}
          >
            All 12 Families
          </button>
          {errorGenomeFamilies.map((fam) => {
            const count = metrics.byFamilyCount[fam.id] ?? 0;
            return (
              <button
                key={fam.id}
                type="button"
                className={`career-family-pill${familyFilter === fam.id ? ' is-active' : ''}`}
                onClick={() => setFamilyFilter(fam.id)}
              >
                {fam.code} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Active Recall Drills Workspace ── */}
      <section
        className="career-stage-panel"
        data-tour="career-sim-workspace"
        aria-label="Spaced Recall Drills"
      >
        <h2 className="career-stage-heading">
          {activeTab === 'baseline_12'
            ? 'Canonical 12-Family Error-Genome Baseline Drills'
            : activeTab === 'due_now'
              ? 'Items Due for Spaced Review Today'
              : 'All Active Learning Items'}
        </h2>

        {activeTab === 'baseline_12' ? (
          <div className="career-vault-cards-stack">
            {displayedBaseline.map((drill) => {
              const key = `base::${drill.itemKey}`;
              const fam = familyMetaById[drill.errorGenomeId];
              const picked = selectedAnswers[key];
              const fb = feedbackByKey[key];
              return (
                <div key={drill.itemKey} className="career-check-card">
                  <div className="career-pills-row">
                    <span className="career-code-pill">
                      {fam?.code ?? drill.errorGenomeId}
                    </span>
                    <span className="career-chip">{fam?.title}</span>
                    <span className="career-scope-pill">
                      Linked: {drill.moduleCode}
                    </span>
                  </div>
                  <p className="career-quote-text">{drill.question}</p>
                  <div className="career-options-stack">
                    {drill.permutedOptions.map((opt) => {
                      const isSel = picked === opt;
                      let cls = 'career-option-btn';
                      if (fb) {
                        if (opt === fb.correctAnswer) cls += ' is-correct';
                        else if (isSel) cls += ' is-wrong';
                      } else if (isSel) {
                        cls += ' is-selected';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={cls}
                          disabled={Boolean(fb)}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({
                              ...prev,
                              [key]: opt,
                            }))
                          }
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {fb && (
                    <div
                      className={`career-review-note ${fb.wasCorrect ? 'is-pass' : 'is-miss'}`}
                    >
                      <strong>
                        {fb.wasCorrect
                          ? `Verified (${fb.nextIntervalDays}d interval): `
                          : 'Reset to 1d Vault: '}
                      </strong>
                      {fb.explanation}
                    </div>
                  )}

                  {repairOpenByKey[key] && (
                    <SpokenRecallRepairWidget
                      vertical="career"
                      targetModelAnswer={drill.correctAnswer}
                      verifiedTranscript={verifiedRepairByKey[key]}
                      onRepairVerified={(transcript) =>
                        setVerifiedRepairByKey((prev) => ({
                          ...prev,
                          [key]: transcript,
                        }))
                      }
                    />
                  )}

                  <div className="career-footer-nav">
                    <div className="career-pills-row">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() =>
                          setRepairOpenByKey((prev) => ({
                            ...prev,
                            [key]: !prev[key],
                          }))
                        }
                      >
                        <Mic size={13} aria-hidden="true" />
                        <span>
                          {repairOpenByKey[key]
                            ? 'Hide 15s Spoken Repair'
                            : 'Practice 15s Spoken Repair'}
                        </span>
                      </button>
                      <Link
                        href={`/career/lessons/${drill.lessonId}?track=${bundle.activeTrack}`}
                        className="career-bridge-link"
                      >
                        <BookOpen size={13} aria-hidden="true" />
                        Open {drill.lessonId.toUpperCase()}
                      </Link>
                      <Link
                        href={`/lessons/${drill.coreBridgeLessonId}`}
                        className="career-bridge-link"
                      >
                        Core Bridge: {drill.coreBridgeLabel}
                      </Link>
                    </div>
                    {!fb && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!picked || submittingKey === key}
                        onClick={() =>
                          handleReviewItem({
                            key,
                            lessonId: drill.lessonId,
                            itemKey: drill.itemKey,
                            errorGenomeTag: drill.errorGenomeId,
                            currentIntervalIndex: 0,
                          })
                        }
                      >
                        {submittingKey === key ? (
                          <Loader2
                            size={14}
                            className="career-spin"
                            aria-hidden="true"
                          />
                        ) : null}
                        Check &amp; Schedule
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : displayedQueue.length === 0 ? (
          <div className="career-verdict-banner">
            <div className="career-verdict-headline">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>
                All caught up on this queue! Practice the 12-Family Diagnostic
                Baseline or launch a Full 45m Hiring Loop to stress-test fresh
                habits.
              </span>
            </div>
            <div className="career-pills-row">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setActiveTab('baseline_12')}
              >
                Open 12-Family Baseline Drills
              </button>
              <Link
                href={`/career/simulations/c8-m2?track=${bundle.activeTrack}`}
                className="btn btn-secondary btn-sm"
              >
                Launch 45m Hiring Loop (Form A)
              </Link>
            </div>
          </div>
        ) : (
          <div className="career-vault-cards-stack">
            {displayedQueue.map((item) => {
              const key = `q::${item.lessonId}::${item.itemKey}`;
              const fam = familyMetaById[item.errorGenomeTag];
              const picked = selectedAnswers[key];
              const fb = feedbackByKey[key];
              return (
                <div key={key} className="career-check-card">
                  <div className="career-pills-row">
                    <span className="career-code-pill">
                      {fam?.code ?? item.errorGenomeTag}
                    </span>
                    <span className="career-chip is-gold">
                      Step {item.intervalIndex + 1}/4 · {item.intervalDays}d
                      Interval
                    </span>
                    <span className="career-scope-pill">
                      {item.moduleCode} · {item.lessonTitle}
                    </span>
                  </div>
                  <p className="career-quote-text">{item.question}</p>
                  <div className="career-options-stack">
                    {item.options.map((opt) => {
                      const isSel = picked === opt;
                      let cls = 'career-option-btn';
                      if (fb) {
                        if (opt === fb.correctAnswer) cls += ' is-correct';
                        else if (isSel) cls += ' is-wrong';
                      } else if (isSel) {
                        cls += ' is-selected';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={cls}
                          disabled={Boolean(fb)}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({
                              ...prev,
                              [key]: opt,
                            }))
                          }
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {fb && (
                    <div
                      className={`career-review-note ${fb.wasCorrect ? 'is-pass' : 'is-miss'}`}
                    >
                      <strong>
                        {fb.wasCorrect
                          ? fb.mastered
                            ? 'Mastered (14d Complete): '
                            : `Advanced to ${fb.nextIntervalDays}d: `
                          : 'Reset to 1d: '}
                      </strong>
                      {fb.explanation}
                    </div>
                  )}

                  {(item.intervalIndex === 3 || repairOpenByKey[key]) && (
                    <SpokenRecallRepairWidget
                      vertical="career"
                      targetModelAnswer={item.correctAnswer}
                      isFinal14dGate={item.intervalIndex === 3}
                      verifiedTranscript={verifiedRepairByKey[key]}
                      onRepairVerified={(transcript) =>
                        setVerifiedRepairByKey((prev) => ({
                          ...prev,
                          [key]: transcript,
                        }))
                      }
                    />
                  )}

                  <div className="career-footer-nav">
                    <div className="career-pills-row">
                      {item.intervalIndex < 3 && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            setRepairOpenByKey((prev) => ({
                              ...prev,
                              [key]: !prev[key],
                            }))
                          }
                        >
                          <Mic size={13} aria-hidden="true" />
                          <span>
                            {repairOpenByKey[key]
                              ? 'Hide 15s Spoken Repair'
                              : 'Practice 15s Spoken Repair'}
                          </span>
                        </button>
                      )}
                      <Link
                        href={`/career/lessons/${item.lessonId}?track=${bundle.activeTrack}`}
                        className="career-bridge-link"
                      >
                        Review Lesson
                      </Link>
                      {item.coreBridgeLessonId && (
                        <Link
                          href={`/lessons/${item.coreBridgeLessonId}`}
                          className="career-bridge-link"
                        >
                          Core Repair: {item.coreBridgeLabel}
                        </Link>
                      )}
                    </div>
                    {!fb && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={
                          !picked ||
                          submittingKey === key ||
                          (item.intervalIndex === 3 &&
                            !verifiedRepairByKey[key])
                        }
                        onClick={() =>
                          handleReviewItem({
                            key,
                            lessonId: item.lessonId,
                            itemKey: item.itemKey,
                            errorGenomeTag: item.errorGenomeTag,
                            currentIntervalIndex: item.intervalIndex,
                          })
                        }
                      >
                        {submittingKey === key ? (
                          <Loader2
                            size={14}
                            className="career-spin"
                            aria-hidden="true"
                          />
                        ) : null}
                        Submit Review
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Error-Genome Family Summary Strip ── */}
      <section
        className="career-checker-card"
        data-tour="career-sim-scorecard"
        aria-label="Top Career Error-Genome Focus"
      >
        <h2 className="career-section-title">
          Spaced Retention Diagnostic Summary
        </h2>
        {metrics.topWeakFamilyId ? (
          <div className="career-verdict-banner is-fail">
            <div className="career-verdict-headline">
              <ShieldAlert size={18} aria-hidden="true" />
              <span>
                Highest-Priority Habit:{' '}
                {familyMetaById[metrics.topWeakFamilyId]?.code} —{' '}
                {familyMetaById[metrics.topWeakFamilyId]?.title}
              </span>
            </div>
            <p className="career-rule-text">
              {familyMetaById[metrics.topWeakFamilyId]?.microDrillRemedy}
            </p>
          </div>
        ) : (
          <p className="career-subtitle">
            Complete any C1–C6 90-second recall or C8 hiring loop simulation to
            populate personalized spaced-repetition items automatically.
          </p>
        )}
      </section>
    </div>
  );
}
