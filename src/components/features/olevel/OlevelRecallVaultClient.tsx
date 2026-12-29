'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Filter,
  Loader2,
  Mic,
  ShieldAlert,
} from 'lucide-react';
import { SpokenRecallRepairWidget } from '@/components/features/speaking/SpokenRecallRepairWidget';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { reviewOlevelRecallItemAction } from '@/lib/olevel/actions';
import {
  buildOlevelGenerativeRecallChallenge,
  evaluateOlevelGenerativeRecallRewrite,
} from '@/lib/olevel/dossier-evaluator';
import {
  permuteOlevelRecallOptions,
  summarizeOlevelRecallVaultMetrics,
} from '@/lib/olevel/recall-scheduler';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  OlevelDossierForgeEvaluation,
  OlevelErrorGenomeFamily,
  OlevelErrorGenomeId,
  OlevelRecallQueueItem,
  OlevelSimulationBundle,
} from '@/types/olevel';

interface OlevelRecallVaultClientProps {
  studentFirstName: string;
  bundle: OlevelSimulationBundle;
  errorGenomeFamilies: readonly OlevelErrorGenomeFamily[];
}

type VaultViewTab = 'due_now' | 'active_queue' | 'baseline_12';

interface DrillReviewFeedback {
  wasCorrect: boolean;
  correctAnswer: string;
  explanation: string;
  nextIntervalDays: number;
  mastered: boolean;
}

export function OlevelRecallVaultClient({
  studentFirstName,
  bundle,
  errorGenomeFamilies,
}: OlevelRecallVaultClientProps) {
  void studentFirstName;
  const { showToast } = useToast();

  const [queueItems, setQueueItems] = useState<OlevelRecallQueueItem[]>(
    bundle.recallQueue
  );
  const [activeTab, setActiveTab] = useState<VaultViewTab>(
    bundle.recallMetrics.dueNowCount > 0 ? 'due_now' : 'baseline_12'
  );
  const [familyFilter, setFamilyFilter] = useState<OlevelErrorGenomeId | 'all'>(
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
  const [generativeDraftByKey, setGenerativeDraftByKey] = useState<
    Record<string, string>
  >({});
  const [generativeEvalByKey, setGenerativeEvalByKey] = useState<
    Record<string, OlevelDossierForgeEvaluation | null>
  >({});

  const metrics = useMemo(
    () => summarizeOlevelRecallVaultMetrics(queueItems),
    [queueItems]
  );

  const familyMetaById = useMemo(() => {
    const map = {} as Record<OlevelErrorGenomeId, OlevelErrorGenomeFamily>;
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
      permutedOptions: permuteOlevelRecallOptions(
        d.options,
        `${d.itemKey}::baseline`
      ),
    }));
  }, [bundle.diagnosticBaselineDrills, familyFilter]);

  const retentionTone = getProgressTone(metrics.retentionScorePct);
  const ringR = 20;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset =
    ringCirc - (retentionTone.ringEffectivePct / 100) * ringCirc;

  const handleReviewItem = async (params: {
    key: string;
    lessonId: string;
    itemKey: string;
    errorGenomeTag: OlevelErrorGenomeId;
    currentIntervalIndex: number;
  }) => {
    const chosen = selectedAnswers[params.key];
    if (!chosen) return;
    const spokenRepairTranscript = verifiedRepairByKey[params.key];
    const requiresGenerativeGate =
      params.currentIntervalIndex === 1 || params.currentIntervalIndex === 2;
    const generativeDraft = (generativeDraftByKey[params.key] ?? '').trim();

    if (requiresGenerativeGate) {
      const localRewriteEval = evaluateOlevelGenerativeRecallRewrite(
        params.errorGenomeTag,
        generativeDraft
      );
      setGenerativeEvalByKey((prev) => ({
        ...prev,
        [params.key]: localRewriteEval,
      }));
      if (!generativeDraft || !localRewriteEval.passed) {
        showToast(
          localRewriteEval.feedback ||
            'Complete the 45-second generative sentence upgrade before advancing past the 3d/7d recall rung.',
          'warn'
        );
        return;
      }
    }

    if (params.currentIntervalIndex === 3 && !spokenRepairTranscript) {
      showToast(
        'Final 14d Mastery Gate: Speak or type the 15s repaired line aloud to graduate.',
        'warn'
      );
      return;
    }

    setSubmittingKey(params.key);
    try {
      const res = await reviewOlevelRecallItemAction({
        lessonId: params.lessonId,
        itemKey: params.itemKey,
        errorGenomeTag: params.errorGenomeTag,
        selectedAnswer: chosen,
        currentIntervalIndex: params.currentIntervalIndex,
        ...(spokenRepairTranscript ? { spokenRepairTranscript } : {}),
        ...(requiresGenerativeGate
          ? {
              generativeRewriteText: generativeDraft,
              requireGenerativeRewrite: true,
            }
          : {}),
      });

      if (!res.ok) {
        if (res.generativeEvaluation) {
          setGenerativeEvalByKey((prev) => ({
            ...prev,
            [params.key]: res.generativeEvaluation ?? null,
          }));
        }
        showToast(res.error ?? 'Could not save recall review.', 'warn');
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

      setQueueItems((prev) => {
        const exists = prev.some(
          (it) =>
            it.lessonId === params.lessonId && it.itemKey === params.itemKey
        );
        if (!exists) return prev;
        return prev.map((it) =>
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
        );
      });

      showToast(
        res.mastered
          ? '14-Day Spoken Mastery Locked! Error-Genome item graduated.'
          : res.wasCorrect
            ? `Correct! Advanced to ${res.nextIntervalDays}d spaced interval.`
            : 'Missed — reset to 1d spaced interval for active repair.',
        res.wasCorrect ? 'success' : 'warn'
      );
    } finally {
      setSubmittingKey(null);
    }
  };

  return (
    <div className="olevel-lesson-shell">
      {/* Unified Daylight "Units" Command Header */}
      <header className="olevel-vault-header" data-tour="olevel-sim-header">
        <div className="lesson-stage-top-links">
          <div className="lesson-stage-node-pills">
            <Link
              href={`/olevel?track=${bundle.selectedTrack}`}
              className="lesson-node-link"
            >
              <ArrowLeft size={13} aria-hidden="true" />
              <span>O-Level &amp; Board Studio · Mock Arena</span>
            </Link>
          </div>
          <Link
            href={`/olevel/simulations/ob8-m2?track=${bundle.selectedTrack}`}
            className="lesson-node-link"
          >
            <span>Open Timed Paper 1 Mock</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>

        <div className="olevel-vault-header-main">
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <SpeakUpCoachAvatar size={48} />
            <div>
              <h1 className="lesson-stage-heading">
                Spaced Exam Error-Genome Vault
              </h1>
              <p className="olevel-card-summary" style={{ marginTop: '4px' }}>
                Clear all 12 exam-habit families across the expanding 1d → 3d →
                7d → 14d ladder with a 15s spoken repair graduation gate.
              </p>
            </div>
          </div>

          <div className="olevel-vault-ring-box">
            <svg
              width="52"
              height="52"
              viewBox="0 0 52 52"
              aria-hidden="true"
              style={{ flexShrink: 0 }}
            >
              <circle
                cx="26"
                cy="26"
                r={ringR}
                fill="none"
                stroke={retentionTone.ringTrackHex}
                strokeWidth="5"
              />
              <circle
                cx="26"
                cy="26"
                r={ringR}
                fill="none"
                stroke={retentionTone.ringStrokeHex}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringCirc.toFixed(1)}
                strokeDashoffset={ringOffset.toFixed(1)}
                transform="rotate(-90 26 26)"
              />
              <text
                x="26"
                y="30"
                textAnchor="middle"
                fontFamily="var(--font-ibm-plex-mono), monospace"
                fontSize="12"
                fontWeight="800"
                fill={retentionTone.textHex}
              >
                {metrics.retentionScorePct}%
              </text>
            </svg>
            <div>
              <div className="olevel-box-label">Retention Health</div>
              <div className="olevel-card-title">
                {metrics.masteredCount}/{metrics.totalTracked || 12} Graduated
              </div>
            </div>
          </div>
        </div>

        <div className="olevel-vault-kpi-ribbon">
          <div className="olevel-vault-kpi-cell">
            <span className="olevel-box-label">Due Now</span>
            <span className="olevel-vault-kpi-val mono">
              {metrics.dueNowCount}
            </span>
          </div>
          <div className="olevel-vault-kpi-cell">
            <span className="olevel-box-label">Active Ladder</span>
            <span className="olevel-vault-kpi-val mono">
              {metrics.activeCount}
            </span>
          </div>
          <div className="olevel-vault-kpi-cell">
            <span className="olevel-box-label">14d Mastered</span>
            <span className="olevel-vault-kpi-val mono">
              {metrics.masteredCount}
            </span>
          </div>
          <div className="olevel-vault-kpi-cell">
            <span className="olevel-box-label">Retention Score</span>
            <span className="olevel-vault-kpi-val mono">
              {metrics.retentionScorePct}%
            </span>
          </div>
        </div>
      </header>

      {/* Vault View Switcher & 12-Family Error-Genome Filter */}
      <nav
        className="olevel-stage-panel"
        data-tour="olevel-sim-nav"
        aria-label="Spaced recall vault filters"
      >
        <div className="olevel-guided-path-row">
          <div className="olevel-dossier-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'due_now'}
              className={`olevel-dossier-tab${activeTab === 'due_now' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('due_now')}
            >
              <Clock size={14} aria-hidden="true" />
              <span>Due Now ({metrics.dueNowCount})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'active_queue'}
              className={`olevel-dossier-tab${activeTab === 'active_queue' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('active_queue')}
            >
              <ShieldAlert size={14} aria-hidden="true" />
              <span>Active Ladder 1d–14d ({metrics.activeCount})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'baseline_12'}
              className={`olevel-dossier-tab${activeTab === 'baseline_12' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('baseline_12')}
            >
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>All 12 Exam Habit Baseline Drills</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={14} aria-hidden="true" />
            <label htmlFor="olevel-genome-filter" className="olevel-box-label">
              Exam Habit:
            </label>
            <select
              id="olevel-genome-filter"
              className="olevel-sim-input"
              style={{ width: 'auto', minWidth: '185px' }}
              value={familyFilter}
              onChange={(e) =>
                setFamilyFilter(e.target.value as OlevelErrorGenomeId | 'all')
              }
            >
              <option value="all">All 12 Exam Habit Families</option>
              {errorGenomeFamilies.map((fam) => (
                <option key={fam.id} value={fam.id}>
                  {fam.title.replace(/\s*\([^)]*\)/g, '').slice(0, 38)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </nav>

      {/* Main Recall Deck Workspace */}
      <section
        className="olevel-stage-panel"
        data-tour="olevel-sim-workspace"
        aria-label="Error-Genome recall drills"
      >
        {activeTab !== 'baseline_12' ? (
          displayedQueue.length === 0 ? (
            <div className="olevel-stimulus-card">
              <h2 className="olevel-stage-heading">
                Zero Items Due in This Queue
              </h2>
              <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                Any missed rule from Diagnostic Triage, Units 1–6 lessons, or
                Timed Mock Papers automatically queues here at 1d. Meanwhile,
                you can sharpen all 12 exam-habit families in the Baseline 12
                deck below.
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setActiveTab('baseline_12')}
                >
                  <span>Open All 12 Exam Habit Baseline Drills →</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              {displayedQueue.map((item) => {
                const key = `${item.lessonId}::${item.itemKey}`;
                const fam = familyMetaById[item.errorGenomeTag];
                const chosen = selectedAnswers[key];
                const feedback = feedbackByKey[key];
                const isFinal14dGate = item.intervalIndex === 3;
                const isGenerativeRung =
                  item.intervalIndex === 1 || item.intervalIndex === 2;
                const generativeChallenge = isGenerativeRung
                  ? buildOlevelGenerativeRecallChallenge(item.errorGenomeTag)
                  : null;
                const generativeDraft = generativeDraftByKey[key] ?? '';
                const generativeEval = generativeEvalByKey[key] ?? null;
                const repairExpanded =
                  isFinal14dGate || Boolean(repairOpenByKey[key]);
                const repairVerified = Boolean(verifiedRepairByKey[key]);
                const targetDossierId = fam?.primaryDossierId ?? 'ob7-d1';

                return (
                  <article key={key} className="olevel-stimulus-card">
                    <div className="olevel-guided-path-row">
                      <div className="olevel-module-eyebrow">
                        <span className="olevel-policy-chip is-gold">
                          {fam
                            ? fam.title.replace(/\s*\([^)]*\)/g, '').trim()
                            : 'Exam Habit'}
                        </span>
                        <span className="olevel-policy-chip mono">
                          Rung {item.intervalIndex + 1}/4 ({item.intervalDays}d)
                        </span>
                        {isFinal14dGate ? (
                          <span className="olevel-prescribed-badge">
                            Final 14d Mastery Gate
                          </span>
                        ) : null}
                      </div>
                      <div className="olevel-module-eyebrow">
                        <Link
                          href={`/olevel/dossiers/${targetDossierId}`}
                          className="olevel-priority-path-chip"
                        >
                          <span>Open Dossier →</span>
                        </Link>
                        {!item.lessonId.startsWith('ob7-d') ? (
                          <Link
                            href={`/olevel/lessons/${item.lessonId}?track=${bundle.selectedTrack}`}
                            className="olevel-priority-path-chip"
                          >
                            <span>Review Source Lesson →</span>
                          </Link>
                        ) : null}
                      </div>
                    </div>

                    {fam ? (
                      <h2 className="olevel-stage-heading">{fam.title}</h2>
                    ) : null}
                    <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                      {item.promptText}
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      {item.options.map((opt) => {
                        const isPicked = chosen === opt;
                        const isRight = opt === item.correctAnswer;
                        const stateCls = feedback
                          ? isRight
                            ? ' is-correct'
                            : isPicked
                              ? ' is-wrong'
                              : ''
                          : isPicked
                            ? ' is-selected'
                            : '';
                        return (
                          <button
                            key={opt}
                            type="button"
                            className={`olevel-option-btn${stateCls}`}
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

                    {isGenerativeRung && generativeChallenge ? (
                      <div className="olevel-generative-recall-box">
                        <div className="olevel-guided-path-row">
                          <span className="olevel-box-label">
                            45-Second Generative Sentence Upgrade (Required for{' '}
                            {item.intervalDays}d Gate)
                          </span>
                          {generativeEval?.passed ? (
                            <span className="olevel-forge-mastered-pill">
                              Rewrite Ready ✓
                            </span>
                          ) : null}
                        </div>
                        <div className="olevel-trap-box">
                          <span className="olevel-box-label">
                            Flawed Habit Line
                          </span>
                          <p className="olevel-examiner-coaching-note">
                            {generativeChallenge.flawedDraftLine}
                          </p>
                        </div>
                        <p className="olevel-card-summary">
                          <strong>Tip:</strong>{' '}
                          {generativeChallenge.forgeSpec.coachingTip}
                        </p>
                        <textarea
                          className="olevel-script-textarea olevel-inline-repair-textarea"
                          aria-label={`45-second generative sentence upgrade for ${item.errorGenomeTag}`}
                          placeholder="Produce your own clean Band 5 sentence upgrade..."
                          value={generativeDraft}
                          onChange={(e) => {
                            const val = e.target.value;
                            setGenerativeDraftByKey((prev) => ({
                              ...prev,
                              [key]: val,
                            }));
                            if (generativeEval) {
                              setGenerativeEvalByKey((prev) => ({
                                ...prev,
                                [key]: null,
                              }));
                            }
                          }}
                        />
                        {generativeEval ? (
                          <div
                            className={`olevel-verdict-banner${generativeEval.passed ? '' : ' is-gap'}`}
                            role="status"
                          >
                            <div className="olevel-verdict-head">
                              <span>
                                {generativeEval.passed
                                  ? 'Generative Upgrade Verified ✓'
                                  : 'Refine Your Generative Upgrade'}
                              </span>
                            </div>
                            <p className="olevel-examiner-coaching-note">
                              {generativeEval.feedback}
                            </p>
                          </div>
                        ) : null}
                        <div>
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            disabled={generativeDraft.trim().length < 10}
                            onClick={() =>
                              setGenerativeEvalByKey((prev) => ({
                                ...prev,
                                [key]: evaluateOlevelGenerativeRecallRewrite(
                                  item.errorGenomeTag,
                                  generativeDraft
                                ),
                              }))
                            }
                          >
                            <span>Check Rewrite</span>
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {!isFinal14dGate ? (
                      <div>
                        <button
                          type="button"
                          className="btn btn-outline-teal btn-sm"
                          onClick={() =>
                            setRepairOpenByKey((prev) => ({
                              ...prev,
                              [key]: !prev[key],
                            }))
                          }
                        >
                          <Mic size={13} aria-hidden="true" />
                          <span>
                            {repairExpanded
                              ? 'Hide 15s Spoken Repair'
                              : 'Practice 15s Spoken Repair'}
                          </span>
                        </button>
                      </div>
                    ) : null}

                    {repairExpanded ? (
                      <SpokenRecallRepairWidget
                        vertical="olevel"
                        targetModelAnswer={item.correctAnswer}
                        isFinal14dGate={isFinal14dGate}
                        verifiedTranscript={verifiedRepairByKey[key]}
                        onRepairVerified={(transcript) =>
                          setVerifiedRepairByKey((prev) => ({
                            ...prev,
                            [key]: transcript,
                          }))
                        }
                      />
                    ) : null}

                    {feedback ? (
                      <div
                        className={`olevel-verdict-banner${feedback.wasCorrect ? '' : ' is-gap'}`}
                        role="status"
                      >
                        <div className="olevel-verdict-head">
                          <span>
                            {feedback.mastered
                              ? '14d Graduated & Mastered ✓'
                              : feedback.wasCorrect
                                ? `Advanced to ${feedback.nextIntervalDays}d Interval ✓`
                                : 'Reset to 1d Interval for Active Repair'}
                          </span>
                        </div>
                        <p
                          className="olevel-card-summary"
                          style={{ color: 'inherit' }}
                        >
                          {feedback.explanation}
                        </p>
                      </div>
                    ) : null}

                    <div className="olevel-card-footer">
                      <span className="olevel-card-summary">
                        {isFinal14dGate && !repairVerified
                          ? 'Complete the 15s Spoken Repair above to unlock 14d graduation.'
                          : 'Confirm your choice to advance the spaced schedule.'}
                      </span>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={
                          !chosen ||
                          submittingKey === key ||
                          (isFinal14dGate && !repairVerified)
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
                          <Loader2 size={14} aria-hidden="true" />
                        ) : null}
                        <span>
                          {isFinal14dGate
                            ? 'Graduate 14d Mastery ✓'
                            : 'Check & Schedule Next Review'}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h2 className="olevel-stage-heading">
              All 12 Canonical Exam-Habit Baseline Drills
            </h2>
            {displayedBaseline.map((drill) => {
              const key = `baseline::${drill.itemKey}`;
              const chosen = selectedAnswers[key];
              const feedback = feedbackByKey[key];
              const repairExpanded = Boolean(repairOpenByKey[key]);
              const drillFamily = familyMetaById[drill.errorGenomeId];
              return (
                <article key={key} className="olevel-stimulus-card">
                  <div className="olevel-guided-path-row">
                    <div className="olevel-module-eyebrow">
                      <span className="olevel-policy-chip is-gold">
                        {drillFamily
                          ? drillFamily.title.replace(/\s*\([^)]*\)/g, '').trim()
                          : drill.domainLabel}
                      </span>
                      <span className="olevel-policy-chip">
                        {drill.domainLabel}
                      </span>
                    </div>
                    <div className="olevel-module-eyebrow">
                      <Link
                        href={`/olevel/dossiers/${drillFamily?.primaryDossierId ?? 'ob7-d1'}`}
                        className="olevel-priority-path-chip"
                      >
                        <span>Open Dossier →</span>
                      </Link>
                      <Link
                        href={`/olevel/lessons/${drill.lessonId}?track=${bundle.selectedTrack}`}
                        className="olevel-priority-path-chip"
                      >
                        <span>Drill {drill.lessonId.toUpperCase()} →</span>
                      </Link>
                    </div>
                  </div>

                  <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                    {drill.scenarioPrompt}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    {drill.permutedOptions.map((opt) => {
                      const isPicked = chosen === opt;
                      const isRight = opt === drill.correctAnswer;
                      const stateCls = feedback
                        ? isRight
                          ? ' is-correct'
                          : isPicked
                            ? ' is-wrong'
                            : ''
                        : isPicked
                          ? ' is-selected'
                          : '';
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`olevel-option-btn${stateCls}`}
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

                  <div>
                    <button
                      type="button"
                      className="btn btn-outline-teal btn-sm"
                      onClick={() =>
                        setRepairOpenByKey((prev) => ({
                          ...prev,
                          [key]: !prev[key],
                        }))
                      }
                    >
                      <Mic size={13} aria-hidden="true" />
                      <span>
                        {repairExpanded
                          ? 'Hide 15s Spoken Repair'
                          : 'Practice 15s Spoken Repair'}
                      </span>
                    </button>
                  </div>

                  {repairExpanded ? (
                    <SpokenRecallRepairWidget
                      vertical="olevel"
                      targetModelAnswer={drill.correctAnswer}
                      verifiedTranscript={verifiedRepairByKey[key]}
                      onRepairVerified={(transcript) =>
                        setVerifiedRepairByKey((prev) => ({
                          ...prev,
                          [key]: transcript,
                        }))
                      }
                    />
                  ) : null}

                  {feedback ? (
                    <div
                      className={`olevel-verdict-banner${feedback.wasCorrect ? '' : ' is-gap'}`}
                      role="status"
                    >
                      <div className="olevel-verdict-head">
                        <span>
                          {feedback.wasCorrect
                            ? `Locked into ${feedback.nextIntervalDays}d Spaced Ladder ✓`
                            : 'Seeded at 1d Interval for Tomorrow’s Recall'}
                        </span>
                      </div>
                      <p
                        className="olevel-card-summary"
                        style={{ color: 'inherit' }}
                      >
                        {feedback.explanation}
                      </p>
                    </div>
                  ) : null}

                  <div className="olevel-card-footer">
                    <span className="olevel-card-summary">
                      Submitting records this family directly into your 1d–14d
                      Vault.
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={!chosen || submittingKey === key}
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
                        <Loader2 size={14} aria-hidden="true" />
                      ) : null}
                      <span>Verify &amp; Log to Vault</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
