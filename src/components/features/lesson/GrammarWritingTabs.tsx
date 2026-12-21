'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardList,
  Eye,
  EyeOff,
  GalleryHorizontalEnd,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { MasteryCriteriaBar } from '@/components/features/lesson/MasteryCriteriaBar';
import { useToast } from '@/components/ui/Toast';
import {
  evaluateGrammarMastery,
  evaluateWritingMastery,
  findMatchedTargetKeywords,
} from '@/lib/curriculum/mastery-rules';
import {
  countWords,
  getWordCountMeta,
} from '@/lib/curriculum/progress-logic';
import { dispatchFluencyXpUpdate } from '@/lib/events/student-events';
import {
  saveWritingDraftAction,
  submitLessonGrammarAction,
} from '@/lib/progress/actions';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  CurriculumLesson,
  CurriculumUnit,
  GrammarQuestion,
  GrammarQuestionCategory,
} from '@/types/domain';

const WRITING_EVAL_TIMEOUT_MS = 25_000;

const GRAMMAR_CATEGORY_LABELS: Record<GrammarQuestionCategory, string> = {
  error_spot: 'Spot the Error',
  connector: 'Connector',
  tense: 'Verb Tense',
  structure: 'Sentence Structure',
  collocation: 'Natural Collocation',
  register: 'Polite & Formal Tone',
};

interface WritingFeedbackData {
  encouragingFeedback: string;
  tenseConsistency?: string;
  vocabularyUsed?: string[];
  score?: number;
  passed: boolean;
  revisionSteps?: string[];
}

interface GrammarWritingTabsProps {
  unit: CurriculumUnit;
  lesson: CurriculumLesson;
  initialGrammarAnswers: Record<string, string>;
  initialGrammarChecked: boolean;
  initialGrammarScore: number | null;
  initialWritingDraft: string;
  initialWritingEvaluated: boolean;
  initialWritingFeedback: string | null;
  onGrammarCompleted: (payload: {
    passed: boolean;
    score: number;
    scorePct: number;
    answers: Record<string, string>;
    completedSteps?: number[];
    xpAwarded?: number;
    newTotalXp?: number;
  }) => void;
  onWritingCompleted: (payload: {
    passed: boolean;
    draftText: string;
    feedbackText: string;
    completedSteps?: number[];
  }) => void;
  activeTabExternal?: 'grammar' | 'writing';
  onActiveTabChange?: (tab: 'grammar' | 'writing') => void;
}

const BLANK_REGEX = /_{3,}/;

function renderPromptWithPuzzleSlot(
  question: GrammarQuestion,
  chosen: string | undefined,
  state: 'empty' | 'filled' | 'correct' | 'wrong'
): ReactNode {
  if (!BLANK_REGEX.test(question.prompt)) {
    return <div className="puzzle-prompt-headline">{question.prompt}</div>;
  }

  const parts = question.prompt.split(BLANK_REGEX);
  const slotText =
    state === 'correct'
      ? chosen || question.ans
      : chosen || 'tap a tile below';

  return (
    <div className="puzzle-prompt-sentence">
      {parts.map((segment, idx) => (
        <span key={`${question.id}-seg-${idx}`}>
          {segment}
          {idx < parts.length - 1 ? (
            <span className={`puzzle-slot is-${state}`}>
              {state === 'correct' ? (
                <Check size={13} aria-hidden="true" />
              ) : null}
              <span>{slotText}</span>
            </span>
          ) : null}
        </span>
      ))}
    </div>
  );
}

export function GrammarWritingTabs({
  unit,
  lesson,
  initialGrammarAnswers,
  initialGrammarChecked,
  initialGrammarScore,
  initialWritingDraft,
  initialWritingEvaluated,
  initialWritingFeedback,
  onGrammarCompleted,
  onWritingCompleted,
  activeTabExternal,
  onActiveTabChange,
}: GrammarWritingTabsProps) {
  const { showToast } = useToast();
  const lc = lesson.content;
  const [internalActiveTab, setInternalActiveTab] = useState<
    'grammar' | 'writing'
  >('grammar');
  const activeTab = activeTabExternal ?? internalActiveTab;
  const grammarTabRef = useRef<HTMLButtonElement | null>(null);
  const writingTabRef = useRef<HTMLButtonElement | null>(null);

  function handleSelectTab(nextTab: 'grammar' | 'writing') {
    setInternalActiveTab(nextTab);
    onActiveTabChange?.(nextTab);
  }

  function handleModeTabKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    let nextTab: 'grammar' | 'writing' | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      nextTab = activeTab === 'grammar' ? 'writing' : 'grammar';
    } else if (event.key === 'Home') {
      nextTab = 'grammar';
    } else if (event.key === 'End') {
      nextTab = 'writing';
    }
    if (!nextTab) return;
    event.preventDefault();
    handleSelectTab(nextTab);
    if (nextTab === 'grammar') {
      grammarTabRef.current?.focus();
    } else {
      writingTabRef.current?.focus();
    }
  }

  // Grammar Card Deck & state
  const [grammarViewMode, setGrammarViewMode] = useState<'deck' | 'sheet'>(
    'sheet'
  );
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(
    initialGrammarAnswers
  );
  const [grammarPassed, setGrammarPassed] = useState(initialGrammarChecked);
  const [grammarSubmitted, setGrammarSubmitted] = useState(
    initialGrammarChecked ||
      (initialGrammarScore !== null &&
        Object.keys(initialGrammarAnswers).length > 0)
  );
  const [grammarScore, setGrammarScore] = useState<number | null>(
    initialGrammarScore
  );
  const [missedQuestionIds, setMissedQuestionIds] = useState<string[]>(() => {
    if (
      initialGrammarScore === null ||
      Object.keys(initialGrammarAnswers).length === 0
    ) {
      return [];
    }
    return lc.grammarQs
      .filter(
        (q) =>
          Boolean(initialGrammarAnswers[q.id]) &&
          initialGrammarAnswers[q.id] !== q.ans
      )
      .map((q) => q.id);
  });
  const [lockedCorrectIds, setLockedCorrectIds] = useState<string[]>(() => {
    if (
      initialGrammarScore === null ||
      Object.keys(initialGrammarAnswers).length === 0
    ) {
      return [];
    }
    return lc.grammarQs
      .filter((q) => initialGrammarAnswers[q.id] === q.ans)
      .map((q) => q.id);
  });
  const [checkingGrammar, setCheckingGrammar] = useState(false);

  const localDraftKey = `mualim_draft_lesson_${lesson.id}`;
  const recoveredLocalDraft = useSyncExternalStore(
    (callback) => {
      window.addEventListener('storage', callback);
      return () => window.removeEventListener('storage', callback);
    },
    () => {
      try {
        return window.localStorage.getItem(localDraftKey) ?? '';
      } catch {
        return '';
      }
    },
    () => ''
  );

  // Writing state
  const [editedDraft, setEditedDraft] = useState<string | null>(null);
  const draft =
    editedDraft !== null
      ? editedDraft
      : initialWritingDraft.trim()
        ? initialWritingDraft
        : recoveredLocalDraft;

  const [saveStatus, setSaveStatus] = useState<string>(
    initialWritingDraft.trim() ? '✓ Draft saved' : 'Auto-saves as you type'
  );
  const [savingDraft, setSavingDraft] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [writingPassed, setWritingPassed] = useState(initialWritingEvaluated);
  const [showModelSample, setShowModelSample] = useState(false);
  const [feedback, setFeedback] = useState<WritingFeedbackData | null>(
    initialWritingFeedback
      ? {
          encouragingFeedback: initialWritingFeedback,
          passed: initialWritingEvaluated,
        }
      : null
  );
  const [evalError, setEvalError] = useState<string | null>(null);
  const [checkedChecklist, setCheckedChecklist] = useState<
    Record<number, boolean>
  >({});

  const autosaveTimerRef = useRef<number | null>(null);
  const wordCount = countWords(draft);
  const wcMeta = getWordCountMeta(wordCount);

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current !== null) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, []);

  const lockedCorrectSet = useMemo(
    () => new Set(lockedCorrectIds),
    [lockedCorrectIds]
  );

  const grammarMastery = useMemo(() => {
    const total = lc.grammarQs.length;
    const correct =
      grammarScore !== null
        ? grammarScore
        : grammarPassed
          ? total
          : lockedCorrectIds.length;
    return evaluateGrammarMastery({
      correctCount: correct,
      totalCount: total,
      missedQuestionIds,
    });
  }, [
    grammarPassed,
    grammarScore,
    lc.grammarQs.length,
    lockedCorrectIds.length,
    missedQuestionIds,
  ]);

  const liveMatchedKeywords = useMemo(
    () => findMatchedTargetKeywords(draft, lc.rubricKeywords),
    [draft, lc.rubricKeywords]
  );

  const effectiveWritingVocabCount =
    feedback?.vocabularyUsed && editedDraft === null
      ? Math.max(feedback.vocabularyUsed.length, liveMatchedKeywords.length)
      : liveMatchedKeywords.length;

  const writingMastery = useMemo(() => {
    const scoreVal =
      feedback?.score !== undefined
        ? feedback.score
        : writingPassed
          ? 80
          : 0;
    const evaluation = evaluateWritingMastery({
      wordCount,
      targetRange: wcMeta.status,
      vocabularyUsedCount: effectiveWritingVocabCount,
      score: scoreVal,
    });

    const checks = evaluation.checks.map((check) =>
      check.id === 'writing-score' &&
      feedback?.score === undefined &&
      !writingPassed
        ? { ...check, detail: 'Pending check' }
        : check
    );

    return {
      ...evaluation,
      passed: writingPassed || (Boolean(feedback?.passed) && evaluation.passed),
      checks,
    };
  }, [
    effectiveWritingVocabCount,
    feedback?.passed,
    feedback?.score,
    wcMeta.status,
    wordCount,
    writingPassed,
  ]);

  function handleSelectOption(questionId: string, option: string) {
    if (lockedCorrectSet.has(questionId) && !grammarPassed) {
      return;
    }

    const nextAnswers = { ...answers, [questionId]: option };
    setAnswers(nextAnswers);

    if (grammarSubmitted && !grammarPassed) {
      setGrammarSubmitted(false);
    }

    // Synchronous auto-advance to next unanswered question in Card Deck mode
    if (grammarViewMode === 'deck' && lc.grammarQs.length > 1) {
      const currentIdx = lc.grammarQs.findIndex((q) => q.id === questionId);
      const start = currentIdx >= 0 ? currentIdx : activeQuestionIndex;
      for (let offset = 1; offset < lc.grammarQs.length; offset += 1) {
        const candidateIdx = (start + offset) % lc.grammarQs.length;
        const candidate = lc.grammarQs[candidateIdx];
        if (
          candidate &&
          !lockedCorrectSet.has(candidate.id) &&
          !nextAnswers[candidate.id]
        ) {
          setActiveQuestionIndex(candidateIdx);
          break;
        }
      }
    }
  }

  function handleRetryMissedQuestions() {
    if (missedQuestionIds.length === 0) return;
    const missedSet = new Set(missedQuestionIds);
    const correctIds = lc.grammarQs
      .filter((q) => !missedSet.has(q.id))
      .map((q) => q.id);

    setLockedCorrectIds(correctIds);
    setAnswers((prev) => {
      const next = { ...prev };
      for (const missedId of missedQuestionIds) {
        delete next[missedId];
      }
      return next;
    });
    setGrammarSubmitted(false);

    // Synchronously focus the first missed question in Card Deck mode
    const firstMissedIndex = lc.grammarQs.findIndex((q) => missedSet.has(q.id));
    setActiveQuestionIndex(firstMissedIndex >= 0 ? firstMissedIndex : 0);

    showToast(
      `Correct answers locked! Fix the ${missedQuestionIds.length} missed ${missedQuestionIds.length === 1 ? 'question' : 'questions'} and check again.`,
      'success'
    );
  }

  async function handleCheckGrammar() {
    setCheckingGrammar(true);
    try {
      const result = await submitLessonGrammarAction({
        lessonId: lesson.id,
        answers,
      });

      if (!result.ok) {
        showToast(result.error ?? 'Please answer all questions first.', 'warn');
        return;
      }

      const missedSet = new Set(result.missedQuestionIds);
      const nextLockedCorrect = lc.grammarQs
        .filter((q) => !missedSet.has(q.id))
        .map((q) => q.id);

      setGrammarSubmitted(true);
      setGrammarScore(result.score);
      setMissedQuestionIds(result.missedQuestionIds);
      setLockedCorrectIds(nextLockedCorrect);

      const nextPassed = grammarPassed || result.passed;
      setGrammarPassed(nextPassed);

      if (result.xpAwarded > 0 || result.newTotalXp !== undefined) {
        dispatchFluencyXpUpdate({
          delta: result.xpAwarded,
          ...(result.newTotalXp !== undefined
            ? { newTotalXp: result.newTotalXp }
            : {}),
        });
      }

      onGrammarCompleted({
        passed: nextPassed,
        score: result.score,
        scorePct: result.scorePct,
        answers,
        completedSteps: result.completedSteps,
        xpAwarded: result.xpAwarded,
        newTotalXp: result.newTotalXp,
      });

      showToast(
        result.passed
          ? `Grammar mastered! ${result.score}/${result.total} (${result.scorePct}%)`
          : `Score: ${result.score}/${result.total} (${result.scorePct}%) — click Retry Missed Questions to reach 80%+`,
        result.passed ? 'success' : 'warn'
      );
    } finally {
      setCheckingGrammar(false);
    }
  }

  function persistLocalDraft(text: string) {
    try {
      window.localStorage.setItem(localDraftKey, text);
    } catch {
      // Ignore storage failures.
    }
  }

  function handleDraftChange(nextText: string) {
    setEditedDraft(nextText);
    setEvalError(null);
    persistLocalDraft(nextText);
    setSaveStatus('Saving…');

    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current);
    }

    autosaveTimerRef.current = window.setTimeout(() => {
      void saveWritingDraftAction({
        unitId: unit.id,
        lessonId: lesson.id,
        sourceType: 'lesson',
        draftText: nextText,
      }).then((res) => {
        setSaveStatus(res.ok ? '✓ Draft saved' : 'Saved locally');
      });
    }, 900);
  }

  async function handleManualSaveDraft() {
    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    setSavingDraft(true);
    persistLocalDraft(draft);

    try {
      const res = await saveWritingDraftAction({
        unitId: unit.id,
        lessonId: lesson.id,
        sourceType: 'lesson',
        draftText: draft,
      });
      if (res.ok) {
        setSaveStatus('✓ Draft saved');
        showToast('Writing draft saved', 'success');
      } else {
        setSaveStatus('Saved locally');
        showToast(res.error ?? 'Draft kept safely on this device', 'warn');
      }
    } finally {
      setSavingDraft(false);
    }
  }

  function handleTrySample() {
    handleDraftChange(lc.writingSample);
  }

  async function handleEvaluateWriting() {
    setEvalError(null);
    if (wordCount < 12) {
      showToast(
        'Write at least 12 words (or click Try Sample Text) to check your writing',
        'warn'
      );
      return;
    }

    setEvaluating(true);
    persistLocalDraft(draft);

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        WRITING_EVAL_TIMEOUT_MS
      );

      let response: Response;
      try {
        response = await fetch('/api/writing/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            unitId: unit.id,
            lessonId: lesson.id,
            sourceType: 'lesson',
            promptText: lc.writingPrompt,
            draftText: draft,
            targetKeywords: lc.rubricKeywords,
          }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timeoutId);
      }

      const payload = (await response.json()) as
        | {
            error?: string;
            score?: number;
            passed?: boolean;
            encouragingFeedback?: string;
            tenseConsistency?: string;
            vocabularyUsed?: string[];
            revisionSteps?: string[];
            completedSteps?: number[];
          }
        | undefined;

      if (!response.ok || !payload?.encouragingFeedback) {
        const message =
          payload?.error ??
          'Could not evaluate right now. Your draft is preserved — please retry.';
        setEvalError(message);
        showToast(message, 'warn');
        return;
      }

      const evalPassed = Boolean(payload.passed);
      const nextPassed = writingPassed || evalPassed;
      setWritingPassed(nextPassed);
      setSaveStatus('✓ Draft saved');
      setFeedback({
        encouragingFeedback: payload.encouragingFeedback,
        tenseConsistency: payload.tenseConsistency,
        vocabularyUsed: payload.vocabularyUsed,
        score: payload.score,
        passed: evalPassed,
        revisionSteps: payload.revisionSteps,
      });

      onWritingCompleted({
        passed: nextPassed,
        draftText: draft,
        feedbackText: payload.encouragingFeedback,
        completedSteps: payload.completedSteps,
      });

      showToast(
        evalPassed
          ? `Writing passed! (${payload.score ?? 70}/100)`
          : `Writing checked (${payload.score ?? 0}/100) — revise using the tips below to pass`,
        evalPassed ? 'success' : 'warn'
      );
    } catch {
      const message =
        'Network issue while contacting the writing coach. Your draft was NOT lost — please try again.';
      setEvalError(message);
      showToast(message, 'warn');
    } finally {
      setEvaluating(false);
    }
  }

  const matchedKeywordSet = useMemo(
    () => new Set(liveMatchedKeywords.map((w) => w.toLowerCase())),
    [liveMatchedKeywords]
  );

  const safeActiveIdx = Math.min(
    Math.max(0, activeQuestionIndex),
    Math.max(0, lc.grammarQs.length - 1)
  );
  const visibleQuestions =
    grammarViewMode === 'deck' && lc.grammarQs[safeActiveIdx]
      ? [lc.grammarQs[safeActiveIdx]!]
      : lc.grammarQs;

  const answeredCount = lc.grammarQs.filter((q) => Boolean(answers[q.id])).length;
  const wordGaugePct = Math.min(100, Math.round((wordCount / 80) * 100));
  const wordGaugeTone = getProgressTone(wordGaugePct);

  function renderQuestionCard(question: GrammarQuestion, displayIdx: number) {
    const chosen = answers[question.id];
    const isLockedCorrect = lockedCorrectSet.has(question.id);
    const isMissed =
      grammarSubmitted && missedQuestionIds.includes(question.id);
    const isCorrectChoice =
      (grammarSubmitted && !isMissed && chosen === question.ans) ||
      isLockedCorrect;

    const slotState: 'empty' | 'filled' | 'correct' | 'wrong' = isCorrectChoice
      ? 'correct'
      : isMissed
        ? 'wrong'
        : chosen
          ? 'filled'
          : 'empty';

    return (
      <div key={question.id} className="puzzle-card">
        <div className="puzzle-card-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
            <span className="badge badge-teal mono">
              Q{displayIdx + 1} of {lc.grammarQs.length}
            </span>
            {question.category ? (
              <span className="badge badge-neutral">
                {GRAMMAR_CATEGORY_LABELS[question.category]}
              </span>
            ) : null}
          </div>

          {isCorrectChoice ? (
            <span className="badge badge-emerald">
              <Check size={11} aria-hidden="true" />
              <span>Correct</span>
            </span>
          ) : isMissed ? (
            <span className="badge badge-crimson">Needs Retry</span>
          ) : chosen ? (
            <span className="badge badge-teal">Selected</span>
          ) : (
            <span className="badge badge-neutral">Choose 1 tile</span>
          )}
        </div>

        {renderPromptWithPuzzleSlot(question, chosen, slotState)}

        <div className="puzzle-options-stack">
          {question.opts.map((option, optIdx) => {
            let optionClass = '';
            if (isLockedCorrect) {
              if (option === question.ans) optionClass = 'correct';
            } else if (grammarSubmitted) {
              if (grammarPassed && option === question.ans) {
                optionClass = 'correct';
              } else if (chosen === option && chosen !== question.ans) {
                optionClass = 'wrong';
              } else if (chosen === option && chosen === question.ans) {
                optionClass = 'correct';
              }
            } else if (chosen === option) {
              optionClass = 'selected';
            }

            return (
              <button
                key={option}
                type="button"
                className={`quiz-option puzzle-opt-btn ${optionClass}`}
                disabled={isLockedCorrect && !grammarPassed}
                aria-pressed={chosen === option}
                onClick={() => handleSelectOption(question.id, option)}
              >
                <span className="puzzle-opt-key" aria-hidden="true">
                  {String.fromCharCode(65 + optIdx)}
                </span>
                <span>{option}</span>
              </button>
            );
          })}
        </div>

        {grammarSubmitted && question.explanation ? (
          <div
            style={{
              marginTop: '12px',
              padding: '11px 14px',
              borderRadius: '10px',
              fontSize: '15px',
              lineHeight: 1.55,
              background: isCorrectChoice
                ? 'var(--emerald-50)'
                : 'var(--crimson-50)',
              border: `1.5px solid ${
                isCorrectChoice
                  ? 'var(--emerald-100)'
                  : 'var(--crimson-200)'
              }`,
              color: isCorrectChoice
                ? 'var(--emerald-700)'
                : 'var(--crimson-700)',
            }}
          >
            <strong>Why:</strong> {question.explanation}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div data-step4-tab={activeTab}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '14px',
        }}
      >
        <div className="stage-step-eyebrow-row">
          <span className="badge badge-teal">
            Step 4 · Grammar &amp; Writing Practice
          </span>
          <h2>Grammar &amp; Writing Practice</h2>
          <div
            style={{
              fontSize: '15px',
              color: '#334155',
              lineHeight: 1.5,
            }}
          >
            Master {lc.grammarQs.length} grammar items (≥ 80%) and a 40–120 word
            paragraph (≥ 70%) to complete Step 4.
          </div>
        </div>

        <div
          className="segmented"
          data-tour="step4-mode-tabs"
          role="tablist"
          aria-label="Grammar or Writing Tab"
        >
          <button
            ref={grammarTabRef}
            type="button"
            role="tab"
            aria-selected={activeTab === 'grammar'}
            tabIndex={activeTab === 'grammar' ? 0 : -1}
            className={`segmented-btn ${activeTab === 'grammar' ? 'active' : ''}`}
            onClick={() => handleSelectTab('grammar')}
            onKeyDown={handleModeTabKeyDown}
          >
            Grammar {grammarPassed ? '✓' : `(${lc.grammarQs.length} Qs)`}
          </button>
          <button
            ref={writingTabRef}
            type="button"
            role="tab"
            aria-selected={activeTab === 'writing'}
            tabIndex={activeTab === 'writing' ? 0 : -1}
            className={`segmented-btn ${activeTab === 'writing' ? 'active' : ''}`}
            onClick={() => handleSelectTab('writing')}
            onKeyDown={handleModeTabKeyDown}
          >
            Writing {writingPassed ? '✓' : '(40–120w)'}
          </button>
        </div>
      </div>

      {activeTab === 'grammar' ? (
        <div>
          <div data-tour="step4-grammar-criteria">
            <MasteryCriteriaBar
              title="Grammar Mastery Criteria"
              checks={grammarMastery.checks}
              passed={grammarPassed}
              coachingHint={grammarMastery.coachingHint}
              showHint={grammarSubmitted && !grammarPassed}
            />
          </div>

          {/* Grammar Question Jumper Pills + Card Deck / Full Sheet Toggle */}
          <div className="puzzle-deck-toolbar" data-tour="step4-layout-toolbar">
            <div
              className="puzzle-jumper-pills"
              role="group"
              aria-label="Grammar questions"
            >
              {lc.grammarQs.map((q, idx) => {
                const isCurrent =
                  grammarViewMode === 'deck' && idx === safeActiveIdx;
                const isLocked = lockedCorrectSet.has(q.id);
                const isWrong =
                  grammarSubmitted && missedQuestionIds.includes(q.id);
                const isRight =
                  isLocked ||
                  (grammarSubmitted && !isWrong && answers[q.id] === q.ans);
                const isAnswered = Boolean(answers[q.id]);

                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`puzzle-jumper-btn ${isCurrent ? 'is-current' : ''} ${
                      isRight
                        ? 'is-right'
                        : isWrong
                          ? 'is-wrong'
                          : isAnswered
                            ? 'is-answered'
                            : ''
                    }`}
                    aria-pressed={isCurrent}
                    onClick={() => {
                      setGrammarViewMode('deck');
                      setActiveQuestionIndex(idx);
                    }}
                  >
                    <span>Q{idx + 1}</span>
                    {isRight ? (
                      <Check size={11} aria-hidden="true" />
                    ) : isWrong ? (
                      <span aria-hidden="true">!</span>
                    ) : isAnswered ? (
                      <span className="puzzle-dot-filled" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div
              className="deck-view-switcher"
              role="group"
              aria-label="Grammar layout mode"
            >
              <button
                type="button"
                className={`deck-view-btn ${grammarViewMode === 'deck' ? 'active' : ''}`}
                aria-pressed={grammarViewMode === 'deck'}
                onClick={() => setGrammarViewMode('deck')}
              >
                <GalleryHorizontalEnd size={17} aria-hidden="true" />
                <span>Card Deck</span>
              </button>
              <button
                type="button"
                className={`deck-view-btn ${grammarViewMode === 'sheet' ? 'active' : ''}`}
                aria-pressed={grammarViewMode === 'sheet'}
                onClick={() => setGrammarViewMode('sheet')}
              >
                <ClipboardList size={17} aria-hidden="true" />
                <span>Full Sheet</span>
              </button>
            </div>
          </div>

          <div className="puzzle-deck-body" data-tour="step4-grammar-questions">
            {visibleQuestions.map((question) => {
              const actualIdx = lc.grammarQs.findIndex(
                (q) => q.id === question.id
              );
              return renderQuestionCard(
                question,
                actualIdx >= 0 ? actualIdx : 0
              );
            })}
          </div>

          {grammarViewMode === 'deck' && lc.grammarQs.length > 1 ? (
            <div className="puzzle-card-nav">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={safeActiveIdx <= 0}
                onClick={() =>
                  setActiveQuestionIndex((prev) => Math.max(0, prev - 1))
                }
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Previous Question</span>
              </button>
              <span
                className="mono"
                style={{ fontSize: '14px', fontWeight: 700, color: '#334155' }}
              >
                {answeredCount} of {lc.grammarQs.length} answered
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={safeActiveIdx >= lc.grammarQs.length - 1}
                onClick={() =>
                  setActiveQuestionIndex((prev) =>
                    Math.min(lc.grammarQs.length - 1, prev + 1)
                  )
                }
              >
                <span>Next Question</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {grammarSubmitted && !grammarPassed && grammarScore !== null ? (
            <div
              role="alert"
              style={{
                marginTop: '12px',
                marginBottom: '12px',
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'var(--crimson-50)',
                border: '1px solid var(--crimson-200)',
                color: 'var(--crimson-700)',
                fontSize: '14.5px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <span>
                Score {grammarMastery.scorePct}% — 80% needed to pass (
                {grammarScore} / {lc.grammarQs.length} correct)
              </span>
              <span className="badge badge-crimson mono">
                {missedQuestionIds.length}{' '}
                {missedQuestionIds.length === 1 ? 'item' : 'items'} to fix
              </span>
            </div>
          ) : null}

          {/* Always-visible Grammar Action Footer */}
          <div className="puzzle-footer-actions" data-tour="step4-grammar-footer">
            {grammarSubmitted &&
            !grammarPassed &&
            missedQuestionIds.length > 0 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleRetryMissedQuestions}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>
                  Retry Missed Questions ({missedQuestionIds.length})
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                disabled={checkingGrammar}
                onClick={() => void handleCheckGrammar()}
              >
                {checkingGrammar ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Checking…</span>
                  </>
                ) : lockedCorrectIds.length > 0 && !grammarPassed ? (
                  'Re-Check Answers'
                ) : (
                  'Check My Answers'
                )}
              </button>
            )}

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleSelectTab('writing')}
            >
              Switch to Writing →
            </button>

            {grammarSubmitted && grammarScore !== null ? (
              <span
                className={`badge ${
                  grammarPassed ? 'badge-emerald' : 'badge-crimson'
                }`}
              >
                Score: {grammarScore} / {lc.grammarQs.length} (
                {grammarMastery.scorePct}%){' '}
                {grammarPassed ? '· Mastered' : '· 80% needed to pass'}
              </span>
            ) : null}
          </div>
        </div>
      ) : (
        /* WRITING SUB-STAGE — Split Live-Keyword Coaching Pad */
        <div>
          <div data-tour="step4-writing-criteria">
            <MasteryCriteriaBar
              title="Writing Pass Criteria"
              checks={writingMastery.checks}
              passed={writingPassed}
              coachingHint={writingMastery.coachingHint}
              showHint={Boolean(feedback) && !writingPassed}
            />
          </div>

          <div className="writing-studio-split">
            {/* LEFT COLUMN: Prompt, Live Word Gauge, Live Keyword Radar & Checklist */}
            <div
              className="writing-studio-sidebar"
              data-tour="step4-writing-sidebar"
            >
              <div className="mission-ticket-card">
                <div className="kpi-eyebrow" style={{ color: 'var(--teal-700)', marginBottom: '8px' }}>
                  Writing Prompt — Unit {unit.orderIndex}
                </div>
                <p
                  style={{
                    fontSize: '16.5px',
                    fontWeight: 600,
                    color: '#09111E',
                    lineHeight: 1.6,
                  }}
                >
                  {lc.writingPrompt}
                </p>

                {/* Live 40–120 Word Gauge Bar */}
                <div className="word-gauge-card">
                  <div className="word-gauge-head">
                    <span style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>
                      Word Gauge
                    </span>
                    <span
                      className="mono"
                      style={{
                        fontSize: '14.5px',
                        fontWeight: 800,
                        color: wordGaugeTone.textHex,
                      }}
                    >
                      {wordCount} / 40–120w
                    </span>
                  </div>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label="Writing word count progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={wordGaugePct}
                  >
                    <div
                      className={wordGaugeTone.fillClass}
                      style={{ width: wordGaugeTone.barWidthCss }}
                    />
                  </div>
                </div>

                {/* Live-Lighting Rubric Keyword Chips */}
                {lc.rubricKeywords.length > 0 ? (
                  <div className="keyword-radar-block">
                    <div className="keyword-radar-label">
                      <Sparkles size={13} aria-hidden="true" />
                      <span>Target keywords (use ≥ 2):</span>
                    </div>
                    <div className="keyword-radar-chips">
                      {lc.rubricKeywords.map((kw) => {
                        const used = matchedKeywordSet.has(kw.toLowerCase());
                        return (
                          <span
                            key={kw}
                            className={`keyword-chip-live ${used ? 'is-lit' : ''}`}
                          >
                            {used ? <Check size={12} aria-hidden="true" /> : null}
                            <span>{kw}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {/* Collapsible Model Sample Preview */}
                <div style={{ marginTop: '10px' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ paddingLeft: 0, color: 'var(--teal-700)' }}
                    aria-expanded={showModelSample}
                    onClick={() => setShowModelSample((prev) => !prev)}
                  >
                    {showModelSample ? (
                      <>
                        <EyeOff size={14} aria-hidden="true" />
                        <span>Hide Model Sample</span>
                      </>
                    ) : (
                      <>
                        <Eye size={14} aria-hidden="true" />
                        <span>Peek at Model Sample</span>
                      </>
                    )}
                  </button>
                  {showModelSample ? (
                    <div className="model-sample-box">
                      &ldquo;{lc.writingSample}&rdquo;
                    </div>
                  ) : null}
                </div>
              </div>

              {lc.writingChecklist && lc.writingChecklist.length > 0 ? (
                <div
                  className="mualim-card"
                  style={{
                    padding: '13px 15px',
                    background: 'var(--surface-muted)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <strong style={{ fontSize: '14.5px', color: 'var(--teal-700)' }}>
                      Before You Submit Checklist
                    </strong>
                    <span
                      className={`badge ${
                        lc.writingChecklist.every((_, idx) =>
                          Boolean(checkedChecklist[idx])
                        )
                          ? 'badge-emerald'
                          : 'badge-neutral'
                      }`}
                    >
                      {
                        lc.writingChecklist.filter((_, idx) =>
                          Boolean(checkedChecklist[idx])
                        ).length
                      }{' '}
                      / {lc.writingChecklist.length} checked
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                    {lc.writingChecklist.map((item, idx) => (
                      <label
                        key={`${idx}-${item}`}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          fontSize: '15px',
                          lineHeight: 1.5,
                          color: '#1E293B',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(checkedChecklist[idx])}
                          onChange={(event) =>
                            setCheckedChecklist((prev) => ({
                              ...prev,
                              [idx]: event.target.checked,
                            }))
                          }
                          style={{
                            marginTop: '3px',
                            accentColor: 'var(--teal-600)',
                            width: '15px',
                            height: '15px',
                            flexShrink: 0,
                          }}
                        />
                        <span
                          style={{
                            textDecoration: checkedChecklist[idx]
                              ? 'line-through'
                              : 'none',
                            color: checkedChecklist[idx]
                              ? 'var(--ink-400)'
                              : 'var(--ink-900)',
                          }}
                        >
                          {item}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {/* RIGHT COLUMN: Writing Pad + Controls + Coach Feedback */}
            <div className="writing-studio-editor">
              <label htmlFor="lessonWritingInput" className="sr-only">
                Lesson writing response
              </label>
              <textarea
                id="lessonWritingInput"
                data-tour="step4-writing-editor"
                className="form-textarea"
                rows={7}
                value={draft}
                placeholder={lc.writingPlaceholder}
                aria-describedby="lessonWritingWordCount"
                onChange={(event) => handleDraftChange(event.target.value)}
              />

              <div
                data-tour="step4-writing-actions"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '10px',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div
                  id="lessonWritingWordCount"
                  aria-live="polite"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span className={`wc-pill ${wcMeta.className}`}>
                    <strong>{wordCount}</strong> words · {wcMeta.label}
                  </span>
                  <span
                    style={{
                      fontSize: '14px',
                      color: 'var(--teal-700)',
                      fontWeight: 600,
                    }}
                  >
                    {saveStatus}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={savingDraft}
                    onClick={() => void handleManualSaveDraft()}
                  >
                    {savingDraft ? 'Saving…' : 'Save Draft'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleTrySample}
                  >
                    Try Sample Text
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={evaluating}
                    onClick={() => void handleEvaluateWriting()}
                  >
                    {evaluating ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Checking…</span>
                      </>
                    ) : (
                      'Check My Writing'
                    )}
                  </button>
                </div>
              </div>

              {evalError ? (
                <div
                  role="alert"
                  className="mualim-card"
                  style={{
                    marginTop: '14px',
                    background: 'var(--crimson-50)',
                    borderColor: 'var(--crimson-200)',
                    color: 'var(--crimson-700)',
                    fontSize: '13.5px',
                  }}
                >
                  {evalError}
                </div>
              ) : null}

              {feedback ? (
                <div
                  role={feedback.passed ? 'status' : 'alert'}
                  className="mualim-card"
                  style={{
                    marginTop: '14px',
                    background: feedback.passed
                      ? 'var(--emerald-50)'
                      : 'var(--crimson-50)',
                    borderColor: feedback.passed
                      ? 'var(--emerald-100)'
                      : 'var(--crimson-200)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <strong
                      style={{
                        color: feedback.passed
                          ? 'var(--emerald-700)'
                          : 'var(--crimson-700)',
                      }}
                    >
                      {feedback.passed
                        ? '✓ Writing Check Passed'
                        : typeof feedback.score === 'number'
                          ? `Needs Revision — ${feedback.score} / 100`
                          : 'Needs Revision'}
                    </strong>

                    {typeof feedback.score === 'number' ? (
                      <span
                        className={`badge mono ${
                          feedback.passed ? 'badge-emerald' : 'badge-crimson'
                        }`}
                      >
                        {feedback.score} / 100 —{' '}
                        {feedback.passed ? 'Passed' : 'Needs Revision'}
                      </span>
                    ) : null}
                  </div>

                  <p
                    style={{
                      fontSize: '15.5px',
                      lineHeight: 1.55,
                      color: feedback.passed
                        ? '#1E293B'
                        : 'var(--crimson-700)',
                      marginTop: '8px',
                    }}
                  >
                    {feedback.encouragingFeedback}
                  </p>

                  {!feedback.passed &&
                  feedback.revisionSteps &&
                  feedback.revisionSteps.length > 0 ? (
                    <div
                      style={{
                        marginTop: '12px',
                        padding: '11px 14px',
                        borderRadius: '10px',
                        background: '#FFFFFF',
                        border: '1.5px solid var(--crimson-200)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '14px',
                          fontWeight: 800,
                          color: 'var(--crimson-700)',
                          marginBottom: '6px',
                        }}
                      >
                        Quick Revision Steps:
                      </div>
                      <ul
                        style={{
                          margin: 0,
                          paddingLeft: '20px',
                          fontSize: '14.5px',
                          lineHeight: 1.55,
                          color: '#1E293B',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '5px',
                        }}
                      >
                        {feedback.revisionSteps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {feedback.tenseConsistency ? (
                    <p
                      style={{
                        fontSize: '14.5px',
                        lineHeight: 1.55,
                        color: '#334155',
                        marginTop: '10px',
                      }}
                    >
                      <strong>Tense &amp; Grammar Note:</strong>{' '}
                      {feedback.tenseConsistency}
                    </p>
                  ) : null}

                  {feedback.vocabularyUsed &&
                  feedback.vocabularyUsed.length > 0 ? (
                    <div
                      style={{
                        display: 'flex',
                        gap: '6px',
                        flexWrap: 'wrap',
                        marginTop: '8px',
                      }}
                    >
                      {feedback.vocabularyUsed.map((word) => (
                        <span key={word} className="badge badge-teal">
                          {word}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
