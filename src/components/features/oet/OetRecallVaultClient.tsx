'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Layers,
  Mic,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { SpokenRecallRepairWidget } from '@/components/features/speaking/SpokenRecallRepairWidget';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { submitOetRecallVaultReviewAction } from '@/lib/oet/actions';
import {
  OET_CANONICAL_ERROR_GENOME_IDS,
  permuteOetRecallOptions,
  summarizeOetRecallVaultMetrics,
} from '@/lib/oet/recall-scheduler';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  OetErrorGenomeFamily,
  OetErrorGenomeId,
  OetRecallQueueItem,
  OetSimulationBundle,
} from '@/types/oet';

interface OetRecallVaultClientProps {
  studentFirstName: string;
  bundle: OetSimulationBundle;
  errorGenomeFamilies: readonly OetErrorGenomeFamily[];
}

type VaultTab = 'queue' | 'diagnostic' | 'matrix';

interface ReviewFeedback {
  wasCorrect: boolean;
  nextIntervalDays: number;
  mastered: boolean;
  expectedAnswer: string;
  explanation: string;
}

export function OetRecallVaultClient({
  studentFirstName,
  bundle,
  errorGenomeFamilies,
}: OetRecallVaultClientProps) {
  const { showToast } = useToast();
  const [isSaving, startTransition] = useTransition();

  const [vaultItems, setVaultItems] = useState<OetRecallQueueItem[]>(
    bundle.recallVaultItems ?? []
  );
  const diagnosticDrills = useMemo(
    () => bundle.diagnosticBaselineDrills ?? [],
    [bundle.diagnosticBaselineDrills]
  );

  const [activeTab, setActiveTab] = useState<VaultTab>(
    (bundle.recallVaultItems ?? []).length > 0 ? 'queue' : 'diagnostic'
  );
  const [selectedFamily, setSelectedFamily] = useState<
    'all' | OetErrorGenomeId
  >('all');
  const [selectedChoiceById, setSelectedChoiceById] = useState<
    Record<string, string>
  >({});
  const [feedbackById, setFeedbackById] = useState<
    Record<string, ReviewFeedback>
  >({});
  const [repairOpenById, setRepairOpenById] = useState<Record<string, boolean>>(
    {}
  );
  const [verifiedRepairById, setVerifiedRepairById] = useState<
    Record<string, string>
  >({});

  const familyById = useMemo(() => {
    const map: Record<string, OetErrorGenomeFamily> = {};
    for (const fam of errorGenomeFamilies) {
      map[fam.id] = fam;
    }
    return map;
  }, [errorGenomeFamilies]);

  const metrics = useMemo(
    () => summarizeOetRecallVaultMetrics(vaultItems),
    [vaultItems]
  );

  const topWeakFamily = metrics.topWeakFamilyId
    ? familyById[metrics.topWeakFamilyId]
    : null;

  const displayedItems = useMemo(() => {
    const source = activeTab === 'queue' ? vaultItems : diagnosticDrills;
    if (selectedFamily === 'all') return source;
    return source.filter((item) => item.errorGenomeTag === selectedFamily);
  }, [activeTab, vaultItems, diagnosticDrills, selectedFamily]);

  const spiralBridges = useMemo(
    () => Object.values(bundle.spiralBridgeLookup).slice(0, 4),
    [bundle.spiralBridgeLookup]
  );

  function handleSubmitReview(item: OetRecallQueueItem) {
    const chosen = selectedChoiceById[item.id];
    if (!chosen) {
      showToast('Select an answer choice before checking this card.', 'warn');
      return;
    }

    const spokenRepairTranscript = verifiedRepairById[item.id];
    if (item.intervalIndex === 3 && !item.mastered && !spokenRepairTranscript) {
      showToast(
        'Final 14d Mastery Gate: Speak the 15s repaired line aloud to lock in permanent mastery.',
        'warn'
      );
      return;
    }

    startTransition(async () => {
      const res = await submitOetRecallVaultReviewAction({
        itemId: item.id,
        lessonId: item.lessonId,
        itemKey: item.itemKey,
        errorGenomeTag: item.errorGenomeTag,
        currentIntervalIndex: item.intervalIndex,
        selectedAnswer: chosen,
        expectedAnswer: item.correctAnswer,
        ...(spokenRepairTranscript ? { spokenRepairTranscript } : {}),
      });

      if (!res.ok) {
        showToast(res.error ?? 'Could not save spaced recall review.', 'warn');
        return;
      }

      setFeedbackById((prev) => ({
        ...prev,
        [item.id]: {
          wasCorrect: res.wasCorrect,
          nextIntervalDays: res.nextIntervalDays,
          mastered: res.mastered,
          expectedAnswer: item.correctAnswer,
          explanation: item.explanation,
        },
      }));

      setVaultItems((prev) => {
        const updatedItem: OetRecallQueueItem = {
          ...item,
          intervalIndex: res.nextIntervalIndex,
          intervalDays: res.nextIntervalDays,
          nextDueAt: res.nextDueAt,
          lastReviewedAt: new Date().toISOString(),
          mastered: res.mastered,
          isDueNow: false,
        };
        const existsIdx = prev.findIndex(
          (entry) =>
            entry.lessonId === item.lessonId && entry.itemKey === item.itemKey
        );
        if (existsIdx >= 0) {
          const copy = [...prev];
          copy[existsIdx] = updatedItem;
          return copy;
        }
        return [updatedItem, ...prev];
      });

      showToast(
        res.wasCorrect
          ? res.mastered
            ? 'Clinical habit mastered (14d+ retention confirmed)!'
            : `Correct! Next spaced check scheduled in ${res.nextIntervalDays} days.`
          : 'Logged for active repair — interval reset to 1 day.',
        res.wasCorrect ? 'success' : 'warn'
      );
    });
  }

  const retentionPct =
    metrics.totalQueued > 0
      ? Math.round((metrics.masteredCount / metrics.totalQueued) * 100)
      : 0;
  const retentionTone = getProgressTone(retentionPct);
  const ringR = 20;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - retentionPct / 100);

  return (
    <div className="oet-hub-shell oet-sim-shell">
      {/* Unified "Units" Daylight Top Navigation */}
      <div className="lesson-stage-top-links">
        <div className="lesson-stage-node-pills">
          <Link href="/oet" className="lesson-node-link">
            <ArrowLeft size={13} aria-hidden="true" />
            <span>OET Healthcare · O8 Arena</span>
          </Link>
        </div>
        <div className="oet-sim-top-pills">
          <span
            className="badge badge-stage-prominent"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          >
            <BrainCircuit size={13} aria-hidden="true" />
            <span>O8-M1 · Spaced Error-Genome Vault</span>
          </span>
          <span className="badge badge-gold mono">1d → 3d → 7d → 14d</span>
        </div>
      </div>

      {/* Unified Daylight Command Card & 4-Cell Metric Ribbon */}
      <header
        className="mualim-card oet-sim-command-card"
        data-tour="oet-sim-header"
      >
        <div className="oet-sim-command-top">
          <div className="oet-sim-command-identity">
            <SpeakUpCoachAvatar size={44} variant="natural" />
            <div>
              <h1 className="lesson-stage-heading">{bundle.slot.title}</h1>
              <p className="oet-sim-command-sub">
                Assalam-o-Alaikum, {studentFirstName}. Eliminate recurring
                Grade C+ clinical habits across all 12 Error-Genome families on
                an expanding 1d → 3d → 7d → 14d ladder.
              </p>
            </div>
          </div>

          <div className="oet-sim-command-right">
            <div
              className="oet-vault-retention-ring-box"
              aria-label={`Spaced vault mastery ${retentionPct}%`}
            >
              <svg
                width="44"
                height="44"
                viewBox="0 0 52 52"
                aria-hidden="true"
                style={{ flexShrink: 0 }}
              >
                <circle
                  cx="26"
                  cy="26"
                  r={ringR}
                  fill="none"
                  stroke="#E2E8F0"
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
                  strokeDasharray={ringC}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 26 26)"
                />
                <text
                  x="26"
                  y="30"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="800"
                  fill="#0F172A"
                >
                  {retentionPct}%
                </text>
              </svg>
              <div className="oet-vault-ring-meta">
                <span className="oet-vault-ring-label">14d Retention</span>
                <strong className="mono oet-vault-ring-val">
                  {metrics.masteredCount}/{metrics.totalQueued} Mastered
                </strong>
              </div>
            </div>

            <Link
              href="/oet/simulations/o8-m4"
              className="btn btn-primary btn-sm"
              style={{ flexShrink: 0 }}
            >
              <span>Launch 15m Part A Blitz →</span>
            </Link>
          </div>
        </div>

        <div className="oet-vault-kpi-ribbon">
          <div className="oet-vault-kpi-cell is-due">
            <span className="oet-vault-kpi-label">Due Now</span>
            <strong className="oet-vault-kpi-val mono">
              {metrics.dueNowCount} Cards
            </strong>
            <span className="oet-vault-kpi-sub">
              Ready for immediate closed-book review
            </span>
          </div>
          <div className="oet-vault-kpi-cell is-active">
            <span className="oet-vault-kpi-label">Active 1d–14d Queue</span>
            <strong className="oet-vault-kpi-val mono">
              {metrics.activeLearningCount} Active
            </strong>
            <span className="oet-vault-kpi-sub">
              {metrics.totalQueued} total items logged across O1–O8
            </span>
          </div>
          <div className="oet-vault-kpi-cell is-mastered">
            <span className="oet-vault-kpi-label">Mastered (14d+)</span>
            <strong className="oet-vault-kpi-val mono">
              {metrics.masteredCount} Mastered
            </strong>
            <span className="oet-vault-kpi-sub">
              Cleared all 4 spaced intervals cleanly
            </span>
          </div>
          <div className="oet-vault-kpi-cell is-focus">
            <span className="oet-vault-kpi-label">Top Focus Family</span>
            <strong className="oet-vault-kpi-val">
              {topWeakFamily ? topWeakFamily.code : 'All Balanced'}
            </strong>
            <span className="oet-vault-kpi-sub">
              {topWeakFamily
                ? topWeakFamily.title
                : 'Run the 12-family diagnostic sprint below'}
            </span>
          </div>
        </div>
      </header>

      {/* Queue Mode Tabs & 12-Family Error-Genome Filter Bar */}
      <section className="oet-controls-card" data-tour="oet-sim-nav">
        <div
          className="oet-sim-tab-bar"
          role="tablist"
          aria-label="Error-Genome Vault sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'queue'}
            className={`oet-sim-tab-btn${activeTab === 'queue' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('queue')}
          >
            <Clock size={15} aria-hidden="true" />
            <span>Due &amp; Active Queue ({vaultItems.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'diagnostic'}
            className={`oet-sim-tab-btn${activeTab === 'diagnostic' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('diagnostic')}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>
              12-Family Clinical Diagnostic Drill ({diagnosticDrills.length})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'matrix'}
            className={`oet-sim-tab-btn${activeTab === 'matrix' ? ' is-active' : ''}`}
            onClick={() => setActiveTab('matrix')}
          >
            <Layers size={15} aria-hidden="true" />
            <span>12 Error-Genome Reference Matrix</span>
          </button>
        </div>

        {activeTab !== 'matrix' ? (
          <div
            className="oet-genome-filter-row"
            role="group"
            aria-label="Filter cards by Error-Genome family"
          >
            <button
              type="button"
              className={`oet-genome-pill${selectedFamily === 'all' ? ' is-active' : ''}`}
              onClick={() => setSelectedFamily('all')}
            >
              All 12 Families
            </button>
            {OET_CANONICAL_ERROR_GENOME_IDS.map((famId) => {
              const fam = familyById[famId];
              const count =
                activeTab === 'queue'
                  ? metrics.byFamilyCount[famId]
                  : diagnosticDrills.filter((d) => d.errorGenomeTag === famId)
                      .length;
              return (
                <button
                  key={famId}
                  type="button"
                  className={`oet-genome-pill${selectedFamily === famId ? ' is-active' : ''}`}
                  onClick={() => setSelectedFamily(famId)}
                >
                  <span className="mono">{fam?.code ?? famId}</span>
                  <span>({count})</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </section>

      {/* Active Spaced Recall Workspace */}
      <section className="oet-sim-workspace-card" data-tour="oet-sim-workspace">
        {activeTab === 'matrix' ? (
          <div className="oet-genome-matrix-grid">
            {errorGenomeFamilies.map((fam) => {
              const queued = metrics.byFamilyCount[fam.id] ?? 0;
              return (
                <article key={fam.id} className="oet-genome-matrix-card">
                  <div className="oet-module-eyebrow">
                    <span className="oet-module-code-pill mono">
                      {fam.code}
                    </span>
                    <span className="oet-scope-pill">{fam.subTestTag}</span>
                    <span className="oet-cutoff-chip mono">
                      {queued} Queued
                    </span>
                  </div>
                  <div className="oet-lesson-card-title">{fam.title}</div>
                  <p className="oet-lesson-card-summary">
                    <strong>Diagnostic Pattern:</strong> {fam.diagnosticPattern}
                  </p>
                  <p className="oet-lesson-card-summary">
                    <strong>Grade B+ Remedy:</strong> {fam.microDrillRemedy}
                  </p>
                  <div className="oet-criteria-row">
                    {fam.criterionCodes.map((code) => (
                      <span key={code} className="oet-criterion-chip mono">
                        {code}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="oet-empty-vault-card">
            <ShieldCheck size={30} aria-hidden="true" color="#065F46" />
            <h2 className="oet-checker-title">
              {selectedFamily === 'all'
                ? 'Your Spaced Error-Genome Queue Is Clear'
                : 'No Queued Cards in This Error-Genome Family'}
            </h2>
            <p className="oet-module-subtitle">
              Missed items from O1–O6 Genome Recall sprints, Writing/Speaking
              studios, and O8 Full Mocks flow here automatically. You can run
              the 12-Family Clinical Diagnostic Drill right now to stress-test
              all 12 habits.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setSelectedFamily('all');
                setActiveTab('diagnostic');
              }}
            >
              <span>Open 12-Family Clinical Diagnostic Drill</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="oet-vault-cards-stack">
            {displayedItems.map((item, idx) => {
              const fam = familyById[item.errorGenomeTag];
              const permutedOptions = permuteOetRecallOptions(
                item.options,
                `${item.id}:${item.intervalIndex}:${item.lastReviewedAt ?? 'init'}`
              );
              const selected = selectedChoiceById[item.id] ?? '';
              const feedback = feedbackById[item.id];

              return (
                <article key={item.id} className="oet-vault-question-card">
                  <div className="oet-module-eyebrow">
                    <span className="oet-module-code-pill mono">
                      CARD {idx + 1} · {fam?.code ?? item.errorGenomeTag}
                    </span>
                    <span className="oet-scope-pill">
                      {item.sourceLessonTitle}
                    </span>
                    <span className="oet-cutoff-chip mono">
                      {item.mastered
                        ? 'Mastered (14d+)'
                        : `Interval: ${item.intervalDays}d`}
                    </span>
                    {item.isDueNow && !item.mastered ? (
                      <span className="oet-cutoff-chip is-gold">Due Now</span>
                    ) : null}
                  </div>

                  <p className="oet-vault-question-text">{item.question}</p>

                  <div
                    className="oet-vault-options-grid"
                    role="radiogroup"
                    aria-label={`Answer choices for ${item.itemKey}`}
                  >
                    {permutedOptions.map((opt) => {
                      const isChosen = selected === opt;
                      const isCorrectReveal =
                        feedback !== undefined &&
                        opt === feedback.expectedAnswer;
                      const isWrongReveal =
                        feedback !== undefined &&
                        isChosen &&
                        opt !== feedback.expectedAnswer;
                      return (
                        <button
                          key={opt}
                          type="button"
                          role="radio"
                          aria-checked={isChosen}
                          disabled={isSaving}
                          className={`oet-vault-option-btn${isChosen ? ' is-selected' : ''}${isCorrectReveal ? ' is-correct' : ''}${isWrongReveal ? ' is-wrong' : ''}`}
                          onClick={() =>
                            setSelectedChoiceById((prev) => ({
                              ...prev,
                              [item.id]: opt,
                            }))
                          }
                        >
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {(item.intervalIndex === 3 && !item.mastered) ||
                  repairOpenById[item.id] ? (
                    <SpokenRecallRepairWidget
                      vertical="oet"
                      targetModelAnswer={item.correctAnswer}
                      isFinal14dGate={
                        item.intervalIndex === 3 && !item.mastered
                      }
                      verifiedTranscript={verifiedRepairById[item.id]}
                      onRepairVerified={(transcript) =>
                        setVerifiedRepairById((prev) => ({
                          ...prev,
                          [item.id]: transcript,
                        }))
                      }
                    />
                  ) : null}

                  <div className="oet-vault-card-actions">
                    {!(item.intervalIndex === 3 && !item.mastered) ? (
                      <button
                        type="button"
                        className="btn btn-outline-teal btn-sm"
                        onClick={() =>
                          setRepairOpenById((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                      >
                        <Mic size={14} aria-hidden="true" />
                        <span>
                          {repairOpenById[item.id]
                            ? 'Hide 15s Spoken Repair'
                            : 'Practice 15s Spoken Repair'}
                        </span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={
                        isSaving ||
                        !selected ||
                        (item.intervalIndex === 3 &&
                          !item.mastered &&
                          !verifiedRepairById[item.id])
                      }
                      onClick={() => handleSubmitReview(item)}
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      <span>
                        {feedback
                          ? 'Re-Verify & Reschedule'
                          : 'Verify & Schedule Next Interval'}
                      </span>
                    </button>
                  </div>

                  {feedback ? (
                    <div
                      className={`oet-verdict-banner${feedback.wasCorrect ? '' : ' is-fail'}`}
                      role="status"
                    >
                      <div className="oet-verdict-headline">
                        {feedback.wasCorrect ? (
                          <CheckCircle2 size={17} aria-hidden="true" />
                        ) : (
                          <XCircle size={17} aria-hidden="true" />
                        )}
                        <span>
                          {feedback.wasCorrect
                            ? feedback.mastered
                              ? 'Mastered! Cleared the 14-day clinical retention rung.'
                              : `Verified! Scheduled next spaced check in ${feedback.nextIntervalDays} days.`
                            : 'Reset to 1-day spaced review so this rule locks in cleanly.'}
                        </span>
                      </div>
                      <p className="oet-regulator-rule-text">
                        {feedback.explanation}
                      </p>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Retention Scorecard, Core Spiral Bridges & Next Arena Actions */}
      <section className="oet-checker-card" data-tour="oet-sim-scorecard">
        <div className="oet-checker-head">
          <div>
            <h2 className="oet-checker-title">
              Core SpeakUp Spiral Bridges &amp; Arena Readiness
            </h2>
            <p className="oet-module-subtitle">
              Jump directly to matched Core Units 1–24 foundation refreshers or
              launch timed OET simulations below.
            </p>
          </div>
          <div className="oet-sim-quick-links">
            <Link
              href={`/oet/simulations/${bundle.activeProfession === 'nursing' ? 'o8-m3' : 'o8-m2'}`}
              className="btn btn-primary btn-sm"
            >
              <Stethoscope size={14} aria-hidden="true" />
              <span>
                Launch Full 185m{' '}
                {bundle.activeProfession === 'nursing' ? 'Nursing' : 'Medicine'}{' '}
                Mock
              </span>
            </Link>
            <Link
              href="/oet/simulations/o8-m5"
              className="btn btn-outline-teal btn-sm"
            >
              <span>45m Writing Gauntlet</span>
            </Link>
            <Link
              href="/oet/simulations/o8-m6"
              className="btn btn-outline-teal btn-sm"
            >
              <span>20m Dual OSCE</span>
            </Link>
          </div>
        </div>

        <div className="oet-spiral-bridges-grid">
          {spiralBridges.map((bridge) => (
            <Link
              key={bridge.coreLessonId}
              href={`/lessons/${bridge.coreLessonId}`}
              className="oet-spiral-bridge-link"
            >
              <span className="oet-scope-pill mono">
                Unit {bridge.coreUnitNumber}
              </span>
              <span className="oet-spiral-bridge-title">
                {bridge.coreLessonTitle}
              </span>
              <span className="oet-spiral-bridge-sub">
                {bridge.coreUnitTitle} →
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
