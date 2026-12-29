'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Columns2,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Mic,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
} from '@/lib/audio/recorder';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import {
  buildOlevelLessonDraftKey,
  clearAllOlevelDraftSnapshots,
  loadOlevelDraftSnapshot,
  saveOlevelDraftSnapshot,
} from '@/lib/olevel/draft-autosave';
import {
  clearSavedWordsPerLine,
  computeWordsPerLineFromThreeLineSample,
  DEFAULT_HANDWRITTEN_WORDS_PER_LINE,
  estimateHandwrittenLineBudget,
  loadSavedWordsPerLine,
  saveWordsPerLine,
} from '@/lib/olevel/handwriting-calibrator';
import { resolveOlevelTrackSummaryPolicy } from '@/lib/olevel/mark-scheme-math';
import {
  detectConsecutiveContentWordLifts,
  detectOverQuotedPassageSpans,
  detectWritersEffectBannedCliches,
  splitTextAtWordCeiling,
  validatePrecisTitle,
} from '@/lib/olevel/paper1-reading-evaluator';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  OlevelExamTrackId,
  OlevelLessonMasteryPayload,
  OlevelPaper1EvaluationResult,
  OlevelPaper1StudioSpec,
  OlevelPaper1SubmissionPayload,
  OlevelSpokenRehearsalFeedback,
} from '@/types/olevel';

type LayoutFocusMode = 'split' | 'passage' | 'workbench';

interface OlevelPaper1DraftSnapshot {
  subAnswers?: Record<string, string>;
  selectedQuoteIds?: string[];
  overviewText?: string;
  zoomAnalysisText?: string;
  writersEffectsVariant?: 'cambridge_1123_5part' | 'igcse_0500_holistic';
  q2SubAnswers?: Record<string, string>;
  q2eSelectedRawPhrase?: string;
  precisTitle?: string;
  summaryText?: string;
  spokenDefenseDraft?: string;
}

interface OlevelPaper1ReadingSummaryStudioProps {
  lessonId?: string;
  activeTrack?: OlevelExamTrackId;
  spec: OlevelPaper1StudioSpec;
  isSubmitting: boolean;
  evaluation: OlevelPaper1EvaluationResult | null;
  initialMasteryPayload?: OlevelLessonMasteryPayload | null;
  spokenRehearsalFeedback?: OlevelSpokenRehearsalFeedback | null;
  stageCompleted: boolean;
  onSubmitPaper1: (payload: OlevelPaper1SubmissionPayload) => void;
  onProceedToStage5: () => void;
}

export function OlevelPaper1ReadingSummaryStudio({
  lessonId,
  activeTrack,
  spec,
  isSubmitting,
  evaluation,
  initialMasteryPayload = null,
  spokenRehearsalFeedback = null,
  stageCompleted,
  onSubmitPaper1,
  onProceedToStage5,
}: OlevelPaper1ReadingSummaryStudioProps) {
  const { showToast } = useToast();

  const savedSubmission =
    (initialMasteryPayload?.paper1Submission as
      | Partial<OlevelPaper1SubmissionPayload>
      | undefined) ?? null;
  const activeEvaluation =
    evaluation ?? initialMasteryPayload?.paper1Evaluation ?? null;
  const canRevealModel = Boolean(activeEvaluation !== null || stageCompleted);
  const activeSpokenFeedback =
    spokenRehearsalFeedback ??
    initialMasteryPayload?.spokenRehearsalFeedback ??
    null;

  const draftKey = useMemo(
    () => (lessonId ? buildOlevelLessonDraftKey(lessonId) : null),
    [lessonId]
  );
  const hasHydratedDraftRef = useRef(false);
  const [draftStatusLabel, setDraftStatusLabel] = useState<string | null>(null);

  // Compact-laptop layout focus switcher (Passage | Split | Workbench)
  const [layoutMode, setLayoutMode] = useState<LayoutFocusMode>('split');
  const [highlightedParagraphs, setHighlightedParagraphs] = useState<number[]>(
    () =>
      spec.writersEffectsSpec
        ? [...spec.writersEffectsSpec.targetParagraphNumbers]
        : []
  );
  const [showModels, setShowModels] = useState(false);

  // Mode A state: sub-question answers
  const [subAnswers, setSubAnswers] = useState<Record<string, string>>(
    () => savedSubmission?.subAnswers ?? {}
  );

  // Mode B state: Writer's Effects (both authentic 1123 5-part Q2a–e & 0500 holistic)
  const hasCambridge1123Q2 = Boolean(
    spec.mode === 'writers_effects_zoom' &&
      (spec.writersEffectsSpec?.cambridge1123Q2SubQuestions?.length ?? 0) > 0
  );
  const [writersEffectsVariant, setWritersEffectsVariant] = useState<
    'cambridge_1123_5part' | 'igcse_0500_holistic'
  >(() => {
    if (savedSubmission?.writersEffectsVariant) {
      return savedSubmission.writersEffectsVariant;
    }
    if (hasCambridge1123Q2 && activeTrack !== 'igcse_0500') {
      return 'cambridge_1123_5part';
    }
    return 'igcse_0500_holistic';
  });
  const [q2SubAnswers, setQ2SubAnswers] = useState<Record<string, string>>(
    () => savedSubmission?.q2SubAnswers ?? {}
  );
  const [q2eSelectedRawPhrase, setQ2eSelectedRawPhrase] = useState<string>(
    () => savedSubmission?.q2eSelectedRawPhrase ?? ''
  );
  const [selectedQuoteIds, setSelectedQuoteIds] = useState<string[]>(
    () => savedSubmission?.selectedQuoteIds ?? []
  );
  const [overviewText, setOverviewText] = useState(
    () => savedSubmission?.overviewText ?? ''
  );
  const [zoomAnalysisText, setZoomAnalysisText] = useState(
    () => savedSubmission?.zoomAnalysisText ?? ''
  );

  // Mode C state: Continuous Summary / FBISE 1/3 Précis + Handwritten Line Density
  const [precisTitle, setPrecisTitle] = useState(
    () => savedSubmission?.precisTitle ?? ''
  );
  const [summaryText, setSummaryText] = useState(
    () => savedSubmission?.summaryText ?? ''
  );
  const [wordsPerLine, setWordsPerLine] = useState<number>(
    DEFAULT_HANDWRITTEN_WORDS_PER_LINE
  );
  const [calibratorOpen, setCalibratorOpen] = useState<boolean>(false);
  const [threeLineSampleInput, setThreeLineSampleInput] =
    useState<string>('27');

  // Optional Whisper Spoken Defense (30s Spoken Reasoning Rehearsal)
  const [spokenDefenseDraft, setSpokenDefenseDraft] = useState(
    () =>
      savedSubmission?.spokenDefenseText ??
      initialMasteryPayload?.spokenDefenseText ??
      ''
  );
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const recorderRef = useRef<AudioRecorderController | null>(null);

  useEffect(() => {
    const unsubOut = subscribeLabSignOut(() => {
      recorderRef.current?.cancel();
      setIsRecording(false);
      stopSpeechPlayback();
      clearAllOlevelDraftSnapshots();
      clearSavedWordsPerLine();
    });
    return () => {
      unsubOut();
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const savedWpl = loadSavedWordsPerLine();
      setWordsPerLine(savedWpl);
      setThreeLineSampleInput(String(Math.round(savedWpl * 3)));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!draftKey) {
      hasHydratedDraftRef.current = true;
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const snap = loadOlevelDraftSnapshot<OlevelPaper1DraftSnapshot>(draftKey);
      if (snap?.payload) {
        const p = snap.payload;
        if (p.subAnswers && Object.keys(p.subAnswers).length > 0) {
          setSubAnswers(p.subAnswers);
        }
        if (Array.isArray(p.selectedQuoteIds) && p.selectedQuoteIds.length > 0) {
          setSelectedQuoteIds(p.selectedQuoteIds);
        }
        if (typeof p.overviewText === 'string' && p.overviewText.length > 0) {
          setOverviewText(p.overviewText);
        }
        if (
          typeof p.zoomAnalysisText === 'string' &&
          p.zoomAnalysisText.length > 0
        ) {
          setZoomAnalysisText(p.zoomAnalysisText);
        }
        if (
          p.writersEffectsVariant === 'cambridge_1123_5part' ||
          p.writersEffectsVariant === 'igcse_0500_holistic'
        ) {
          setWritersEffectsVariant(p.writersEffectsVariant);
        }
        if (p.q2SubAnswers && Object.keys(p.q2SubAnswers).length > 0) {
          setQ2SubAnswers(p.q2SubAnswers);
        }
        if (
          typeof p.q2eSelectedRawPhrase === 'string' &&
          p.q2eSelectedRawPhrase.length > 0
        ) {
          setQ2eSelectedRawPhrase(p.q2eSelectedRawPhrase);
        }
        if (typeof p.precisTitle === 'string' && p.precisTitle.length > 0) {
          setPrecisTitle(p.precisTitle);
        }
        if (typeof p.summaryText === 'string' && p.summaryText.length > 0) {
          setSummaryText(p.summaryText);
        }
        if (
          typeof p.spokenDefenseDraft === 'string' &&
          p.spokenDefenseDraft.length > 0
        ) {
          setSpokenDefenseDraft(p.spokenDefenseDraft);
        }
        setDraftStatusLabel('Saved draft restored');
      }
      hasHydratedDraftRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, [draftKey]);

  useEffect(() => {
    if (!draftKey || !hasHydratedDraftRef.current) return;
    const hasContent =
      Object.values(subAnswers).some((v) => v.trim().length > 0) ||
      selectedQuoteIds.length > 0 ||
      overviewText.trim().length > 0 ||
      zoomAnalysisText.trim().length > 0 ||
      Object.values(q2SubAnswers).some((v) => v.trim().length > 0) ||
      q2eSelectedRawPhrase.trim().length > 0 ||
      precisTitle.trim().length > 0 ||
      summaryText.trim().length > 0 ||
      spokenDefenseDraft.trim().length > 0;
    if (!hasContent) return;
    const timer = window.setTimeout(() => {
      const ok = saveOlevelDraftSnapshot<OlevelPaper1DraftSnapshot>(draftKey, {
        subAnswers,
        selectedQuoteIds,
        overviewText,
        zoomAnalysisText,
        writersEffectsVariant,
        q2SubAnswers,
        q2eSelectedRawPhrase,
        precisTitle,
        summaryText,
        spokenDefenseDraft,
      });
      if (ok) setDraftStatusLabel('Auto-saved locally');
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    draftKey,
    subAnswers,
    selectedQuoteIds,
    overviewText,
    zoomAnalysisText,
    writersEffectsVariant,
    q2SubAnswers,
    q2eSelectedRawPhrase,
    precisTitle,
    summaryText,
    spokenDefenseDraft,
  ]);

  const fullPassageText = useMemo(
    () => spec.paragraphs.map((p) => p.text).join(' '),
    [spec.paragraphs]
  );

  const passageWordCount = useMemo(
    () => fullPassageText.trim().split(/\s+/).filter(Boolean).length,
    [fullPassageText]
  );

  // Mode B live linters
  const liveWritersCliches = useMemo(
    () =>
      spec.mode === 'writers_effects_zoom'
        ? detectWritersEffectBannedCliches(`${overviewText} ${zoomAnalysisText}`)
        : [],
    [spec.mode, overviewText, zoomAnalysisText]
  );

  const liveOverQuotes = useMemo(
    () =>
      spec.mode === 'writers_effects_zoom'
        ? detectOverQuotedPassageSpans(zoomAnalysisText, fullPassageText, 8)
        : [],
    [spec.mode, zoomAnalysisText, fullPassageText]
  );

  // Mode C live track-dynamic cutoff visualizer & linters
  const sumSpec = spec.summaryPrecisSpec;
  const summaryPolicy = useMemo(() => {
    if (spec.mode !== 'summary_and_precis_compression' || !sumSpec) return null;
    return resolveOlevelTrackSummaryPolicy(
      activeTrack,
      sumSpec.hardWordCeiling,
      sumSpec.requiresPrecisTitle
    );
  }, [spec.mode, sumSpec, activeTrack]);
  const effectiveSummaryCeiling =
    summaryPolicy?.effectiveCeiling ?? sumSpec?.hardWordCeiling ?? 150;
  const effectiveRequiresTitle =
    summaryPolicy?.requiresTitle ?? sumSpec?.requiresPrecisTitle ?? false;

  const liveSummarySplit = useMemo(() => {
    if (spec.mode !== 'summary_and_precis_compression' || !sumSpec) return null;
    return splitTextAtWordCeiling(summaryText, effectiveSummaryCeiling);
  }, [spec.mode, sumSpec, summaryText, effectiveSummaryCeiling]);

  const liveHandwritingBudget = useMemo(() => {
    if (spec.mode !== 'summary_and_precis_compression' || !sumSpec) return null;
    return estimateHandwrittenLineBudget({
      currentWordCount: liveSummarySplit?.totalWordCount ?? 0,
      targetCeilingWords: effectiveSummaryCeiling,
      wordsPerLine,
    });
  }, [
    spec.mode,
    sumSpec,
    liveSummarySplit?.totalWordCount,
    effectiveSummaryCeiling,
    wordsPerLine,
  ]);

  const liveSummaryLifts = useMemo(() => {
    if (spec.mode !== 'summary_and_precis_compression' || !summaryText.trim()) {
      return [];
    }
    return detectConsecutiveContentWordLifts(summaryText, fullPassageText, 4);
  }, [spec.mode, summaryText, fullPassageText]);

  const liveSummaryBullets = useMemo(
    () =>
      spec.mode === 'summary_and_precis_compression' &&
      /^\s*(?:[-*•]|\d+[.)])\s+/m.test(summaryText),
    [spec.mode, summaryText]
  );

  const livePrecisTitleCheck = useMemo(() => {
    if (
      spec.mode !== 'summary_and_precis_compression' ||
      !effectiveRequiresTitle ||
      !precisTitle.trim()
    ) {
      return null;
    }
    return validatePrecisTitle(precisTitle);
  }, [spec.mode, effectiveRequiresTitle, precisTitle]);

  function toggleQuoteSelection(quoteId: string) {
    const maxAllowed = (spec.writersEffectsSpec?.requiredQuoteCount ?? 3) + 1;
    setSelectedQuoteIds((prev) => {
      if (prev.includes(quoteId)) {
        return prev.filter((id) => id !== quoteId);
      }
      if (prev.length >= maxAllowed) {
        return [...prev.slice(1), quoteId];
      }
      return [...prev, quoteId];
    });
  }

  function handleFocusParagraphs(paraNums: readonly number[]) {
    setHighlightedParagraphs([...paraNums]);
    if (layoutMode === 'workbench') {
      setLayoutMode('split');
    }
    const first = paraNums[0];
    if (first) {
      const el = document.getElementById(`olevel-p1-para-${first}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function handlePassageSelectionForQ2e(paraNumber: number) {
    if (!hasCambridge1123Q2 || writersEffectsVariant !== 'cambridge_1123_5part') {
      return;
    }
    const q2eItem = spec.writersEffectsSpec?.cambridge1123Q2SubQuestions?.find(
      (item) => item.kind === 'candidate_raw_phrase_and_effect'
    );
    if (!q2eItem || q2eItem.targetParagraphNumber !== paraNumber) return;
    const rawSelection = window.getSelection()?.toString().trim() ?? '';
    const cleaned = rawSelection
      .replace(/^["“'‘.,;:!?]+|["”'’.,;:!?]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const wc = cleaned.split(/\s+/).filter(Boolean).length;
    if (wc >= 2 && wc <= 7) {
      setQ2eSelectedRawPhrase(cleaned);
      showToast(`Copied “${cleaned}” into 2(e) phrase box.`, 'success');
    }
  }

  function handleSubmit() {
    if (spec.mode === 'comprehension_and_attitude') {
      onSubmitPaper1({
        mode: 'comprehension_and_attitude',
        subAnswers,
        activeExamTrack: activeTrack,
        spokenDefenseText: spokenDefenseDraft.trim() || undefined,
      });
      return;
    }
    if (spec.mode === 'writers_effects_zoom') {
      if (hasCambridge1123Q2 && writersEffectsVariant === 'cambridge_1123_5part') {
        onSubmitPaper1({
          mode: 'writers_effects_zoom',
          writersEffectsVariant: 'cambridge_1123_5part',
          q2SubAnswers,
          q2eSelectedRawPhrase: q2eSelectedRawPhrase.trim(),
          activeExamTrack: activeTrack,
          spokenDefenseText: spokenDefenseDraft.trim() || undefined,
        });
        return;
      }
      onSubmitPaper1({
        mode: 'writers_effects_zoom',
        writersEffectsVariant: 'igcse_0500_holistic',
        selectedQuoteIds,
        overviewText,
        zoomAnalysisText,
        activeExamTrack: activeTrack,
        spokenDefenseText: spokenDefenseDraft.trim() || undefined,
      });
      return;
    }
    onSubmitPaper1({
      mode: 'summary_and_precis_compression',
      precisTitle: precisTitle.trim() || undefined,
      summaryText,
      activeExamTrack: activeTrack,
      spokenDefenseText: spokenDefenseDraft.trim() || undefined,
    });
  }

  const canSubmit = useMemo(() => {
    if (spec.mode === 'comprehension_and_attitude') {
      const answeredCount = Object.values(subAnswers).filter(
        (v) => v.trim().length >= 4
      ).length;
      return answeredCount >= 1;
    }
    if (spec.mode === 'writers_effects_zoom') {
      if (
        hasCambridge1123Q2 &&
        writersEffectsVariant === 'cambridge_1123_5part'
      ) {
        const answered = Object.values(q2SubAnswers).filter(
          (v) => v.trim().length >= 4
        ).length;
        return answered >= 1 || q2eSelectedRawPhrase.trim().length >= 4;
      }
      return (
        selectedQuoteIds.length >= 1 && zoomAnalysisText.trim().length >= 30
      );
    }
    return summaryText.trim().length >= 30;
  }, [
    spec.mode,
    subAnswers,
    hasCambridge1123Q2,
    writersEffectsVariant,
    q2SubAnswers,
    q2eSelectedRawPhrase,
    selectedQuoteIds,
    zoomAnalysisText,
    summaryText,
  ]);

  async function handleToggleDefenseRecording() {
    stopSpeechPlayback();
    setAudioError(null);
    if (isRecording) {
      setIsRecording(false);
      try {
        const recorded = await recorderRef.current?.stop();
        if (!recorded || recorded.blob.size === 0) return;
        setIsTranscribing(true);
        const controller = new AbortController();
        const tid = window.setTimeout(
          () => controller.abort(),
          TRANSCRIBE_UPLOAD_TIMEOUT_MS
        );
        try {
          const ext = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
          const file = new File([recorded.blob], `olevel-p1-viva.${ext}`, {
            type: recorded.mimeType || 'audio/webm',
          });
          const fd = new FormData();
          fd.append('audio', file);
          fd.append('clientDurationSec', String(recorded.durationSec));
          const res = await fetch('/api/speaking/transcribe', {
            method: 'POST',
            body: fd,
            signal: controller.signal,
          });
          if (!res.ok) {
            const resolved = resolveApiClientError({
              status: res.status,
              retryAfterHeader: res.headers.get('Retry-After'),
              payloadError: null,
              fallbackMessage:
                'Transcription unavailable — type your 30s oral defense note below.',
            });
            setAudioError(resolved.message);
            return;
          }
          const data = (await res.json()) as { transcript?: string };
          const text = (data.transcript ?? '').trim();
          if (text) {
            setSpokenDefenseDraft((prev) =>
              prev.trim() ? `${prev.trim()} ${text}` : text
            );
            showToast('Examiner viva transcribed cleanly.', 'success');
          }
        } catch (err) {
          setAudioError(
            resolveNetworkCatchError(
              err,
              'Audio upload interrupted — you can type your viva explanation below.'
            )
          );
        } finally {
          window.clearTimeout(tid);
          setIsTranscribing(false);
        }
      } catch (err) {
        setAudioError(mapAudioError(err));
      }
      return;
    }

    try {
      const rec = createAudioRecorder();
      recorderRef.current = rec;
      await rec.start();
      setIsRecording(true);
    } catch (err) {
      setAudioError(mapAudioError(err));
    }
  }

  return (
    <section
      className="olevel-stage-panel olevel-paper1-studio"
      data-paper1-mode={spec.mode}
    >
      {/* Top Studio Header + Compact-Laptop 3-Mode Focus Switcher */}
      <div className="olevel-paper1-toolbar">
        <div className="olevel-paper1-toolbar-title">
          <div className="olevel-module-eyebrow">
            <span className="olevel-policy-chip is-gold">
              {spec.paperLabel}
            </span>
            <span className="olevel-policy-chip mono">
              {spec.examConditionLabel}
            </span>
          </div>
          <h2 className="olevel-stage-heading" style={{ marginTop: '4px' }}>
            Stage 4 · {spec.passageTitle}
          </h2>
        </div>

        <div className="olevel-paper1-toolbar-actions">
          {draftStatusLabel ? (
            <span className="olevel-autosave-pill" role="status">
              {draftStatusLabel}
            </span>
          ) : null}
          <div
            className="olevel-layout-switcher"
            role="group"
            aria-label="Paper 1 reading layout focus"
          >
            <button
              type="button"
              className={`olevel-layout-pill${layoutMode === 'passage' ? ' is-active' : ''}`}
              onClick={() => setLayoutMode('passage')}
            >
              <BookOpen size={13} aria-hidden="true" />
              <span>Passage</span>
            </button>
            <button
              type="button"
              className={`olevel-layout-pill${layoutMode === 'split' ? ' is-active' : ''}`}
              onClick={() => setLayoutMode('split')}
            >
              <Columns2 size={13} aria-hidden="true" />
              <span>Split</span>
            </button>
            <button
              type="button"
              className={`olevel-layout-pill${layoutMode === 'workbench' ? ' is-active' : ''}`}
              onClick={() => setLayoutMode('workbench')}
            >
              <FileText size={13} aria-hidden="true" />
              <span>Workbench</span>
            </button>
          </div>

          {!canRevealModel ? (
            <span className="olevel-model-lock-note">
              Submit your first graded attempt to unlock the Band 5 A* model
            </span>
          ) : null}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!canRevealModel}
            onClick={() => setShowModels((prev) => !prev)}
          >
            {showModels && canRevealModel ? (
              <EyeOff size={14} aria-hidden="true" />
            ) : (
              <Eye size={14} aria-hidden="true" />
            )}
            <span>
              {showModels && canRevealModel
                ? 'Hide A* Model Script'
                : 'Inspect A* Model Script'}
            </span>
          </button>
        </div>
      </div>

      {/* Split-Screen Grid (adapts cleanly to Passage Focus / Split / Workbench Focus) */}
      <div className={`olevel-paper1-split is-layout-${layoutMode}`}>
        {/* LEFT PANE — NUMBERED [¶1]–[¶6] PASSAGE READER */}
        {layoutMode !== 'workbench' ? (
          <div className="olevel-paper1-passage-pane">
            <div className="olevel-paper1-passage-head">
              <div>
                <span className="olevel-box-label">
                  Exam Source Passage ({passageWordCount} words)
                </span>
                <p className="olevel-card-summary">{spec.passageIntro}</p>
              </div>
              <div className="olevel-module-eyebrow">
                <button
                  type="button"
                  className="btn btn-outline-teal btn-sm"
                  onClick={() => speakEnglishText(fullPassageText, 0.85)}
                >
                  <Volume2 size={13} aria-hidden="true" />
                  <span>0.85x Calm</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => speakEnglishText(fullPassageText, 1.0)}
                >
                  <span>1.0x Natural</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => stopSpeechPlayback()}
                >
                  <span>Stop</span>
                </button>
              </div>
            </div>

            {/* Quick Paragraph Jump Chips */}
            <div
              className="olevel-para-filter-bar"
              role="group"
              aria-label="Highlight passage paragraph"
            >
              <button
                type="button"
                className={`olevel-para-chip${highlightedParagraphs.length === 0 ? ' is-active' : ''}`}
                onClick={() => setHighlightedParagraphs([])}
              >
                All ¶
              </button>
              {spec.paragraphs.map((para) => {
                const isLit = highlightedParagraphs.includes(para.number);
                return (
                  <button
                    key={para.id}
                    type="button"
                    className={`olevel-para-chip${isLit ? ' is-active' : ''}${para.isSpotlightExtract ? ' is-spotlight' : ''}`}
                    onClick={() => handleFocusParagraphs([para.number])}
                  >
                    {para.label}
                    {para.isSpotlightExtract ? ' ★' : ''}
                  </button>
                );
              })}
            </div>

            {/* Numbered Passage Body */}
            <div className="olevel-paper1-passage-scroll">
              {spec.paragraphs.map((para) => {
                const isLit = highlightedParagraphs.includes(para.number);
                return (
                  <article
                    key={para.id}
                    id={`olevel-p1-para-${para.number}`}
                    className={`olevel-passage-para${isLit ? ' is-highlighted' : ''}${para.isSpotlightExtract ? ' is-spotlight' : ''}`}
                  >
                    <div className="olevel-para-gutter">
                      <span className="olevel-para-gutter-badge mono">
                        {para.label}
                      </span>
                      {para.isSpotlightExtract ? (
                        <span className="olevel-para-spotlight-tag">
                          Spotlight
                        </span>
                      ) : null}
                    </div>
                    <p
                      className="olevel-passage-text"
                      onMouseUp={() =>
                        handlePassageSelectionForQ2e(para.number)
                      }
                    >
                      {para.text}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* RIGHT PANE — BOUNDED STICKY PAPER 1 INTERACTIVE WORKBENCH */}
        {layoutMode !== 'passage' ? (
          <div className="olevel-paper1-workbench-pane">
            {/* ===============================================================
             * MODE A: COMPREHENSION, OWN-WORDS LOCK & Q3(b) ATTITUDE
             * ============================================================= */}
            {spec.mode === 'comprehension_and_attitude' &&
            spec.comprehensionQuestions ? (
              <div className="olevel-paper1-mode-stack">
                {spec.comprehensionQuestions.map((q) => {
                  const val = subAnswers[q.id] ?? '';
                  const targetText =
                    q.targetParagraphs.length > 0
                      ? spec.paragraphs
                          .filter((p) => q.targetParagraphs.includes(p.number))
                          .map((p) => p.text)
                          .join(' ')
                      : fullPassageText;
                  const liveLifts =
                    q.requiresOwnWords && val.trim().length >= 16
                      ? detectConsecutiveContentWordLifts(val, targetText, 4)
                      : [];
                  const qRes = activeEvaluation?.comprehensionBreakdown?.find(
                    (r) => r.id === q.id
                  );

                  return (
                    <div key={q.id} className="olevel-subq-card">
                      <div className="olevel-guided-path-row">
                        <div className="olevel-module-eyebrow">
                          <span className="olevel-code-pill mono">
                            {q.code}
                          </span>
                          <span
                            className={`olevel-policy-chip${q.requiresOwnWords ? ' is-gold' : ''}`}
                          >
                            {q.commandBadge}
                          </span>
                        </div>
                        {q.targetParagraphs.length > 0 ? (
                          <button
                            type="button"
                            className="olevel-para-chip"
                            onClick={() =>
                              handleFocusParagraphs(q.targetParagraphs)
                            }
                          >
                            Focus ¶{q.targetParagraphs.join(', ¶')}
                          </button>
                        ) : null}
                      </div>

                      <div className="olevel-card-title">{q.questionText}</div>

                      <textarea
                        aria-label={`${q.code} answer`}
                        className="olevel-subq-textarea"
                        rows={q.maxMarks >= 4 ? 4 : 3}
                        placeholder={
                          q.requiresOwnWords
                            ? 'Write in fresh own words (zero 4+ content-word copying from the paragraph)...'
                            : 'Write crisp, distinct mark-scheme points (1 distinct point per mark)...'
                        }
                        value={val}
                        onChange={(e) =>
                          setSubAnswers((prev) => ({
                            ...prev,
                            [q.id]: e.target.value,
                          }))
                        }
                      />

                      {liveLifts.length > 0 ? (
                        <div className="olevel-finding-card">
                          <strong>Own-Words Paraphrase Warning:</strong>{' '}
                          Verbatim span detected (“{liveLifts[0]}”). Rebuild
                          this idea in fresh wording before grading!
                        </div>
                      ) : null}

                      {qRes ? (
                        <div
                          className={`olevel-subq-result${qRes.marksAwarded >= qRes.maxMarks ? ' is-full' : qRes.liftedSpans.length > 0 ? ' is-blocked' : ''}`}
                        >
                          <div className="olevel-guided-path-row">
                            <strong className="mono">
                              {qRes.code}: {qRes.marksAwarded}/{qRes.maxMarks}{' '}
                              marks
                            </strong>
                            <span>{qRes.feedback}</span>
                          </div>
                          {qRes.attitudeComponents ? (
                            <div className="olevel-module-eyebrow">
                              <span
                                className={`olevel-policy-chip${qRes.attitudeComponents.hasAttitudeLabel ? '' : ' is-alert'}`}
                              >
                                {qRes.attitudeComponents.hasAttitudeLabel
                                  ? '✓ Stance Adjective'
                                  : '✗ Add Stance Adjective'}
                              </span>
                              <span
                                className={`olevel-policy-chip${qRes.attitudeComponents.hasTextualCue ? '' : ' is-alert'}`}
                              >
                                {qRes.attitudeComponents.hasTextualCue
                                  ? '✓ Textual Cue'
                                  : '✗ Cite Textual Cue'}
                              </span>
                              <span
                                className={`olevel-policy-chip${qRes.attitudeComponents.hasImplicitWhy ? '' : ' is-alert'}`}
                              >
                                {qRes.attitudeComponents.hasImplicitWhy
                                  ? '✓ Implicit Why'
                                  : '✗ Explain Why'}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      ) : null}

                      {showModels && canRevealModel ? (
                        <div className="olevel-shift-box">
                          <span className="olevel-box-label">
                            A* Reference · {q.code}
                          </span>
                          <p
                            className="olevel-card-summary"
                            style={{ color: '#064E3B' }}
                          >
                            {q.modelAnswer}
                          </p>
                          <p className="olevel-card-summary">
                            <strong>Examiner Note:</strong> {q.examinerNote}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}

            {/* ===============================================================
             * MODE B: Q2 (1123 5-PART 2a–2e OR 0500 Q2d HOLISTIC SYNTHESIS)
             * ============================================================= */}
            {spec.mode === 'writers_effects_zoom' && spec.writersEffectsSpec ? (
              <div className="olevel-paper1-mode-stack">
                {hasCambridge1123Q2 ? (
                  <div
                    className="olevel-format-switcher"
                    role="group"
                    aria-label="Question 2 paper format"
                  >
                    <button
                      type="button"
                      className={`olevel-format-switcher-btn${
                        writersEffectsVariant === 'cambridge_1123_5part'
                          ? ' is-active'
                          : ''
                      }`}
                      aria-pressed={
                        writersEffectsVariant === 'cambridge_1123_5part'
                      }
                      onClick={() =>
                        setWritersEffectsVariant('cambridge_1123_5part')
                      }
                    >
                      1123 Q2(a)–(e) Short Answers · 9m
                    </button>
                    <button
                      type="button"
                      className={`olevel-format-switcher-btn${
                        writersEffectsVariant === 'igcse_0500_holistic'
                          ? ' is-active'
                          : ''
                      }`}
                      aria-pressed={
                        writersEffectsVariant === 'igcse_0500_holistic'
                      }
                      onClick={() =>
                        setWritersEffectsVariant('igcse_0500_holistic')
                      }
                    >
                      0500 Q2(d) Holistic Synthesis
                    </button>
                  </div>
                ) : null}

                {hasCambridge1123Q2 &&
                writersEffectsVariant === 'cambridge_1123_5part' &&
                spec.writersEffectsSpec.cambridge1123Q2SubQuestions ? (
                  <>
                    <div className="olevel-shift-box">
                      <span className="olevel-box-label">
                        Cambridge 1123 Paper 1 Q2(a)–(e) · Authentic 5-Part Use
                        of Language (1 + 1 + 2 + 2 + 3 = 9 Marks)
                      </span>
                      <p className="olevel-examiner-coaching-note">
                        Answer 2(a)–2(d) concisely on the quoted targets, then
                        select and copy your own 2–6 word raw phrase directly
                        from the Spotlight Paragraph for 2(e) — zero pre-picked
                        quote chips!
                      </p>
                    </div>

                    {spec.writersEffectsSpec.cambridge1123Q2SubQuestions.map(
                      (sub) => {
                        const ansVal = q2SubAnswers[sub.id] ?? '';
                        const subCliches =
                          detectWritersEffectBannedCliches(ansVal);
                        const itemRes =
                          activeEvaluation?.writersEffectsBreakdown?.q2SubQuestionBreakdown?.find(
                            (r) => r.id === sub.id
                          );

                        return (
                          <div key={sub.id} className="olevel-q2-subq-card">
                            <div className="olevel-guided-path-row">
                              <div className="olevel-module-eyebrow">
                                <span className="olevel-code-pill mono">
                                  Q{sub.code}
                                </span>
                                <span className="olevel-policy-chip is-gold mono">
                                  {sub.maxMarks} mark
                                  {sub.maxMarks === 1 ? '' : 's'}
                                </span>
                              </div>
                              <button
                                type="button"
                                className="olevel-para-chip"
                                onClick={() =>
                                  handleFocusParagraphs([
                                    sub.targetParagraphNumber,
                                  ])
                                }
                              >
                                Focus ¶{sub.targetParagraphNumber}
                              </button>
                            </div>

                            {sub.givenQuote ? (
                              <div className="olevel-q2-given-quote">
                                Target wording: “{sub.givenQuote}”
                              </div>
                            ) : null}

                            <div className="olevel-card-title">
                              {sub.questionText}
                            </div>

                            {sub.kind === 'candidate_raw_phrase_and_effect' ? (
                              <>
                                <label
                                  htmlFor={`olevel-q2e-phrase-${sub.id}`}
                                  className="olevel-box-label"
                                >
                                  Copied Phrase from Spotlight Paragraph (2–6
                                  words)
                                </label>
                                <input
                                  id={`olevel-q2e-phrase-${sub.id}`}
                                  type="text"
                                  className="olevel-sim-input"
                                  placeholder={`Copy a 2–6 word phrase verbatim from [¶${sub.targetParagraphNumber}] (or highlight it in the passage on the left)...`}
                                  value={q2eSelectedRawPhrase}
                                  onChange={(e) =>
                                    setQ2eSelectedRawPhrase(e.target.value)
                                  }
                                />
                                <span className="olevel-q2-phrase-hint">
                                  Tip: Drag-select any 2–6 word phrase directly
                                  inside [¶{sub.targetParagraphNumber}] on the
                                  left to populate this box automatically.
                                </span>

                                <label
                                  htmlFor={`olevel-q2-ans-${sub.id}`}
                                  className="olevel-box-label"
                                >
                                  Impression &amp; Connotation Explanation (2
                                  Marks)
                                </label>
                              </>
                            ) : null}

                            <textarea
                              id={`olevel-q2-ans-${sub.id}`}
                              aria-label={`Q${sub.code} explanation`}
                              className="olevel-subq-textarea"
                              rows={sub.maxMarks >= 3 ? 4 : 3}
                              placeholder={
                                sub.kind === 'candidate_raw_phrase_and_effect'
                                  ? 'Unpack literal meaning in context -> exact word connotations -> specific reader impression...'
                                  : sub.maxMarks === 2
                                    ? 'Give two distinct, specific impressions or connotations (avoid generic clichés)...'
                                    : 'State the exact connotation or impression created by the word...'
                              }
                              value={ansVal}
                              onChange={(e) =>
                                setQ2SubAnswers((prev) => ({
                                  ...prev,
                                  [sub.id]: e.target.value,
                                }))
                              }
                            />

                            {subCliches.length > 0 ? (
                              <div className="olevel-finding-card">
                                <strong>Banned Cliché Warning:</strong> Remove “
                                {subCliches[0]}” and name the exact emotional or
                                sensory impression instead.
                              </div>
                            ) : null}

                            {itemRes ? (
                              <div
                                className={`olevel-subq-result${
                                  itemRes.marksAwarded >= itemRes.maxMarks
                                    ? ' is-full'
                                    : itemRes.bannedClicheFlagged ||
                                        itemRes.techniqueOnlyFlagged ||
                                        itemRes.selectedPhraseValid === false
                                      ? ' is-blocked'
                                      : ''
                                }`}
                              >
                                <div className="olevel-guided-path-row">
                                  <strong className="mono">
                                    Q{itemRes.code}: {itemRes.marksAwarded}/
                                    {itemRes.maxMarks} marks
                                  </strong>
                                  <span>{itemRes.feedback}</span>
                                </div>
                              </div>
                            ) : null}

                            {showModels && canRevealModel ? (
                              <div className="olevel-shift-box">
                                <span className="olevel-box-label">
                                  A* Reference · Q{sub.code}
                                </span>
                                {sub.modelSelectedPhrase ? (
                                  <p className="olevel-examiner-coaching-note">
                                    <strong>Selected Phrase:</strong> “
                                    {sub.modelSelectedPhrase}”
                                  </p>
                                ) : null}
                                <p className="olevel-examiner-coaching-note">
                                  {sub.modelAnswer}
                                </p>
                              </div>
                            ) : null}
                          </div>
                        );
                      }
                    )}
                  </>
                ) : (
                  <>
                <div className="olevel-stimulus-card">
                  <div className="olevel-guided-path-row">
                    <span className="olevel-box-label">
                      Step 1 · Select {spec.writersEffectsSpec.requiredQuoteCount}{' '}
                      High-Yield Imagery Quotes (Filter Out Flat Distractors!)
                    </span>
                    <span className="olevel-policy-chip is-gold mono">
                      {selectedQuoteIds.length} /{' '}
                      {spec.writersEffectsSpec.requiredQuoteCount} selected
                    </span>
                  </div>
                  <div className="olevel-quote-chip-grid">
                    {spec.writersEffectsSpec.quoteBank.map((opt) => {
                      const isSelected = selectedQuoteIds.includes(opt.id);
                      const showVerdict = Boolean(
                        activeEvaluation?.writersEffectsBreakdown && isSelected
                      );
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`olevel-quote-chip${isSelected ? ' is-selected' : ''}${
                            showVerdict
                              ? opt.isHighYield
                                ? ' is-high-yield'
                                : ' is-distractor'
                              : ''
                          }`}
                          onClick={() => {
                            toggleQuoteSelection(opt.id);
                            handleFocusParagraphs([opt.paragraphNumber]);
                          }}
                        >
                          <span className="mono">[¶{opt.paragraphNumber}]</span>{' '}
                          “{opt.quoteText}”
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="olevel-subq-card">
                  <label
                    htmlFor="olevel-we-overview"
                    className="olevel-box-label"
                  >
                    Step 2 · Overarching Atmosphere Overview (1 Crisp Sentence)
                  </label>
                  <p className="olevel-card-summary">
                    {spec.writersEffectsSpec.overviewInstruction}
                  </p>
                  <textarea
                    id="olevel-we-overview"
                    className="olevel-subq-textarea"
                    rows={2}
                    placeholder="Example: The writer builds an ominous, predatory atmosphere contrasting human fragility against violent nature..."
                    value={overviewText}
                    onChange={(e) => setOverviewText(e.target.value)}
                  />
                </div>

                <div className="olevel-subq-card">
                  <label
                    htmlFor="olevel-we-zoom"
                    className="olevel-box-label"
                  >
                    Step 3 · 3-Step Connotation Zoom (Meaning → Connotation →
                    Reader Emotion)
                  </label>
                  <p className="olevel-card-summary">
                    {spec.writersEffectsSpec.analysisInstruction}
                  </p>
                  <textarea
                    id="olevel-we-zoom"
                    className="olevel-script-textarea"
                    placeholder="Unpack each chosen 2–4 word quote: literal meaning in context -> exact word connotations -> specific emotional or sensory effect on the reader..."
                    value={zoomAnalysisText}
                    onChange={(e) => setZoomAnalysisText(e.target.value)}
                  />

                  {liveWritersCliches.length > 0 ? (
                    <div className="olevel-finding-card">
                      <strong>Banned Principal-Examiner Cliché:</strong> Remove
                      “{liveWritersCliches[0]}” and name the exact
                      emotional/sensory reader effect instead.
                    </div>
                  ) : null}

                  {liveOverQuotes.length > 0 ? (
                    <div className="olevel-finding-card">
                      <strong>Over-Quoting (&gt;8 Words):</strong> Trim long
                      quotes down to 2–5 loaded words (“{liveOverQuotes[0]}”).
                    </div>
                  ) : null}
                </div>

                {activeEvaluation?.writersEffectsBreakdown ? (
                  <div className="olevel-stimulus-card">
                    <div className="olevel-guided-path-row">
                      <span className="olevel-box-label">
                        Q2 Examiner Rubric Breakdown
                      </span>
                      <span className="olevel-policy-chip is-gold mono">
                        {activeEvaluation.writersEffectsBreakdown.marksAwarded} /{' '}
                        {activeEvaluation.writersEffectsBreakdown.maxMarks} Marks
                      </span>
                    </div>
                    <div className="olevel-module-eyebrow">
                      <span
                        className={`olevel-policy-chip${activeEvaluation.writersEffectsBreakdown.overviewCredited ? '' : ' is-alert'}`}
                      >
                        {activeEvaluation.writersEffectsBreakdown.overviewCredited
                          ? '✓ Overview Credited'
                          : '✗ Strengthen Atmosphere Overview'}
                      </span>
                      <span
                        className={`olevel-policy-chip${activeEvaluation.writersEffectsBreakdown.distractorSelectedQuotes.length === 0 ? '' : ' is-alert'}`}
                      >
                        High-Yield Quotes:{' '}
                        {
                          activeEvaluation.writersEffectsBreakdown
                            .highYieldSelectedCount
                        }
                        /{spec.writersEffectsSpec.requiredQuoteCount}
                      </span>
                    </div>
                    <div className="olevel-checklist-stack">
                      {activeEvaluation.writersEffectsBreakdown.quoteZoomBreakdown.map(
                        (item) => (
                          <div
                            key={item.quoteId}
                            className={`olevel-checklist-row${item.isHighYield && item.hasConnotationDepth && item.hasReaderEffect ? ' is-captured' : item.isHighYield ? '' : ' is-lost'}`}
                          >
                            <strong>“{item.quoteText}”</strong>
                            <span>
                              {!item.isHighYield
                                ? 'Flat literal distractor — swap for figurative imagery'
                                : `${item.hasMeaningOrQuoteRef ? '✓ Meaning' : '○ Meaning'} · ${item.hasConnotationDepth ? '✓ Connotation' : '○ Connotation'} · ${item.hasReaderEffect ? '✓ Reader Effect' : '○ Reader Effect'}`}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                ) : null}

                {showModels && canRevealModel ? (
                  <div className="olevel-shift-box">
                    <span className="olevel-box-label">
                      Band 5 A* Model Overview &amp; 3-Step Zoom
                    </span>
                    <p
                      className="olevel-card-summary"
                      style={{ color: '#064E3B', fontWeight: 700 }}
                    >
                      {spec.writersEffectsSpec.modelOverview}
                    </p>
                    <p
                      className="olevel-card-summary"
                      style={{ color: '#064E3B' }}
                    >
                      {spec.writersEffectsSpec.modelZoomAnalysis}
                    </p>
                  </div>
                ) : null}
                  </>
                )}
              </div>
            ) : null}

            {/* ===============================================================
             * MODE C: Q3(a) <=150w CUTOFF SUMMARY & FBISE 1/3 PRÉCIS + TITLE
             * ============================================================= */}
            {spec.mode === 'summary_and_precis_compression' && sumSpec ? (
              <div className="olevel-paper1-mode-stack">
                <div className="olevel-shift-box">
                  <div className="olevel-guided-path-row">
                    <span className="olevel-box-label">
                      Exam Summary / Précis Task Instruction
                    </span>
                    {summaryPolicy ? (
                      <span className="olevel-policy-chip is-gold mono">
                        {summaryPolicy.badgeLabel}
                      </span>
                    ) : null}
                  </div>
                  <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                    {sumSpec.taskInstruction}
                  </p>
                  {summaryPolicy ? (
                    <p className="olevel-card-summary">
                      {summaryPolicy.concisionGuidance}
                    </p>
                  ) : null}
                </div>

                {effectiveRequiresTitle ? (
                  <div className="olevel-subq-card">
                    <label
                      htmlFor="olevel-precis-title"
                      className="olevel-box-label"
                    >
                      Required FBISE / BISE Précis Title (3–8 Word Noun Phrase)
                    </label>
                    <input
                      id="olevel-precis-title"
                      type="text"
                      className="olevel-sim-input"
                      placeholder="e.g., Attention Fragmentation and Deep Reading"
                      value={precisTitle}
                      onChange={(e) => setPrecisTitle(e.target.value)}
                    />
                    {livePrecisTitleCheck ? (
                      <div
                        className={
                          livePrecisTitleCheck.valid
                            ? 'olevel-policy-chip'
                            : 'olevel-finding-card'
                        }
                      >
                        {livePrecisTitleCheck.feedback}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className="olevel-subq-card">
                  <div className="olevel-guided-path-row">
                    <label
                      htmlFor="olevel-summary-editor"
                      className="olevel-box-label"
                    >
                      Continuous Own-Words Prose Editor
                    </label>
                    <span
                      className={`olevel-word-gauge mono${
                        liveSummarySplit &&
                        liveSummarySplit.wordsOverCeiling > 0
                          ? ' is-over-limit'
                          : ''
                      }`}
                    >
                      {liveSummarySplit?.totalWordCount ?? 0} /{' '}
                      {effectiveSummaryCeiling} max words
                    </span>
                  </div>

                  {liveHandwritingBudget ? (
                    <div className="olevel-handwriting-strip">
                      <div className="olevel-handwriting-strip-row">
                        <span
                          className={`olevel-handwriting-badge mono${
                            liveHandwritingBudget.isOverLineBudget
                              ? ' is-over'
                              : ''
                          }`}
                        >
                          {liveHandwritingBudget.summaryBadgeLabel}
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          aria-expanded={calibratorOpen}
                          onClick={() => setCalibratorOpen((prev) => !prev)}
                        >
                          <span>
                            {calibratorOpen
                              ? 'Hide Calibrator'
                              : 'Calibrate My Handwriting'}
                          </span>
                        </button>
                      </div>

                      {calibratorOpen ? (
                        <div className="olevel-handwriting-calibrator-pop">
                          <div className="olevel-handwriting-calibrator-grid">
                            <div className="olevel-sim-field">
                              <label htmlFor="p1-three-line-sample">
                                Words across 3 handwritten lines (15–45)
                              </label>
                              <div className="olevel-handwriting-inline-row">
                                <input
                                  id="p1-three-line-sample"
                                  type="number"
                                  min={15}
                                  max={45}
                                  className="olevel-sim-input mono"
                                  value={threeLineSampleInput}
                                  onChange={(e) =>
                                    setThreeLineSampleInput(e.target.value)
                                  }
                                />
                                <button
                                  type="button"
                                  className="btn btn-outline-teal btn-sm"
                                  onClick={() => {
                                    const sampleNum = Number.parseFloat(
                                      threeLineSampleInput
                                    );
                                    const calibrated = saveWordsPerLine(
                                      computeWordsPerLineFromThreeLineSample(
                                        sampleNum
                                      )
                                    );
                                    setWordsPerLine(calibrated);
                                    setThreeLineSampleInput(
                                      String(Math.round(calibrated * 3))
                                    );
                                    showToast(
                                      `Handwriting density calibrated to ${calibrated} words/line.`,
                                      'success'
                                    );
                                  }}
                                >
                                  <span>Apply Sample</span>
                                </button>
                              </div>
                            </div>

                            <div className="olevel-sim-field">
                              <label htmlFor="p1-wpl-slider">
                                Words per A4 line ({wordsPerLine} w/line)
                              </label>
                              <input
                                id="p1-wpl-slider"
                                type="range"
                                min={6}
                                max={14}
                                step={0.5}
                                value={wordsPerLine}
                                onChange={(e) => {
                                  const nextWpl = saveWordsPerLine(
                                    Number.parseFloat(e.target.value)
                                  );
                                  setWordsPerLine(nextWpl);
                                  setThreeLineSampleInput(
                                    String(Math.round(nextWpl * 3))
                                  );
                                }}
                              />
                            </div>
                          </div>
                          <p className="olevel-handwriting-tip">
                            {liveHandwritingBudget.examTipLabel}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <textarea
                    id="olevel-summary-editor"
                    className="olevel-script-textarea"
                    placeholder={`Draft ONE cohesive own-words paragraph inside ${Math.min(sumSpec.recommendedMinWords, effectiveSummaryCeiling - 15)}–${effectiveSummaryCeiling} words (no bullets, no anecdotes, no opinions)...`}
                    value={summaryText}
                    onChange={(e) => setSummaryText(e.target.value)}
                  />

                  {/* Live Examiner Cutoff Line Visualizer */}
                  {liveSummarySplit && liveSummarySplit.totalWordCount > 0 ? (
                    <div
                      className={`olevel-cutoff-preview-box${
                        liveSummarySplit.wordsOverCeiling > 0
                          ? ' is-overflow'
                          : ''
                      }`}
                    >
                      <div className="olevel-guided-path-row">
                        <span className="olevel-box-label">
                          Live {effectiveSummaryCeiling}-Word Examiner Cutoff
                          Visualizer
                        </span>
                        <span className="mono" style={{ fontSize: '12px', fontWeight: 800 }}>
                          {liveSummarySplit.wordsOverCeiling > 0
                            ? `EXCEEDED BY +${liveSummarySplit.wordsOverCeiling}w (STRUCK OUT BY EXAMINER)`
                            : `${effectiveSummaryCeiling - liveSummarySplit.totalWordCount}w buffer remaining`}
                        </span>
                      </div>
                      <p className="olevel-cutoff-prose">
                        <span className="olevel-cutoff-scored">
                          {liveSummarySplit.scoredSegmentText}
                        </span>
                        {liveSummarySplit.wordsOverCeiling > 0 ? (
                          <>
                            <span className="olevel-cutoff-divider mono">
                              {' '}
                              | {effectiveSummaryCeiling}w CUTOFF LINE |{' '}
                            </span>
                            <span className="olevel-cutoff-struck">
                              {liveSummarySplit.cutoffOverflowText}
                            </span>
                          </>
                        ) : null}
                      </p>
                    </div>
                  ) : null}

                  {liveSummaryBullets ? (
                    <div className="olevel-finding-card">
                      <strong>Bullet Format Detected:</strong> Rewrite numbered
                      or bulleted points into one continuous connected
                      paragraph.
                    </div>
                  ) : null}

                  {liveSummaryLifts.length > 0 ? (
                    <div className="olevel-finding-card">
                      <strong>Own-Words Paraphrase Warning:</strong> Paraphrase
                      copied passage wording (“{liveSummaryLifts[0]}”) into
                      fresh compressed syntax.
                    </div>
                  ) : null}
                </div>

                {/* Post-Grade 10-Point Content Checklist */}
                {activeEvaluation?.summaryBreakdown ? (
                  <div className="olevel-stimulus-card">
                    <div className="olevel-guided-path-row">
                      <span className="olevel-box-label">
                        10-Point Content Checklist &amp; Concision Split
                      </span>
                      <span className="olevel-policy-chip is-gold mono">
                        R5 {activeEvaluation.summaryBreakdown.readingContentMarks}/
                        {activeEvaluation.summaryBreakdown.maxReadingMarks} + W2–W3{' '}
                        {activeEvaluation.summaryBreakdown.writingConcisionMarks}/
                        {activeEvaluation.summaryBreakdown.maxWritingMarks} ={' '}
                        {activeEvaluation.summaryBreakdown.totalMarks}/
                        {activeEvaluation.summaryBreakdown.maxTotalMarks}
                      </span>
                    </div>
                    <div className="olevel-checklist-stack">
                      {activeEvaluation.summaryBreakdown.pointBreakdown.map((pt) => (
                        <div
                          key={pt.id}
                          className={`olevel-checklist-row${
                            pt.status === 'captured_before_cutoff'
                              ? ' is-captured'
                              : pt.status === 'lost_after_cutoff'
                                ? ' is-lost'
                                : ''
                          }`}
                        >
                          <span>
                            {pt.status === 'captured_before_cutoff' ? (
                              <CheckCircle2 size={14} aria-hidden="true" />
                            ) : pt.status === 'lost_after_cutoff' ? (
                              <XCircle size={14} aria-hidden="true" />
                            ) : (
                              '○'
                            )}{' '}
                            <span className="mono">[¶{pt.paragraphNumber}]</span>{' '}
                            {pt.label}
                          </span>
                          <span className="mono">
                            {pt.status === 'captured_before_cutoff'
                              ? 'Credited'
                              : pt.status === 'lost_after_cutoff'
                                ? `0m · Past ${effectiveSummaryCeiling}w Cutoff`
                                : 'Missed'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {showModels && canRevealModel ? (
                  <div className="olevel-shift-box">
                    <span className="olevel-box-label">
                      A* Model Script (
                      {sumSpec.modelSummaryText.trim().split(/\s+/).length}{' '}
                      words)
                    </span>
                    {sumSpec.modelTitle ? (
                      <p
                        className="olevel-card-summary"
                        style={{ color: '#064E3B', fontWeight: 800 }}
                      >
                        Title: {sumSpec.modelTitle}
                      </p>
                    ) : null}
                    <p
                      className="olevel-card-summary"
                      style={{ color: '#064E3B' }}
                    >
                      {sumSpec.modelSummaryText}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Optional Whisper Spoken Reasoning Rehearsal */}
            <div className="olevel-stimulus-card">
              <div className="olevel-guided-path-row">
                <span className="olevel-box-label">
                  Optional 30s Spoken Reasoning Rehearsal · Not tested on
                  written 1123 papers
                </span>
                <button
                  type="button"
                  className={`btn ${isRecording ? 'btn-danger' : 'btn-outline-teal'} btn-sm`}
                  disabled={isTranscribing}
                  onClick={handleToggleDefenseRecording}
                >
                  {isTranscribing ? (
                    <Loader2 size={14} aria-hidden="true" />
                  ) : isRecording ? (
                    <Square size={14} aria-hidden="true" />
                  ) : (
                    <Mic size={14} aria-hidden="true" />
                  )}
                  <span>
                    {isTranscribing
                      ? 'Transcribing...'
                      : isRecording
                        ? 'Stop Rehearsal'
                        : 'Record 30s Spoken Rehearsal'}
                  </span>
                </button>
              </div>
              <p className="olevel-card-summary">
                {spec.spokenDefenseQuestion}
              </p>
              {audioError ? (
                <div className="olevel-finding-card">
                  <AlertTriangle size={13} aria-hidden="true" /> {audioError}
                </div>
              ) : null}
              <input
                type="text"
                aria-label="Optional spoken defense note"
                className="olevel-sim-input"
                placeholder="Optional spoken reasoning transcript (or Quiet-Lab typed note)..."
                value={spokenDefenseDraft}
                onChange={(e) => setSpokenDefenseDraft(e.target.value)}
              />
              {activeSpokenFeedback?.evaluated ? (
                <div
                  className={`olevel-spoken-rehearsal-feedback is-${activeSpokenFeedback.reasoningStrength}`}
                  role="status"
                >
                  <div className="olevel-spoken-rehearsal-head">
                    <span className="olevel-spoken-rehearsal-badge">
                      {activeSpokenFeedback.reasoningStrength === 'strong'
                        ? 'Strong Spoken Reasoning'
                        : activeSpokenFeedback.reasoningStrength ===
                            'developing'
                          ? 'Developing Spoken Reasoning'
                          : 'Add Causal Reasoning'}
                    </span>
                    <span className="olevel-policy-chip mono">
                      {activeSpokenFeedback.wordCount}w ·{' '}
                      {activeSpokenFeedback.matchedAnchors.length} anchors
                    </span>
                  </div>
                  <p className="olevel-spoken-rehearsal-note">
                    {activeSpokenFeedback.coachingNote}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Post-Grade Findings & Verdict Banner */}
            {activeEvaluation ? (
              <div
                className={`olevel-verdict-banner${activeEvaluation.passed ? '' : ' is-gap'}`}
                role="status"
              >
                <div className="olevel-verdict-head">
                  <span>
                    Paper 1 Grade: {activeEvaluation.marksAwarded}/
                    {activeEvaluation.maxMarks} ({activeEvaluation.overallPct}% ·{' '}
                    {activeEvaluation.estimatedGradeLabel})
                  </span>
                  <span>
                    {activeEvaluation.passed
                      ? 'Stage 4 Mastery Passed ✓'
                      : 'Aim for >= 75% & zero critical blockers'}
                  </span>
                </div>
                {activeEvaluation.examinerCoachingNote ? (
                  <div className="olevel-examiner-coaching-box">
                    <span className="olevel-box-label">
                      Senior Examiner Coaching Note
                    </span>
                    <p className="olevel-examiner-coaching-note">
                      {activeEvaluation.examinerCoachingNote}
                    </p>
                  </div>
                ) : null}
                {activeEvaluation.findings.length > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      marginTop: '4px',
                    }}
                  >
                    {activeEvaluation.findings.map((finding, idx) => (
                      <div
                        key={`${finding.genomeId}-${idx}`}
                        className={`olevel-finding-card${finding.severity === 'medium' ? ' is-medium' : ''}`}
                      >
                        <strong>
                          [{finding.genomeId}] {finding.label}:
                        </strong>{' '}
                        {finding.detail}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Primary Action Footer */}
            <div className="olevel-card-footer">
              <button
                type="button"
                className="btn btn-primary"
                disabled={isSubmitting || !canSubmit}
                onClick={handleSubmit}
              >
                <span>
                  {isSubmitting
                    ? 'Grading Paper 1 Script...'
                    : spec.mode === 'comprehension_and_attitude'
                      ? 'Grade Paper 1 Answers'
                      : spec.mode === 'writers_effects_zoom'
                        ? 'Grade Q2 Writer’s Effects Zoom'
                        : 'Grade Summary / Précis Cutoff'}
                </span>
              </button>

              {stageCompleted || activeEvaluation?.passed ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onProceedToStage5}
                >
                  <span>Proceed to Stage 5: 90s Recall →</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
