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
  RotateCcw,
  Scale,
  Scissors,
  Square,
  Volume2,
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
import { detectConsecutiveContentWordLifts } from '@/lib/olevel/paper1-reading-evaluator';
import {
  detectColonialCalques,
  detectDescriptivePlotDrift,
  detectMelodramaCliches,
  OLEVEL_PAPER2_CALIBRATION_SCRIPTS,
} from '@/lib/olevel/paper2-writing-evaluator';
import { permuteOlevelMcqOptions } from '@/lib/olevel/recall-scheduler';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  OlevelExamTrackId,
  OlevelLessonMasteryPayload,
  OlevelPaper2EvaluationResult,
  OlevelPaper2StudioSpec,
  OlevelPaper2SubmissionPayload,
  OlevelPaper2TabKey,
  OlevelSpokenRehearsalFeedback,
} from '@/types/olevel';

type LayoutFocusMode = 'split' | 'stimulus' | 'editor';

interface OlevelPaper2DraftSnapshot {
  directedFormatVariant?: 'primary' | 'alternate_email_1123';
  selectedTitleId?: string;
  plannerNotes?: Record<string, string>;
  draftText?: string;
  redlineDraftText?: string;
  spokenPitchDraft?: string;
}

interface OlevelPaper2WritingCompositionStudioProps {
  lessonId?: string;
  activeTrack?: OlevelExamTrackId;
  spec: OlevelPaper2StudioSpec;
  isSubmitting: boolean;
  evaluation: OlevelPaper2EvaluationResult | null;
  initialMasteryPayload?: OlevelLessonMasteryPayload | null;
  spokenRehearsalFeedback?: OlevelSpokenRehearsalFeedback | null;
  stageCompleted: boolean;
  onSubmitPaper2: (payload: OlevelPaper2SubmissionPayload) => void;
  onProceedToStage5: () => void;
}

export function OlevelPaper2WritingCompositionStudio({
  lessonId,
  activeTrack,
  spec,
  isSubmitting,
  evaluation,
  initialMasteryPayload = null,
  spokenRehearsalFeedback = null,
  stageCompleted,
  onSubmitPaper2,
  onProceedToStage5,
}: OlevelPaper2WritingCompositionStudioProps) {
  const { showToast } = useToast();

  const savedSubmission =
    (initialMasteryPayload?.paper2Submission as
      | Partial<OlevelPaper2SubmissionPayload>
      | undefined) ?? null;
  const activeEvaluation =
    evaluation ?? initialMasteryPayload?.paper2Evaluation ?? null;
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

  // 3-Tab Paper 2 Studio state
  const [activeTab, setActiveTab] = useState<OlevelPaper2TabKey>(
    () => savedSubmission?.activeTab ?? spec.defaultTab
  );
  const [layoutMode, setLayoutMode] = useState<LayoutFocusMode>('split');
  const [activeStimulusIdx, setActiveStimulusIdx] = useState<0 | 1>(0);
  const [showModelScript, setShowModelScript] = useState(false);
  const [hasSubmittedTimedDraft, setHasSubmittedTimedDraft] = useState<boolean>(
    () =>
      Boolean(
        savedSubmission?.activeTab === 'timed_studio' ||
          initialMasteryPayload?.paper2Evaluation?.activeTab === 'timed_studio'
      )
  );

  // Tab 1: Timed Directed / Composition Drafting state
  const hasAlternateEmail = Boolean(spec.alternateDirectedSpec);
  const [directedFormatVariant, setDirectedFormatVariant] = useState<
    'primary' | 'alternate_email_1123'
  >(() => {
    if (savedSubmission?.directedFormatVariant) {
      return savedSubmission.directedFormatVariant;
    }
    if (hasAlternateEmail && activeTrack === 'cambridge_1123') {
      return 'alternate_email_1123';
    }
    return 'primary';
  });
  const [selectedTitleId, setSelectedTitleId] = useState<string>(
    () =>
      savedSubmission?.selectedTitleId ??
      spec.compositionSpec?.titleOptions[0]?.id ??
      ''
  );
  const [plannerNotes, setPlannerNotes] = useState<Record<string, string>>(
    () => savedSubmission?.plannerNotes ?? {}
  );
  const [draftText, setDraftText] = useState(
    () => savedSubmission?.draftText ?? ''
  );

  // Tab 2: Band 3 -> Band 5 Redline Surgery state
  const [redlineDraftText, setRedlineDraftText] = useState(
    () =>
      savedSubmission?.redlineDraftText ??
      spec.redlineChallenge.flawedBand3Script
  );
  const [showRedlineModel, setShowRedlineModel] = useState(false);

  // Tab 3: Blind Examiner Calibration state
  const [calibrationScriptId, setCalibrationScriptId] = useState<string>(
    spec.recommendedCalibrationIds[0] ??
      OLEVEL_PAPER2_CALIBRATION_SCRIPTS[0]!.id
  );
  const [guessedReadingMarks, setGuessedReadingMarks] = useState<number>(6);
  const [guessedWritingMarks, setGuessedWritingMarks] = useState<number>(10);
  const [selectedRationale, setSelectedRationale] = useState<string>('');

  // Optional 30s Whisper Spoken Argument Rehearsal
  const [spokenPitchDraft, setSpokenPitchDraft] = useState(
    () =>
      savedSubmission?.spokenPitchText ??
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
    });
    return () => {
      unsubOut();
      recorderRef.current?.cancel();
      stopSpeechPlayback();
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
      const snap = loadOlevelDraftSnapshot<OlevelPaper2DraftSnapshot>(draftKey);
      if (snap?.payload) {
        const p = snap.payload;
        if (
          p.directedFormatVariant === 'primary' ||
          p.directedFormatVariant === 'alternate_email_1123'
        ) {
          setDirectedFormatVariant(p.directedFormatVariant);
        }
        if (typeof p.selectedTitleId === 'string' && p.selectedTitleId.length > 0) {
          setSelectedTitleId(p.selectedTitleId);
        }
        if (p.plannerNotes && Object.keys(p.plannerNotes).length > 0) {
          setPlannerNotes(p.plannerNotes);
        }
        if (typeof p.draftText === 'string' && p.draftText.length > 0) {
          setDraftText(p.draftText);
        }
        if (
          typeof p.redlineDraftText === 'string' &&
          p.redlineDraftText.length > 0
        ) {
          setRedlineDraftText(p.redlineDraftText);
        }
        if (
          typeof p.spokenPitchDraft === 'string' &&
          p.spokenPitchDraft.length > 0
        ) {
          setSpokenPitchDraft(p.spokenPitchDraft);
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
    const redlineEdited =
      redlineDraftText !== spec.redlineChallenge.flawedBand3Script;
    const hasContent =
      draftText.trim().length > 0 ||
      spokenPitchDraft.trim().length > 0 ||
      Object.values(plannerNotes).some((v) => v.trim().length > 0) ||
      redlineEdited;
    if (!hasContent) return;
    const timer = window.setTimeout(() => {
      const ok = saveOlevelDraftSnapshot<OlevelPaper2DraftSnapshot>(draftKey, {
        directedFormatVariant,
        selectedTitleId,
        plannerNotes,
        draftText,
        redlineDraftText,
        spokenPitchDraft,
      });
      if (ok) setDraftStatusLabel('Auto-saved locally');
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    draftKey,
    directedFormatVariant,
    selectedTitleId,
    plannerNotes,
    draftText,
    redlineDraftText,
    spokenPitchDraft,
    spec.redlineChallenge.flawedBand3Script,
  ]);

  const dirSpec =
    directedFormatVariant === 'alternate_email_1123' &&
    spec.alternateDirectedSpec
      ? spec.alternateDirectedSpec
      : spec.directedSpec;
  const compSpec = spec.compositionSpec;
  const redline = spec.redlineChallenge;

  const activeCalibrationScript = useMemo(
    () =>
      OLEVEL_PAPER2_CALIBRATION_SCRIPTS.find(
        (s) => s.id === calibrationScriptId
      ) ?? OLEVEL_PAPER2_CALIBRATION_SCRIPTS[0]!,
    [calibrationScriptId]
  );

  const permutedCalibrationRationales = useMemo(
    () =>
      permuteOlevelMcqOptions(
        activeCalibrationScript.rationaleOptions,
        `${lessonId ?? 'paper2'}:cal:${activeCalibrationScript.id}`
      ),
    [activeCalibrationScript, lessonId]
  );

  const canRevealTimedModel = Boolean(
    stageCompleted ||
      hasSubmittedTimedDraft ||
      (activeEvaluation !== null &&
        activeEvaluation.activeTab === 'timed_studio')
  );

  const combinedStimulusText = useMemo(
    () =>
      dirSpec ? dirSpec.stimulusTexts.map((s) => s.text).join(' ') : '',
    [dirSpec]
  );

  const draftWordCount = useMemo(
    () => draftText.trim().split(/\s+/).filter(Boolean).length,
    [draftText]
  );

  const redlineWordCount = useMemo(
    () => redlineDraftText.trim().split(/\s+/).filter(Boolean).length,
    [redlineDraftText]
  );

  const activeCompGenre = useMemo(() => {
    const picked = compSpec?.titleOptions.find((t) => t.id === selectedTitleId);
    return picked?.genre ?? compSpec?.primaryGenre ?? 'descriptive';
  }, [compSpec, selectedTitleId]);

  // Live Error-Genome radar for Tab 1 drafting
  const liveLifts = useMemo(() => {
    if (!dirSpec || draftText.trim().length < 24) return [];
    return detectConsecutiveContentWordLifts(draftText, combinedStimulusText, 5);
  }, [dirSpec, draftText, combinedStimulusText]);

  const liveCalques = useMemo(
    () => (draftText.trim().length >= 12 ? detectColonialCalques(draftText) : []),
    [draftText]
  );

  const liveCliches = useMemo(
    () => (draftText.trim().length >= 12 ? detectMelodramaCliches(draftText) : []),
    [draftText]
  );

  const livePlotDrift = useMemo(
    () =>
      Boolean(compSpec) &&
      activeCompGenre === 'descriptive' &&
      draftText.trim().length >= 24 &&
      detectDescriptivePlotDrift(draftText),
    [compSpec, activeCompGenre, draftText]
  );

  // Live Redline defect radar (Tab 2)
  const liveRedlineStatus = useMemo(
    () =>
      redline.defects.map((defect) => {
        const re = new RegExp(defect.flawedSnippetPattern, 'i');
        return {
          ...defect,
          stillPresent: re.test(redlineDraftText),
        };
      }),
    [redline.defects, redlineDraftText]
  );

  const minTargetWords = dirSpec?.minWords ?? compSpec?.minWords ?? 250;
  const maxTargetWords = dirSpec?.maxWords ?? compSpec?.maxWords ?? 350;

  function handleTabSwitch(nextTab: OlevelPaper2TabKey) {
    stopSpeechPlayback();
    setActiveTab(nextTab);
  }

  function handleSelectCalibrationScript(scriptId: string) {
    setCalibrationScriptId(scriptId);
    setSelectedRationale('');
    setGuessedReadingMarks(6);
    setGuessedWritingMarks(10);
  }

  function handleSubmitActiveTab() {
    if (activeTab === 'timed_studio') {
      setHasSubmittedTimedDraft(true);
      onSubmitPaper2({
        activeTab: 'timed_studio',
        directedFormatVariant: hasAlternateEmail
          ? directedFormatVariant
          : undefined,
        selectedTitleId: selectedTitleId || undefined,
        plannerNotes,
        draftText,
        spokenPitchText: spokenPitchDraft.trim() || undefined,
      });
      return;
    }
    if (activeTab === 'redline_surgery') {
      onSubmitPaper2({
        activeTab: 'redline_surgery',
        redlineDraftText,
        spokenPitchText: spokenPitchDraft.trim() || undefined,
      });
      return;
    }
    onSubmitPaper2({
      activeTab: 'blind_calibration',
      calibrationScriptId: activeCalibrationScript.id,
      guessedReadingOrContentMarks: guessedReadingMarks,
      guessedWritingOrStyleMarks: guessedWritingMarks,
      selectedRationale,
    });
  }

  const canSubmit = useMemo(() => {
    if (activeTab === 'timed_studio') return draftWordCount >= 25;
    if (activeTab === 'redline_surgery') return redlineWordCount >= 35;
    return selectedRationale.trim().length > 0;
  }, [activeTab, draftWordCount, redlineWordCount, selectedRationale]);

  async function handleTogglePitchRecording() {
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
          const file = new File([recorded.blob], `olevel-p2-pitch.${ext}`, {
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
                'Transcription unavailable — type your 30s stance/plan pitch below.',
            });
            setAudioError(resolved.message);
            return;
          }
          const data = (await res.json()) as { transcript?: string };
          const text = (data.transcript ?? '').trim();
          if (text) {
            setSpokenPitchDraft((prev) =>
              prev.trim() ? `${prev.trim()} ${text}` : text
            );
            showToast('Spoken stance/scene pitch transcribed cleanly.', 'success');
          }
        } catch (err) {
          setAudioError(
            resolveNetworkCatchError(
              err,
              'Audio upload interrupted — you can type your oral plan below.'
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
      className="olevel-stage-panel olevel-paper2-studio"
      data-paper2-mode={spec.mode}
    >
      {/* Top Studio Header + 3-Tab WAI-ARIA Switcher */}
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
            Stage 4 · Paper 2 Productive Writing, Redline Surgery &amp; Examiner
            Lab
          </h2>
        </div>

        <div
          className="olevel-paper2-tablist"
          role="tablist"
          aria-label="Paper 2 writing studio modes"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'timed_studio'}
            className={`olevel-paper2-tab-btn${activeTab === 'timed_studio' ? ' is-active' : ''}`}
            onClick={() => handleTabSwitch('timed_studio')}
          >
            <FileText size={14} aria-hidden="true" />
            <span>1. Timed Paper 2 Studio</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'redline_surgery'}
            className={`olevel-paper2-tab-btn${activeTab === 'redline_surgery' ? ' is-active' : ''}`}
            onClick={() => handleTabSwitch('redline_surgery')}
          >
            <Scissors size={14} aria-hidden="true" />
            <span>2. Band 3 → 5 Redline Surgery</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'blind_calibration'}
            className={`olevel-paper2-tab-btn${activeTab === 'blind_calibration' ? ' is-active' : ''}`}
            onClick={() => handleTabSwitch('blind_calibration')}
          >
            <Scale size={14} aria-hidden="true" />
            <span>3. Blind Examiner Lab</span>
          </button>
        </div>
      </div>

      {/* ===================================================================
       * TAB 1: TIMED DIRECTED WRITING / COMPOSITION STUDIO
       * ================================================================= */}
      {activeTab === 'timed_studio' ? (
        <div className="olevel-paper1-mode-stack">
          <div className="olevel-guided-path-row">
            <div
              className="olevel-layout-switcher"
              role="group"
              aria-label="Paper 2 layout focus"
            >
              <button
                type="button"
                className={`olevel-layout-pill${layoutMode === 'stimulus' ? ' is-active' : ''}`}
                onClick={() => setLayoutMode('stimulus')}
              >
                <BookOpen size={13} aria-hidden="true" />
                <span>{dirSpec ? 'Stimulus' : 'Planner'}</span>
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
                className={`olevel-layout-pill${layoutMode === 'editor' ? ' is-active' : ''}`}
                onClick={() => setLayoutMode('editor')}
              >
                <FileText size={13} aria-hidden="true" />
                <span>Editor</span>
              </button>
            </div>

            <div className="olevel-module-eyebrow">
              {draftStatusLabel ? (
                <span className="olevel-autosave-pill" role="status">
                  {draftStatusLabel}
                </span>
              ) : null}
              {!canRevealTimedModel ? (
                <span className="olevel-model-lock-note">
                  Submit your first timed draft to unlock the Band 5 A* model
                </span>
              ) : null}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!canRevealTimedModel}
                onClick={() => setShowModelScript((prev) => !prev)}
              >
                {showModelScript && canRevealTimedModel ? (
                  <EyeOff size={14} aria-hidden="true" />
                ) : (
                  <Eye size={14} aria-hidden="true" />
                )}
                <span>
                  {showModelScript && canRevealTimedModel
                    ? 'Hide Band 5 A* Reference'
                    : 'Inspect Band 5 A* Reference'}
                </span>
              </button>
            </div>
          </div>

          <div className={`olevel-paper2-split is-layout-${layoutMode}`}>
            {/* LEFT PANE: DUAL STIMULUS (OB4) OR 4-ZONE PLANNER (OB5) */}
            {layoutMode !== 'editor' ? (
              <div className="olevel-paper2-left-pane">
                {dirSpec ? (
                  <>
                    {hasAlternateEmail ? (
                      <div
                        className="olevel-format-switcher"
                        role="group"
                        aria-label="Directed writing format"
                      >
                        <button
                          type="button"
                          className={`olevel-format-switcher-btn${
                            directedFormatVariant === 'primary'
                              ? ' is-active'
                              : ''
                          }`}
                          aria-pressed={directedFormatVariant === 'primary'}
                          onClick={() => {
                            setDirectedFormatVariant('primary');
                            setActiveStimulusIdx(0);
                          }}
                        >
                          Formal Letter · 25m
                        </button>
                        <button
                          type="button"
                          className={`olevel-format-switcher-btn${
                            directedFormatVariant === 'alternate_email_1123'
                              ? ' is-active'
                              : ''
                          }`}
                          aria-pressed={
                            directedFormatVariant === 'alternate_email_1123'
                          }
                          onClick={() => {
                            setDirectedFormatVariant('alternate_email_1123');
                            setActiveStimulusIdx(0);
                          }}
                        >
                          {spec.alternateDirectedLabel ??
                            '1123 Policy Email · 25m'}
                        </button>
                      </div>
                    ) : null}

                    <div className="olevel-shift-box">
                      <span className="olevel-box-label">
                        Directed Task · Audience: {dirSpec.audienceLabel}
                      </span>
                      <p
                        className="olevel-card-summary"
                        style={{ color: '#064E3B' }}
                      >
                        {dirSpec.taskInstruction}
                      </p>
                    </div>

                    {/* Dual Opposing Stimulus Switcher */}
                    <div className="olevel-stimulus-card">
                      <div className="olevel-guided-path-row">
                        <div className="olevel-paper2-stim-tabs" role="group">
                          {dirSpec.stimulusTexts.map((st, idx) => (
                            <button
                              key={st.id}
                              type="button"
                              className={`olevel-para-chip${activeStimulusIdx === idx ? ' is-active' : ''}`}
                              onClick={() =>
                                setActiveStimulusIdx(idx as 0 | 1)
                              }
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                        <div className="olevel-module-eyebrow">
                          <button
                            type="button"
                            className="btn btn-outline-teal btn-sm"
                            onClick={() =>
                              speakEnglishText(
                                dirSpec.stimulusTexts[activeStimulusIdx]!.text,
                                0.85
                              )
                            }
                          >
                            <Volume2 size={13} aria-hidden="true" />
                            <span>0.85x</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() =>
                              speakEnglishText(
                                dirSpec.stimulusTexts[activeStimulusIdx]!.text,
                                1.0
                              )
                            }
                          >
                            <span>1.0x</span>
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

                      <span className="olevel-box-label">
                        Voice:{' '}
                        {dirSpec.stimulusTexts[activeStimulusIdx]!.authorVoice}
                      </span>
                      <p className="olevel-passage-text">
                        {dirSpec.stimulusTexts[activeStimulusIdx]!.text}
                      </p>
                      <div className="olevel-prescribed-note">
                        <strong>R3 Hidden-Assumption Cue:</strong>{' '}
                        {
                          dirSpec.stimulusTexts[activeStimulusIdx]!
                            .hiddenFlawHint
                        }
                      </div>
                    </div>

                    {/* Genre Format & Register Checklist */}
                    <div className="olevel-stimulus-card">
                      <span className="olevel-box-label">
                        Genre Convention Checklist ({dirSpec.registerLabel})
                      </span>
                      <div className="olevel-format-badge-list">
                        {dirSpec.formatChecklist.map((item) => (
                          <div key={item} className="olevel-format-badge-item">
                            <CheckCircle2 size={13} aria-hidden="true" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {showModelScript && canRevealTimedModel ? (
                      <div className="olevel-shift-box">
                        <span className="olevel-box-label">
                          Band 5 A* Directed Writing Reference
                        </span>
                        <p
                          className="olevel-card-summary"
                          style={{ color: '#064E3B', whiteSpace: 'pre-line' }}
                        >
                          {dirSpec.modelBand5Script}
                        </p>
                      </div>
                    ) : null}
                  </>
                ) : compSpec ? (
                  <>
                    <div className="olevel-shift-box">
                      <span className="olevel-box-label">
                        Composition &amp; Essay Brief ({compSpec.minWords}–
                        {compSpec.maxWords} Words)
                      </span>
                      <p
                        className="olevel-card-summary"
                        style={{ color: '#064E3B' }}
                      >
                        {compSpec.taskInstruction}
                      </p>
                    </div>

                    {/* Exam Title Selector */}
                    <div className="olevel-stimulus-card">
                      <span className="olevel-box-label">
                        Select Exam Composition Title
                      </span>
                      <div className="olevel-checklist-stack">
                        {compSpec.titleOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`olevel-option-btn${selectedTitleId === opt.id ? ' is-selected' : ''}`}
                            onClick={() => setSelectedTitleId(opt.id)}
                          >
                            <span className="olevel-policy-chip is-gold">
                              {opt.label}
                            </span>{' '}
                            {opt.titleText}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 5-Minute 4-Zone Spatial / Narrative / Essay Planner */}
                    <div className="olevel-stimulus-card">
                      <span className="olevel-box-label">
                        5-Minute Pre-Writing 4-Box Architecture Planner
                      </span>
                      <div className="olevel-planner-grid">
                        {compSpec.plannerBoxes.map((box) => (
                          <div key={box.id} className="olevel-planner-card">
                            <label
                              htmlFor={`planner-${box.id}`}
                              className="olevel-box-label"
                            >
                              {box.zoneLabel}
                            </label>
                            <span className="olevel-card-summary">
                              {box.guidance}
                            </span>
                            <input
                              id={`planner-${box.id}`}
                              type="text"
                              className="olevel-sim-input"
                              placeholder={box.placeholder}
                              value={plannerNotes[box.id] ?? ''}
                              onChange={(e) =>
                                setPlannerNotes((prev) => ({
                                  ...prev,
                                  [box.id]: e.target.value,
                                }))
                              }
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Genre Format Checklist */}
                    <div className="olevel-stimulus-card">
                      <span className="olevel-box-label">
                        Band 5 Style &amp; Genre Guardrails
                      </span>
                      <div className="olevel-format-badge-list">
                        {compSpec.formatChecklist.map((item) => (
                          <div key={item} className="olevel-format-badge-item">
                            <CheckCircle2 size={13} aria-hidden="true" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {showModelScript && canRevealTimedModel ? (
                      <div className="olevel-shift-box">
                        <span className="olevel-box-label">
                          Band 5 A* Model · {compSpec.modelBand5Title}
                        </span>
                        <p
                          className="olevel-card-summary"
                          style={{ color: '#064E3B', whiteSpace: 'pre-line' }}
                        >
                          {compSpec.modelBand5Script}
                        </p>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            ) : null}

            {/* RIGHT PANE: BOUNDED STICKY PAPER 2 TIMED EDITOR */}
            {layoutMode !== 'stimulus' ? (
              <div className="olevel-paper2-editor-pane">
                <div className="olevel-guided-path-row">
                  <label
                    htmlFor="olevel-paper2-draft"
                    className="olevel-box-label"
                  >
                    Timed Paper 2 Script Editor
                  </label>
                  <span
                    className={`olevel-word-gauge mono${
                      draftWordCount > Math.round(maxTargetWords * 1.15)
                        ? ' is-over-limit'
                        : ''
                    }`}
                  >
                    {draftWordCount} words (target {minTargetWords}–
                    {maxTargetWords}w)
                  </span>
                </div>

                <textarea
                  id="olevel-paper2-draft"
                  className="olevel-script-textarea"
                  placeholder={
                    dirSpec
                      ? 'Draft your own-words Directed Writing response across 4 focused paragraphs. Live lift, calque, and genre checks run automatically...'
                      : 'Draft your 4-paragraph Band 5 composition here following your 4-Box Planner...'
                  }
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                />

                {/* Real-Time Examiner Habit Alerts */}
                {liveLifts.length > 0 ? (
                  <div className="olevel-finding-card">
                    <strong>Own-Words Paraphrase Alert:</strong> Rebuild copied
                    span (“{liveLifts[0]}”) in fresh own-words syntax.
                  </div>
                ) : null}

                {liveCalques.length > 0 ? (
                  <div className="olevel-finding-card">
                    <strong>Modern Formal Register Alert:</strong> Replace “
                    {liveCalques[0]}” with modern international English.
                  </div>
                ) : null}

                {liveCliches.length > 0 ? (
                  <div className="olevel-finding-card">
                    <strong>Memorized Cliché Alert:</strong> Cut “
                    {liveCliches[0]}” and replace with grounded concrete detail.
                  </div>
                ) : null}

                {livePlotDrift ? (
                  <div className="olevel-finding-card">
                    <strong>Descriptive Framing Alert:</strong> Hold your camera
                    on sensory atmosphere — remove sequential story actions!
                  </div>
                ) : null}

                {/* Optional 30s Whisper Spoken Argument Rehearsal */}
                <div className="olevel-stimulus-card">
                  <div className="olevel-guided-path-row">
                    <span className="olevel-box-label">
                      Optional 30s Spoken Argument Rehearsal · Not tested on
                      written 1123 papers
                    </span>
                    <button
                      type="button"
                      className={`btn ${isRecording ? 'btn-danger' : 'btn-outline-teal'} btn-sm`}
                      disabled={isTranscribing}
                      onClick={handleTogglePitchRecording}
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
                    {spec.spokenPitchQuestion}
                  </p>
                  {audioError ? (
                    <div className="olevel-finding-card">
                      <AlertTriangle size={13} aria-hidden="true" />{' '}
                      {audioError}
                    </div>
                  ) : null}
                  <input
                    type="text"
                    aria-label="Optional spoken pitch transcript or typed plan"
                    className="olevel-sim-input"
                    placeholder="Optional spoken argument rehearsal (or Quiet-Lab typed note)..."
                    value={spokenPitchDraft}
                    onChange={(e) => setSpokenPitchDraft(e.target.value)}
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

                {/* Tab 1 Post-Grade Breakdown */}
                {activeEvaluation && activeEvaluation.activeTab === 'timed_studio' ? (
                  <div
                    className={`olevel-verdict-banner${activeEvaluation.passed ? '' : ' is-gap'}`}
                    role="status"
                  >
                    <div className="olevel-verdict-head">
                      <span>
                        Paper 2 Grade: {activeEvaluation.marksAwarded}/
                        {activeEvaluation.maxMarks} ({activeEvaluation.overallPct}% ·{' '}
                        {activeEvaluation.estimatedGradeLabel})
                      </span>
                      <span>
                        {activeEvaluation.passed
                          ? 'Stage 4 Mastery Passed ✓'
                          : 'Repair flagged blockers for >= 75%'}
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

                    {activeEvaluation.directedBreakdown ? (
                      <div className="olevel-module-eyebrow">
                        <span className="olevel-policy-chip mono">
                          Reading &amp; Eval:{' '}
                          {activeEvaluation.directedBreakdown.readingEvaluationMarks}/
                          {activeEvaluation.directedBreakdown.maxReadingMarks}
                        </span>
                        <span className="olevel-policy-chip mono">
                          Writing &amp; Style:{' '}
                          {activeEvaluation.directedBreakdown.writingStyleMarks}/
                          {activeEvaluation.directedBreakdown.maxWritingMarks}
                        </span>
                        <span
                          className={`olevel-policy-chip${activeEvaluation.directedBreakdown.hasCounterEvaluation ? '' : ' is-alert'}`}
                        >
                          {activeEvaluation.directedBreakdown.hasCounterEvaluation
                            ? '✓ R3 Counter-Evaluation'
                            : '✗ Neutral Fence-Sitting'}
                        </span>
                        <span
                          className={`olevel-policy-chip${activeEvaluation.directedBreakdown.genreConventionPassed ? '' : ' is-alert'}`}
                        >
                          {activeEvaluation.directedBreakdown.genreConventionPassed
                            ? '✓ Genre Format Clean'
                            : '✗ Genre Breach'}
                        </span>
                      </div>
                    ) : null}

                    {activeEvaluation.compositionBreakdown ? (
                      <div className="olevel-module-eyebrow">
                        <span className="olevel-policy-chip mono">
                          Content &amp; Shape:{' '}
                          {
                            activeEvaluation.compositionBreakdown
                              .contentStructureMarks
                          }
                          /{activeEvaluation.compositionBreakdown.maxContentMarks}
                        </span>
                        <span className="olevel-policy-chip mono">
                          Style &amp; Accuracy:{' '}
                          {activeEvaluation.compositionBreakdown.styleAccuracyMarks}/
                          {activeEvaluation.compositionBreakdown.maxStyleMarks}
                        </span>
                        <span className="olevel-policy-chip mono">
                          Sensory Cues:{' '}
                          {activeEvaluation.compositionBreakdown.sensoryVerbCount} ·
                          StdDev:{' '}
                          {
                            activeEvaluation.compositionBreakdown
                              .sentenceLengthStdDev
                          }
                        </span>
                      </div>
                    ) : null}

                    {activeEvaluation.sentenceRedlines &&
                    activeEvaluation.sentenceRedlines.length > 0 ? (
                      <div className="olevel-redline-suggestions">
                        <span className="olevel-box-label">
                          Examiner Sentence-Level Band 5 Redlines
                        </span>
                        {activeEvaluation.sentenceRedlines.map((item, idx) => (
                          <div
                            key={`${idx}-${item.originalSpan.slice(0, 24)}`}
                            className="olevel-redline-suggestion-item"
                          >
                            <div className="olevel-redline-original">
                              Original: “{item.originalSpan}”
                            </div>
                            <div className="olevel-redline-upgrade">
                              Band 5 Upgrade: “{item.upgradedSpan}”
                            </div>
                            <div className="olevel-redline-reason">
                              {item.reason}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {activeEvaluation.findings.length > 0 ? (
                      <div className="olevel-checklist-stack">
                        {activeEvaluation.findings.map((f, idx) => (
                          <div
                            key={`${f.genomeId}-${idx}`}
                            className={`olevel-finding-card${f.severity === 'medium' ? ' is-medium' : ''}`}
                          >
                            <strong>
                              [{f.genomeId}] {f.label}:
                            </strong>{' '}
                            {f.detail}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* ===================================================================
       * TAB 2: BAND 3 -> BAND 5 REDLINE SURGERY LAB
       * ================================================================= */}
      {activeTab === 'redline_surgery' ? (
        <div className="olevel-paper2-split is-layout-split">
          <div className="olevel-paper2-left-pane">
            <div className="olevel-shift-box">
              <div className="olevel-guided-path-row">
                <span className="olevel-box-label">
                  {redline.startingBandLabel} → {redline.targetBandLabel}
                </span>
                <span className="olevel-policy-chip is-gold mono">
                  {liveRedlineStatus.filter((d) => !d.stillPresent).length}/
                  {redline.defects.length} Defects Excised
                </span>
              </div>
              <div className="olevel-card-title">{redline.title}</div>
              <p className="olevel-card-summary" style={{ color: '#064E3B' }}>
                {redline.stimulusContext}
              </p>
            </div>

            {/* Live Defect Radar Chips */}
            <div className="olevel-stimulus-card">
              <span className="olevel-box-label">
                Embedded Band 3 Defect Radar (Excise All to Unlock Band 5)
              </span>
              <div className="olevel-checklist-stack">
                {liveRedlineStatus.map((defect) => (
                  <div
                    key={defect.id}
                    className={`olevel-redline-defect-chip${defect.stillPresent ? ' is-active-defect' : ' is-excised'}`}
                  >
                    <div className="olevel-guided-path-row">
                      <strong>
                        [{defect.genomeId}] {defect.label}
                      </strong>
                      <span className="mono">
                        {defect.stillPresent ? 'Still Present' : '✓ Excised'}
                      </span>
                    </div>
                    <span>{defect.fixHint}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="olevel-module-eyebrow">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setRedlineDraftText(redline.flawedBand3Script)}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Reset Flawed Band 3 Script</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowRedlineModel((prev) => !prev)}
              >
                {showRedlineModel ? (
                  <EyeOff size={13} aria-hidden="true" />
                ) : (
                  <Eye size={13} aria-hidden="true" />
                )}
                <span>
                  {showRedlineModel
                    ? 'Hide Band 5 Upgrade'
                    : 'Inspect Band 5 Upgrade'}
                </span>
              </button>
            </div>

            {showRedlineModel ? (
              <div className="olevel-shift-box">
                <span className="olevel-box-label">
                  Band 5 A* Redline Upgrade Reference
                </span>
                <p
                  className="olevel-card-summary"
                  style={{ color: '#064E3B', whiteSpace: 'pre-line' }}
                >
                  {redline.upgradedBand5Reference}
                </p>
              </div>
            ) : null}
          </div>

          <div className="olevel-paper2-editor-pane">
            <div className="olevel-guided-path-row">
              <label
                htmlFor="olevel-redline-editor"
                className="olevel-box-label"
              >
                In-Place Redline Surgery Editor
              </label>
              <span className="olevel-word-gauge mono">
                {redlineWordCount} words (target {redline.minWords}–
                {redline.maxWords}w)
              </span>
            </div>

            <textarea
              id="olevel-redline-editor"
              className="olevel-script-textarea"
              value={redlineDraftText}
              onChange={(e) => setRedlineDraftText(e.target.value)}
            />

            {activeEvaluation && activeEvaluation.activeTab === 'redline_surgery' ? (
              <div
                className={`olevel-verdict-banner${activeEvaluation.passed ? '' : ' is-gap'}`}
                role="status"
              >
                <div className="olevel-verdict-head">
                  <span>
                    Upgraded Score: {activeEvaluation.marksAwarded}/25 (
                    {activeEvaluation.estimatedGradeLabel})
                  </span>
                  <span>
                    {activeEvaluation.passed
                      ? 'Band 5 Redline Surgery Passed ✓'
                      : 'Excise every remaining defect for >= 21/25'}
                  </span>
                </div>
                {activeEvaluation.passed ? (
                  <div className="olevel-calibration-bridge-banner">
                    <span>
                      Warm-Up Drill Passed ✓ — Stage 4 Mastery requires writing
                      and submitting your original Timed Studio essay.
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleTabSwitch('timed_studio')}
                    >
                      <span>Switch to Timed Studio →</span>
                    </button>
                  </div>
                ) : null}
                {activeEvaluation.findings.length > 0 ? (
                  <div className="olevel-checklist-stack">
                    {activeEvaluation.findings.map((f, idx) => (
                      <div key={`${f.genomeId}-${idx}`} className="olevel-finding-card">
                        <strong>
                          [{f.genomeId}] {f.label}:
                        </strong>{' '}
                        {f.detail}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* ===================================================================
       * TAB 3: BLIND EXAMINER CALIBRATION LAB (6 ANONYMIZED SCRIPTS)
       * ================================================================= */}
      {activeTab === 'blind_calibration' ? (
        <div className="olevel-paper1-mode-stack">
          <div className="olevel-stimulus-card">
            <span className="olevel-box-label">
              Select Anonymized Benchmark Script (Grade D / B / A* Across
              Directed &amp; Composition)
            </span>
            <div className="olevel-para-filter-bar">
              {OLEVEL_PAPER2_CALIBRATION_SCRIPTS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  className={`olevel-para-chip${activeCalibrationScript.id === item.id ? ' is-active' : ''}`}
                  onClick={() => handleSelectCalibrationScript(item.id)}
                >
                  Script #{idx + 1} ·{' '}
                  {item.category === 'directed_writing'
                    ? 'Directed'
                    : 'Composition'}
                </button>
              ))}
            </div>
          </div>

          <div className="olevel-paper2-split is-layout-split">
            <div className="olevel-paper2-left-pane">
              <div className="olevel-stimulus-card">
                <div className="olevel-module-eyebrow">
                  <span className="olevel-policy-chip is-gold">
                    {activeCalibrationScript.examLabel}
                  </span>
                </div>
                <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                  <strong>Task:</strong> {activeCalibrationScript.taskSummary}
                </p>
                <div className="olevel-passage-para">
                  <span className="olevel-para-gutter-badge mono">Script</span>
                  <p
                    className="olevel-passage-text"
                    style={{ whiteSpace: 'pre-line' }}
                  >
                    {activeCalibrationScript.candidateExcerpt}
                  </p>
                </div>
              </div>
            </div>

            <div className="olevel-paper2-editor-pane">
              <span className="olevel-box-label">
                Assign Principal Examiner Marks (Pass Within +-2 Marks)
              </span>

              {/* Compact-Laptop 3-Column Calibration Slider Grid */}
              <div className="olevel-calibration-sliders-grid">
                <div className="olevel-sim-field">
                  <label htmlFor="cal-reading-slider">
                    {activeCalibrationScript.category === 'directed_writing'
                      ? 'Reading & Evaluation'
                      : 'Content & Structure'}{' '}
                    ({guessedReadingMarks}/
                    {activeCalibrationScript.maxReadingOrContentMarks})
                  </label>
                  <input
                    id="cal-reading-slider"
                    type="range"
                    min={0}
                    max={activeCalibrationScript.maxReadingOrContentMarks}
                    value={guessedReadingMarks}
                    onChange={(e) =>
                      setGuessedReadingMarks(Number(e.target.value))
                    }
                  />
                </div>

                <div className="olevel-sim-field">
                  <label htmlFor="cal-writing-slider">
                    {activeCalibrationScript.category === 'directed_writing'
                      ? 'Writing & Register'
                      : 'Style & Accuracy'}{' '}
                    ({guessedWritingMarks}/
                    {activeCalibrationScript.maxWritingOrStyleMarks})
                  </label>
                  <input
                    id="cal-writing-slider"
                    type="range"
                    min={0}
                    max={activeCalibrationScript.maxWritingOrStyleMarks}
                    value={guessedWritingMarks}
                    onChange={(e) =>
                      setGuessedWritingMarks(Number(e.target.value))
                    }
                  />
                </div>

                <div className="olevel-sim-field">
                  <span className="olevel-box-label">Your Total Verdict</span>
                  <div
                    className="mono"
                    style={{
                      fontSize: '20px',
                      fontWeight: 800,
                      color: '#072E27',
                    }}
                  >
                    {guessedReadingMarks + guessedWritingMarks} /{' '}
                    {activeCalibrationScript.maxReadingOrContentMarks +
                      activeCalibrationScript.maxWritingOrStyleMarks}
                  </div>
                </div>
              </div>

              <div className="olevel-stimulus-card">
                <span className="olevel-box-label">
                  Primary Principal Examiner Rationale
                </span>
                {permutedCalibrationRationales.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    className={`olevel-option-btn${selectedRationale === opt ? ' is-selected' : ''}`}
                    onClick={() => setSelectedRationale(opt)}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              {activeEvaluation &&
              activeEvaluation.activeTab === 'blind_calibration' &&
              activeEvaluation.calibrationBreakdown ? (
                <div
                  className={`olevel-verdict-banner${activeEvaluation.passed ? '' : ' is-gap'}`}
                  role="status"
                >
                  <div className="olevel-verdict-head">
                    <span>
                      Your Mark:{' '}
                      {activeEvaluation.calibrationBreakdown.studentTotalMarks}/25 vs.
                      Official:{' '}
                      {activeEvaluation.calibrationBreakdown.officialTotalMarks}/25 (
                      {activeEvaluation.calibrationBreakdown.officialGradeLabel})
                    </span>
                    <span>
                      {activeEvaluation.passed
                        ? 'Examiner Eye Calibrated ✓'
                        : `Delta: ${activeEvaluation.calibrationBreakdown.markDelta} marks`}
                    </span>
                  </div>
                  <p className="olevel-card-summary" style={{ color: '#0F172A' }}>
                    <strong>Principal Examiner Note:</strong>{' '}
                    {activeEvaluation.calibrationBreakdown.examinerCommentary}
                  </p>
                  {activeEvaluation.passed ? (
                    <div className="olevel-calibration-bridge-banner">
                      <span>
                        Warm-Up Drill Passed ✓ — Stage 4 Mastery requires
                        writing and submitting your original Timed Studio essay.
                      </span>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleTabSwitch('timed_studio')}
                      >
                        <span>Switch to Timed Studio →</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Shared Primary Submission Footer */}
      <div className="olevel-card-footer">
        <button
          type="button"
          className="btn btn-primary"
          disabled={isSubmitting || !canSubmit}
          onClick={handleSubmitActiveTab}
        >
          <span>
            {isSubmitting
              ? 'Evaluating Paper 2 Submission...'
              : activeTab === 'timed_studio'
                ? 'Grade Paper 2 Script'
                : activeTab === 'redline_surgery'
                  ? 'Grade Redline Surgery Upgrade'
                  : 'Submit Blind Calibration Verdict'}
          </span>
        </button>

        {stageCompleted ||
        (activeEvaluation?.activeTab === 'timed_studio' &&
          activeEvaluation?.passed) ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onProceedToStage5}
          >
            <span>Proceed to Stage 5: 90s Recall →</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
