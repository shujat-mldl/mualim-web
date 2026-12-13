'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Check, Loader2, RotateCcw } from 'lucide-react';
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
import type {
  CurriculumLesson,
  CurriculumUnit,
  GrammarQuestionCategory,
} from '@/types/domain';

const WRITING_EVAL_TIMEOUT_MS = 25_000;

const GRAMMAR_CATEGORY_LABELS: Record<GrammarQuestionCategory, string> = {
  error_spot: 'Spot the Error',
  connector: 'Connector',
  tense: 'Verb Tense',
  structure: 'Sentence Structure',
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
}: GrammarWritingTabsProps) {
  const { showToast } = useToast();
  const lc = lesson.content;
  const [activeTab, setActiveTab] = useState<'grammar' | 'writing'>('grammar');

  // Grammar state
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
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
    if (grammarSubmitted && !grammarPassed) {
      setGrammarSubmitted(false);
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

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <div>
          <h2 style={{ fontSize: '19px', fontWeight: 800 }}>
            Grammar &amp; Writing Practice
          </h2>
          <div style={{ fontSize: '13px', color: 'var(--ink-500)' }}>
            Master {lc.grammarQs.length} grammar items (≥ 80%) and a 40–120 word
            paragraph (≥ 70%) to complete Step 4.
          </div>
        </div>

        <div
          className="segmented"
          role="tablist"
          aria-label="Grammar or Writing Tab"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'grammar'}
            className={`segmented-btn ${activeTab === 'grammar' ? 'active' : ''}`}
            onClick={() => setActiveTab('grammar')}
          >
            Grammar {grammarPassed ? '✓' : `(${lc.grammarQs.length} Qs)`}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'writing'}
            className={`segmented-btn ${activeTab === 'writing' ? 'active' : ''}`}
            onClick={() => setActiveTab('writing')}
          >
            Writing {writingPassed ? '✓' : '(40–120w)'}
          </button>
        </div>
      </div>

      {activeTab === 'grammar' ? (
        <div>
          <MasteryCriteriaBar
            title="Grammar Mastery Criteria"
            checks={grammarMastery.checks}
            passed={grammarPassed}
            coachingHint={grammarMastery.coachingHint}
            showHint={grammarSubmitted && !grammarPassed}
          />

          {lc.grammarQs.map((question) => {
            const chosen = answers[question.id];
            const isLockedCorrect = lockedCorrectSet.has(question.id);
            const isMissed =
              grammarSubmitted && missedQuestionIds.includes(question.id);
            const isCorrectChoice =
              (grammarSubmitted && !isMissed && chosen === question.ans) ||
              isLockedCorrect;

            return (
              <div key={question.id} style={{ marginBottom: '16px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                    marginBottom: '8px',
                  }}
                >
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: '14px',
                    }}
                  >
                    {question.prompt}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      flexWrap: 'wrap',
                    }}
                  >
                    {isLockedCorrect ? (
                      <span className="badge badge-emerald">
                        <Check size={11} aria-hidden="true" />
                        <span>Correct</span>
                      </span>
                    ) : null}
                    {question.category ? (
                      <span className="badge badge-neutral">
                        {GRAMMAR_CATEGORY_LABELS[question.category]}
                      </span>
                    ) : null}
                  </div>
                </div>
                {question.opts.map((option) => {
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
                      className={`quiz-option ${optionClass}`}
                      disabled={isLockedCorrect && !grammarPassed}
                      aria-pressed={chosen === option}
                      onClick={() => handleSelectOption(question.id, option)}
                    >
                      {option}
                    </button>
                  );
                })}

                {grammarSubmitted && question.explanation ? (
                  <div
                    style={{
                      marginTop: '6px',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      background: isCorrectChoice
                        ? 'var(--emerald-50)'
                        : 'var(--crimson-50)',
                      border: `1px solid ${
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
          })}

          {grammarSubmitted && !grammarPassed && grammarScore !== null ? (
            <div
              role="alert"
              style={{
                marginBottom: '12px',
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'var(--crimson-50)',
                border: '1px solid var(--crimson-200)',
                color: 'var(--crimson-700)',
                fontSize: '13px',
                fontWeight: 600,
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

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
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
              onClick={() => setActiveTab('writing')}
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
        <div>
          <div className="instruction-strip" style={{ marginBottom: '12px' }}>
            <div className="instruction-strip-title">
              Writing Prompt — Unit {unit.orderIndex}
            </div>
            <div className="instruction-strip-text">{lc.writingPrompt}</div>
          </div>

          <MasteryCriteriaBar
            title="Writing Pass Criteria"
            checks={writingMastery.checks}
            passed={writingPassed}
            coachingHint={writingMastery.coachingHint}
            showHint={Boolean(feedback) && !writingPassed}
          />

          {lc.rubricKeywords.length > 0 ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                flexWrap: 'wrap',
                marginBottom: '12px',
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--ink-500)',
                }}
              >
                Target keywords (use ≥ 2):
              </span>
              {lc.rubricKeywords.map((kw) => {
                const used = matchedKeywordSet.has(kw.toLowerCase());
                return (
                  <span
                    key={kw}
                    className={`badge ${used ? 'badge-emerald' : 'badge-teal'}`}
                  >
                    {used ? <Check size={11} aria-hidden="true" /> : null}
                    <span>{kw}</span>
                  </span>
                );
              })}
            </div>
          ) : null}

          {lc.writingChecklist && lc.writingChecklist.length > 0 ? (
            <div
              className="mualim-card"
              style={{
                marginBottom: '14px',
                padding: '13px 16px',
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
                <strong style={{ fontSize: '12.5px', color: 'var(--teal-700)' }}>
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

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '7px',
                }}
              >
                {lc.writingChecklist.map((item, idx) => (
                  <label
                    key={`${idx}-${item}`}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '9px',
                      fontSize: '13px',
                      color: 'var(--ink-700)',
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

          <label htmlFor="lessonWritingInput" className="sr-only">
            Lesson writing response
          </label>
          <textarea
            id="lessonWritingInput"
            className="form-textarea"
            rows={5}
            value={draft}
            placeholder={lc.writingPlaceholder}
            aria-describedby="lessonWritingWordCount"
            onChange={(event) => handleDraftChange(event.target.value)}
          />

          <div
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
                  fontSize: '12px',
                  color: 'var(--teal-700)',
                  fontWeight: 500,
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
                  fontSize: '13.5px',
                  color: feedback.passed
                    ? 'var(--ink-700)'
                    : 'var(--crimson-700)',
                  marginTop: '6px',
                }}
              >
                {feedback.encouragingFeedback}
              </p>

              {!feedback.passed &&
              feedback.revisionSteps &&
              feedback.revisionSteps.length > 0 ? (
                <div
                  style={{
                    marginTop: '10px',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    background: '#FFFFFF',
                    border: '1px solid var(--crimson-200)',
                  }}
                >
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--crimson-700)',
                      marginBottom: '4px',
                    }}
                  >
                    Quick Revision Steps:
                  </div>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: '18px',
                      fontSize: '12.5px',
                      color: 'var(--ink-700)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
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
                    fontSize: '12.5px',
                    color: 'var(--ink-500)',
                    marginTop: '8px',
                  }}
                >
                  <strong>Tense &amp; Grammar Note:</strong>{' '}
                  {feedback.tenseConsistency}
                </p>
              ) : null}

              {feedback.vocabularyUsed && feedback.vocabularyUsed.length > 0 ? (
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
      )}
    </>
  );
}
