'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Compass,
  Eye,
  EyeOff,
  GalleryHorizontalEnd,
  Loader2,
  MapPin,
  RotateCcw,
  Star,
  WandSparkles,
} from 'lucide-react';
import { PracticeLabProgressiveGuide } from '@/components/features/onboarding/PracticeLabProgressiveGuide';
import { PracticeSubNav } from '@/components/features/practice/PracticeSubNav';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { getExtraPracticeContentForUnit } from '@/lib/curriculum/fallback-data';
import {
  countWords,
  getWordCountMeta,
} from '@/lib/curriculum/progress-logic';
import {
  dispatchFluencyXpUpdate,
  dispatchOpenContextualGuide,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import type {
  PracticeGrammarDrillQuestion,
  PracticeWritingDrillResponse,
} from '@/lib/groq/schemas';
import {
  saveWritingDraftAction,
  submitExtraGrammarAction,
} from '@/lib/progress/actions';
import { matchSpokenVocabularyWord } from '@/lib/speaking/helpers';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  CurriculumUnit,
  ExtraWritingRecord,
  GrammarQuestionCategory,
  ProficiencyStage,
} from '@/types/domain';

const GRAMMAR_CATEGORY_LABELS: Record<GrammarQuestionCategory, string> = {
  error_spot: 'Spot the Error',
  connector: 'Connector',
  tense: 'Verb Tense',
  structure: 'Sentence Structure',
  collocation: 'Natural Collocation',
  register: 'Polite & Formal Tone',
};

const CANONICAL_STAGES: ProficiencyStage[] = [
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

interface WritingGrammarLabClientProps {
  studentId?: string;
  hasZeroProgress?: boolean;
  initialUrduSupport?: boolean;
  unlockedUnits: CurriculumUnit[];
  initialUnitId: string;
  initialTab: 'grammar' | 'writing';
  initialExtraWritingByUnit: Record<string, ExtraWritingRecord>;
}

const PRACTICE_API_TIMEOUT_MS = 25_000;
const BLANK_TOKEN_REGEX = /_{3,}/;
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

interface ExtraFeedback {
  encouragingFeedback: string;
  tenseConsistency?: string;
  vocabularyUsed?: string[];
  score?: number;
  passed: boolean;
  revisionSteps?: string[];
}

function draftIncludesKeyword(draft: string, keyword: string): boolean {
  if (!keyword.trim() || !draft.trim()) return false;
  return matchSpokenVocabularyWord(keyword, draft).matched;
}

export function WritingGrammarLabClient({
  studentId = 'student',
  hasZeroProgress = false,
  initialUrduSupport = true,
  unlockedUnits,
  initialUnitId,
  initialTab,
  initialExtraWritingByUnit,
}: WritingGrammarLabClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [labInitiallyUntouched] = useState(() =>
    Object.values(initialExtraWritingByUnit).every((rec) => !rec.feedbackText)
  );
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [selectedUnitId, setSelectedUnitId] = useState(initialUnitId);
  const [activeTab, setActiveTab] = useState<'grammar' | 'writing'>(initialTab);
  const [grammarViewMode, setGrammarViewMode] = useState<'deck' | 'sheet'>(
    'sheet'
  );
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [starStreak, setStarStreak] = useState(0);
  const [showSampleModel, setShowSampleModel] = useState(false);

  // Per-unit isolated state inside SpeakUp Skill Gym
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
        init[uid] = {
          encouragingFeedback: rec.feedbackText,
          tenseConsistency: rec.tenseConsistency,
          vocabularyUsed: rec.vocabularyUsed,
          score: rec.score,
          passed: Boolean(rec.passed),
          revisionSteps: rec.revisionSteps,
        };
      }
    }
    return init;
  });
  const [saveStatus, setSaveStatus] = useState<string>('Auto-saves as you type');
  const [savingDraft, setSavingDraft] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);
  const grammarTabRef = useRef<HTMLButtonElement | null>(null);
  const writingTabRef = useRef<HTMLButtonElement | null>(null);

  const selectedUnit = useMemo(
    () =>
      unlockedUnits.find((u) => u.id === selectedUnitId) ?? unlockedUnits[0],
    [selectedUnitId, unlockedUnits]
  );

  // Sync live Topbar Urdu toggle for Skill Gym coaching tips
  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  // Honor #writing deep-link hash & Browser Back/Forward URL changes
  useEffect(() => {
    const syncHashTab = () => {
      if (typeof window !== 'undefined' && window.location.hash === '#writing') {
        setActiveTab('writing');
      }
    };
    const handlePopState = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const rawUnit = params.get('unit');
      if (rawUnit && unlockedUnits.some((unit) => unit.id === rawUnit)) {
        setSelectedUnitId(rawUnit);
      }
      const rawTab = params.get('tab');
      if (rawTab === 'writing' || window.location.hash === '#writing') {
        setActiveTab('writing');
      } else if (rawTab === 'grammar' || !window.location.hash) {
        setActiveTab('grammar');
      }
    };

    const frameId = window.requestAnimationFrame(syncHashTab);
    window.addEventListener('hashchange', syncHashTab);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('hashchange', syncHashTab);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [unlockedUnits]);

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
    category?: GrammarQuestionCategory;
  }> = activeAiGrammar ?? extra.grammarQs;

  const activeAiWriting = aiWritingByUnit[uid] ?? null;
  const activeWritingPrompt = activeAiWriting?.prompt ?? extra.writingPrompt;
  const activeWritingPlaceholder =
    activeAiWriting?.placeholder ?? extra.writingPlaceholder;
  const activeKeywords = activeAiWriting?.rubricKeywords ?? extra.keywords;

  const currentAnswers = answersByUnit[uid] ?? {};
  const isGrammarChecked = Boolean(checkedByUnit[uid]);
  const grammarScore = scoreByUnit[uid] ?? 0;
  const totalQ = Math.max(1, activeGrammarQuestions.length);
  const grammarPct = Math.round((grammarScore / totalQ) * 100);
  const passedGrammar = isGrammarChecked && grammarPct >= 80;

  const currentDraft = draftsByUnit[uid] ?? '';
  const currentFeedback = feedbackByUnit[uid] ?? null;
  const wordCount = countWords(currentDraft);
  const wcMeta = getWordCountMeta(wordCount);
  const wordGaugePct = Math.min(100, Math.round((wordCount / 80) * 100));
  const matchedKeywordsCount = activeKeywords.filter((kw) =>
    draftIncludesKeyword(currentDraft, kw)
  ).length;
  const isCurrentUnitAced =
    passedGrammar || Boolean(currentFeedback?.passed) || starStreak >= 3;

  const safeQuestionIdx =
    activeGrammarQuestions.length === 0
      ? 0
      : Math.min(
          Math.max(0, activeQuestionIndex),
          activeGrammarQuestions.length - 1
        );
  const activeQuestion = activeGrammarQuestions[safeQuestionIdx] ?? null;

  function syncUrl(nextUnitId: string, nextTab: 'grammar' | 'writing') {
    const params = new URLSearchParams({ unit: nextUnitId, tab: nextTab });
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('onboarding') === '1'
    ) {
      params.set('onboarding', '1');
    }
    router.replace(`/practice/writing-grammar?${params.toString()}`, {
      scroll: false,
    });
  }

  function handleSelectUnit(nextUnitId: string) {
    setSelectedUnitId(nextUnitId);
    setActiveQuestionIndex(0);
    setShowSampleModel(false);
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

  function handleSelectGrammarOption(
    qid: string,
    opt: string,
    qIndex: number
  ) {
    const nextUnitAnswers = { ...currentAnswers, [qid]: opt };
    setAnswersByUnit((prev) => ({
      ...prev,
      [uid]: nextUnitAnswers,
    }));
    setCheckedByUnit((prev) => ({ ...prev, [uid]: false }));

    // Synchronous auto-advance to next unanswered card in Card Deck mode
    if (grammarViewMode === 'deck' && activeGrammarQuestions.length > 1) {
      let nextUnanswered = -1;
      for (let i = qIndex + 1; i < activeGrammarQuestions.length; i += 1) {
        const candidate = activeGrammarQuestions[i];
        if (candidate && !nextUnitAnswers[candidate.id]) {
          nextUnanswered = i;
          break;
        }
      }
      if (nextUnanswered === -1) {
        for (let i = 0; i < qIndex; i += 1) {
          const candidate = activeGrammarQuestions[i];
          if (candidate && !nextUnitAnswers[candidate.id]) {
            nextUnanswered = i;
            break;
          }
        }
      }
      if (nextUnanswered !== -1) {
        setActiveQuestionIndex(nextUnanswered);
      }
    }
  }

  function handleResetPracticeAnswers() {
    setAnswersByUnit((prev) => ({ ...prev, [uid]: {} }));
    setCheckedByUnit((prev) => ({ ...prev, [uid]: false }));
    setScoreByUnit((prev) => ({ ...prev, [uid]: 0 }));
    setActiveQuestionIndex(0);
  }

  async function handleGenerateFreshDrill(mode: 'grammar' | 'writing') {
    if (!selectedUnit || generatingMode !== null) return;
    setGeneratingMode(mode);
    setEvalError(null);

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        PRACTICE_API_TIMEOUT_MS
      );

      let response: Response;
      try {
        response = await fetch('/api/practice/generate-drill', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            unitId: selectedUnit.id,
            unitTitle: selectedUnit.title,
            stage: selectedUnit.stage.toLowerCase(),
            focusSkills: selectedUnit.focusSkills,
            mode,
          }),
        });
      } finally {
        window.clearTimeout(timeoutId);
      }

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
        if (!payload?.questions || payload.questions.length !== 5) {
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
        setActiveQuestionIndex(0);
        showToast('Fresh 5-question drill ready!', 'success');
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
    handleResetPracticeAnswers();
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
      if (score > 0) {
        setStarStreak((prev) => prev + score);
      }

      const aiPct = Math.round(
        (score / Math.max(1, activeAiGrammar.length)) * 100
      );
      const aiPassed = aiPct >= 80;
      showToast(
        aiPassed
          ? `Passed! ${score}/${activeAiGrammar.length} (${aiPct}%) · +${score} Star Streak!`
          : `Not passed yet (${score}/${activeAiGrammar.length} · ${aiPct}%) — review the highlighted explanations`,
        aiPassed ? 'success' : 'warn'
      );
      return;
    }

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
      if (res.score > 0) {
        setStarStreak((prev) => prev + res.score);
      }

      if (res.xpAwarded > 0 || res.newTotalXp !== undefined) {
        dispatchFluencyXpUpdate({
          delta: res.xpAwarded,
          ...(res.newTotalXp !== undefined
            ? { newTotalXp: res.newTotalXp }
            : {}),
        });
      }

      showToast(
        res.passed
          ? `Passed! ${res.score}/${res.total} (${res.scorePct}%)${res.xpAwarded ? ` · +${res.xpAwarded} Fluency XP` : ''}`
          : `Not passed yet (${res.score}/${res.total} · ${res.scorePct}%) — 80% needed to pass`,
        res.passed ? 'success' : 'warn'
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
        showToast('Skill Gym draft saved', 'success');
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
          ? 'Write at least 12 words before evaluating your writing'
          : 'Write at least 12 words (or click Try Sample Text) to evaluate your writing',
        'warn'
      );
      return;
    }

    setEvaluating(true);
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        PRACTICE_API_TIMEOUT_MS
      );

      let response: Response;
      try {
        response = await fetch('/api/writing/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            unitId: uid,
            lessonId: null,
            sourceType: 'extra_hub',
            promptText: activeWritingPrompt,
            draftText: currentDraft,
            targetKeywords: activeKeywords,
          }),
        });
      } finally {
        window.clearTimeout(timeoutId);
      }

      const payload = (await response.json()) as
        | {
            error?: string;
            score?: number;
            passed?: boolean;
            revisionSteps?: string[];
            encouragingFeedback?: string;
            tenseConsistency?: string;
            vocabularyUsed?: string[];
          }
        | undefined;

      if (!response.ok || !payload?.encouragingFeedback) {
        const message =
          payload?.error ??
          'Could not evaluate writing right now. Your draft is safe — please retry.';
        setEvalError(message);
        showToast(message, 'warn');
        return;
      }

      const passed = Boolean(payload.passed);
      setFeedbackByUnit((prev) => ({
        ...prev,
        [uid]: {
          encouragingFeedback: payload.encouragingFeedback!,
          tenseConsistency: payload.tenseConsistency,
          vocabularyUsed: payload.vocabularyUsed,
          score: payload.score,
          passed,
          revisionSteps: payload.revisionSteps,
        },
      }));
      if (passed) {
        setStarStreak((prev) => prev + 2);
      }
      setSaveStatus('✓ Draft saved');
      showToast(
        passed
          ? `Writing passed! (${payload.score ?? 70}/100) · +2 Star Streak`
          : `Needs revision (${payload.score ?? 0}/100) — review the feedback below`,
        passed ? 'success' : 'warn'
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

  function renderPuzzleQuestionCard(
    question: {
      id: string;
      prompt: string;
      opts: string[];
      ans: string;
      explanation?: string;
      category?: GrammarQuestionCategory;
    },
    index: number
  ) {
    const chosen = currentAnswers[question.id];
    const isCorrectChoice = chosen === question.ans;
    const hasBlank = BLANK_TOKEN_REGEX.test(question.prompt);
    const segments = hasBlank
      ? question.prompt.split(BLANK_TOKEN_REGEX)
      : [question.prompt];

    const slotClass = isGrammarChecked
      ? isCorrectChoice
        ? 'puzzle-slot filled correct'
        : 'puzzle-slot filled wrong'
      : chosen
        ? 'puzzle-slot filled'
        : 'puzzle-slot';

    return (
      <article key={question.id} className="gym-question-card">
        <div className="gym-question-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              className="badge badge-teal mono"
              style={{ fontSize: '14px', fontWeight: 800, padding: '5px 13px' }}
            >
              Challenge {index + 1} of {activeGrammarQuestions.length}
            </span>
            {question.category ? (
              <span
                className="badge badge-neutral"
                style={{ fontSize: '13px', fontWeight: 700, padding: '5px 11px' }}
              >
                {GRAMMAR_CATEGORY_LABELS[question.category]}
              </span>
            ) : null}
          </div>
          {isGrammarChecked ? (
            <span
              className={`badge ${
                isCorrectChoice ? 'badge-emerald' : 'badge-crimson'
              }`}
              style={{ fontSize: '14px', fontWeight: 800, padding: '5px 13px' }}
            >
              {isCorrectChoice ? '✓ Snapped Cleanly' : 'Needs Review'}
            </span>
          ) : chosen ? (
            <span
              className="badge badge-emerald"
              style={{ fontSize: '14px', fontWeight: 800, padding: '5px 13px' }}
            >
              Tile Placed
            </span>
          ) : (
            <span
              className="badge badge-neutral"
              style={{
                fontSize: '14px',
                fontWeight: 700,
                padding: '5px 13px',
                color: '#334155',
              }}
            >
              Tap a word tile below
            </span>
          )}
        </div>

        <div className="gym-puzzle-sentence">
          {hasBlank ? (
            <>
              <span>{segments[0]}</span>
              <span className={slotClass}>
                {chosen ?? 'drop word tile'}
              </span>
              <span>{segments.slice(1).join(' ')}</span>
            </>
          ) : (
            <span>{question.prompt}</span>
          )}
        </div>

        <div className="gym-option-grid">
          {question.opts.map((opt, optIdx) => {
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
                className={`quiz-option gym-tile-option ${cls}`}
                aria-pressed={chosen === opt}
                onClick={() => handleSelectGrammarOption(question.id, opt, index)}
              >
                <span className="puzzle-opt-key" aria-hidden="true">
                  {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        {isGrammarChecked && !isCorrectChoice ? (
          <div
            style={{
              marginTop: '10px',
              padding: '9px 12px',
              borderRadius: '9px',
              fontSize: '12.5px',
              background: 'var(--crimson-50)',
              border: '1px solid var(--crimson-200)',
              color: 'var(--crimson-700)',
            }}
          >
            <strong>Natural form:</strong> {question.ans}
            {question.explanation ? ` — ${question.explanation}` : ''}
          </div>
        ) : isGrammarChecked && question.explanation ? (
          <div
            style={{
              marginTop: '10px',
              padding: '9px 12px',
              borderRadius: '9px',
              fontSize: '12.5px',
              background: 'var(--emerald-50)',
              border: '1px solid var(--emerald-100)',
              color: 'var(--emerald-700)',
            }}
          >
            <strong>Why it works:</strong> {question.explanation}
          </div>
        ) : null}
      </article>
    );
  }

  const todayHref = `/dashboard?unit=${encodeURIComponent(selectedUnit.id)}`;
  const wordTargetTone = getProgressTone(
    Math.min(100, Math.round((wordCount / 40) * 100))
  );

  return (
    <div className="skill-gym-shell">
      <PracticeSubNav
        activeStudio="skill-gym"
        unitId={selectedUnit.id}
        todayHref={todayHref}
      />

      {/* Sweatband Coach Skill Gym Hero Banner */}
      <section className="skill-gym-hero">
        <div className="skill-gym-hero-top">
          <div className="skill-gym-links">
            <Link
              href={`/units/${selectedUnit.id}`}
              className="lesson-node-link"
            >
              <MapPin size={14} aria-hidden="true" />
              <span>Unit {selectedUnit.orderIndex} Quest Hub</span>
            </Link>
            <Link
              href={`/practice/vocabulary?unit=${encodeURIComponent(selectedUnit.id)}`}
              className="lesson-node-link"
            >
              <BookOpen size={14} aria-hidden="true" />
              <span>Unit Vocab Deck</span>
            </Link>
          </div>

          <span className="gym-streak-pill" aria-live="polite">
            <Star size={14} aria-hidden="true" />
            <span className="mono">★ {starStreak} Streak</span>
          </span>
        </div>

        <div className="skill-gym-hero-main">
          <div className="skill-gym-identity">
            <SpeakUpCoachAvatar
              size={74}
              variant={isCurrentUnitAced ? 'celebrating' : 'gym'}
            />
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <h1
                  style={{ fontSize: '23px', fontWeight: 800, color: '#FFFFFF' }}
                >
                  SpeakUp Skill Gym
                </h1>
                <span
                  className="badge"
                  style={{
                    background: 'rgba(16, 185, 129, 0.2)',
                    border: '1px solid rgba(110, 231, 183, 0.35)',
                    color: '#A7F3D0',
                  }}
                >
                  Zero-Penalty Practice
                </span>
              </div>
              <p
                style={{
                  fontSize: '13.5px',
                  color: '#CBD5E1',
                  marginTop: '4px',
                }}
              >
                Snap word tiles into grammar blanks and coach your writing with
                live keyword lights — practice here never changes your active
                unit.
              </p>
            </div>
          </div>

          <div className="skill-gym-controls">
            <div className="game-unit-select-wrap" data-tour="gym-unit-filter">
              <span className="game-unit-selector-tag" aria-hidden="true">
                <Compass size={15} />
                <span>UNIT</span>
              </span>
              <label htmlFor="skillGymUnitSelect" className="sr-only">
                Select Skill Gym unit
              </label>
              <select
                id="skillGymUnitSelect"
                className="form-select game-unit-select"
                aria-label="Select Skill Gym unit"
                value={uid}
                onChange={(event) => handleSelectUnit(event.target.value)}
              >
                {CANONICAL_STAGES.map((stage) => {
                  const stageItems = [...unlockedUnits]
                    .filter((unit) => unit.stage === stage)
                    .sort((a, b) => a.orderIndex - b.orderIndex);
                  if (stageItems.length === 0) return null;
                  return (
                    <optgroup key={stage} label={`${stage} Stage`}>
                      {stageItems.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          Unit {unit.orderIndex}: {unit.title}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
              <span className="select-chevron-badge" aria-hidden="true">
                <ChevronDown size={19} strokeWidth={2.6} />
              </span>
            </div>

            <div
              className="segmented"
              role="tablist"
              aria-label="Skill Gym practice mode"
              data-tour="gym-mode-tabs"
            >
              <button
                ref={grammarTabRef}
                type="button"
                role="tab"
                id="gym-tab-grammar"
                aria-selected={activeTab === 'grammar'}
                aria-controls="gym-panel-grammar"
                tabIndex={activeTab === 'grammar' ? 0 : -1}
                className={`segmented-btn ${activeTab === 'grammar' ? 'active' : ''}`}
                onClick={() => handleSelectTab('grammar')}
                onKeyDown={handleModeTabKeyDown}
              >
                Grammar Pattern Gym
              </button>
              <button
                ref={writingTabRef}
                type="button"
                role="tab"
                id="gym-tab-writing"
                aria-selected={activeTab === 'writing'}
                aria-controls="gym-panel-writing"
                tabIndex={activeTab === 'writing' ? 0 : -1}
                className={`segmented-btn ${activeTab === 'writing' ? 'active' : ''}`}
                onClick={() => handleSelectTab('writing')}
                onKeyDown={handleModeTabKeyDown}
              >
                Guided Writing Studio
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Mode-Aware Progressive Disclosure Strip for Skill Gym */}
      <PracticeLabProgressiveGuide
        variant="skill-gym"
        studentId={studentId}
        hasZeroProgress={hasZeroProgress}
        labInitiallyUntouched={labInitiallyUntouched}
        activeTab={activeTab}
        drillChecked={isGrammarChecked}
        writingEvaluated={Boolean(currentFeedback)}
        urduSupport={urduSupport}
        onOpenFullTour={() =>
          dispatchOpenContextualGuide({
            routeKey: 'skill-gym',
            restart: true,
          })
        }
      />

      <section className="mualim-card" style={{ padding: '24px' }}>
        {activeTab === 'grammar' ? (
          <div
            role="tabpanel"
            id="gym-panel-grammar"
            aria-labelledby="gym-tab-grammar"
          >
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
                    Unit {selectedUnit.orderIndex}: {selectedUnit.title}
                  </div>
                  {activeAiGrammar ? (
                    <span className="badge badge-amber">
                      Fresh 5-Question Set
                    </span>
                  ) : null}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div
                    className="deck-view-switcher"
                    role="group"
                    aria-label="Grammar layout mode"
                    data-tour="gym-view-switcher"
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

                  {activeAiGrammar ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={generatingMode !== null}
                      onClick={handleResetDefaultGrammar}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>Unit Default</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    className="btn btn-feature-gold"
                    data-tour="gym-fresh-drill"
                    disabled={generatingMode !== null}
                    onClick={() => void handleGenerateFreshDrill('grammar')}
                  >
                    {generatingMode === 'grammar' ? (
                      <>
                        <Loader2
                          size={17}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                        <span>Generating…</span>
                      </>
                    ) : (
                      <>
                        <WandSparkles size={18} aria-hidden="true" />
                        <span>Generate Fresh Drill</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="instruction-strip-text">
                {activeAiGrammar
                  ? `Fresh 5-question practice drill targeting ${selectedUnit.focusSkills} (${selectedUnit.stage} Stage).`
                  : extra.grammarLead}
              </div>
            </div>

            {/* Q1..Qn Jumper Pills in Card Deck Mode */}
            {grammarViewMode === 'deck' ? (
              <div className="gym-deck-bar">
                <div
                  className="gym-jumper-pills"
                  role="navigation"
                  aria-label="Grammar questions"
                >
                  {activeGrammarQuestions.map((q, idx) => {
                    const answered = Boolean(currentAnswers[q.id]);
                    const isCorrect =
                      isGrammarChecked && currentAnswers[q.id] === q.ans;
                    const isWrong =
                      isGrammarChecked &&
                      answered &&
                      currentAnswers[q.id] !== q.ans;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        className={`gym-q-pill ${
                          idx === safeQuestionIdx ? 'current' : ''
                        } ${isCorrect ? 'correct' : ''} ${
                          isWrong ? 'wrong' : ''
                        } ${!isGrammarChecked && answered ? 'answered' : ''}`}
                        aria-current={idx === safeQuestionIdx ? 'true' : undefined}
                        onClick={() => setActiveQuestionIndex(idx)}
                      >
                        <span>Q{idx + 1}</span>
                        {isCorrect ? <Check size={11} aria-hidden="true" /> : null}
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={safeQuestionIdx <= 0}
                    onClick={() =>
                      setActiveQuestionIndex(Math.max(0, safeQuestionIdx - 1))
                    }
                  >
                    <ChevronLeft size={14} aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={
                      safeQuestionIdx >= activeGrammarQuestions.length - 1
                    }
                    onClick={() =>
                      setActiveQuestionIndex(
                        Math.min(
                          activeGrammarQuestions.length - 1,
                          safeQuestionIdx + 1
                        )
                      )
                    }
                  >
                    <span>Next</span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}

            {/* Question Card(s) */}
            {grammarViewMode === 'deck' && activeQuestion
              ? renderPuzzleQuestionCard(activeQuestion, safeQuestionIdx)
              : activeGrammarQuestions.map((question, idx) =>
                  renderPuzzleQuestionCard(question, idx)
                )}

            {isGrammarChecked ? (
              <div
                role={passedGrammar ? 'status' : 'alert'}
                style={{
                  marginTop: '14px',
                  marginBottom: '14px',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  background: passedGrammar
                    ? 'var(--emerald-50)'
                    : 'var(--crimson-50)',
                  border: `1px solid ${
                    passedGrammar
                      ? 'var(--emerald-100)'
                      : 'var(--crimson-200)'
                  }`,
                  color: passedGrammar
                    ? 'var(--emerald-700)'
                    : 'var(--crimson-700)',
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
                  {passedGrammar
                    ? `✓ Passed — ${grammarScore}/${activeGrammarQuestions.length} (${grammarPct}%)`
                    : `Not Passed Yet — ${grammarScore}/${activeGrammarQuestions.length} (${grammarPct}% · 80% needed to pass)`}
                </span>
                <span
                  className={`badge mono ${
                    passedGrammar ? 'badge-emerald' : 'badge-crimson'
                  }`}
                >
                  {grammarScore} / {activeGrammarQuestions.length}
                </span>
              </div>
            ) : null}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
                marginTop: '14px',
              }}
            >
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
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

                {Object.keys(currentAnswers).length > 0 || isGrammarChecked ? (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleResetPracticeAnswers}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Reset &amp; Practice Again</span>
                  </button>
                ) : null}
              </div>

              <span
                style={{
                  fontSize: '15px',
                  fontWeight: 800,
                  color: '#334155',
                }}
              >
                {
                  activeGrammarQuestions.filter((q) =>
                    Boolean(currentAnswers[q.id])
                  ).length
                }{' '}
                of {activeGrammarQuestions.length} Questions Answered
              </span>
            </div>
          </div>
        ) : (
          <div
            role="tabpanel"
            id="gym-panel-writing"
            aria-labelledby="gym-tab-writing"
          >
            <div className="writing-studio-split">
              {/* Left Coaching Radar */}
              <div className="gym-writing-radar">
                <div className="instruction-strip" style={{ marginBottom: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div className="instruction-strip-title">
                      Unit {selectedUnit.orderIndex} Writing Mission
                    </div>
                    {activeAiWriting ? (
                      <span className="badge badge-amber">
                        Fresh Writing Prompt
                      </span>
                    ) : null}
                  </div>
                  <div className="instruction-strip-text">
                    {activeWritingPrompt}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: '10px',
                      flexWrap: 'wrap',
                      marginTop: '12px',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-feature-gold"
                      data-tour="gym-fresh-drill"
                      disabled={generatingMode !== null}
                      onClick={() => void handleGenerateFreshDrill('writing')}
                    >
                      {generatingMode === 'writing' ? (
                        <>
                          <Loader2
                            size={17}
                            className="animate-spin"
                            aria-hidden="true"
                          />
                          <span>Generating…</span>
                        </>
                      ) : (
                        <>
                          <WandSparkles size={18} aria-hidden="true" />
                          <span>Generate Fresh Writing Prompt</span>
                        </>
                      )}
                    </button>
                    {activeAiWriting ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={generatingMode !== null}
                        onClick={handleResetDefaultWriting}
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        <span>Unit Default</span>
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Live 40-80 Word Gauge Bar */}
                <div className="gym-radar-box">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '8px',
                    }}
                  >
                    <span className="kpi-eyebrow">40–80 Word Target Gauge</span>
                    <span
                      className="mono"
                      style={{
                        fontSize: '14px',
                        fontWeight: 800,
                        color: wordTargetTone.textHex,
                      }}
                    >
                      {wordCount} words
                    </span>
                  </div>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label="Writing draft word count progress toward 80 words"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={wordGaugePct}
                  >
                    <div
                      className={wordTargetTone.fillClass}
                      style={{ width: wordTargetTone.barWidthCss }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: '13.5px',
                      color: '#334155',
                      fontWeight: 600,
                      marginTop: '7px',
                    }}
                  >
                    {wcMeta.label}
                  </div>
                </div>

                {/* Live-Lighting Target Keyword Chips */}
                <div className="gym-radar-box">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '8px',
                    }}
                  >
                    <span className="kpi-eyebrow">Live Keyword Radar</span>
                    <span
                      className="badge badge-emerald mono"
                      style={{ fontSize: '11px' }}
                    >
                      {matchedKeywordsCount}/{activeKeywords.length} lit
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: '6px',
                      flexWrap: 'wrap',
                    }}
                  >
                    {activeKeywords.map((kw) => {
                      const isLit = draftIncludesKeyword(currentDraft, kw);
                      return (
                        <span
                          key={kw}
                          className={`keyword-chip-live ${isLit ? 'lit' : ''}`}
                        >
                          {isLit ? <Check size={12} aria-hidden="true" /> : null}
                          <span>{kw}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Collapsible Model Sample or AI Coach Tip */}
                {activeAiWriting ? (
                  <div className="gym-radar-box">
                    <div className="kpi-eyebrow" style={{ marginBottom: '4px' }}>
                      Coach Tip
                    </div>
                    <p style={{ fontSize: '13px', color: 'var(--ink-700)' }}>
                      {activeAiWriting.sampleTip}
                    </p>
                  </div>
                ) : (
                  <div className="gym-radar-box">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-expanded={showSampleModel}
                      onClick={() => setShowSampleModel((prev) => !prev)}
                      style={{ paddingLeft: 0 }}
                    >
                      {showSampleModel ? (
                        <EyeOff size={14} aria-hidden="true" />
                      ) : (
                        <Eye size={14} aria-hidden="true" />
                      )}
                      <span>
                        {showSampleModel
                          ? 'Hide Model Sample'
                          : 'Peek at Model Sample'}
                      </span>
                    </button>
                    {showSampleModel ? (
                      <p
                        style={{
                          fontSize: '13px',
                          color: 'var(--ink-700)',
                          marginTop: '8px',
                          paddingTop: '8px',
                          borderTop: '1px solid var(--border-subtle)',
                          lineHeight: 1.5,
                        }}
                      >
                        &ldquo;{extra.writingSample}&rdquo;
                      </p>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Right Writing Pad & AI Coach Evaluation */}
              <div className="gym-writing-pad">
                <label htmlFor="wlabWritingInput" className="sr-only">
                  Skill Gym writing draft
                </label>
                <textarea
                  id="wlabWritingInput"
                  autoComplete="off"
                  className="form-textarea"
                  rows={8}
                  value={currentDraft}
                  placeholder={activeWritingPlaceholder}
                  aria-describedby="wlabWritingWordCount"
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
                    id="wlabWritingWordCount"
                    aria-live="polite"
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
                          <span>Evaluating…</span>
                        </>
                      ) : (
                        'Evaluate Writing'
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
                    role={currentFeedback.passed ? 'status' : 'alert'}
                    className="mualim-card"
                    style={{
                      marginTop: '14px',
                      background: currentFeedback.passed
                        ? 'var(--emerald-50)'
                        : 'var(--crimson-50)',
                      borderColor: currentFeedback.passed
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
                          color: currentFeedback.passed
                            ? 'var(--emerald-700)'
                            : 'var(--crimson-700)',
                        }}
                      >
                        {currentFeedback.passed
                          ? '✓ Extra Writing Passed'
                          : typeof currentFeedback.score === 'number'
                            ? `Needs Revision — ${currentFeedback.score} / 100`
                            : 'Needs Revision'}
                      </strong>

                      {typeof currentFeedback.score === 'number' ? (
                        <span
                          className={`badge mono ${
                            currentFeedback.passed
                              ? 'badge-emerald'
                              : 'badge-crimson'
                          }`}
                        >
                          {currentFeedback.score} / 100 —{' '}
                          {currentFeedback.passed ? 'Passed' : 'Needs Revision'}
                        </span>
                      ) : null}
                    </div>

                    <p
                      style={{
                        fontSize: '13.5px',
                        color: currentFeedback.passed
                          ? 'var(--ink-700)'
                          : 'var(--crimson-700)',
                        marginTop: '6px',
                      }}
                    >
                      {currentFeedback.encouragingFeedback}
                    </p>

                    {!currentFeedback.passed &&
                    currentFeedback.revisionSteps &&
                    currentFeedback.revisionSteps.length > 0 ? (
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
                          Revision Steps to Pass:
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
                          {currentFeedback.revisionSteps.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {currentFeedback.tenseConsistency ? (
                      <p
                        style={{
                          fontSize: '12.5px',
                          color: 'var(--ink-700)',
                          marginTop: '8px',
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
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
