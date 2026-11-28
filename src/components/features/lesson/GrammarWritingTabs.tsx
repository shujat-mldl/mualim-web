'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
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
    score: number;
    answers: Record<string, string>;
    completedSteps?: number[];
    xpAwarded?: number;
    newTotalXp?: number;
  }) => void;
  onWritingCompleted: (payload: {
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
  const [activeTab, setActiveTab] = useState<'grammar' | 'writing'>('grammar');

  // Grammar state
  const [answers, setAnswers] = useState<Record<string, string>>(
    initialGrammarAnswers
  );
  const [grammarChecked, setGrammarChecked] = useState(initialGrammarChecked);
  const [grammarScore, setGrammarScore] = useState<number | null>(
    initialGrammarScore
  );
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
  const [writingEvaluated, setWritingEvaluated] = useState(
    initialWritingEvaluated
  );
  const [feedback, setFeedback] = useState<WritingFeedbackData | null>(
    initialWritingFeedback
      ? { encouragingFeedback: initialWritingFeedback }
      : null
  );
  const [evalError, setEvalError] = useState<string | null>(null);
  const [checkedChecklist, setCheckedChecklist] = useState<
    Record<number, boolean>
  >({});

  const autosaveTimerRef = useRef<number | null>(null);
  const lc = lesson.content;
  const wordCount = countWords(draft);
  const wcMeta = getWordCountMeta(wordCount);

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current !== null) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, []);

  function handleSelectOption(questionId: string, option: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
    setGrammarChecked(false);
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

      setGrammarChecked(true);
      setGrammarScore(result.score);
      if (result.xpAwarded > 0 || result.newTotalXp !== undefined) {
        dispatchFluencyXpUpdate({
          delta: result.xpAwarded,
          ...(result.newTotalXp !== undefined
            ? { newTotalXp: result.newTotalXp }
            : {}),
        });
      }
      onGrammarCompleted({
        score: result.score,
        answers,
        completedSteps: result.completedSteps,
        xpAwarded: result.xpAwarded,
        newTotalXp: result.newTotalXp,
      });

      showToast(
        result.score === result.total
          ? `${result.score}/${result.total} correct! Great job!`
          : `Score: ${result.score}/${result.total} — review highlighted answers`,
        result.score === result.total ? 'success' : 'warn'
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
      const response = await fetch('/api/writing/evaluate', {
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
      });

      const payload = (await response.json()) as
        | {
            error?: string;
            encouragingFeedback?: string;
            tenseConsistency?: string;
            vocabularyUsed?: string[];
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

      setWritingEvaluated(true);
      setSaveStatus('✓ Draft saved');
      setFeedback({
        encouragingFeedback: payload.encouragingFeedback,
        tenseConsistency: payload.tenseConsistency,
        vocabularyUsed: payload.vocabularyUsed,
      });

      onWritingCompleted({
        draftText: draft,
        feedbackText: payload.encouragingFeedback,
        completedSteps: payload.completedSteps,
      });

      showToast('Writing checked!', 'success');
    } catch {
      const message =
        'Network issue while contacting the writing coach. Your draft was NOT lost — please try again.';
      setEvalError(message);
      showToast(message, 'warn');
    } finally {
      setEvaluating(false);
    }
  }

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
            Reinforce what you just spoke with {lc.grammarQs.length} quick
            grammar items and a short paragraph.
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
            Grammar {grammarChecked ? '✓' : `(${lc.grammarQs.length} Qs)`}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'writing'}
            className={`segmented-btn ${activeTab === 'writing' ? 'active' : ''}`}
            onClick={() => setActiveTab('writing')}
          >
            Writing {writingEvaluated ? '✓' : '(40–120w)'}
          </button>
        </div>
      </div>

      {activeTab === 'grammar' ? (
        <div>
          {lc.grammarQs.map((question) => {
            const chosen = answers[question.id];
            const isCorrectChoice = chosen === question.ans;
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
                  {question.category ? (
                    <span className="badge badge-neutral">
                      {GRAMMAR_CATEGORY_LABELS[question.category]}
                    </span>
                  ) : null}
                </div>
                {question.opts.map((option) => {
                  let optionClass = '';
                  if (grammarChecked) {
                    if (option === question.ans) optionClass = 'correct';
                    else if (chosen === option) optionClass = 'wrong';
                  } else if (chosen === option) {
                    optionClass = 'selected';
                  }
                  return (
                    <button
                      key={option}
                      type="button"
                      className={`quiz-option ${optionClass}`}
                      aria-pressed={chosen === option}
                      onClick={() => handleSelectOption(question.id, option)}
                    >
                      {option}
                    </button>
                  );
                })}

                {grammarChecked && question.explanation ? (
                  <div
                    style={{
                      marginTop: '6px',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      background: isCorrectChoice
                        ? 'var(--emerald-50)'
                        : 'var(--amber-50)',
                      border: `1px solid ${
                        isCorrectChoice
                          ? 'var(--emerald-100)'
                          : 'var(--amber-200)'
                      }`,
                      color: isCorrectChoice
                        ? 'var(--emerald-700)'
                        : 'var(--amber-700)',
                    }}
                  >
                    <strong>Why:</strong> {question.explanation}
                  </div>
                ) : null}
              </div>
            );
          })}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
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
              ) : (
                'Check My Answers'
              )}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setActiveTab('writing')}
            >
              Switch to Writing →
            </button>

            {grammarChecked && grammarScore !== null ? (
              <span
                className={`badge ${
                  grammarScore === lc.grammarQs.length
                    ? 'badge-emerald'
                    : 'badge-amber'
                }`}
              >
                Score: {grammarScore} / {lc.grammarQs.length}{' '}
                {grammarScore === lc.grammarQs.length
                  ? '· Great job!'
                  : '· Review highlighted items'}
              </span>
            ) : null}
          </div>
        </div>
      ) : (
        <div>
          <div className="instruction-strip" style={{ marginBottom: '14px' }}>
            <div className="instruction-strip-title">
              Writing Prompt — Unit {unit.orderIndex}
            </div>
            <div className="instruction-strip-text">{lc.writingPrompt}</div>
          </div>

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

          <textarea
            id="lessonWritingInput"
            className="form-textarea"
            rows={5}
            value={draft}
            placeholder={lc.writingPlaceholder}
            aria-label="Lesson writing response"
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

          {writingEvaluated && feedback ? (
            <div
              className="mualim-card"
              style={{
                marginTop: '14px',
                background: 'var(--emerald-50)',
                borderColor: 'var(--emerald-100)',
              }}
            >
              <strong style={{ color: 'var(--emerald-700)' }}>
                ✓ Writing Check Complete
              </strong>
              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--ink-700)',
                  marginTop: '5px',
                }}
              >
                {feedback.encouragingFeedback}
              </p>
              {feedback.tenseConsistency ? (
                <p
                  style={{
                    fontSize: '12.5px',
                    color: 'var(--ink-500)',
                    marginTop: '6px',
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
