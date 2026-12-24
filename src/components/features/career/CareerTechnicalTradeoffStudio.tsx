'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  HelpCircle,
  Keyboard,
  Loader2,
  Lock,
  Mic,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Unlock,
  Volume2,
  Zap,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import { submitCareerTechnicalTradeoffMasteryAction } from '@/lib/career/actions';
import {
  buildDeterministicConstraintShock,
  evaluateConstraintShockPivot,
} from '@/lib/career/executive-corporate-depth';
import {
  analyzeCareerTranscriptSignals,
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_BARS_DIMENSION_LABELS,
} from '@/lib/career/rubric-math';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import type { WhisperAcousticTelemetry } from '@/lib/speaking/helpers';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  CareerConstraintShockEvaluation,
  CareerConstraintShockSpec,
  CareerEmployerBarId,
  CareerTechnicalTradeoffEvaluationResult,
  CareerTechnicalTradeoffStudioStage,
  CareerTrackId,
} from '@/types/career';

interface CareerTechnicalTradeoffStudioProps {
  lessonId: string;
  studio: CareerTechnicalTradeoffStudioStage;
  initialTrack: CareerTrackId;
  targetEmployerBar: CareerEmployerBarId;
  onBackToTriage: () => void;
  onEvaluationSaved: (completedStages: number[], passed: boolean) => void;
  onProceedToRecall: () => void;
}

const ALL_TRACKS: readonly CareerTrackId[] = [
  'software_engineering',
  'business_consulting',
  'healthcare_nhs',
  'global_remote_ops',
  'grad_fellowships',
];

const TRACK_LABELS: Record<CareerTrackId, string> = {
  software_engineering: 'Software & AI',
  business_consulting: 'Product & Consulting',
  healthcare_nhs: 'Healthcare & NHS',
  global_remote_ops: 'Global Remote & Ops',
  grad_fellowships: 'Grad & Fellowships',
};

const TRADEOFF_PREVIEW_RE =
  /\b(?:versus|\bvs\.?\b|compared\s+to|trade-?off|downside|instead\s+of|rather\s+than|option\s+[ab]|reject(?:ed|ing)?)\b/i;

const SCALE_PREVIEW_RE =
  /\b(?:10x|5x|3x|breaks?\s+first|bottleneck|flip|fallback|mitigat|threshold|circuit\s+breaker|guardrail)\b/i;

export function CareerTechnicalTradeoffStudio({
  lessonId,
  studio,
  initialTrack,
  targetEmployerBar,
  onBackToTriage,
  onEvaluationSaved,
  onProceedToRecall,
}: CareerTechnicalTradeoffStudioProps) {
  const { showToast } = useToast();
  const [activeTrack, setActiveTrack] = useState<CareerTrackId>(initialTrack);
  const packet = studio.tracks[activeTrack];

  // Phase 1: Scope-Clarifier Question Gate
  const [selectedClarifierIds, setSelectedClarifierIds] = useState<string[]>(
    []
  );
  const [clarifiersAsked, setClarifiersAsked] = useState(false);

  // Phase 2: Thinking-Aloud Trade-Off Defense
  const [inputMode, setInputMode] = useState<'voice' | 'typed'>('voice');
  const [transcript, setTranscript] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [lastFailedBlob, setLastFailedBlob] =
    useState<RecordedAudioResult | null>(null);
  const [isGrading, setIsGrading] = useState(false);
  const [showModel, setShowModel] = useState(false);
  const [evaluation, setEvaluation] =
    useState<CareerTechnicalTradeoffEvaluationResult | null>(null);
  const [acousticTelemetry, setAcousticTelemetry] =
    useState<WhisperAcousticTelemetry | null>(null);

  // Phase 3: Dynamic Mid-Design Constraint Shock Curveball (Gap C2)
  const [activeShock, setActiveShock] =
    useState<CareerConstraintShockSpec | null>(null);
  const [isLoadingShock, setIsLoadingShock] = useState(false);
  const [shockPivotText, setShockPivotText] = useState('');
  const [shockPivotSec, setShockPivotSec] = useState(0);
  const [recordingTarget, setRecordingTarget] = useState<'phase2' | 'shock'>(
    'phase2'
  );
  const [localShockEval, setLocalShockEval] =
    useState<CareerConstraintShockEvaluation | null>(null);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      recorderRef.current?.cancel();
      setIsRecording(false);
      stopSpeechPlayback();
    });
    return () => {
      unsub();
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  const resetForTrack = (nextTrack: CareerTrackId) => {
    recorderRef.current?.cancel();
    stopSpeechPlayback();
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setActiveTrack(nextTrack);
    setSelectedClarifierIds([]);
    setClarifiersAsked(false);
    setTranscript('');
    setElapsedSec(0);
    setIsRecording(false);
    setMicLevel(0);
    setAudioError(null);
    setLastFailedBlob(null);
    setEvaluation(null);
    setShowModel(false);
    setAcousticTelemetry(null);
    setActiveShock(null);
    setShockPivotText('');
    setShockPivotSec(0);
    setLocalShockEval(null);
  };

  const toggleClarifier = (optId: string) => {
    setSelectedClarifierIds((prev) => {
      if (prev.includes(optId)) {
        return prev.filter((id) => id !== optId);
      }
      if (prev.length >= 3) {
        showToast(
          'Select up to 3 clarifying questions so you stay crisp under interview time limits.',
          'warn'
        );
        return prev;
      }
      return [...prev, optId];
    });
  };

  const liveSignals = useMemo(() => {
    if (!transcript.trim()) return null;
    const estDuration =
      inputMode === 'voice' && elapsedSec > 0
        ? elapsedSec
        : Math.round((transcript.trim().split(/\s+/).length / 138) * 60);
    return {
      signals: analyzeCareerTranscriptSignals(transcript, estDuration),
      hasTradeoff: TRADEOFF_PREVIEW_RE.test(transcript),
      hasScaleFlip: SCALE_PREVIEW_RE.test(transcript),
    };
  }, [transcript, inputMode, elapsedSec]);

  const uploadRecordingBlob = async (
    recorded: RecordedAudioResult,
    target: 'phase2' | 'shock' = 'phase2'
  ) => {
    setIsTranscribing(true);
    setAudioError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      TRANSCRIBE_UPLOAD_TIMEOUT_MS
    );

    try {
      const ext = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
      const file = new File([recorded.blob], `career-tradeoff-${target}.${ext}`, {
        type: recorded.mimeType || 'audio/webm',
      });
      const formData = new FormData();
      formData.append('audio', file);
      formData.append('clientDurationSec', String(recorded.durationSec));

      const res = await fetch('/api/speaking/transcribe', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      const payload = (await res.json().catch(() => ({}))) as {
        transcript?: string;
        durationSec?: number;
        verifiedDurationSec?: number;
        acousticTelemetry?: WhisperAcousticTelemetry;
        error?: string;
      };

      if (!res.ok || !payload.transcript) {
        const mapped = resolveApiClientError({
          status: res.status,
          retryAfterHeader: res.headers.get('Retry-After'),
          payloadError: payload.error,
          fallbackMessage:
            'Could not transcribe audio. Retry upload or switch to Quiet-Lab typed mode.',
        });
        setAudioError(mapped.message);
        setLastFailedBlob(recorded);
        return;
      }

      const dur = Math.round(
        payload.verifiedDurationSec ??
          payload.durationSec ??
          recorded.durationSec
      );
      if (target === 'shock') {
        setShockPivotText((prev) =>
          prev.trim()
            ? `${prev.trim()} ${payload.transcript!.trim()}`
            : payload.transcript!.trim()
        );
        setShockPivotSec((prev) => Math.max(prev, dur));
      } else {
        setTranscript((prev) =>
          prev.trim()
            ? `${prev.trim()} ${payload.transcript!.trim()}`
            : payload.transcript!.trim()
        );
        setElapsedSec((prev) => Math.max(prev, dur));
        if (payload.acousticTelemetry) {
          setAcousticTelemetry(payload.acousticTelemetry);
        }
      }
      setLastFailedBlob(null);
      showToast(
        target === 'shock'
          ? 'Constraint-shock pivot transcribed cleanly.'
          : 'Voice defense transcribed cleanly.',
        'success'
      );
    } catch (err) {
      setAudioError(
        resolveNetworkCatchError(
          err,
          'Transcription timed out. Retry upload or switch to Quiet-Lab typing.'
        )
      );
      setLastFailedBlob(recorded);
    } finally {
      window.clearTimeout(timeoutId);
      setIsTranscribing(false);
    }
  };

  const handleToggleRecording = async (target: 'phase2' | 'shock' = 'phase2') => {
    stopSpeechPlayback();
    setAudioError(null);
    setRecordingTarget(target);

    if (isRecording) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsRecording(false);
      setMicLevel(0);
      try {
        const recorded = await recorderRef.current?.stop();
        if (recorded && recorded.blob.size > 0) {
          await uploadRecordingBlob(recorded, target);
        }
      } catch (err) {
        setAudioError(mapAudioError(err));
      }
      return;
    }

    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }

    try {
      if (target === 'shock') setShockPivotSec(0);
      else setElapsedSec(0);
      await recorderRef.current.start({
        onLevels: (frame) => setMicLevel(frame.volume),
      });
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        if (target === 'shock') {
          setShockPivotSec((prev) => prev + 1);
        } else {
          setElapsedSec((prev) => prev + 1);
        }
      }, 1000);
    } catch (err) {
      setAudioError(mapAudioError(err));
      setInputMode('typed');
    }
  };

  const handleTriggerConstraintShock = async () => {
    if (transcript.trim().length < 20) {
      showToast(
        'Record or type your Phase 2 trade-off defense first before triggering the mid-design curveball.',
        'warn'
      );
      return;
    }
    stopSpeechPlayback();
    setIsLoadingShock(true);
    setLocalShockEval(null);

    const fallbackShock = buildDeterministicConstraintShock({
      track: activeTrack,
      packetTitle: packet.roleScenarioTitle,
      phase2Transcript: transcript.trim(),
    });

    try {
      const res = await fetch('/api/career/workplace-turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'c5_constraint_shock',
          track: activeTrack,
          lessonId,
          packetTitle: packet.roleScenarioTitle,
          candidateTranscript: transcript.trim(),
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        shock?: CareerConstraintShockSpec;
      };
      const resolvedShock = res.ok && payload.shock ? payload.shock : fallbackShock;
      setActiveShock(resolvedShock);
      speakEnglishText(resolvedShock.shockPrompt, 0.98, voiceName);
      showToast(
        'Mid-Design Constraint Shock injected! Deliver a 45s pivot below.',
        'warn'
      );
    } catch {
      setActiveShock(fallbackShock);
      speakEnglishText(fallbackShock.shockPrompt, 0.98, voiceName);
      showToast(
        'Mid-Design Constraint Shock injected! Deliver a 45s pivot below.',
        'warn'
      );
    } finally {
      setIsLoadingShock(false);
    }
  };

  const handlePreviewShockPivot = () => {
    if (!activeShock || shockPivotText.trim().length < 12) return;
    const pivotRes = evaluateConstraintShockPivot({
      shockPrompt: activeShock.shockPrompt,
      pivotTranscript: shockPivotText.trim(),
      durationSec: shockPivotSec || undefined,
    });
    setLocalShockEval(pivotRes);
    showToast(
      pivotRes.passed
        ? `Constraint Pivot Verified (${pivotRes.pivotBars.toFixed(2)} / 5.00 BARS).`
        : `Pivot scored ${pivotRes.pivotBars.toFixed(2)} BARS — check the coaching note below.`,
      pivotRes.passed ? 'success' : 'warn'
    );
  };

  const handleGradeTradeoff = async () => {
    if (transcript.trim().length < 20) {
      showToast(
        'Record or type at least a short trade-off recommendation before grading.',
        'warn'
      );
      return;
    }

    stopSpeechPlayback();
    setIsGrading(true);
    try {
      const submittedClarifiers = clarifiersAsked ? selectedClarifierIds : [];
      const durationToSend =
        inputMode === 'voice' && elapsedSec > 0
          ? elapsedSec
          : Math.round((transcript.trim().split(/\s+/).length / 138) * 60);

      const res = await submitCareerTechnicalTradeoffMasteryAction({
        lessonId,
        track: activeTrack,
        employerBar: targetEmployerBar,
        selectedClarifierIds: submittedClarifiers,
        transcript: transcript.trim(),
        durationSec: durationToSend,
        inputMode,
        ...(acousticTelemetry ? { acousticTelemetry } : {}),
        ...(activeShock && shockPivotText.trim()
          ? {
              constraintShockPrompt: activeShock.shockPrompt,
              constraintShockPivotTranscript: shockPivotText.trim(),
              constraintShockDurationSec:
                shockPivotSec > 0
                  ? shockPivotSec
                  : Math.round(
                      (shockPivotText.trim().split(/\s+/).length / 138) * 60
                    ),
            }
          : {}),
      });

      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Unable to grade technical trade-off defense.',
          'warn'
        );
        return;
      }

      setEvaluation(res.evaluation);
      onEvaluationSaved(res.completedStages, res.evaluation.passed);
      showToast(
        res.evaluation.passed
          ? `Trade-Off Defense Passed (${res.evaluation.overallBars.toFixed(2)} / 5.00 BARS).`
          : `Scored ${res.evaluation.overallBars.toFixed(2)} BARS — review Scope & Trade-Off alerts below.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    } finally {
      setIsGrading(false);
    }
  };

  const revealedOptions = packet.clarifyingOptions.filter((opt) =>
    selectedClarifierIds.includes(opt.id)
  );
  const voiceName = packet.speakerGender === 'male' ? 'daniel' : 'diana';

  return (
    <section
      className="career-stage-panel"
      data-tour="career-stage-workspace"
      aria-label="Stage 4 Technical and Case Trade-Off Verbalizer Studio"
    >
      <div className="career-pills-row">
        <span className="career-chip is-gold">
          <Compass size={14} aria-hidden="true" />
          Stage 4 · C5 Scope-Clarifier &amp; Trade-Off Studio
        </span>
        <span className="career-scope-pill">
          Target: &lt;= {studio.targetSeconds}s · Pass Gate: &gt;={' '}
          {studio.passBarsScore.toFixed(1)} BARS
        </span>
      </div>

      <h2 className="career-stage-heading">{studio.title}</h2>
      <p className="career-subtitle">{studio.instructions}</p>

      {/* 5-Track Switcher */}
      <div
        className="career-track-toggle"
        role="tablist"
        aria-label="Career Track Scenario Selector"
      >
        {ALL_TRACKS.map((tr) => (
          <button
            key={tr}
            type="button"
            role="tab"
            aria-selected={activeTrack === tr}
            className={`career-pill-btn${activeTrack === tr ? ' is-active' : ''}`}
            onClick={() => resetForTrack(tr)}
          >
            {TRACK_LABELS[tr]}
          </button>
        ))}
      </div>

      {/* Ambiguous Problem Brief Card */}
      <div className="career-brief-highlight-card">
        <div className="career-pills-row">
          <span className="career-code-pill">Ambiguous Problem Brief</span>
          <span className="career-scope-pill">{packet.roleScenarioTitle}</span>
        </div>
        <p className="career-quote-text">{packet.ambiguousProblemBrief}</p>
        <div className="career-option-pair-row">
          <span className="career-chip">{packet.candidateOptionLabels[0]}</span>
          <span className="career-chip">{packet.candidateOptionLabels[1]}</span>
        </div>
        <div className="career-scale-banner">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>
            <strong>10x Failure / Flip Challenge:</strong>{' '}
            {packet.scaleOrFailureChallenge}
          </span>
        </div>
      </div>

      {/* Phase 1: Scope-Clarifier Question Gate */}
      <div className="career-clarifier-gate-card">
        <div className="career-gate-header">
          <div>
            <span className="career-box-label" style={{ color: '#065F46' }}>
              Phase 1 · Clarifying-Question Scope Gate (Pick 2–3 Before Solving)
            </span>
            <p className="career-card-summary">
              Skipping straight to solution design without asking high-leverage
              scope questions caps overall BARS &lt;= 3.35 (Premature Solution
              Jump).
            </p>
          </div>
          <span
            className={`career-chip${clarifiersAsked && selectedClarifierIds.length > 0 ? ' is-gold' : ''}`}
          >
            {clarifiersAsked ? (
              <Unlock size={13} aria-hidden="true" />
            ) : (
              <Lock size={13} aria-hidden="true" />
            )}
            {selectedClarifierIds.length}/3 Selected
          </span>
        </div>

        <div className="career-options-stack">
          {packet.clarifyingOptions.map((opt) => {
            const isPicked = selectedClarifierIds.includes(opt.id);
            let cls = 'career-option-btn';
            if (clarifiersAsked && isPicked) {
              cls += opt.isHighLeverage ? ' is-correct' : ' is-wrong';
            } else if (isPicked) {
              cls += ' is-selected';
            }
            return (
              <button
                key={opt.id}
                type="button"
                className={cls}
                onClick={() => toggleClarifier(opt.id)}
              >
                <span className="career-clarifier-q-row">
                  <HelpCircle size={15} aria-hidden="true" />
                  <span>{opt.questionText}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="career-pills-row">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={selectedClarifierIds.length === 0}
            onClick={() => {
              setClarifiersAsked(true);
              showToast(
                'Hidden constraints unlocked — incorporate them into your Option A vs. Option B defense below.',
                'success'
              );
            }}
          >
            <Unlock size={14} aria-hidden="true" />
            Ask Selected Scope Questions ({selectedClarifierIds.length})
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setSelectedClarifierIds([]);
              setClarifiersAsked(false);
            }}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset Questions
          </button>
        </div>

        {clarifiersAsked && revealedOptions.length > 0 && (
          <div className="career-constraint-reveals">
            {revealedOptions.map((opt) => (
              <div
                key={opt.id}
                className={`career-constraint-box${opt.isHighLeverage ? ' is-unlocked' : ' is-trap'}`}
              >
                <div className="career-box-label">
                  {opt.isHighLeverage
                    ? 'Unlocked Hidden Constraint'
                    : 'Low-Signal / Premature-Tool Trap'}
                </div>
                <p className="career-rule-text">
                  {opt.unlockedConstraintReveal}
                </p>
                <p className="career-card-summary">{opt.rationale}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Phase 2: Thinking-Aloud Trade-Off Defense */}
      <div className="career-check-card">
        <div className="career-gate-header">
          <span className="career-box-label" style={{ color: '#065F46' }}>
            Phase 2 · Thinking-Aloud Trade-Off &amp; 10x Failure-Mode Defense
          </span>
          <div className="career-pills-row">
            <button
              type="button"
              className={`career-pill-btn${inputMode === 'voice' ? ' is-active' : ''}`}
              onClick={() => setInputMode('voice')}
            >
              <Mic size={13} aria-hidden="true" />
              Voice Mic
            </button>
            <button
              type="button"
              className={`career-pill-btn${inputMode === 'typed' ? ' is-active' : ''}`}
              onClick={() => setInputMode('typed')}
            >
              <Keyboard size={13} aria-hidden="true" />
              Quiet-Lab Typed
            </button>
          </div>
        </div>

        {inputMode === 'voice' && (
          <div className="career-recorder-bar">
            <button
              type="button"
              className={`btn ${isRecording && recordingTarget === 'phase2' ? 'btn-secondary' : 'btn-primary'}`}
              disabled={isTranscribing}
              onClick={() => handleToggleRecording('phase2')}
            >
              {isRecording && recordingTarget === 'phase2' ? (
                <>
                  <Square size={14} aria-hidden="true" />
                  Stop Recording ({elapsedSec}s)
                </>
              ) : isTranscribing && recordingTarget === 'phase2' ? (
                <>
                  <Loader2 size={14} className="career-spin" aria-hidden="true" />
                  Transcribing Audio...
                </>
              ) : (
                <>
                  <Mic size={14} aria-hidden="true" />
                  Record Thinking-Aloud Defense
                </>
              )}
            </button>

            {isRecording && recordingTarget === 'phase2' && (
              <span className="career-scope-pill">
                Mic Level: {Math.round(micLevel * 100)}%
              </span>
            )}

            {lastFailedBlob && !isTranscribing && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  uploadRecordingBlob(lastFailedBlob, recordingTarget)
                }
              >
                Retry Transcription
              </button>
            )}
          </div>
        )}

        {audioError && (
          <div className="career-review-note is-miss">{audioError}</div>
        )}

        <textarea
          className="career-textarea"
          rows={5}
          aria-label="Thinking-aloud trade-off defense transcript"
          placeholder="First, based on the clarified constraints, I recommend Option B over Option A. Second, the explicit trade-off is accepting [Cost X] versus gaining [Metric Y]. At 10x scale, [Bottleneck] breaks first; I would mitigate with [Guardrail] and flip if [Threshold]..."
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
        />

        {/* Live Telemetry HUD */}
        {liveSignals && (
          <div className="career-pills-row">
            <span className="career-scope-pill">
              Words: {liveSignals.signals.wordCount}
            </span>
            <span
              className={`career-chip${liveSignals.hasTradeoff ? ' is-gold' : ''}`}
            >
              Option A vs. B Trade-Off:{' '}
              {liveSignals.hasTradeoff ? 'Detected' : 'Missing'}
            </span>
            <span
              className={`career-chip${liveSignals.hasScaleFlip ? ' is-gold' : ''}`}
            >
              10x Failure / Flip:{' '}
              {liveSignals.hasScaleFlip ? 'Detected' : 'Missing'}
            </span>
            <span className="career-scope-pill">
              Signposts: {liveSignals.signals.structureSignpostMatches.length} ·
              Metrics: {liveSignals.signals.quantifiedMetricMatches.length}
            </span>
          </div>
        )}

        <div className="career-pills-row">
          <button
            type="button"
            className="btn btn-primary"
            disabled={isGrading || transcript.trim().length < 20}
            onClick={handleGradeTradeoff}
          >
            {isGrading ? (
              <Loader2 size={15} className="career-spin" aria-hidden="true" />
            ) : (
              <Sparkles size={15} aria-hidden="true" />
            )}
            Grade Trade-Off Defense (BARS 1.0–5.0)
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowModel((prev) => !prev)}
          >
            {showModel ? 'Hide Strong-Hire Model' : 'Compare Strong-Hire Model'}
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() =>
              speakEnglishText(
                packet.modelThinkingAloudTranscript,
                0.98,
                voiceName
              )
            }
          >
            <Volume2 size={14} aria-hidden="true" />
            Hear Strong-Hire Audio Model
          </button>
        </div>

        {showModel && (
          <div className="career-shift-box">
            <span className="career-box-label">
              Strong-Hire Thinking-Aloud Model ({TRACK_LABELS[activeTrack]})
            </span>
            <p className="career-rule-text">
              {packet.modelThinkingAloudTranscript}
            </p>
          </div>
        )}
      </div>

      {/* Phase 3 (Live Bar-Raiser Curveball): Mid-Design Constraint Shock */}
      <div className="career-shock-card">
        <div className="career-gate-header">
          <div>
            <span className="career-box-label" style={{ color: '#92400E' }}>
              Phase 3 (Live Bar-Raiser Curveball) · Mid-Design Constraint Shock
            </span>
            <p className="career-card-summary">
              Real interviews inject sudden budget, compliance, or outage shocks
              mid-design. Trigger a track-matched curveball and deliver a crisp
              45s architecture/priority pivot.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={isLoadingShock || transcript.trim().length < 20}
            onClick={handleTriggerConstraintShock}
          >
            {isLoadingShock ? (
              <Loader2 size={14} className="career-spin" aria-hidden="true" />
            ) : (
              <Zap size={14} aria-hidden="true" />
            )}
            <span>
              {activeShock
                ? 'Refresh Mid-Design Constraint Shock'
                : 'Trigger Mid-Design Constraint Shock'}
            </span>
          </button>
        </div>

        {activeShock && (
          <div className="career-shock-body">
            <div className="career-chat-bubble is-interviewer">
              <div className="career-chat-meta">
                <strong>{activeShock.stakeholderTag}</strong>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    speakEnglishText(activeShock.shockPrompt, 0.98, voiceName)
                  }
                >
                  <Volume2 size={14} aria-hidden="true" />
                  Replay Curveball
                </button>
              </div>
              <p className="career-quote-text">{activeShock.shockPrompt}</p>
            </div>

            {inputMode === 'voice' && (
              <div className="career-recorder-bar">
                <button
                  type="button"
                  className={`btn btn-sm ${isRecording && recordingTarget === 'shock' ? 'btn-secondary' : 'btn-primary'}`}
                  disabled={isTranscribing}
                  onClick={() => handleToggleRecording('shock')}
                >
                  {isRecording && recordingTarget === 'shock' ? (
                    <>
                      <Square size={13} aria-hidden="true" />
                      Stop 45s Pivot ({shockPivotSec}s)
                    </>
                  ) : (
                    <>
                      <Mic size={13} aria-hidden="true" />
                      Record 45s Constraint Pivot
                    </>
                  )}
                </button>
              </div>
            )}

            <textarea
              className="career-textarea"
              rows={3}
              aria-label="45-second mid-design constraint shock pivot response"
              placeholder="Given the new constraint, first I would drop/simplify [Component X] and keep [Scope Y] local. The updated trade-off is renegotiating [SLA/Latency/EBITDA target]..."
              value={shockPivotText}
              onChange={(e) => setShockPivotText(e.target.value)}
            />

            <div className="career-pills-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={shockPivotText.trim().length < 12}
                onClick={handlePreviewShockPivot}
              >
                <Sparkles size={14} aria-hidden="true" />
                Score 45s Pivot Live
              </button>
              <span className="career-scope-pill">
                Included automatically when you grade your Trade-Off Defense
              </span>
            </div>

            {(localShockEval ?? evaluation?.constraintShockEvaluation) && (
              <div
                className={`career-review-note ${(localShockEval ?? evaluation?.constraintShockEvaluation)!.passed ? 'is-pass' : 'is-miss'}`}
              >
                <strong>
                  Constraint Pivot:{' '}
                  {(
                    localShockEval ?? evaluation?.constraintShockEvaluation
                  )!.pivotBars.toFixed(2)}{' '}
                  / 5.00 BARS
                </strong>{' '}
                —{' '}
                {
                  (localShockEval ?? evaluation?.constraintShockEvaluation)!
                    .feedbackSummary
                }{' '}
                <em>
                  {
                    (localShockEval ?? evaluation?.constraintShockEvaluation)!
                      .upgradeTip
                  }
                </em>
              </div>
            )}
          </div>
        )}
      </div>

      {/* BARS Evaluation Debrief */}
      {evaluation && (
        <div className="career-debrief-stack">
          <div
            className={`career-verdict-banner${evaluation.passed ? '' : ' is-fail'}`}
          >
            <div className="career-verdict-headline">
              {evaluation.passed ? (
                <CheckCircle2 size={18} aria-hidden="true" />
              ) : (
                <ShieldAlert size={18} aria-hidden="true" />
              )}
              <span>
                {evaluation.passed ? 'Hire Bar Cleared' : 'Revision Needed'} ·{' '}
                {evaluation.overallBars.toFixed(2)} / 5.00 BARS
                {evaluation.nhsEquivalentOutOf3 !== null
                  ? ` (NHS ${evaluation.nhsEquivalentOutOf3.toFixed(2)} / 3.00)`
                  : ''}
              </span>
            </div>
            <div className="career-pills-row">
              <span className="career-chip">
                Scope Clarifiers:{' '}
                {evaluation.scopeClarifierScore.highLeverageSelected}/
                {evaluation.scopeClarifierScore.highLeverageTotal} High-Leverage
              </span>
              <span className="career-chip">
                Explicit Trade-Off:{' '}
                {evaluation.namedExplicitTradeoff ? 'Verified' : 'Missed'}
              </span>
              <span className="career-chip">
                10x Failure / Flip:{' '}
                {evaluation.addressedFailureOrFlipTrigger ? 'Verified' : 'Missed'}
              </span>
            </div>
          </div>

          {evaluation.ceilingAlerts.length > 0 && (
            <div className="career-trap-box">
              <span className="career-box-label">Committee Ceiling Alerts</span>
              <ul className="career-bullet-list">
                {evaluation.ceilingAlerts.map((alert) => (
                  <li key={alert}>{alert}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="career-bars-grid">
            {CAREER_BARS_DIMENSION_KEYS.map((dim) => (
              <div key={dim} className="career-bars-cell">
                <div className="career-bars-cell-head">
                  <span>{CAREER_BARS_DIMENSION_LABELS[dim]}</span>
                  <strong>{evaluation.dimensionScores[dim].toFixed(2)}</strong>
                </div>
                <p className="career-card-summary">
                  {evaluation.dimensionNotes[dim]}
                </p>
              </div>
            ))}
          </div>

          <div className="career-contrast-grid">
            <div className="career-shift-box">
              <span className="career-box-label">Verified Strengths</span>
              <ul className="career-bullet-list">
                {evaluation.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="career-check-card">
              <span className="career-box-label" style={{ color: '#92400E' }}>
                Targeted Upgrade Actions
              </span>
              <ul className="career-bullet-list">
                {evaluation.upgradeActions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="career-footer-nav">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onBackToTriage}
        >
          Back to Stage 3
        </button>
        {evaluation?.passed && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onProceedToRecall}
          >
            Proceed to Stage 5 Recall (+45 XP)
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
