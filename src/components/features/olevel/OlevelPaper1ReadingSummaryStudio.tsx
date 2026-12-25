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
  OlevelPaper1EvaluationResult,
  OlevelPaper1StudioSpec,
  OlevelPaper1SubmissionPayload,
} from '@/types/olevel';

type LayoutFocusMode = 'split' | 'passage' | 'workbench';

interface OlevelPaper1ReadingSummaryStudioProps {
  spec: OlevelPaper1StudioSpec;
  isSubmitting: boolean;
  evaluation: OlevelPaper1EvaluationResult | null;
  stageCompleted: boolean;
  onSubmitPaper1: (payload: OlevelPaper1SubmissionPayload) => void;
  onProceedToStage5: () => void;
}

export function OlevelPaper1ReadingSummaryStudio({
  spec,
  isSubmitting,
  evaluation,
  stageCompleted,
  onSubmitPaper1,
  onProceedToStage5,
}: OlevelPaper1ReadingSummaryStudioProps) {
  const { showToast } = useToast();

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
  const [subAnswers, setSubAnswers] = useState<Record<string, string>>({});

  // Mode B state: Writer's Effects quote chips + overview + 3-step zoom
  const [selectedQuoteIds, setSelectedQuoteIds] = useState<string[]>([]);
  const [overviewText, setOverviewText] = useState('');
  const [zoomAnalysisText, setZoomAnalysisText] = useState('');

  // Mode C state: Continuous Summary / FBISE 1/3 Précis
  const [precisTitle, setPrecisTitle] = useState('');
  const [summaryText, setSummaryText] = useState('');

  // Optional Whisper Spoken Defense (30s Examiner Viva / Quiet-Lab note)
  const [spokenDefenseDraft, setSpokenDefenseDraft] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const recorderRef = useRef<AudioRecorderController | null>(null);

  useEffect(() => {
    const unsubOut = subscribeLabSignOut(() => {
      recorderRef.current?.cancel();
      setIsRecording(false);
      stopSpeechPlayback();
    });
    return () => {
      unsubOut();
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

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

  // Mode C live 150w / 95w cutoff visualizer & linters
  const sumSpec = spec.summaryPrecisSpec;
  const liveSummarySplit = useMemo(() => {
    if (spec.mode !== 'summary_and_precis_compression' || !sumSpec) return null;
    return splitTextAtWordCeiling(summaryText, sumSpec.hardWordCeiling);
  }, [spec.mode, sumSpec, summaryText]);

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
      !sumSpec?.requiresPrecisTitle ||
      !precisTitle.trim()
    ) {
      return null;
    }
    return validatePrecisTitle(precisTitle);
  }, [spec.mode, sumSpec, precisTitle]);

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

  function handleSubmit() {
    if (spec.mode === 'comprehension_and_attitude') {
      onSubmitPaper1({
        mode: 'comprehension_and_attitude',
        subAnswers,
        spokenDefenseText: spokenDefenseDraft.trim() || undefined,
      });
      return;
    }
    if (spec.mode === 'writers_effects_zoom') {
      onSubmitPaper1({
        mode: 'writers_effects_zoom',
        selectedQuoteIds,
        overviewText,
        zoomAnalysisText,
        spokenDefenseText: spokenDefenseDraft.trim() || undefined,
      });
      return;
    }
    onSubmitPaper1({
      mode: 'summary_and_precis_compression',
      precisTitle: precisTitle.trim() || undefined,
      summaryText,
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
      return (
        selectedQuoteIds.length >= 1 && zoomAnalysisText.trim().length >= 30
      );
    }
    return summaryText.trim().length >= 30;
  }, [spec.mode, subAnswers, selectedQuoteIds, zoomAnalysisText, summaryText]);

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

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowModels((prev) => !prev)}
          >
            {showModels ? (
              <EyeOff size={14} aria-hidden="true" />
            ) : (
              <Eye size={14} aria-hidden="true" />
            )}
            <span>
              {showModels ? 'Hide A* Model Script' : 'Inspect A* Model Script'}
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
                    <p className="olevel-passage-text">{para.text}</p>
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
                  const qRes = evaluation?.comprehensionBreakdown?.find(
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
                          <strong>[EG-OB-01] Own-Words Lock Warning:</strong>{' '}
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

                      {showModels ? (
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
             * MODE B: Q2 / Q2(d) WRITER'S EFFECTS 3-STEP CONNOTATION ZOOM
             * ============================================================= */}
            {spec.mode === 'writers_effects_zoom' && spec.writersEffectsSpec ? (
              <div className="olevel-paper1-mode-stack">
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
                        evaluation?.writersEffectsBreakdown && isSelected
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
                      <strong>
                        [EG-OB-06] Banned Principal-Examiner Cliché:
                      </strong>{' '}
                      Remove “{liveWritersCliches[0]}” and name the exact
                      emotional/sensory reader effect instead.
                    </div>
                  ) : null}

                  {liveOverQuotes.length > 0 ? (
                    <div className="olevel-finding-card">
                      <strong>[EG-OB-03] Over-Quoting (&gt;8 Words):</strong>{' '}
                      Trim long quotes down to 2–5 loaded words (“
                      {liveOverQuotes[0]}”).
                    </div>
                  ) : null}
                </div>

                {evaluation?.writersEffectsBreakdown ? (
                  <div className="olevel-stimulus-card">
                    <div className="olevel-guided-path-row">
                      <span className="olevel-box-label">
                        Q2 Examiner Rubric Breakdown
                      </span>
                      <span className="olevel-policy-chip is-gold mono">
                        {evaluation.writersEffectsBreakdown.marksAwarded} /{' '}
                        {evaluation.writersEffectsBreakdown.maxMarks} Marks
                      </span>
                    </div>
                    <div className="olevel-module-eyebrow">
                      <span
                        className={`olevel-policy-chip${evaluation.writersEffectsBreakdown.overviewCredited ? '' : ' is-alert'}`}
                      >
                        {evaluation.writersEffectsBreakdown.overviewCredited
                          ? '✓ Overview Credited'
                          : '✗ Strengthen Atmosphere Overview'}
                      </span>
                      <span
                        className={`olevel-policy-chip${evaluation.writersEffectsBreakdown.distractorSelectedQuotes.length === 0 ? '' : ' is-alert'}`}
                      >
                        High-Yield Quotes:{' '}
                        {
                          evaluation.writersEffectsBreakdown
                            .highYieldSelectedCount
                        }
                        /{spec.writersEffectsSpec.requiredQuoteCount}
                      </span>
                    </div>
                    <div className="olevel-checklist-stack">
                      {evaluation.writersEffectsBreakdown.quoteZoomBreakdown.map(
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

                {showModels ? (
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
              </div>
            ) : null}

            {/* ===============================================================
             * MODE C: Q3(a) <=150w CUTOFF SUMMARY & FBISE 1/3 PRÉCIS + TITLE
             * ============================================================= */}
            {spec.mode === 'summary_and_precis_compression' && sumSpec ? (
              <div className="olevel-paper1-mode-stack">
                <div className="olevel-shift-box">
                  <span className="olevel-box-label">
                    Exam Summary / Précis Task Instruction
                  </span>
                  <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                    {sumSpec.taskInstruction}
                  </p>
                </div>

                {sumSpec.requiresPrecisTitle ? (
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
                      {sumSpec.hardWordCeiling} max words
                    </span>
                  </div>

                  <textarea
                    id="olevel-summary-editor"
                    className="olevel-script-textarea"
                    placeholder={`Draft ONE cohesive own-words paragraph inside ${sumSpec.recommendedMinWords}–${sumSpec.hardWordCeiling} words (no bullets, no anecdotes, no opinions)...`}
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
                          Live {sumSpec.hardWordCeiling}-Word Examiner Cutoff
                          Visualizer
                        </span>
                        <span className="mono" style={{ fontSize: '12px', fontWeight: 800 }}>
                          {liveSummarySplit.wordsOverCeiling > 0
                            ? `EXCEEDED BY +${liveSummarySplit.wordsOverCeiling}w (STRUCK OUT BY EXAMINER)`
                            : `${sumSpec.hardWordCeiling - liveSummarySplit.totalWordCount}w buffer remaining`}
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
                              | {sumSpec.hardWordCeiling}w CUTOFF LINE |{' '}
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
                      <strong>[EG-OB-02] Bullet Format Detected:</strong>{' '}
                      Rewrite numbered or bulleted points into one continuous
                      connected paragraph.
                    </div>
                  ) : null}

                  {liveSummaryLifts.length > 0 ? (
                    <div className="olevel-finding-card">
                      <strong>[EG-OB-01] Verbatim Lift Warning:</strong>{' '}
                      Paraphrase copied passage wording (“{liveSummaryLifts[0]}
                      ”) into fresh compressed syntax.
                    </div>
                  ) : null}
                </div>

                {/* Post-Grade 10-Point Content Checklist */}
                {evaluation?.summaryBreakdown ? (
                  <div className="olevel-stimulus-card">
                    <div className="olevel-guided-path-row">
                      <span className="olevel-box-label">
                        10-Point Content Checklist &amp; Concision Split
                      </span>
                      <span className="olevel-policy-chip is-gold mono">
                        R5 {evaluation.summaryBreakdown.readingContentMarks}/
                        {evaluation.summaryBreakdown.maxReadingMarks} + W2–W3{' '}
                        {evaluation.summaryBreakdown.writingConcisionMarks}/
                        {evaluation.summaryBreakdown.maxWritingMarks} ={' '}
                        {evaluation.summaryBreakdown.totalMarks}/
                        {evaluation.summaryBreakdown.maxTotalMarks}
                      </span>
                    </div>
                    <div className="olevel-checklist-stack">
                      {evaluation.summaryBreakdown.pointBreakdown.map((pt) => (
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
                                ? `0m · Past ${sumSpec.hardWordCeiling}w Cutoff`
                                : 'Missed'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {showModels ? (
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

            {/* Optional Whisper Spoken Defense / 30s Examiner Viva */}
            <div className="olevel-stimulus-card">
              <div className="olevel-guided-path-row">
                <span className="olevel-box-label">
                  Optional 30s Examiner Viva (Spoken Defense / Quiet-Lab Note)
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
                        ? 'Stop Viva'
                        : 'Record 30s Examiner Viva'}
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
                placeholder="Optional spoken viva transcript (or Quiet-Lab typed note)..."
                value={spokenDefenseDraft}
                onChange={(e) => setSpokenDefenseDraft(e.target.value)}
              />
            </div>

            {/* Post-Grade Findings & Verdict Banner */}
            {evaluation ? (
              <div
                className={`olevel-verdict-banner${evaluation.passed ? '' : ' is-gap'}`}
                role="status"
              >
                <div className="olevel-verdict-head">
                  <span>
                    Paper 1 Grade: {evaluation.marksAwarded}/
                    {evaluation.maxMarks} ({evaluation.overallPct}% ·{' '}
                    {evaluation.estimatedGradeLabel})
                  </span>
                  <span>
                    {evaluation.passed
                      ? 'Stage 4 Mastery Passed ✓'
                      : 'Aim for >= 75% & zero critical blockers'}
                  </span>
                </div>
                {evaluation.findings.length > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      marginTop: '4px',
                    }}
                  >
                    {evaluation.findings.map((finding, idx) => (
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

              {stageCompleted || evaluation?.passed ? (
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
