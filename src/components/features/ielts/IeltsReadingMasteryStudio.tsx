'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  Columns2,
  Eye,
  EyeOff,
  Highlighter,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  submitIeltsReadingMasteryAction,
  type SubmitIeltsReadingMasteryResult,
} from '@/lib/ielts/actions';
import {
  countIeltsReadingWords,
  splitParagraphByProofSpans,
} from '@/lib/ielts/reading-evaluator';
import type {
  CoreSpiralBridgeTarget,
  IeltsMasteryStage,
  IeltsReadingQuestion,
  IeltsReadingQuestionArchetype,
  IeltsSpiralBridgeRef,
  IeltsTrack,
} from '@/types/ielts';

type ReadingMasteryPayload = Extract<IeltsMasteryStage, { kind: 'reading' }>;
type ReadingPaneLayout = 'split' | 'passage' | 'questions';

interface IeltsReadingMasteryStudioProps {
  lessonId: string;
  track: IeltsTrack;
  urduSupport?: boolean;
  mastery: ReadingMasteryPayload;
  spiralBridges: readonly IeltsSpiralBridgeRef[];
  spiralBridgeLookup: Record<string, CoreSpiralBridgeTarget>;
  initialPayload: Record<string, unknown>;
  isStageCompleted: boolean;
  onBackToCore: () => void;
  onMasterySaved: (completedStages: number[]) => void;
  onAdvanceToRecall: () => void;
}

const ARCHETYPE_LABELS: Record<IeltsReadingQuestionArchetype, string> = {
  true_false_not_given: 'True / False / Not Given',
  yes_no_not_given: 'Yes / No / Not Given',
  matching_headings: 'Matching Headings',
  matching_paragraph_info: 'Matching Paragraph Info',
  matching_features: 'Matching Features',
  matching_sentence_endings: 'Matching Sentence Endings',
  multiple_choice_single: 'Multiple Choice (Single)',
  multiple_choice_multi: 'Multiple Choice (Multi)',
  summary_completion_text: 'Summary Completion',
  summary_completion_box: 'Summary Completion (Box)',
  note_table_flowchart_diagram: 'Note / Table / Diagram',
  short_answer: 'Short Answer',
};

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function parseInitialStringRecord(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string') {
      out[k] = v;
    }
  }
  return out;
}

function parseInitialProofRecord(raw: unknown): Record<string, string | null> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string | null> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'string' || v === null) {
      out[k] = v;
    }
  }
  return out;
}

const READING_ARCHETYPE_URDU_TIPS: Record<IeltsReadingQuestionArchetype, string> = {
  true_false_not_given:
    'جال سے بچاؤ: FALSE صرف تب چنیں جب عبارت میں واضح الٹ بات لکھی ہو؛ اگر ذکر ہی نہ ہو تو NOT GIVEN چنیں۔',
  yes_no_not_given:
    'جال سے بچاؤ: NO مصنف کی رائے سے براہِ راست تضاد پر چنیں؛ جہاں مصنف کی رائے موجود نہ ہو وہاں NOT GIVEN چنیں۔',
  matching_headings:
    'حکمتِ عملی: صرف ایک لفظ ملنے پر عنوان نہ چنیں بلکہ پورے پیراگراف کا مرکزی خیال (main idea) ملائیں۔',
  matching_paragraph_info:
    'حکمتِ عملی: مطلوبہ ثبوت والے مخصوص جملے کو تلاش کریں اور Proof Highlighter سے نشان زد کریں۔',
  matching_features:
    'حکمتِ عملی: پہلے ناموں یا ماہرین کو نشان زد کریں اور ان کے دعووں کے مترادف الفاظ (paraphrases) ملائیں۔',
  matching_sentence_endings:
    'حکمتِ عملی: جملے کا اختتام گرامر اور عبارت کے اصل مفہوم دونوں کے مطابق ہونا ضروری ہے۔',
  multiple_choice_single:
    'جال سے بچاؤ: distractors اکثر عبارت کے اصل الفاظ دہراتے ہیں لیکن معنی بدل دیتے ہیں—پہلے ثبوت چیک کریں۔',
  multiple_choice_multi:
    'حکمتِ عملی: ہر درست انتخاب کے لیے عبارت میں الگ واضح ثبوت تلاش کریں۔',
  summary_completion_text:
    'حکمتِ عملی: الفاظ کی حد (word limit) کا سخت خیال رکھیں اور عبارت سے ہو بہو ہجے نقل کریں۔',
  summary_completion_box:
    'حکمتِ عملی: خلاصے کے خالی مقام کی گرامر (اسم/فعل) اور مترادف الفاظ کی مدد سے باکس سے درست لفظ چنیں۔',
  note_table_flowchart_diagram:
    'حکمتِ عملی: ترتیب وار اشاروں (signposts) کو فالو کریں اور الفاظ کی مقررہ حد سے تجاوز نہ کریں۔',
  short_answer:
    'حکمتِ عملی: سوالیہ لفظ (What / Where / How many) پر غور کریں اور عبارت کے اصل الفاظ میں مختصر جواب لکھیں۔',
};

export function IeltsReadingMasteryStudio({
  lessonId,
  track,
  urduSupport = false,
  mastery,
  spiralBridges,
  spiralBridgeLookup,
  initialPayload,
  isStageCompleted,
  onBackToCore,
  onMasterySaved,
  onAdvanceToRecall,
}: IeltsReadingMasteryStudioProps) {
  const { showToast } = useToast();
  const totalClockSec = mastery.timeLimitMin * 60;

  const [secondsLeft, setSecondsLeft] = useState<number>(totalClockSec);
  const [showUrduStrategy, setShowUrduStrategy] = useState<boolean>(false);
  const [isClockRunning, setIsClockRunning] = useState<boolean>(false);
  const [paneLayout, setPaneLayout] = useState<ReadingPaneLayout>('split');
  const [activeTaggingQId, setActiveTaggingQId] = useState<string>(
    mastery.questions[0]?.id ?? ''
  );
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    parseInitialStringRecord(initialPayload.answers)
  );
  const [proofPicks, setProofPicks] = useState<Record<string, string | null>>(
    () => parseInitialProofRecord(initialPayload.proofPicks)
  );
  const [capturedQuotes, setCapturedQuotes] = useState<
    Record<string, { paragraphLabel: string; quote: string }>
  >({});
  const [readingResult, setReadingResult] =
    useState<SubmitIeltsReadingMasteryResult | null>(null);
  const [showOfficialProofSpans, setShowOfficialProofSpans] =
    useState<boolean>(true);
  const [pulsingParagraphLabel, setPulsingParagraphLabel] = useState<
    string | null
  >(null);
  const [isSubmitting, startSubmitting] = useTransition();

  const paragraphRefs = useRef<Record<string, HTMLElement | null>>({});
  const questionRefs = useRef<Record<string, HTMLElement | null>>({});
  const pulseTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const questionIndexById = useMemo(() => {
    const map: Record<string, number> = {};
    mastery.questions.forEach((q, idx) => {
      map[q.id] = idx + 1;
    });
    return map;
  }, [mastery.questions]);

  const activeTaggingQNum = questionIndexById[activeTaggingQId] ?? 1;

  const answeredCount = useMemo(
    () =>
      mastery.questions.filter((q) => (answers[q.id] ?? '').trim().length > 0)
        .length,
    [answers, mastery.questions]
  );

  const officialQuotesByParagraph = useMemo(() => {
    const grouped: Record<string, Array<{ questionId: string; quote: string }>> =
      {};
    for (const q of mastery.questions) {
      if (q.proofParagraphLabel && q.proofQuote) {
        const list = grouped[q.proofParagraphLabel] ?? [];
        list.push({ questionId: q.id, quote: q.proofQuote });
        grouped[q.proofParagraphLabel] = list;
      }
    }
    return grouped;
  }, [mastery.questions]);

  const resolveBridgeLabel = (bridge: IeltsSpiralBridgeRef): string => {
    const resolved = spiralBridgeLookup[bridge.coreLessonId];
    if (resolved) {
      return `Unit ${resolved.coreUnitNumber} · ${resolved.coreLessonTitle}`;
    }
    return `${bridge.coreUnitId.toUpperCase()} · ${bridge.prerequisiteSkillLabel}`;
  };

  const handleScrollToQuestion = (questionId: string) => {
    setActiveTaggingQId(questionId);
    if (paneLayout === 'passage') {
      setPaneLayout('questions');
    }
    window.requestAnimationFrame(() => {
      questionRefs.current[questionId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  };

  const handleJumpToProofParagraph = (paragraphLabel: string) => {
    if (paneLayout === 'questions') {
      setPaneLayout('passage');
    }
    setPulsingParagraphLabel(paragraphLabel);
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => {
      setPulsingParagraphLabel(null);
    }, 2200);

    window.requestAnimationFrame(() => {
      paragraphRefs.current[paragraphLabel]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  };

  const handlePinParagraph = (paragraphLabel: string) => {
    if (!activeTaggingQId) return;
    setProofPicks((prev) => ({
      ...prev,
      [activeTaggingQId]: paragraphLabel,
    }));
    showToast(
      `Pinned Paragraph ${paragraphLabel} as proof for Q${activeTaggingQNum}.`,
      'success'
    );
  };

  const handleCaptureSelectedSpan = (paragraphLabel: string, paraText: string) => {
    if (!activeTaggingQId) return;
    const selectionText = window.getSelection()?.toString().trim() ?? '';
    if (selectionText.length < 3) {
      showToast(
        `Highlight a phrase inside Paragraph ${paragraphLabel} first, then click Capture Selected Span.`,
        'warn'
      );
      return;
    }

    const clipped = selectionText.slice(0, 180);
    const belongsHere = paraText
      .toLowerCase()
      .includes(selectionText.slice(0, 40).toLowerCase());

    setProofPicks((prev) => ({
      ...prev,
      [activeTaggingQId]: paragraphLabel,
    }));
    setCapturedQuotes((prev) => ({
      ...prev,
      [activeTaggingQId]: {
        paragraphLabel,
        quote: clipped,
      },
    }));
    showToast(
      belongsHere
        ? `Captured proof span in Paragraph ${paragraphLabel} for Q${activeTaggingQNum}.`
        : `Saved selected quote and pinned Paragraph ${paragraphLabel} for Q${activeTaggingQNum}.`,
      'success'
    );
  };

  const handleToggleMultiChoiceOption = (
    questionId: string,
    optionValue: string
  ) => {
    setAnswers((prev) => {
      const existingRaw = prev[questionId] ?? '';
      const existing = existingRaw
        ? existingRaw
            .split('|')
            .map((part) => part.trim())
            .filter(Boolean)
        : [];
      const exists = existing.includes(optionValue);
      const next = exists
        ? existing.filter((v) => v !== optionValue)
        : [...existing, optionValue];
      return {
        ...prev,
        [questionId]: next.join('|'),
      };
    });
  };

  const handleSubmitReading = () => {
    if (answeredCount === 0) {
      showToast(
        'Answer at least one Reading question before checking your sheet.',
        'warn'
      );
      return;
    }
    const elapsedSec = Math.max(0, totalClockSec - secondsLeft);
    startSubmitting(async () => {
      const res = await submitIeltsReadingMasteryAction({
        lessonId,
        answers,
        proofPicks,
        elapsedSec,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Could not grade Reading answers.', 'warn');
        return;
      }
      setIsClockRunning(false);
      setReadingResult(res);
      setShowOfficialProofSpans(true);
      onMasterySaved(res.completedStages);
      showToast(
        res.passed
          ? `Reading Mastery Passed (${res.score}/${res.total} · ${res.scorePct}% · Est. Band ${res.estimatedBand.toFixed(1)})!`
          : `Scored ${res.score}/${res.total} (${res.scorePct}% · Est. Band ${res.estimatedBand.toFixed(1)}). Inspect highlighted proof spans and aim for 75%+.`,
        res.passed ? 'success' : 'warn'
      );
    });
  };

  const handleRetryMissed = () => {
    if (!readingResult) return;
    const missedSet = new Set(readingResult.missedQuestionIds);
    setAnswers((prev) => {
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!missedSet.has(k)) {
          next[k] = v;
        }
      }
      return next;
    });
    setReadingResult(null);
  };

  const renderQuestionInput = (q: IeltsReadingQuestion, idx: number) => {
    const currentValue = answers[q.id] ?? '';

    if (q.archetype === 'true_false_not_given') {
      const choices =
        q.options && q.options.length > 0
          ? q.options
          : ['TRUE', 'FALSE', 'NOT GIVEN'];
      return (
        <div className="ielts-reading-tfng-wrap">
          <div className="ielts-reading-tfng-row" role="group" aria-label={`Q${idx + 1} True False Not Given options`}>
            {choices.map((opt) => {
              const isSelected = currentValue === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setActiveTaggingQId(q.id);
                    setAnswers((prev) => ({ ...prev, [q.id]: opt }));
                  }}
                  className={`ielts-reading-choice-pill ${isSelected ? 'is-selected' : ''}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          <p className="ielts-reading-polarity-hint">
            FALSE = Text states opposite · NOT GIVEN = Unstated
          </p>
        </div>
      );
    }

    if (q.archetype === 'yes_no_not_given') {
      const choices =
        q.options && q.options.length > 0
          ? q.options
          : ['YES', 'NO', 'NOT GIVEN'];
      return (
        <div className="ielts-reading-tfng-wrap">
          <div className="ielts-reading-tfng-row" role="group" aria-label={`Q${idx + 1} Yes No Not Given options`}>
            {choices.map((opt) => {
              const isSelected = currentValue === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setActiveTaggingQId(q.id);
                    setAnswers((prev) => ({ ...prev, [q.id]: opt }));
                  }}
                  className={`ielts-reading-choice-pill ${isSelected ? 'is-selected' : ''}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          <p className="ielts-reading-polarity-hint">
            NO = Contradicts writer&apos;s view · NOT GIVEN = View unstated
          </p>
        </div>
      );
    }

    if (q.archetype === 'multiple_choice_multi' && q.options && q.options.length > 0) {
      const selectedSet = new Set(
        currentValue
          ? currentValue
              .split('|')
              .map((v) => v.trim())
              .filter(Boolean)
          : []
      );
      return (
        <div className="ielts-options-list">
          {q.options.map((opt) => {
            const isSelected = selectedSet.has(opt);
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setActiveTaggingQId(q.id);
                  handleToggleMultiChoiceOption(q.id, opt);
                }}
                className={`ielts-option-btn ${isSelected ? 'is-selected' : ''}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      );
    }

    if (q.options && q.options.length > 5) {
      return (
        <label className="ielts-sim-field">
          <span>Choose option for Q{idx + 1}</span>
          <select
            value={currentValue}
            onFocus={() => setActiveTaggingQId(q.id)}
            onChange={(e) =>
              setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
            }
            className="ielts-sim-select"
          >
            <option value="">— Select an answer —</option>
            {q.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
      );
    }

    if (q.options && q.options.length > 0) {
      return (
        <div className="ielts-options-list">
          {q.options.map((opt) => {
            const isSelected = currentValue === opt;
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setActiveTaggingQId(q.id);
                  setAnswers((prev) => ({ ...prev, [q.id]: opt }));
                }}
                className={`ielts-option-btn ${isSelected ? 'is-selected' : ''}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      );
    }

    // Typed short-answer / completion input with live IELTS hyphen-aware word-limit gauge
    const wordCount = countIeltsReadingWords(currentValue);
    const limit = q.maxWords ?? 3;
    const isOverLimit = q.maxWords !== undefined && wordCount > q.maxWords;

    return (
      <div className="ielts-reading-input-wrap">
        <input
          type="text"
          value={currentValue}
          onFocus={() => setActiveTaggingQId(q.id)}
          onChange={(e) =>
            setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
          }
          placeholder="Type exact verbatim words from the passage…"
          aria-label={`Answer for Question ${idx + 1}`}
          className={`ielts-reading-text-input ${isOverLimit ? 'is-over-limit' : ''}`}
          autoComplete="off"
          spellCheck={false}
        />
        <div
          className={`ielts-reading-word-gauge mono ${isOverLimit ? 'is-over-limit' : ''}`}
          role="status"
        >
          <span>
            {wordCount} / {limit} words · Hyphenated = 1 word
          </span>
          {isOverLimit ? (
            <strong>EXCEEDS LIMIT (0 Marks)</strong>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div className="ielts-reading-studio">
      {/* Top Exam HUD Strip */}
      <div className="ielts-reading-hud">
        <div className="ielts-reading-hud-row">
          <div className="ielts-reading-clock-group">
            <div
              className={`ielts-countdown-pill mono ${secondsLeft <= 120 && isClockRunning ? 'is-urgent' : ''}`}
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
            <span className="badge badge-amber">
              <AlertTriangle size={13} aria-hidden="true" />
              <span>0 Extra Transfer Minutes — Answers Record Live</span>
            </span>
            <span className="badge badge-neutral mono">
              {track === 'general_training' ? 'General Training' : 'Academic'} ·{' '}
              {answeredCount}/{mastery.questions.length} Answered
            </span>
          </div>
        </div>

        {urduSupport ? (
          <div className="ielts-urdu-strategy-bar">
            <button
              type="button"
              className="btn btn-ghost btn-sm ielts-urdu-strategy-toggle"
              aria-expanded={showUrduStrategy}
              onClick={() => setShowUrduStrategy((prev) => !prev)}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>
                {showUrduStrategy
                  ? 'Hide Urdu Reading Strategy & Trap Tips'
                  : 'Urdu Reading Strategy & Trap Tips'}
              </span>
            </button>
            {showUrduStrategy ? (
              <UrduGloss
                text="ریڈنگ حکمتِ عملی: امتحانی عبارت اصل انگریزی میں ہی پڑھیں، ہر جواب کا ثبوت پیراگراف میں Proof Tag سے نشان زد کریں، اور TRUE/FALSE بمقابلہ NOT GIVEN کے جال میں اندازہ نہ لگائیں۔"
              />
            ) : null}
          </div>
        ) : null}

        {/* Question Navigator + Pane Layout Switcher */}
        <div className="ielts-reading-nav-bar">
          <div
            className="ielts-reading-q-nav"
            role="navigation"
            aria-label="Reading question quick jump"
          >
            {mastery.questions.map((q, idx) => {
              const isAnswered = (answers[q.id] ?? '').trim().length > 0;
              const evalItem = readingResult?.itemResults[q.id];
              const isSelectedForTagging = activeTaggingQId === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => handleScrollToQuestion(q.id)}
                  className={`ielts-reading-q-pill mono ${
                    evalItem
                      ? evalItem.isCorrect
                        ? 'is-correct'
                        : 'is-missed'
                      : isAnswered
                        ? 'is-answered'
                        : ''
                  } ${isSelectedForTagging ? 'is-focused' : ''}`}
                  title={`Jump to Question ${idx + 1}`}
                >
                  Q{idx + 1}
                </button>
              );
            })}
          </div>

          <div
            className="segmented ielts-reading-view-switcher"
            role="group"
            aria-label="Reading workspace layout"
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
              className={`segmented-btn ${paneLayout === 'passage' ? 'active' : ''}`}
              aria-pressed={paneLayout === 'passage'}
              onClick={() => setPaneLayout('passage')}
            >
              <BookOpen size={14} aria-hidden="true" />
              <span>Passage Only</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${paneLayout === 'questions' ? 'active' : ''}`}
              aria-pressed={paneLayout === 'questions'}
              onClick={() => setPaneLayout('questions')}
            >
              <ListChecks size={14} aria-hidden="true" />
              <span>Questions Only</span>
            </button>
          </div>
        </div>
      </div>

      {/* Split-Pane Reading Workspace */}
      <div className={`ielts-reading-split layout-${paneLayout}`}>
        {/* LEFT PANE — Passage & Proof-Span Evidence Highlighter */}
        <section
          className="ielts-reading-passage-pane"
          aria-label="IELTS Reading Passage"
        >
          <div className="ielts-reading-pane-head">
            <div>
              <span className="ielts-kpi-label">Reading Passage</span>
              <h3 className="ielts-reading-passage-title">
                {mastery.passageTitle}
              </h3>
            </div>

            <div className="ielts-reading-tagging-toolbar">
              <label className="ielts-reading-tag-select-wrap">
                <Highlighter size={14} aria-hidden="true" />
                <span>Tagging Proof for:</span>
                <select
                  value={activeTaggingQId}
                  onChange={(e) => setActiveTaggingQId(e.target.value)}
                  className="ielts-reading-mini-select mono"
                >
                  {mastery.questions.map((q, idx) => (
                    <option key={q.id} value={q.id}>
                      Q{idx + 1}
                    </option>
                  ))}
                </select>
              </label>

              {readingResult ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowOfficialProofSpans((prev) => !prev)}
                >
                  {showOfficialProofSpans ? (
                    <>
                      <EyeOff size={14} aria-hidden="true" />
                      <span>Hide Official Proof Spans</span>
                    </>
                  ) : (
                    <>
                      <Eye size={14} aria-hidden="true" />
                      <span>Show Official Proof Spans</span>
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>

          <div className="ielts-reading-paragraphs-list">
            {mastery.paragraphs.map((para) => {
              const isPinnedForActiveQ =
                proofPicks[activeTaggingQId] === para.label;
              const isPulsing = pulsingParagraphLabel === para.label;
              const officialQuotes =
                readingResult && showOfficialProofSpans
                  ? (officialQuotesByParagraph[para.label] ?? [])
                  : [];
              const segments = splitParagraphByProofSpans(
                para.text,
                officialQuotes
              );

              return (
                <article
                  key={para.label}
                  ref={(el) => {
                    paragraphRefs.current[para.label] = el;
                  }}
                  className={`ielts-reading-paragraph-card ${isPinnedForActiveQ ? 'is-pinned' : ''} ${isPulsing ? 'is-pulsing-proof' : ''}`}
                >
                  <div className="ielts-reading-paragraph-top">
                    <div className="ielts-reading-paragraph-label-group">
                      <span className="badge badge-teal mono">
                        Paragraph {para.label}
                      </span>
                      {para.subTextTitle ? (
                        <strong className="ielts-reading-subtext-title">
                          {para.subTextTitle}
                        </strong>
                      ) : null}
                    </div>

                    <div className="ielts-reading-para-tools">
                      <button
                        type="button"
                        className={`ielts-reading-pin-btn ${isPinnedForActiveQ ? 'is-active' : ''}`}
                        onClick={() => handlePinParagraph(para.label)}
                      >
                        <BookmarkCheck size={13} aria-hidden="true" />
                        <span>
                          {isPinnedForActiveQ
                            ? `Pinned for Q${activeTaggingQNum}`
                            : `Pin Paragraph ${para.label} as Proof for Q${activeTaggingQNum}`}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="ielts-reading-pin-btn"
                        onClick={() =>
                          handleCaptureSelectedSpan(para.label, para.text)
                        }
                      >
                        <Highlighter size={13} aria-hidden="true" />
                        <span>Capture Selected Span for Q{activeTaggingQNum}</span>
                      </button>
                    </div>
                  </div>

                  <p className="ielts-reading-paragraph-text">
                    {segments.map((seg, sIdx) => {
                      if (seg.questionIds.length === 0) {
                        return <span key={sIdx}>{seg.text}</span>;
                      }
                      const badgeLabels = seg.questionIds
                        .map((qId) => `Q${questionIndexById[qId] ?? '?'}`)
                        .join(', ');
                      return (
                        <mark
                          key={sIdx}
                          className="ielts-proof-highlight"
                          title={`Official proof span for ${badgeLabels}`}
                        >
                          {seg.text}
                          <span className="ielts-proof-q-badge mono">
                            [{badgeLabels}]
                          </span>
                        </mark>
                      );
                    })}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* RIGHT PANE — Sticky Scrollable 12-Archetype Question Drawer */}
        <section
          className="ielts-reading-questions-pane"
          aria-label="IELTS Reading Questions"
        >
          <div className="ielts-reading-pane-head">
            <div>
              <span className="ielts-kpi-label">
                Answer Sheet (Pass Threshold: 75% / Band 7.0)
              </span>
              <h3 className="ielts-reading-passage-title">
                Questions 1–{mastery.questions.length}
              </h3>
            </div>
          </div>

          <div className="ielts-reading-questions-list">
            {mastery.questions.map((q, idx) => {
              const evalItem = readingResult?.itemResults[q.id];
              const currentProof = proofPicks[q.id] ?? '';
              const captured = capturedQuotes[q.id];
              const isCorrect = Boolean(evalItem?.isCorrect);
              const isMissed = Boolean(evalItem && !evalItem.isCorrect);

              return (
                <article
                  key={q.id}
                  id={`reading-question-${q.id}`}
                  ref={(el) => {
                    questionRefs.current[q.id] = el;
                  }}
                  className={`ielts-question-card ${
                    isCorrect ? 'is-correct' : isMissed ? 'is-missed' : ''
                  } ${activeTaggingQId === q.id ? 'is-active-tagging' : ''}`}
                >
                  <div className="ielts-question-head">
                    <div className="ielts-reading-q-meta">
                      <span className="badge badge-teal mono">Q{idx + 1}</span>
                      <span className="badge badge-neutral">
                        {ARCHETYPE_LABELS[q.archetype]}
                      </span>
                      {q.maxWords !== undefined ? (
                        <span className="badge badge-gold mono">
                          Max {q.maxWords} {q.maxWords === 1 ? 'word' : 'words'}
                        </span>
                      ) : null}
                    </div>

                    {evalItem ? (
                      evalItem.isCorrect ? (
                        <span className="badge badge-emerald">
                          <CheckCircle2 size={13} aria-hidden="true" />
                          <span>Correct ✓</span>
                        </span>
                      ) : evalItem.failureReason === 'exceeded_word_limit' ? (
                        <span className="badge badge-amber">
                          Word Limit Exceeded (0 Marks)
                        </span>
                      ) : evalItem.failureReason ===
                        'near_miss_spelling_or_plural' ? (
                        <span className="badge badge-amber">
                          1-Letter Spelling / Plural Mortality (0 Marks)
                        </span>
                      ) : (
                        <span className="badge badge-amber">
                          {evalItem.failureReason === 'unanswered'
                            ? 'Unanswered'
                            : 'Incorrect'}
                        </span>
                      )
                    ) : null}
                  </div>

                  <p className="ielts-question-prompt">{q.prompt}</p>

                  {renderQuestionInput(q, idx)}

                  {/* Per-Question Proof-Span Tag Pill */}
                  <div className="ielts-reading-proof-tag-row">
                    <label className="ielts-reading-proof-picker">
                      <Target size={13} aria-hidden="true" />
                      <span>Proof Paragraph:</span>
                      <select
                        value={currentProof}
                        onFocus={() => setActiveTaggingQId(q.id)}
                        onChange={(e) =>
                          setProofPicks((prev) => ({
                            ...prev,
                            [q.id]: e.target.value || null,
                          }))
                        }
                        className="ielts-reading-mini-select mono"
                      >
                        <option value="">Unpinned</option>
                        {mastery.paragraphs.map((p) => (
                          <option key={p.label} value={p.label}>
                            Paragraph {p.label}
                          </option>
                        ))}
                        <option value="NONE">No Span (Not Given)</option>
                      </select>
                    </label>

                    {captured ? (
                      <span className="ielts-reading-captured-snippet">
                        Captured (Para {captured.paragraphLabel}): &ldquo;
                        {captured.quote}&rdquo;
                      </span>
                    ) : null}
                  </div>

                  {/* Post-Check Explanation & Verbatim Proof Jump / Absence Audit */}
                  {evalItem ? (
                    <div className="ielts-question-explanation">
                      <div className="ielts-reading-answer-reveal">
                        <strong>Official Answer:</strong>{' '}
                        <span className="mono">
                          {evalItem.expectedPrimaryAnswer}
                        </span>
                        {evalItem.proofVerified ? (
                          <span className="badge badge-emerald">
                            Proof Tag Verified ✓
                          </span>
                        ) : null}
                      </div>

                      <p>{q.explanation}</p>
                      {urduSupport ? (
                        <UrduGloss
                          text={READING_ARCHETYPE_URDU_TIPS[q.archetype]}
                        />
                      ) : null}

                      {q.proofParagraphLabel ? (
                        <button
                          type="button"
                          className="ielts-proof-jump-btn"
                          onClick={() =>
                            handleJumpToProofParagraph(q.proofParagraphLabel!)
                          }
                        >
                          <Sparkles size={14} aria-hidden="true" />
                          <span>
                            Jump to Proof (Paragraph {q.proofParagraphLabel}) →
                          </span>
                        </button>
                      ) : (
                        <div className="ielts-absence-audit-box">
                          <ShieldCheck size={15} aria-hidden="true" />
                          <span>
                            <strong>Absence-of-Evidence Audit:</strong>{' '}
                            Intentionally Zero Proof Span in Passage
                          </span>
                        </div>
                      )}
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Post-Check Diagnostic Summary Banner & Spiral Repair Bridges */}
      {readingResult ? (
        <div className="ielts-reading-summary-stack">
          <div
            className={`ielts-feedback-banner ${readingResult.passed ? 'is-success' : 'is-warning'}`}
            role="status"
          >
            {readingResult.passed ? (
              <ShieldCheck size={18} aria-hidden="true" />
            ) : (
              <AlertTriangle size={18} aria-hidden="true" />
            )}
            <div className="ielts-reading-summary-body">
              <strong>
                Score: {readingResult.score} / {readingResult.total} (
                {readingResult.scorePct}%) · Estimated Reading Band{' '}
                {readingResult.estimatedBand.toFixed(1)}
              </strong>
              <div className="ielts-reading-summary-metrics mono">
                <span>
                  Word-Limit Penalties: {readingResult.wordLimitViolations}
                </span>
                <span>
                  Spelling / Plural Near-Misses:{' '}
                  {readingResult.spellingMortalityCount}
                </span>
                <span>
                  Verified Proof Spans: {readingResult.proofVerifiedCount}/
                  {readingResult.total}
                </span>
              </div>
              <p>
                {readingResult.passed
                  ? 'Stage 4 Reading Mastery Verified (75%+ Academic Band 7.0+ threshold cleared)! Continue to Stage 5: Closed-Book Recall.'
                  : 'Score at least 75% (6 of 8) to pass Stage 4. Use Jump to Proof above to inspect highlighted evidence spans, check any word-limit or spelling alerts, and retry missed items.'}
              </p>
            </div>
          </div>

          {readingResult.missedQuestionIds.length > 0 &&
          spiralBridges.length > 0 ? (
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
          {readingResult && !readingResult.passed ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleRetryMissed}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Retry Missed Questions</span>
            </button>
          ) : null}

          <button
            type="button"
            className="btn btn-primary"
            disabled={isSubmitting}
            onClick={handleSubmitReading}
          >
            <span>
              {isSubmitting ? 'Grading Reading Sheet…' : 'Check Reading Answers'}
            </span>
          </button>

          {isStageCompleted || readingResult?.passed ? (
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
