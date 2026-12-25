'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  Mic,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { SpokenRecallRepairWidget } from '@/components/features/speaking/SpokenRecallRepairWidget';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import {
  dispatchFluencyXpUpdate,
  subscribeLabSignOut,
} from '@/lib/events/student-events';
import {
  reviewIeltsSpacedRecallBatchAction,
  type IeltsSpacedRecallReviewItemOutcome,
  type ReviewIeltsSpacedRecallBatchResult,
} from '@/lib/ielts/actions';
import {
  formatIeltsErrorGenomeFamilyLabel,
  partitionIeltsRecallQueue,
  permuteRecallOptionsDeterministic,
  SPACED_RECALL_INTERVALS_DAYS,
} from '@/lib/ielts/recall-scheduler';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import type {
  IeltsAssembledMockSimulationBundle,
  IeltsRecallVaultCardItem,
  IeltsSpiralBridgeRef,
} from '@/types/ielts';

interface IeltsRecallVaultClientProps {
  studentFirstName: string;
  bundle: IeltsAssembledMockSimulationBundle;
}

type VaultDeckMode = 'due_now' | 'all_active' | 'diagnostic';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function IeltsRecallVaultClient({
  studentFirstName,
  bundle,
}: IeltsRecallVaultClientProps) {
  const { showToast } = useToast();
  const [vaultItems, setVaultItems] = useState<IeltsRecallVaultCardItem[]>(
    () => bundle.queuedVaultItems ?? []
  );
  const diagnosticItems = useMemo(
    () => bundle.diagnosticSeedItems ?? [],
    [bundle.diagnosticSeedItems]
  );

  const partitioned = useMemo(
    () => partitionIeltsRecallQueue(vaultItems),
    [vaultItems]
  );

  const [deckMode, setDeckMode] = useState<VaultDeckMode>(() => {
    const initialQueue = partitionIeltsRecallQueue(
      bundle.queuedVaultItems ?? []
    );
    if (initialQueue.dueNow.length > 0) return 'due_now';
    if (initialQueue.upcoming.length > 0) return 'all_active';
    return 'diagnostic';
  });

  const [selectedFamilyFilter, setSelectedFamilyFilter] =
    useState<string>('ALL');
  const [retryCycle, setRetryCycle] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, string>
  >({});
  const [repairOpenByKey, setRepairOpenByKey] = useState<
    Record<string, boolean>
  >({});
  const [verifiedRepairByKey, setVerifiedRepairByKey] = useState<
    Record<string, string>
  >({});
  const [batchResult, setBatchResult] =
    useState<ReviewIeltsSpacedRecallBatchResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(240);
  const [isClockRunning, setIsClockRunning] = useState<boolean>(false);
  const [isSubmitting, startSubmitting] = useTransition();

  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      stopSpeechPlayback();
      setSelectedFamilyFilter('ALL');
      setRetryCycle(0);
      setSelectedAnswers({});
      setBatchResult(null);
      setIsClockRunning(false);
    });
    return () => {
      unsub();
      stopSpeechPlayback();
    };
  }, []);

  useEffect(() => {
    if (!isClockRunning) return;
    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          setIsClockRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(timerId);
    };
  }, [isClockRunning]);

  const baseDeck = useMemo<IeltsRecallVaultCardItem[]>(() => {
    if (deckMode === 'due_now') {
      return partitioned.dueNow;
    }
    if (deckMode === 'all_active') {
      return [...partitioned.dueNow, ...partitioned.upcoming];
    }
    return diagnosticItems;
  }, [deckMode, diagnosticItems, partitioned.dueNow, partitioned.upcoming]);

  const modeFamilyEntries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of baseDeck) {
      counts.set(card.errorGenomeTag, (counts.get(card.errorGenomeTag) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort(
      (a, b) =>
        b[1] - a[1] ||
        formatIeltsErrorGenomeFamilyLabel(a[0]).localeCompare(
          formatIeltsErrorGenomeFamilyLabel(b[0])
        )
    );
  }, [baseDeck]);

  const activeDeck = useMemo<IeltsRecallVaultCardItem[]>(() => {
    if (selectedFamilyFilter === 'ALL') {
      return baseDeck;
    }
    const filtered = baseDeck.filter(
      (card) => card.errorGenomeTag === selectedFamilyFilter
    );
    return filtered.length > 0 ? filtered : baseDeck;
  }, [baseDeck, selectedFamilyFilter]);

  const recurringDay1Patterns = useMemo(() => {
    const byFamily = new Map<
      string,
      { count: number; bridges: Map<string, IeltsSpiralBridgeRef> }
    >();
    for (const item of vaultItems) {
      if (item.mastered || item.intervalIndex !== 0) continue;
      const entry = byFamily.get(item.errorGenomeTag) ?? {
        count: 0,
        bridges: new Map<string, IeltsSpiralBridgeRef>(),
      };
      entry.count += 1;
      for (const b of item.spiralBridges) {
        entry.bridges.set(b.coreLessonId, b);
      }
      byFamily.set(item.errorGenomeTag, entry);
    }
    return Array.from(byFamily.entries())
      .filter(([, info]) => info.count >= 2)
      .map(([familyId, info]) => ({
        familyId,
        count: info.count,
        bridges: Array.from(info.bridges.values()),
      }));
  }, [vaultItems]);

  const answeredCount = useMemo(
    () =>
      activeDeck.filter((card) => {
        const key = `${card.lessonId}::${card.itemKey}`;
        return Boolean(selectedAnswers[key]);
      }).length,
    [activeDeck, selectedAnswers]
  );

  const outcomesByCompositeKey = useMemo(() => {
    const map: Record<string, IeltsSpacedRecallReviewItemOutcome> = {};
    for (const outcome of batchResult?.outcomes ?? []) {
      map[`${outcome.lessonId}::${outcome.itemKey}`] = outcome;
    }
    return map;
  }, [batchResult]);

  const errorTagEntries = useMemo(
    () =>
      Object.entries(partitioned.activeByErrorTag).sort((a, b) => b[1] - a[1]),
    [partitioned.activeByErrorTag]
  );

  const resolveBridgeLabel = (bridge: IeltsSpiralBridgeRef): string => {
    const resolved = bundle.spiralBridgeLookup[bridge.coreLessonId];
    if (resolved) {
      return `Unit ${resolved.coreUnitNumber} · ${resolved.coreLessonTitle}`;
    }
    return `${bridge.coreUnitId.toUpperCase()} · ${bridge.prerequisiteSkillLabel}`;
  };

  const handleSwitchMode = (nextMode: VaultDeckMode) => {
    stopSpeechPlayback();
    setDeckMode(nextMode);
    setSelectedFamilyFilter('ALL');
    setSelectedAnswers({});
    setBatchResult(null);
    setIsClockRunning(false);
    setSecondsLeft(nextMode === 'diagnostic' ? 300 : 180);
  };

  const handleSelectOption = (card: IeltsRecallVaultCardItem, opt: string) => {
    if (batchResult) return;
    const compositeKey = `${card.lessonId}::${card.itemKey}`;
    setSelectedAnswers((prev) => ({ ...prev, [compositeKey]: opt }));
  };

  const handleSubmitBatch = () => {
    if (activeDeck.length === 0) {
      showToast('No recall cards are in this deck right now.', 'warn');
      return;
    }

    const blockedFinal14dCard = activeDeck.find((card) => {
      const key = `${card.lessonId}::${card.itemKey}`;
      return (
        Boolean(selectedAnswers[key]) &&
        card.intervalIndex === 3 &&
        !card.mastered &&
        !verifiedRepairByKey[key]
      );
    });
    if (blockedFinal14dCard) {
      showToast(
        'Final 14d Mastery Gate: Speak the 15s repaired line aloud on Day-14 cards before submitting mastery.',
        'warn'
      );
      return;
    }

    const reviews = activeDeck
      .map((card) => {
        const key = `${card.lessonId}::${card.itemKey}`;
        const chosen = selectedAnswers[key];
        if (!chosen) return null;
        const spokenRepairTranscript = verifiedRepairByKey[key];
        return {
          lessonId: card.lessonId,
          itemKey: card.itemKey,
          selectedAnswer: chosen,
          ...(spokenRepairTranscript ? { spokenRepairTranscript } : {}),
        };
      })
      .filter(
        (entry): entry is NonNullable<typeof entry> => entry !== null
      );

    if (reviews.length === 0) {
      showToast(
        'Select an answer for at least one closed-book card before submitting.',
        'warn'
      );
      return;
    }

    stopSpeechPlayback();
    setIsClockRunning(false);

    startSubmitting(async () => {
      const res = await reviewIeltsSpacedRecallBatchAction({ reviews });
      if (!res.ok) {
        showToast(res.error ?? 'Could not save spaced recall batch.', 'warn');
        return;
      }

      setBatchResult(res);

      // Update local vault state so KPI cards reflect promoted/mastered intervals immediately
      setVaultItems((prev) => {
        const byKey = new Map<string, IeltsRecallVaultCardItem>();
        for (const item of prev) {
          byKey.set(`${item.lessonId}::${item.itemKey}`, item);
        }
        const deckByKey = new Map<string, IeltsRecallVaultCardItem>();
        for (const item of activeDeck) {
          deckByKey.set(`${item.lessonId}::${item.itemKey}`, item);
        }

        const reviewedAt = new Date().toISOString();
        for (const outcome of res.outcomes) {
          const composite = `${outcome.lessonId}::${outcome.itemKey}`;
          const source = byKey.get(composite) ?? deckByKey.get(composite);
          if (!source) continue;
          byKey.set(composite, {
            ...source,
            errorGenomeTag: outcome.errorGenomeTag,
            intervalIndex: outcome.nextIntervalIndex,
            intervalDays: outcome.nextIntervalDays,
            nextDueAt: outcome.nextDueAt,
            lastReviewedAt: reviewedAt,
            mastered: outcome.mastered,
            isDiagnosticSeed: false,
          });
        }

        return Array.from(byKey.values());
      });

      if (typeof res.newTotalXp === 'number') {
        dispatchFluencyXpUpdate({ newTotalXp: res.newTotalXp });
      }

      showToast(
        res.passed
          ? `Spaced Recall Vault Passed (${res.score}/${res.total} · ${res.scorePct}%)${res.xpAwarded > 0 ? ` · +${res.xpAwarded} XP` : ''}!`
          : `Reviewed ${res.score}/${res.total} (${res.scorePct}%). Missed rules reset to Day 1 Active Repair.`,
        res.passed ? 'success' : 'warn'
      );
    });
  };

  const handleResetBatch = () => {
    stopSpeechPlayback();
    setRetryCycle((prev) => prev + 1);
    setSelectedAnswers({});
    setBatchResult(null);
    setSecondsLeft(deckMode === 'diagnostic' ? 300 : 180);
    setIsClockRunning(false);
  };

  const missedRepairBridges = useMemo(() => {
    const unique = new Map<string, IeltsSpiralBridgeRef>();
    for (const outcome of batchResult?.outcomes ?? []) {
      if (!outcome.isCorrect) {
        for (const b of outcome.spiralBridges) {
          unique.set(b.coreLessonId, b);
        }
      }
    }
    return Array.from(unique.values());
  }, [batchResult]);

  return (
    <div className="ielts-shell" style={{ gap: '12px' }}>
      {/* Top Bar & Vault Header */}
      <div className="ielts-lesson-top-bar">
        <Link href="/ielts" className="lesson-node-link">
          <ArrowLeft size={13} aria-hidden="true" />
          <span>IELTS Studio · Mock Arena</span>
        </Link>

        <div className="ielts-lesson-top-pills">
          <span className="badge badge-emerald">Spaced Recall Vault</span>
          <span className="badge badge-gold mono">
            {SPACED_RECALL_INTERVALS_DAYS.join('d → ')}d Schedule
          </span>
          <span className="ielts-time-chip mono">
            <Clock size={13} aria-hidden="true" />
            <span>{bundle.slot.durationMin}m</span>
          </span>
        </div>
      </div>

      <section className="mualim-card ielts-vault-unified-card">
        {/* Upper Sub-Zone: Vault Title, Closed-Book Clock & 4-Cell Metric Ribbon */}
        <div className="ielts-vault-header" data-tour="ielts-sim-header">
          <div className="ielts-vault-header-top">
            <div className="ielts-vault-header-identity">
              <SpeakUpCoachAvatar size={40} variant="natural" />
              <div style={{ minWidth: 0, flex: 1 }}>
                <p className="ielts-lesson-kicker">
                  Error-Genome Closed-Book Retention Engine · {studentFirstName}
                </p>
                <h1 className="ielts-lesson-main-title">{bundle.slot.title}</h1>
              </div>
            </div>

            <div className="ielts-vault-clock-box">
              <span className="mono ielts-vault-clock-readout">
                <Lock size={14} aria-hidden="true" />
                <span>{formatClock(secondsLeft)}</span>
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsClockRunning((prev) => !prev)}
              >
                {isClockRunning ? 'Pause Clock' : 'Start Closed-Book Clock'}
              </button>
            </div>
          </div>

          {/* 4-Cell Compact Horizontal Metric Ribbon */}
          <div className="ielts-vault-kpi-grid">
            <div className="ielts-vault-kpi-card is-due">
              <div className="ielts-vault-kpi-top">
                <span className="ielts-vault-kpi-label">Due Now</span>
                <strong className="mono ielts-vault-kpi-val">
                  {partitioned.dueNow.length}
                </strong>
              </div>
              <span className="ielts-vault-kpi-sub">Ready for retrieval</span>
            </div>
            <div className="ielts-vault-kpi-card">
              <div className="ielts-vault-kpi-top">
                <span className="ielts-vault-kpi-label">
                  Active Queue (3d/7d/14d)
                </span>
                <strong className="mono ielts-vault-kpi-val">
                  {partitioned.upcoming.length}
                </strong>
              </div>
              <span className="ielts-vault-kpi-sub">Scheduled next review</span>
            </div>
            <div className="ielts-vault-kpi-card is-mastered">
              <div className="ielts-vault-kpi-top">
                <span className="ielts-vault-kpi-label">
                  Mastered (Day 14+)
                </span>
                <strong className="mono ielts-vault-kpi-val">
                  {partitioned.mastered.length}
                </strong>
              </div>
              <span className="ielts-vault-kpi-sub">Verified long-term</span>
            </div>
            <div className="ielts-vault-kpi-card">
              <div className="ielts-vault-kpi-top">
                <span className="ielts-vault-kpi-label">Interval Ladder</span>
                <strong className="mono ielts-vault-kpi-val">
                  1d → 3d → 7d → 14d
                </strong>
              </div>
              <span className="ielts-vault-kpi-sub">
                Pass promotes · Miss resets
              </span>
            </div>
          </div>
        </div>

        {/* Lower Sub-Zone: Queue Mode Selector & Error-Genome Family Pills */}
        <div
          className="ielts-vault-controls"
          data-tour="ielts-sim-papers"
          aria-label="Spaced Recall Queue Selector"
        >
          <div className="ielts-vault-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={deckMode === 'due_now'}
              className={`ielts-vault-mode-btn ${deckMode === 'due_now' ? 'active' : ''}`}
              onClick={() => handleSwitchMode('due_now')}
            >
              Due Now ({partitioned.dueNow.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={deckMode === 'all_active'}
              className={`ielts-vault-mode-btn ${deckMode === 'all_active' ? 'active' : ''}`}
              onClick={() => handleSwitchMode('all_active')}
            >
              Practice All Active Queue Early (
              {partitioned.dueNow.length + partitioned.upcoming.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={deckMode === 'diagnostic'}
              className={`ielts-vault-mode-btn ${deckMode === 'diagnostic' ? 'active' : ''}`}
              onClick={() => handleSwitchMode('diagnostic')}
            >
              12-Item Cross-Paper Diagnostic Vault ({diagnosticItems.length})
            </button>
          </div>

          {modeFamilyEntries.length >= 2 || errorTagEntries.length > 0 ? (
            <div className="ielts-vault-tag-row">
              <div
                className="ielts-vault-family-pills"
                role="group"
                aria-label="Filter recall cards by Error-Genome family"
              >
                <button
                  type="button"
                  aria-pressed={selectedFamilyFilter === 'ALL'}
                  className={`ielts-vault-family-pill ${selectedFamilyFilter === 'ALL' ? 'active' : ''}`}
                  onClick={() => setSelectedFamilyFilter('ALL')}
                >
                  All Families ({baseDeck.length})
                </button>
                {(modeFamilyEntries.length > 0
                  ? modeFamilyEntries
                  : errorTagEntries
                ).map(([tag, count]) => {
                  const isSelected = selectedFamilyFilter === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={isSelected}
                      className={`ielts-vault-family-pill ${isSelected ? 'active' : ''}`}
                      onClick={() =>
                        setSelectedFamilyFilter((prev) =>
                          prev === tag ? 'ALL' : tag
                        )
                      }
                    >
                      {formatIeltsErrorGenomeFamilyLabel(tag)} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="ielts-vault-hint">
              Any missed Stage-5 Recall item from Units 1–6 enters your personal
              Error-Genome queue automatically. You can also launch the 12-Item
              Cross-Paper Diagnostic Vault anytime to seed and verify every
              paper.
            </p>
          )}

          {recurringDay1Patterns.length > 0 ? (
            <div className="ielts-spiral-bridges-wrap">
              <span className="ielts-spiral-label">
                Recurring Error-Genome Pattern Detected (2+ Active Day-1 Items —
                Repair Root Foundation):
              </span>
              <div className="ielts-spiral-chips">
                {recurringDay1Patterns.flatMap((pattern) =>
                  pattern.bridges.slice(0, 2).map((bridge) => (
                    <Link
                      key={`${pattern.familyId}::${bridge.coreLessonId}`}
                      href={`/lessons/${bridge.coreLessonId}`}
                      className="ielts-spiral-chip"
                      title={`${formatIeltsErrorGenomeFamilyLabel(pattern.familyId)} (${pattern.count} active): ${bridge.prerequisiteSkillLabel}`}
                    >
                      <Layers size={12} aria-hidden="true" />
                      <span>
                        {formatIeltsErrorGenomeFamilyLabel(pattern.familyId)} ·{' '}
                        {resolveBridgeLabel(bridge)}
                      </span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </Link>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Closed-Book Recall Workspace */}
      <section
        className="mualim-card ielts-vault-workspace"
        data-tour="ielts-sim-workspace"
        aria-label="Closed-Book Spaced Recall Cards"
        style={{ padding: '12px 16px', gap: '10px' }}
      >
        <div className="ielts-vault-workspace-head">
          <div>
            <h2 className="ielts-stage-title">
              {deckMode === 'due_now'
                ? 'Due Now — Priority Error-Genome Retrieval'
                : deckMode === 'all_active'
                  ? 'Active Error-Genome Queue (Early Practice)'
                  : '12-Item Cross-Paper Diagnostic Vault'}
            </h2>
            <p className="ielts-vault-sub">
              Answer without checking lesson notes. Correct answers promote one
              rung up the 1d → 3d → 7d → 14d ladder; misses reset to Day 1.
            </p>
          </div>
          <span className="badge badge-neutral mono">
            {answeredCount} / {activeDeck.length} Selected
          </span>
        </div>

        {activeDeck.length === 0 ? (
          <div className="ielts-vault-empty">
            <Sparkles size={22} aria-hidden="true" />
            <div className="ielts-stage-title">Your Due Queue Is Clear</div>
            <p>
              No Error-Genome items are overdue right now. Launch the 12-Item
              Cross-Paper Diagnostic Vault to sharpen exam rules across all 4
              IELTS papers.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleSwitchMode('diagnostic')}
            >
              <span>Open 12-Item Diagnostic Vault →</span>
            </button>
          </div>
        ) : (
          <div className="ielts-vault-cards-list">
            {activeDeck.map((card, idx) => {
              const compositeKey = `${card.lessonId}::${card.itemKey}`;
              const chosen = selectedAnswers[compositeKey] ?? '';
              const outcome = outcomesByCompositeKey[compositeKey];
              const displayOptions = permuteRecallOptionsDeterministic(
                card.options,
                `${card.lessonId}::${card.itemKey}::${card.intervalIndex}::${retryCycle}`
              );

              return (
                <article
                  key={compositeKey}
                  className={`ielts-vault-card ${
                    outcome
                      ? outcome.isCorrect
                        ? 'is-correct'
                        : 'is-wrong'
                      : ''
                  }`}
                >
                  <div className="ielts-vault-card-meta">
                    <div className="ielts-vault-card-badges">
                      <span className="badge badge-teal mono">
                        #{idx + 1} · {card.moduleCode}
                      </span>
                      <span className="badge badge-neutral mono">
                        Day {card.intervalDays} Rung
                      </span>
                      <span className="badge badge-amber mono">
                        {formatIeltsErrorGenomeFamilyLabel(card.errorGenomeTag)}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm ielts-dossier-tts-btn"
                      onClick={() => speakEnglishText(card.prompt, 0.95)}
                    >
                      <Volume2 size={14} aria-hidden="true" />
                      <span>Listen to Question</span>
                    </button>
                  </div>

                  <p className="ielts-vault-card-lesson">
                    Source: {card.lessonTitle}
                  </p>
                  <div className="ielts-vault-card-prompt">{card.prompt}</div>

                  <div className="ielts-vault-options">
                    {displayOptions.map((opt) => {
                      const isSelected = chosen === opt;
                      const isCorrectOpt =
                        outcome &&
                        opt.trim().toLowerCase() ===
                          outcome.expectedAnswer.trim().toLowerCase();
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(batchResult)}
                          className={`ielts-vault-option-btn ${isSelected ? 'is-selected' : ''} ${
                            outcome && isCorrectOpt ? 'is-answer' : ''
                          } ${
                            outcome && isSelected && !outcome.isCorrect
                              ? 'is-incorrect'
                              : ''
                          }`}
                          onClick={() => handleSelectOption(card, opt)}
                        >
                          <span className="ielts-vault-option-dot" />
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {(card.intervalIndex === 3 && !card.mastered) ||
                  repairOpenByKey[compositeKey] ? (
                    <SpokenRecallRepairWidget
                      vertical="ielts"
                      targetModelAnswer={
                        outcome?.expectedAnswer ||
                        chosen ||
                        displayOptions[0] ||
                        card.prompt
                      }
                      isFinal14dGate={
                        card.intervalIndex === 3 && !card.mastered
                      }
                      verifiedTranscript={verifiedRepairByKey[compositeKey]}
                      onRepairVerified={(transcript) =>
                        setVerifiedRepairByKey((prev) => ({
                          ...prev,
                          [compositeKey]: transcript,
                        }))
                      }
                    />
                  ) : null}

                  {!(card.intervalIndex === 3 && !card.mastered) ? (
                    <div style={{ marginTop: '8px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          setRepairOpenByKey((prev) => ({
                            ...prev,
                            [compositeKey]: !prev[compositeKey],
                          }))
                        }
                      >
                        <Mic size={13} aria-hidden="true" />
                        <span>
                          {repairOpenByKey[compositeKey]
                            ? 'Hide 15s Spoken Repair'
                            : 'Practice 15s Spoken Repair'}
                        </span>
                      </button>
                    </div>
                  ) : null}

                  {outcome ? (
                    <div
                      className={`ielts-vault-outcome-box ${outcome.isCorrect ? 'is-correct' : 'is-wrong'}`}
                    >
                      <div className="ielts-vault-outcome-head">
                        {outcome.isCorrect ? (
                          <CheckCircle2 size={16} aria-hidden="true" />
                        ) : (
                          <XCircle size={16} aria-hidden="true" />
                        )}
                        <strong>{outcome.transitionLabel}</strong>
                      </div>
                      <p>{outcome.explanation}</p>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Vault Submission & Spaced Progression Scorecard (always mounted for tour parity) */}
      <section
        className="mualim-card ielts-vault-scorecard"
        data-tour="ielts-sim-scorecard"
        aria-label="Spaced Recall Verification & Progression"
      >
        {!batchResult ? (
          <div className="ielts-vault-submit-bar">
            <div>
              <h2 className="ielts-stage-title">
                Verify Closed-Book Recall &amp; Update Spaced Schedule
              </h2>
              <p className="ielts-vault-sub">
                Score 70%+ to earn +25 Fluency XP and promote verified items up
                the 1d → 3d → 7d → 14d schedule.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isSubmitting || answeredCount === 0}
              onClick={handleSubmitBatch}
            >
              <span>
                {isSubmitting
                  ? 'Scoring & Updating Schedule…'
                  : `Submit Closed-Book Batch (${answeredCount}/${activeDeck.length})`}
              </span>
            </button>
          </div>
        ) : (
          <div className="ielts-vault-result-summary">
            <div className="ielts-vault-result-top">
              <div>
                <span
                  className={`badge ${batchResult.passed ? 'badge-emerald' : 'badge-amber'}`}
                >
                  <Award size={14} aria-hidden="true" />
                  <span>
                    {batchResult.passed
                      ? 'Spaced Recall Batch Passed'
                      : 'Active Repair Scheduled'}
                  </span>
                </span>
                <h2 className="ielts-stage-title">
                  {batchResult.score} / {batchResult.total} Verified (
                  {batchResult.scorePct}%)
                  {batchResult.xpAwarded > 0
                    ? ` · +${batchResult.xpAwarded} Fluency XP`
                    : ''}
                </h2>
              </div>

              <div className="ielts-vault-result-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleResetBatch}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Run Another Recall Batch</span>
                </button>
                <Link href="/ielts" className="btn btn-primary btn-sm">
                  <span>Return to IELTS Studio →</span>
                </Link>
              </div>
            </div>

            {missedRepairBridges.length > 0 ? (
              <div className="ielts-spiral-bridges-wrap">
                <span className="ielts-spiral-label">
                  1-Click Spiral Foundation Repair Bridges for Missed Rules:
                </span>
                <div className="ielts-spiral-chips">
                  {missedRepairBridges.map((bridge) => (
                    <Link
                      key={bridge.coreLessonId}
                      href={`/lessons/${bridge.coreLessonId}`}
                      className="ielts-spiral-chip"
                      title={bridge.prerequisiteSkillLabel}
                    >
                      <Layers size={12} aria-hidden="true" />
                      <span>{resolveBridgeLabel(bridge)}</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
