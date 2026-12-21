'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Columns2,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { IeltsTask1VisualCanvas } from '@/components/features/ielts/IeltsTask1VisualCanvas';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import { submitIeltsWritingMasteryAction } from '@/lib/ielts/actions';
import {
  scanIeltsWritingDraft,
  type IeltsWritingEvaluationResult,
} from '@/lib/ielts/writing-evaluator';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  CoreSpiralBridgeTarget,
  IeltsMasteryStage,
  IeltsSpiralBridgeRef,
} from '@/types/ielts';

type WritingMasteryPayload = Extract<
  IeltsMasteryStage,
  { kind: 'writing_task1' | 'writing_task2' }
>;
type WritingPaneLayout = 'split' | 'prompt' | 'editor';

interface IeltsWritingMasteryStudioProps {
  lessonId: string;
  urduSupport?: boolean;
  mastery: WritingMasteryPayload;
  spiralBridges: readonly IeltsSpiralBridgeRef[];
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
  initialPayload: Record<string, unknown>;
  isStageCompleted: boolean;
  onBackToCore: () => void;
  onMasterySaved: (completedStages: number[]) => void;
  onAdvanceToRecall: () => void;
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function parseInitialEvaluation(
  raw: unknown
): IeltsWritingEvaluationResult | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const candidate = raw as Partial<IeltsWritingEvaluationResult>;
  if (
    typeof candidate.overallBand === 'number' &&
    candidate.criteriaBands &&
    candidate.criteriaNotes &&
    candidate.scan
  ) {
    return candidate as IeltsWritingEvaluationResult;
  }
  return null;
}

const WRITING_CRITERION_URDU_TIPS: Record<string, string> = {
  TA: 'ٹاسک اچیومنٹ (TA): بصری چارٹ کے نمایاں رجحانات کا واضح Overview لکھیں اور درست اعداد و شمار سے موازنہ کریں۔',
  TR: 'ٹاسک رسپانس (TR): سوال کے ہر حصے کا واضح موقف کے ساتھ جواب دیں اور ہر پیراگراف میں ٹھوس وجہ اور مثال دیں۔',
  CC: 'ربط و تسلسل (CC): ہر پیراگراف میں ایک مرکزی خیال رکھیں اور فطری ربط الفاظ استعمال کریں۔',
  LR: 'ذخیرۂ الفاظ (LR): موضوع کے مطابق فطری collocations استعمال کریں اور سوال کے الفاظ ہو بہو نقل نہ کریں۔',
  GRA: 'گرامر (GRA): سادہ اور پیچیدہ جملوں کا متوازن امتزاج رکھیں اور punctuation و فعل کی غلطیوں سے بچیں۔',
};

export function IeltsWritingMasteryStudio({
  lessonId,
  urduSupport = false,
  mastery,
  spiralBridges,
  spiralBridgeLookup,
  initialPayload,
  isStageCompleted,
  onBackToCore,
  onMasterySaved,
  onAdvanceToRecall,
}: IeltsWritingMasteryStudioProps) {
  const { showToast } = useToast();
  const storageKey = `mualim_ielts_draft_${lessonId}`;
  const totalClockSec = mastery.timeLimitMin * 60;
  const firstCriterionKey: 'TA' | 'TR' =
    mastery.kind === 'writing_task1' ? 'TA' : 'TR';

  const [secondsLeft, setSecondsLeft] = useState<number>(totalClockSec);
  const [isClockRunning, setIsClockRunning] = useState<boolean>(false);
  const [paneLayout, setPaneLayout] = useState<WritingPaneLayout>('split');
  const [spellCheckEnabled, setSpellCheckEnabled] = useState<boolean>(false);
  const [showIdeaHints, setShowIdeaHints] = useState<boolean>(false);
  const [showUrduRubricTips, setShowUrduRubricTips] = useState<boolean>(false);
  const [showBand8Model, setShowBand8Model] = useState<boolean>(false);

  const [draftText, setDraftText] = useState<string>(() => {
    const savedServerDraft = initialPayload.draftText;
    return typeof savedServerDraft === 'string' ? savedServerDraft : '';
  });

  const [evaluation, setEvaluation] =
    useState<IeltsWritingEvaluationResult | null>(() =>
      parseInitialEvaluation(initialPayload.evaluation)
    );
  const [isGrading, startGrading] = useTransition();

  // Hydrate locally cached draft on mount (only if server payload had no draft)
  useEffect(() => {
    let cancelled = false;
    const rafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      try {
        const localSaved = window.localStorage.getItem(storageKey);
        if (localSaved) {
          setDraftText((prev) => (prev.trim().length > 0 ? prev : localSaved));
        }
      } catch {
        // Ignore storage errors in restricted lab browsers
      }
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [storageKey]);

  // Persist draft edits to localStorage for resilience on flaky Wi-Fi
  useEffect(() => {
    try {
      if (draftText.trim().length > 0) {
        window.localStorage.setItem(storageKey, draftText);
      } else {
        window.localStorage.removeItem(storageKey);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [draftText, storageKey]);

  // Shared Computer Lab Mode hygiene: wipe in-memory & localStorage draft on sign-out
  useEffect(() => {
    return subscribeLabSignOut(() => {
      setDraftText('');
      setEvaluation(null);
      setShowBand8Model(false);
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
    });
  }, [storageKey]);

  // Exam countdown timer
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

  const liveScan = useMemo(() => {
    if (mastery.kind === 'writing_task1') {
      return scanIeltsWritingDraft({
        kind: 'writing_task1',
        track: mastery.track,
        genre: mastery.genre,
        promptText: mastery.prompt,
        draftText,
        minWords: mastery.minWords,
      });
    }
    return scanIeltsWritingDraft({
      kind: 'writing_task2',
      genre: mastery.genre,
      promptText: mastery.prompt,
      draftText,
      minWords: mastery.minWords,
      copiedPromptPhrases: mastery.copiedPromptPhrasesToDiscount,
      mechanicalLinkerWatchlist: mastery.mechanicalLinkerWatchlist,
    });
  }, [draftText, mastery]);

  const resolveBridgeLabel = (bridge: IeltsSpiralBridgeRef): string => {
    const resolved = spiralBridgeLookup[bridge.coreLessonId];
    if (resolved) {
      return `Unit ${resolved.coreUnitNumber} · ${resolved.coreLessonTitle}`;
    }
    return `${bridge.coreUnitId.toUpperCase()} · ${bridge.prerequisiteSkillLabel}`;
  };

  const handleGradeDraft = () => {
    if (liveScan.rawWordCount < 30) {
      showToast(
        `Write at least 30 words before grading (currently ${liveScan.rawWordCount} words).`,
        'warn'
      );
      return;
    }

    const elapsedSec = Math.max(0, totalClockSec - secondsLeft);
    startGrading(async () => {
      const res = await submitIeltsWritingMasteryAction({
        lessonId,
        draftText,
        elapsedSec,
      });
      if (!res.ok || !res.evaluation) {
        showToast(res.error ?? 'Could not grade your writing draft.', 'warn');
        return;
      }
      setIsClockRunning(false);
      setEvaluation(res.evaluation);
      onMasterySaved(res.completedStages);
      showToast(
        res.evaluation.passed
          ? `Writing Mastery Passed — Band ${res.evaluation.overallBand.toFixed(1)}!`
          : `Graded at Band ${res.evaluation.overallBand.toFixed(1)} — Review criterion notes and aim for Band 6.5+ & ${mastery.minWords}+ net words.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    });
  };

  const handleClearDraft = () => {
    setDraftText('');
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
  };

  const canRevealModel = evaluation !== null || isStageCompleted;
  const band8ModelText =
    mastery.kind === 'writing_task1'
      ? mastery.band8ModelResponse
      : mastery.band8ModelEssay;

  const needsRepairBridges =
    evaluation !== null &&
    (!evaluation.passed ||
      evaluation.criteriaBands.first < 6.5 ||
      evaluation.criteriaBands.CC < 6.5 ||
      evaluation.criteriaBands.LR < 6.5 ||
      evaluation.criteriaBands.GRA < 6.5);

  const criterionCards = evaluation
    ? ([
        {
          code: evaluation.firstCriterionKey,
          label:
            evaluation.firstCriterionKey === 'TA'
              ? 'Task Achievement'
              : 'Task Response',
          band: evaluation.criteriaBands.first,
          note: evaluation.criteriaNotes.first,
        },
        {
          code: 'CC',
          label: 'Coherence & Cohesion',
          band: evaluation.criteriaBands.CC,
          note: evaluation.criteriaNotes.CC,
        },
        {
          code: 'LR',
          label: 'Lexical Resource',
          band: evaluation.criteriaBands.LR,
          note: evaluation.criteriaNotes.LR,
        },
        {
          code: 'GRA',
          label: 'Grammatical Range & Accuracy',
          band: evaluation.criteriaBands.GRA,
          note: evaluation.criteriaNotes.GRA,
        },
      ] as const)
    : [];

  return (
    <div className="ielts-writing-studio">
      {/* Top Exam HUD */}
      <div className="ielts-writing-hud">
        <div className="ielts-reading-hud-row">
          <div className="ielts-reading-clock-group">
            <div
              className={`ielts-countdown-pill mono ${secondsLeft <= 180 && isClockRunning ? 'is-urgent' : ''}`}
              role="timer"
              aria-live="off"
            >
              <Clock size={15} aria-hidden="true" />
              <span>{formatClock(secondsLeft)}</span>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setIsClockRunning((prev) => !prev)}
            >
              {isClockRunning ? (
                <>
                  <Pause size={14} aria-hidden="true" />
                  <span>Pause Clock</span>
                </>
              ) : (
                <>
                  <Play size={14} aria-hidden="true" />
                  <span>Start {mastery.timeLimitMin}-Min Clock</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setIsClockRunning(false);
                setSecondsLeft(totalClockSec);
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset Clock</span>
            </button>
          </div>

          <div className="ielts-reading-hud-badges">
            <span className="badge badge-gold">
              {mastery.kind === 'writing_task1'
                ? 'Task 1 · 1/3 Writing Weight · Min 150 Net Words'
                : 'Task 2 · 2/3 Double Weight · Min 250 Net Words'}
            </span>
          </div>
        </div>

        {/* Live Dual Word-Count & Ceiling Radar Strip */}
        <div className="ielts-writing-radar-strip" role="status">
          <span
            className={`ielts-writing-radar-pill mono ${
              liveScan.meetsNetWordMinimum
                ? 'is-good'
                : liveScan.rawWordCount > 0
                  ? 'is-warn'
                  : ''
            }`}
          >
            Net Words: {liveScan.discountedWordCount} / {mastery.minWords}+
            {liveScan.copiedWordCount > 0
              ? ` (Raw: ${liveScan.rawWordCount} · -${liveScan.copiedWordCount} copied question words)`
              : ''}
          </span>

          <span className="ielts-writing-radar-pill mono">
            Paragraphs: {liveScan.paragraphCount}
          </span>

          {mastery.kind === 'writing_task1' && mastery.track === 'academic' ? (
            <span
              className={`ielts-writing-radar-pill ${
                liveScan.hasClearOverview
                  ? 'is-good'
                  : liveScan.rawWordCount >= 40
                    ? 'is-alert'
                    : ''
              }`}
            >
              Overview Radar:{' '}
              {liveScan.hasClearOverview
                ? 'Macro Overview Detected ✓'
                : 'No Clear Overview Yet (TA ≤ 5.0 Cap)'}
            </span>
          ) : null}

          {liveScan.detectedMechanicalLinkers.length > 0 ? (
            <span className="ielts-writing-radar-pill is-warn">
              Mechanical Linkers ({liveScan.detectedMechanicalLinkers.length}):{' '}
              {liveScan.detectedMechanicalLinkers.slice(0, 3).join(', ')}
            </span>
          ) : null}

          {liveScan.toneWarning ? (
            <span className="ielts-writing-radar-pill is-alert">
              {liveScan.toneWarning}
            </span>
          ) : null}
        </div>

        {/* Responsive Pane Switcher */}
        <div className="ielts-reading-nav-bar">
          <div className="ielts-writing-editor-toggles">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSpellCheckEnabled((prev) => !prev)}
            >
              <span>
                Exam Spellcheck: {spellCheckEnabled ? 'ON (Practice)' : 'OFF (Exam Mode)'}
              </span>
            </button>
          </div>

          <div
            className="segmented ielts-reading-view-switcher"
            role="group"
            aria-label="Writing workspace layout"
          >
            <button
              type="button"
              className={`segmented-btn ${paneLayout === 'split' ? 'active' : ''}`}
              aria-pressed={paneLayout === 'split'}
              onClick={() => setPaneLayout('split')}
            >
              <Columns2 size={14} aria-hidden="true" />
              <span>Split View</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${paneLayout === 'prompt' ? 'active' : ''}`}
              aria-pressed={paneLayout === 'prompt'}
              onClick={() => setPaneLayout('prompt')}
            >
              <BookOpen size={14} aria-hidden="true" />
              <span>Question &amp; Chart</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${paneLayout === 'editor' ? 'active' : ''}`}
              aria-pressed={paneLayout === 'editor'}
              onClick={() => setPaneLayout('editor')}
            >
              <PenLine size={14} aria-hidden="true" />
              <span>Editor Only</span>
            </button>
          </div>
        </div>
      </div>

      {/* Split-Pane Writing Workstation */}
      <div className={`ielts-writing-split layout-${paneLayout}`}>
        {/* LEFT PANE — Prompt, Visual Canvas / Idea Scaffolds & Band 8.0 Model */}
        <section
          className="ielts-writing-prompt-pane"
          aria-label="IELTS Writing Task Question and Reference"
        >
          <div className="ielts-writing-prompt-card">
            <span className="badge badge-teal">
              {mastery.kind === 'writing_task1'
                ? mastery.track === 'academic'
                  ? 'Official Academic Task 1 Question'
                  : 'Official General Training Letter Task'
                : 'Official IELTS Writing Task 2 Question'}
            </span>
            <p className="ielts-writing-prompt-text">{mastery.prompt}</p>
          </div>

          {mastery.kind === 'writing_task1' ? (
            <IeltsTask1VisualCanvas
              track={mastery.track}
              visualDataset={mastery.visualDataset}
              letterBullets={mastery.letterBullets}
            />
          ) : (
            <div className="ielts-writing-scaffolds">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowIdeaHints((prev) => !prev)}
                aria-expanded={showIdeaHints}
              >
                <Lightbulb size={15} aria-hidden="true" />
                <span>
                  {showIdeaHints
                    ? 'Hide Analytical Mechanism Hints'
                    : 'Show Analytical Mechanism Hints & Watchlists'}
                </span>
              </button>

              {showIdeaHints ? (
                <div className="ielts-writing-hints-box">
                  <h3>Analytical Mechanism Ideas (Band 7.5+ TR)</h3>
                  <ul>
                    {mastery.ideaSupportHints.map((hint, idx) => (
                      <li key={idx}>{hint}</li>
                    ))}
                  </ul>

                  <div className="ielts-writing-watchlist-block">
                    <span className="ielts-kpi-label">
                      Do-Not-Copy Question Phrases (Discounted From Net Count):
                    </span>
                    <div className="ielts-criteria-row">
                      {mastery.copiedPromptPhrasesToDiscount.map((phrase) => (
                        <span key={phrase} className="ielts-criterion-chip">
                          &ldquo;{phrase}&rdquo;
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* 4-Criterion Rubric Focus Notes */}
          <div className="ielts-writing-rubric-notes">
            <div className="ielts-rubric-notes-head">
              <span className="ielts-kpi-label">Examiner Rubric Focus Notes</span>
              {urduSupport ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm ielts-urdu-strategy-toggle"
                  aria-expanded={showUrduRubricTips}
                  onClick={() => setShowUrduRubricTips((prev) => !prev)}
                >
                  <Lightbulb size={14} aria-hidden="true" />
                  <span>
                    {showUrduRubricTips
                      ? 'Hide Urdu Rubric Tips'
                      : 'Urdu Rubric Tips'}
                  </span>
                </button>
              ) : null}
            </div>
            <div className="ielts-annotations-grid">
              {Object.entries(mastery.rubricFocusNotes).map(([key, note]) => {
                const urduTip = WRITING_CRITERION_URDU_TIPS[key.toUpperCase()];
                return (
                  <div key={key} className="ielts-annotation-card">
                    <span className="ielts-criterion-chip mono">{key}</span>
                    <p>{note}</p>
                    {urduSupport && showUrduRubricTips && urduTip ? (
                      <UrduGloss text={urduTip} />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Post-Attempt Band 8.0 Examiner Model Comparison */}
          <div className="ielts-writing-model-box">
            {canRevealModel ? (
              <>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowBand8Model((prev) => !prev)}
                  aria-expanded={showBand8Model}
                >
                  {showBand8Model ? (
                    <>
                      <EyeOff size={15} aria-hidden="true" />
                      <span>Hide Band 8.0 Examiner Model</span>
                    </>
                  ) : (
                    <>
                      <Eye size={15} aria-hidden="true" />
                      <span>Compare With Band 8.0 Examiner Model</span>
                    </>
                  )}
                </button>

                {showBand8Model ? (
                  <div className="ielts-writing-model-content">
                    <div className="ielts-contrast-head">
                      <Sparkles size={16} aria-hidden="true" />
                      <h3>Band 8.0 Examiner Benchmark Response</h3>
                    </div>
                    {band8ModelText.split(/\n\n+/).map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>
                ) : null}
              </>
            ) : (
              <p className="ielts-writing-model-locked-note">
                Submit your own draft first to unlock the Band 8.0 Examiner
                Model comparison.
              </p>
            )}
          </div>
        </section>

        {/* RIGHT PANE — Exam Editor & 4-Criterion Scorecard */}
        <section
          className="ielts-writing-editor-pane"
          aria-label="IELTS Writing Draft Editor and Scorecard"
        >
          <div className="ielts-writing-editor-head">
            <div>
              <span className="ielts-kpi-label">Your Exam Response</span>
              <h3 className="ielts-reading-passage-title">
                {mastery.kind === 'writing_task1'
                  ? 'Write 150+ Net Words (4 Structured Paragraphs)'
                  : 'Write 250+ Net Words (Intro + 2 PEEL Bodies + Conclusion)'}
              </h3>
            </div>

            {draftText.length > 0 ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleClearDraft}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Clear Draft</span>
              </button>
            ) : null}
          </div>

          <textarea
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={
              mastery.kind === 'writing_task1'
                ? 'Paragraph 1: Paraphrase chart scope.\n\nParagraph 2: Overall, summarize the main trends without raw numbers...\n\nParagraph 3: Group dominant/rising data...\n\nParagraph 4: Group declining/stable data...'
                : 'Paragraph 1: Paraphrase the debate cleanly + declare your explicit thesis...\n\nParagraph 2: Main argument + causal mechanism + example...\n\nParagraph 3: Second mechanism / balanced concession + link...\n\nParagraph 4: Concise conclusion reinforcing your position...'
            }
            aria-label="IELTS Writing exam draft editor"
            className="ielts-writing-textarea"
            rows={14}
            spellCheck={spellCheckEnabled}
          />

          <div className="ielts-writing-editor-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={isGrading}
              onClick={handleGradeDraft}
            >
              <Award size={16} aria-hidden="true" />
              <span>
                {isGrading
                  ? 'Evaluating 4-Criterion Rubric…'
                  : `Grade My Writing (${firstCriterionKey} · CC · LR · GRA)`}
              </span>
            </button>
          </div>

          {/* 4-Criterion IELTS Sub-Band Scorecard */}
          {evaluation ? (
            <div className="ielts-writing-scorecard" role="status">
              <div
                className={`ielts-feedback-banner ${evaluation.passed ? 'is-success' : 'is-warning'}`}
              >
                {evaluation.passed ? (
                  <ShieldCheck size={20} aria-hidden="true" />
                ) : (
                  <AlertTriangle size={20} aria-hidden="true" />
                )}
                <div className="ielts-reading-summary-body">
                  <strong>
                    Estimated Task Band: Band {evaluation.overallBand.toFixed(1)}{' '}
                    —{' '}
                    {evaluation.passed
                      ? 'Stage 4 Writing Mastery Passed!'
                      : `Target: Band 6.5+ & ${mastery.minWords}+ Net Words`}
                  </strong>
                  <div className="ielts-reading-summary-metrics mono">
                    <span>
                      Net Words: {evaluation.scan.discountedWordCount}
                    </span>
                    <span>Copied Discount: -{evaluation.scan.copiedWordCount}</span>
                    <span>
                      Grader:{' '}
                      {evaluation.evaluatedBy === 'groq_llm'
                        ? 'AI Examiner + Ceiling Engine'
                        : 'Deterministic Rubric Engine'}
                    </span>
                  </div>
                </div>
              </div>

              {evaluation.ceilingAlerts.length > 0 ? (
                <div className="ielts-writing-ceilings-box" role="alert">
                  <strong>Official IELTS Ceiling Alerts Enforced:</strong>
                  <ul>
                    {evaluation.ceilingAlerts.map((alert, idx) => (
                      <li key={idx}>{alert}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="ielts-writing-criteria-grid">
                {criterionCards.map((c) => {
                  const pct = Math.round((c.band / 9) * 100);
                  const tone = getProgressTone(pct);
                  return (
                    <div key={c.code} className="ielts-writing-criterion-card">
                      <div className="ielts-writing-criterion-top">
                        <span className="ielts-writing-criterion-name">
                          <strong className="mono">{c.code}</strong> · {c.label}
                        </span>
                        <span
                          className="badge badge-teal mono"
                          style={{ fontWeight: 800 }}
                        >
                          Band {c.band.toFixed(1)}
                        </span>
                      </div>
                      <div
                        className="progress-track"
                        role="progressbar"
                        aria-label={`${c.label} sub-band score`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={pct}
                      >
                        <div
                          className={tone.fillClass}
                          style={{ width: tone.barWidthCss }}
                        />
                      </div>
                      <p className="ielts-writing-criterion-note">{c.note}</p>
                    </div>
                  );
                })}
              </div>

              <div className="ielts-contrast-grid">
                <div className="ielts-contrast-card is-shift">
                  <div className="ielts-contrast-head">
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <h3>What Worked Well</h3>
                  </div>
                  <ul className="ielts-writing-feedback-list">
                    {evaluation.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="ielts-contrast-card is-trap">
                  <div className="ielts-contrast-head">
                    <Sparkles size={16} aria-hidden="true" />
                    <h3>Band 7.5+ Upgrade Actions</h3>
                  </div>
                  <ul className="ielts-writing-feedback-list">
                    {evaluation.upgradeActions.map((u, idx) => (
                      <li key={idx}>{u}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {needsRepairBridges && spiralBridges.length > 0 ? (
                <div className="ielts-repair-bridge-card">
                  <span className="ielts-repair-bridge-tag">
                    1-Click Spiral Foundation Repair Bridges
                  </span>
                  <div className="ielts-spiral-chips">
                    {spiralBridges.map((bridge) => (
                      <Link
                        key={bridge.coreLessonId}
                        href={`/lessons/${bridge.coreLessonId}`}
                        className="ielts-spiral-chip"
                        title={bridge.prerequisiteSkillLabel}
                      >
                        <span>Repair: {resolveBridgeLabel(bridge)}</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>

      {/* Footer Actions */}
      <div className="ielts-stage-footer">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onBackToCore}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Core Concept</span>
        </button>

        <div className="ielts-stage-footer-right">
          {isStageCompleted || evaluation?.passed ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onAdvanceToRecall}
            >
              <span>Continue to Stage 5: Recall →</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
