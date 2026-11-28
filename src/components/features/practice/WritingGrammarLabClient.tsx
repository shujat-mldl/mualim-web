'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { getExtraPracticeContentForUnit } from '@/lib/curriculum/fallback-data';
import {
  countWords,
  getWordCountMeta,
} from '@/lib/curriculum/progress-logic';
import { dispatchFluencyXpUpdate } from '@/lib/events/student-events';
import type {
  PracticeGrammarDrillQuestion,
  PracticeWritingDrillResponse,
} from '@/lib/groq/schemas';
import {
  saveWritingDraftAction,
  submitExtraGrammarAction,
} from '@/lib/progress/actions';
import type { CurriculumUnit, ExtraWritingRecord } from '@/types/domain';

interface WritingGrammarLabClientProps {
  unlockedUnits: CurriculumUnit[];
  initialUnitId: string;
  initialTab: 'grammar' | 'writing';
  initialExtraWritingByUnit: Record<string, ExtraWritingRecord>;
}

interface ExtraFeedback {
  encouragingFeedback: string;
  tenseConsistency?: string;
  vocabularyUsed?: string[];
}

export function WritingGrammarLabClient({
  unlockedUnits,
  initialUnitId,
  initialTab,
  initialExtraWritingByUnit,
}: WritingGrammarLabClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [selectedUnitId, setSelectedUnitId] = useState(initialUnitId);
  const [activeTab, setActiveTab] = useState<'grammar' | 'writing'>(initialTab);

  // Per-unit isolated state inside Extra Skill Practice
  const [answersByUnit, setAnswersByUnit] = useState<
    Record<string, Record<string, string>>
  >({});
  const [checkedByUnit, setCheckedByUnit] = useState<Record<string, boolean>>(
    {}
  );
  const [scoreByUnit, setScoreByUnit] = useState<Record<string, number>>({});
  const [checkingGrammar, setCheckingGrammar] = useState(false);

  // Per-unit AI-generated fresh drill overrides (instant static drill remains default)
  const [aiGrammarByUnit, setAiGrammarByUnit] = useState<
    Record<string, PracticeGrammarDrillQuestion[]>
  >({});
  const [aiWritingByUnit, setAiWritingByUnit] = useState<
    Record<string, PracticeWritingDrillResponse>
  >({});
  const [generatingMode, setGeneratingMode] = useState<
    'grammar' | 'writing' | null
  >(null);

  const [draftsByUnit, setDraftsByUnit] = useState<Record<string, string>>(
    () => {
      const init: Record<string, string> = {};
      for (const [uid, rec] of Object.entries(initialExtraWritingByUnit)) {
        init[uid] = rec.draftText;
      }
      return init;
    }
  );
  const [feedbackByUnit, setFeedbackByUnit] = useState<
    Record<string, ExtraFeedback>
  >(() => {
    const init: Record<string, ExtraFeedback> = {};
    for (const [uid, rec] of Object.entries(initialExtraWritingByUnit)) {
      if (rec.feedbackText) {
        init[uid] = { encouragingFeedback: rec.feedbackText };
      }
    }
    return init;
  });
  const [saveStatus, setSaveStatus] = useState<string>('Auto-saves as you type');
  const [savingDraft, setSavingDraft] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);

  const selectedUnit = useMemo(
    () =>
      unlockedUnits.find((u) => u.id === selectedUnitId) ?? unlockedUnits[0],
    [selectedUnitId, unlockedUnits]
  );

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current !== null) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, []);

  if (!selectedUnit) {
    return (
      <section className="mualim-card">
        <p style={{ color: 'var(--ink-700)' }}>
          No unlocked practice units are available yet.
        </p>
      </section>
    );
  }

  const uid = selectedUnit.id;
  const extra = getExtraPracticeContentForUnit(selectedUnit);

  const activeAiGrammar = aiGrammarByUnit[uid] ?? null;
  const activeGrammarQuestions: Array<{
    id: string;
    prompt: string;
    opts: string[];
    ans: string;
    explanation?: string;
  }> = activeAiGrammar ?? extra.grammarQs;

  const activeAiWriting = aiWritingByUnit[uid] ?? null;
  const activeWritingPrompt = activeAiWriting?.prompt ?? extra.writingPrompt;
  const activeWritingPlaceholder =
    activeAiWriting?.placeholder ?? extra.writingPlaceholder;
  const activeKeywords = activeAiWriting?.rubricKeywords ?? extra.keywords;

  const currentAnswers = answersByUnit[uid] ?? {};
  const isGrammarChecked = Boolean(checkedByUnit[uid]);
  const grammarScore = scoreByUnit[uid] ?? 0;
  const currentDraft = draftsByUnit[uid] ?? '';
  const currentFeedback = feedbackByUnit[uid] ?? null;
  const wordCount = countWords(currentDraft);
  const wcMeta = getWordCountMeta(wordCount);

  function syncUrl(nextUnitId: string, nextTab: 'grammar' | 'writing') {
    const params = new URLSearchParams({ unit: nextUnitId, tab: nextTab });
    router.replace(`/practice/writing-grammar?${params.toString()}`, {
      scroll: false,
    });
  }

  function handleSelectUnit(nextUnitId: string) {
    setSelectedUnitId(nextUnitId);
    setEvalError(null);
    setSaveStatus(
      (draftsByUnit[nextUnitId] ?? '').trim()
        ? '✓ Draft saved'
        : 'Auto-saves as you type'
    );
    syncUrl(nextUnitId, activeTab);
  }

  function handleSelectTab(nextTab: 'grammar' | 'writing') {
    setActiveTab(nextTab);
    setEvalError(null);
    syncUrl(uid, nextTab);
  }

  function handleSelectGrammarOption(qid: string, opt: string) {
    setAnswersByUnit((prev) => ({
      ...prev,
      [uid]: { ...(prev[uid] ?? {}), [qid]: opt },
    }));
    setCheckedByUnit((prev) => ({ ...prev, [uid]: false }));
  }

  async function handleGenerateFreshDrill(mode: 'grammar' | 'writing') {
    if (!selectedUnit || generatingMode !== null) return;
    setGeneratingMode(mode);
    setEvalError(null);

    try {
      const response = await fetch('/api/practice/generate-drill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitId: selectedUnit.id,
          unitTitle: selectedUnit.title,
          stage: selectedUnit.stage.toLowerCase(),
          focusSkills: selectedUnit.focusSkills,
          mode,
        }),
      });

      const payload = (await response.json()) as
        | {
            error?: string;
            questions?: PracticeGrammarDrillQuestion[];
            prompt?: string;
            placeholder?: string;
            rubricKeywords?: string[];
            sampleTip?: string;
          }
        | undefined;

      if (!response.ok) {
        showToast(
          payload?.error ??
            'Could not generate a fresh drill right now. Please try again.',
          'warn'
        );
        return;
      }

      if (mode === 'grammar') {
        if (!payload?.questions || payload.questions.length !== 3) {
          showToast(
            'Received an incomplete grammar drill. Please try generating again.',
            'warn'
          );
          return;
        }
        setAiGrammarByUnit((prev) => ({
          ...prev,
          [uid]: payload.questions!,
        }));
        setAnswersByUnit((prev) => ({ ...prev, [uid]: {} }));
        setCheckedByUnit((prev) => ({ ...prev, [uid]: false }));
        setScoreByUnit((prev) => ({ ...prev, [uid]: 0 }));
        showToast('Fresh 3-question grammar drill ready!', 'success');
        return;
      }

      if (
        !payload?.prompt ||
        !payload.placeholder ||
        !payload.rubricKeywords ||
        !payload.sampleTip
      ) {
        showToast(
          'Received an incomplete writing prompt. Please try generating again.',
          'warn'
        );
        return;
      }

      setAiWritingByUnit((prev) => ({
        ...prev,
        [uid]: {
          prompt: payload.prompt!,
          placeholder: payload.placeholder!,
          rubricKeywords: payload.rubricKeywords!,
          sampleTip: payload.sampleTip!,
        },
      }));
      setFeedbackByUnit((prev) => {
        const next = { ...prev };
        delete next[uid];
        return next;
      });
      showToast('Fresh guided writing prompt ready!', 'success');
    } catch {
      showToast(
        'School Wi-Fi dropped while generating a fresh drill. You can still use the unit drill or retry.',
        'warn'
      );
    } finally {
      setGeneratingMode(null);
    }
  }

  function handleResetDefaultGrammar() {
    setAiGrammarByUnit((prev) => {
      const next = { ...prev };
      delete next[uid];
      return next;
    });
    setAnswersByUnit((prev) => ({ ...prev, [uid]: {} }));
    setCheckedByUnit((prev) => ({ ...prev, [uid]: false }));
    setScoreByUnit((prev) => ({ ...prev, [uid]: 0 }));
  }

  function handleResetDefaultWriting() {
    setAiWritingByUnit((prev) => {
      const next = { ...prev };
      delete next[uid];
      return next;
    });
    setFeedbackByUnit((prev) => {
      const next = { ...prev };
      delete next[uid];
      return next;
    });
  }

  async function handleCheckExtraGrammar() {
    // Dynamic AI-generated grammar drills are graded cleanly client-side with explanations
    if (activeAiGrammar) {
      const answeredCount = activeAiGrammar.filter((q) =>
        Boolean(currentAnswers[q.id])
      ).length;
      if (answeredCount < activeAiGrammar.length) {
        showToast(
          `Please answer all ${activeAiGrammar.length} questions first (${answeredCount}/${activeAiGrammar.length} chosen).`,
          'warn'
        );
        return;
      }

      let score = 0;
      for (const question of activeAiGrammar) {
        if (currentAnswers[question.id] === question.ans) {
          score += 1;
        }
      }

      setCheckedByUnit((prev) => ({ ...prev, [uid]: true }));
      setScoreByUnit((prev) => ({ ...prev, [uid]: score }));

      showToast(
        score === activeAiGrammar.length
          ? `${score}/${activeAiGrammar.length} correct on your fresh AI drill!`
          : `Score: ${score}/${activeAiGrammar.length} — review the highlighted explanations`,
        score === activeAiGrammar.length ? 'success' : 'warn'
      );
      return;
    }

    // Default unit drill uses authoritative server grading + Fluency XP award
    setCheckingGrammar(true);
    try {
      const res = await submitExtraGrammarAction({
        unitId: uid,
        answers: currentAnswers,
      });

      if (!res.ok) {
        showToast(res.error ?? 'Please answer all questions first.', 'warn');
        return;
      }

      setCheckedByUnit((prev) => ({ ...prev, [uid]: true }));
      setScoreByUnit((prev) => ({ ...prev, [uid]: res.score }));

      if (res.xpAwarded > 0 || res.newTotalXp !== undefined) {
        dispatchFluencyXpUpdate({
          delta: res.xpAwarded,
          ...(res.newTotalXp !== undefined
            ? { newTotalXp: res.newTotalXp }
            : {}),
        });
      }

      showToast(
        res.score === res.total
          ? `${res.score}/${res.total} correct!${res.xpAwarded ? ` +${res.xpAwarded} Fluency XP` : ''}`
          : `Score: ${res.score}/${res.total} — review highlighted answers`,
        res.score === res.total ? 'success' : 'warn'
      );
    } finally {
      setCheckingGrammar(false);
    }
  }

  function handleDraftChange(nextText: string) {
    setDraftsByUnit((prev) => ({ ...prev, [uid]: nextText }));
    setEvalError(null);
    setSaveStatus('Saving…');

    try {
      window.localStorage.setItem(`mualim_extra_draft_${uid}`, nextText);
    } catch {
      // Ignore storage errors.
    }

    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current);
    }

    autosaveTimerRef.current = window.setTimeout(() => {
      void saveWritingDraftAction({
        unitId: uid,
        sourceType: 'extra_hub',
        draftText: nextText,
      }).then((res) => {
        setSaveStatus(res.ok ? '✓ Draft saved' : 'Saved locally');
      });
    }, 900);
  }

  async function handleManualSave() {
    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    setSavingDraft(true);
    try {
      const res = await saveWritingDraftAction({
        unitId: uid,
        sourceType: 'extra_hub',
        draftText: currentDraft,
      });
      if (res.ok) {
        setSaveStatus('✓ Draft saved');
        showToast('Extra practice draft saved', 'success');
      } else {
        showToast(res.error ?? 'Draft kept locally on this device', 'warn');
      }
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleEvaluateExtraWriting() {
    setEvalError(null);
    if (wordCount < 12) {
      showToast(
        activeAiWriting
          ? 'Write at least 12 words before checking your writing'
          : 'Write at least 12 words (or click Try Sample Text) to check your writing',
        'warn'
      );
      return;
    }

    setEvaluating(true);
    try {
      const response = await fetch('/api/writing/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitId: uid,
          lessonId: null,
          sourceType: 'extra_hub',
          promptText: activeWritingPrompt,
          draftText: currentDraft,
          targetKeywords: activeKeywords,
        }),
      });

      const payload = (await response.json()) as
        | {
            error?: string;
            encouragingFeedback?: string;
            tenseConsistency?: string;
            vocabularyUsed?: string[];
          }
        | undefined;

      if (!response.ok || !payload?.encouragingFeedback) {
        const message =
          payload?.error ??
          'Could not check writing right now. Your draft is safe — please retry.';
        setEvalError(message);
        showToast(message, 'warn');
        return;
      }

      setFeedbackByUnit((prev) => ({
        ...prev,
        [uid]: {
          encouragingFeedback: payload.encouragingFeedback!,
          tenseConsistency: payload.tenseConsistency,
          vocabularyUsed: payload.vocabularyUsed,
        },
      }));
      setSaveStatus('✓ Draft saved');
      showToast('Extra writing checked!', 'success');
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
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '18px',
        }}
      >
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '4px',
              flexWrap: 'wrap',
            }}
          >
            <h1 style={{ fontSize: '24px', fontWeight: 800 }}>
              Writing &amp; Grammar
            </h1>
            <span className="badge badge-teal">Extra Skill Practice</span>
          </div>
          <p style={{ fontSize: '14px', color: 'var(--ink-500)' }}>
            Fresh reinforcement drills separate from your lesson steps —
            practicing here never changes your active unit.
          </p>
        </div>

        <div className="segmented" role="group" aria-label="Practice Mode">
          <button
            type="button"
            className={`segmented-btn ${activeTab === 'grammar' ? 'active' : ''}`}
            aria-pressed={activeTab === 'grammar'}
            onClick={() => handleSelectTab('grammar')}
          >
            Grammar Drills
          </button>
          <button
            type="button"
            className={`segmented-btn ${activeTab === 'writing' ? 'active' : ''}`}
            aria-pressed={activeTab === 'writing'}
            onClick={() => handleSelectTab('writing')}
          >
            Guided Writing
          </button>
        </div>
      </div>

      {/* Isolated Practice Topic Selector */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          marginBottom: '18px',
        }}
      >
        <span
          style={{
            fontSize: '12.5px',
            color: 'var(--ink-500)',
            fontWeight: 600,
          }}
        >
          Practice Topic:
        </span>
        {unlockedUnits.map((unit) => (
          <button
            key={unit.id}
            type="button"
            className={`state-chip-btn ${unit.id === uid ? 'active' : ''}`}
            aria-pressed={unit.id === uid}
            onClick={() => handleSelectUnit(unit.id)}
          >
            Unit {unit.orderIndex}: {unit.title.split(':')[0]}
          </button>
        ))}
      </div>

      <section className="mualim-card" style={{ padding: '24px' }}>
        {activeTab === 'grammar' ? (
          <div>
            <div className="instruction-strip">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div className="instruction-strip-title">
                    Extra Grammar Practice — Unit {selectedUnit.orderIndex}:{' '}
                    {selectedUnit.title}
                  </div>
                  {activeAiGrammar ? (
                    <span className="badge badge-teal">AI Fresh Drill</span>
                  ) : null}
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {activeAiGrammar ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={generatingMode !== null}
                      onClick={handleResetDefaultGrammar}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Unit Default</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={generatingMode !== null}
                    onClick={() => void handleGenerateFreshDrill('grammar')}
                  >
                    {generatingMode === 'grammar' ? (
                      <>
                        <Loader2
                          size={14}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                        <span>Generating…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} aria-hidden="true" />
                        <span>Generate Fresh Drill</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="instruction-strip-text">
                {activeAiGrammar
                  ? `Fresh AI-generated drill targeting ${selectedUnit.focusSkills} (${selectedUnit.stage} Stage).`
                  : extra.grammarLead}
              </div>
            </div>

            {activeGrammarQuestions.map((question) => {
              const chosen = currentAnswers[question.id];
              const isCorrectChoice = chosen === question.ans;
              return (
                <div key={question.id} style={{ marginBottom: '16px' }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: '14.5px',
                      marginBottom: '8px',
                    }}
                  >
                    {question.prompt}
                  </div>
                  {question.opts.map((opt) => {
                    let cls = '';
                    if (isGrammarChecked) {
                      if (opt === question.ans) cls = 'correct';
                      else if (chosen === opt) cls = 'wrong';
                    } else if (chosen === opt) {
                      cls = 'selected';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        className={`quiz-option ${cls}`}
                        aria-pressed={chosen === opt}
                        onClick={() =>
                          handleSelectGrammarOption(question.id, opt)
                        }
                      >
                        {opt}
                      </button>
                    );
                  })}

                  {isGrammarChecked && question.explanation ? (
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
                      <strong>Explanation:</strong> {question.explanation}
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
                disabled={checkingGrammar || generatingMode !== null}
                onClick={() => void handleCheckExtraGrammar()}
              >
                {checkingGrammar ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Checking…</span>
                  </>
                ) : (
                  'Check Extra Drill'
                )}
              </button>

              {isGrammarChecked ? (
                <span
                  className={`badge ${
                    grammarScore === activeGrammarQuestions.length
                      ? 'badge-emerald'
                      : 'badge-amber'
                  }`}
                >
                  Score: {grammarScore} / {activeGrammarQuestions.length}
                </span>
              ) : null}
            </div>
          </div>
        ) : (
          <div>
            <div className="instruction-strip">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div className="instruction-strip-title">
                    Extra Writing Practice — Unit {selectedUnit.orderIndex}:{' '}
                    {selectedUnit.title}
                  </div>
                  {activeAiWriting ? (
                    <span className="badge badge-teal">AI Fresh Prompt</span>
                  ) : null}
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {activeAiWriting ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={generatingMode !== null}
                      onClick={handleResetDefaultWriting}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Unit Default</span>
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={generatingMode !== null}
                    onClick={() => void handleGenerateFreshDrill('writing')}
                  >
                    {generatingMode === 'writing' ? (
                      <>
                        <Loader2
                          size={14}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                        <span>Generating…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} aria-hidden="true" />
                        <span>Generate Fresh Drill</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="instruction-strip-text">
                {activeWritingPrompt}
              </div>

              {activeAiWriting ? (
                <div
                  style={{
                    marginTop: '6px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ fontSize: '12.5px', color: 'var(--ink-700)' }}>
                    <strong>Coach Tip:</strong> {activeAiWriting.sampleTip}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 600,
                        color: 'var(--ink-500)',
                      }}
                    >
                      Target words:
                    </span>
                    {activeKeywords.map((kw) => (
                      <span key={kw} className="badge badge-neutral">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <textarea
              id="wlabWritingInput"
              className="form-textarea"
              rows={6}
              value={currentDraft}
              placeholder={activeWritingPlaceholder}
              aria-label="Extra skill practice writing draft"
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
                  gap: '12px',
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
                  onClick={() => void handleManualSave()}
                >
                  {savingDraft ? 'Saving…' : 'Save Draft'}
                </button>
                {!activeAiWriting ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDraftChange(extra.writingSample)}
                  >
                    Try Sample Text
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={evaluating || generatingMode !== null}
                  onClick={() => void handleEvaluateExtraWriting()}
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

            {currentFeedback ? (
              <div
                className="mualim-card"
                style={{
                  marginTop: '14px',
                  background: 'var(--emerald-50)',
                  borderColor: 'var(--emerald-100)',
                }}
              >
                <strong style={{ color: 'var(--emerald-700)' }}>
                  ✓ Extra Writing Check Complete
                </strong>
                <p
                  style={{
                    fontSize: '13.5px',
                    color: 'var(--ink-700)',
                    marginTop: '5px',
                  }}
                >
                  {currentFeedback.encouragingFeedback}
                </p>
                {currentFeedback.tenseConsistency ? (
                  <p
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--ink-500)',
                      marginTop: '6px',
                    }}
                  >
                    <strong>Tense &amp; Grammar Note:</strong>{' '}
                    {currentFeedback.tenseConsistency}
                  </p>
                ) : null}
                {currentFeedback.vocabularyUsed &&
                currentFeedback.vocabularyUsed.length > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      gap: '6px',
                      flexWrap: 'wrap',
                      marginTop: '8px',
                    }}
                  >
                    {currentFeedback.vocabularyUsed.map((word) => (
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
      </section>
    </>
  );
}
