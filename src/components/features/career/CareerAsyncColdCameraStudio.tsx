'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  Keyboard,
  Loader2,
  Lock,
  Mic,
  Play,
  RotateCcw,
  Scale,
  ShieldAlert,
  Square,
  Video,
  Volume2,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import {
  submitCareerBlindCalibrationAction,
  submitCareerColdCameraMasteryAction,
} from '@/lib/career/actions';
import { analyzeColdCameraTelemetry } from '@/lib/career/behavioral-evaluator';
import {
  CAREER_BARS_DIMENSION_KEYS,
  CAREER_BARS_DIMENSION_LABELS,
} from '@/lib/career/rubric-math';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import { speakEnglishText, stopSpeechPlayback } from '@/lib/speech/tts';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';
import type {
  CareerAsyncColdCameraStudioStage,
  CareerBarsDimensionId,
  CareerBarsDimensionScores,
  CareerBehavioralEvaluationResult,
  CareerBlindCommitteeEvaluation,
  CareerEmployerBarId,
  CareerTrackId,
} from '@/types/career';

interface CareerAsyncColdCameraStudioProps {
  lessonId: string;
  studio: CareerAsyncColdCameraStudioStage;
  initialTrack: CareerTrackId;
  targetEmployerBar: CareerEmployerBarId;
  onBackToTriage: () => void;
  onEvaluationSaved: (completedStages: number[], passed: boolean) => void;
  onProceedToRecall: () => void;
}

type ColdCameraPhase = 'ready' | 'prep_30s' | 'recording' | 'review';
type AsyncStudioTab = 'cold_camera' | 'blind_calibration';

const TRACK_LABELS: Record<CareerTrackId, string> = {
  software_engineering: 'Software & AI',
  business_consulting: 'Product & Consulting',
  healthcare_nhs: 'Healthcare & NHS',
  global_remote_ops: 'Global Remote & Ops',
  grad_fellowships: 'Grad & Fellowships',
};

const ALL_TRACKS: readonly CareerTrackId[] = [
  'software_engineering',
  'business_consulting',
  'healthcare_nhs',
  'global_remote_ops',
  'grad_fellowships',
];

export function CareerAsyncColdCameraStudio({
  lessonId,
  studio,
  initialTrack,
  targetEmployerBar,
  onBackToTriage,
  onEvaluationSaved,
  onProceedToRecall,
}: CareerAsyncColdCameraStudioProps) {
  const { showToast } = useToast();
  const hasBlindAnchors = Boolean(
    studio.blindCalibrationAnchors && studio.blindCalibrationAnchors.length > 0
  );

  const [studioTab, setStudioTab] = useState<AsyncStudioTab>('cold_camera');
  const [activeTrack, setActiveTrack] = useState<CareerTrackId>(initialTrack);
  const [inputMode, setInputMode] = useState<'voice' | 'typed'>('voice');
  const [phase, setPhase] = useState<ColdCameraPhase>('ready');

  // 30-second 3-bullet scratchpad
  const [prepSecondsLeft, setPrepSecondsLeft] = useState(
    studio.prepLimitSeconds
  );
  const [bullets, setBullets] = useState<[string, string, string]>(['', '', '']);

  // Cold-camera recording state
  const [recordSecondsLeft, setRecordSecondsLeft] = useState(
    studio.recordingHardCutoffSeconds
  );
  const [elapsedRecordingSec, setElapsedRecordingSec] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [lastFailedBlob, setLastFailedBlob] =
    useState<RecordedAudioResult | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [showModel, setShowModel] = useState(false);
  const [isGrading, setIsGrading] = useState(false);
  const [evaluation, setEvaluation] =
    useState<CareerBehavioralEvaluationResult | null>(null);
  const [stagePassed, setStagePassed] = useState(false);

  // Blind calibration state (when anchors present on C3-L6)
  const [anchorIdx, setAnchorIdx] = useState(0);
  const [blindScores, setBlindScores] = useState<CareerBarsDimensionScores>({
    ownership_agency: 3.5,
    structure_concision: 3.5,
    tradeoff_rigor: 3.5,
    impact_quantification: 3.5,
    executive_pragmatics: 3.5,
  });
  const [selectedCue, setSelectedCue] = useState('');
  const [isCheckingCalib, setIsCheckingCalib] = useState(false);
  const [calibResult, setCalibResult] =
    useState<CareerBlindCommitteeEvaluation | null>(null);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const elapsedRef = useRef(0);

  const packet = studio.tracks[activeTrack];
  const anchors = studio.blindCalibrationAnchors ?? [];
  const activeAnchor = anchors[anchorIdx] ?? null;

  const uploadRecordingBlob = useCallback(
    async (recorded: RecordedAudioResult) => {
      setIsTranscribing(true);
      setAudioError(null);
      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        TRANSCRIBE_UPLOAD_TIMEOUT_MS
      );

      try {
        const ext = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
        const file = new File([recorded.blob], `career-cold-camera.${ext}`, {
          type: recorded.mimeType || 'audio/webm',
        });
        const formData = new FormData();
        formData.append('audio', file);
        formData.append('clientDurationSec', String(recorded.durationSec));
        if (recorded.vadTelemetry) {
          formData.append(
            'vadPhonationRatio',
            String(recorded.vadTelemetry.phonationRatio)
          );
        }

        const res = await fetch('/api/speaking/transcribe', {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        });

        if (!res.ok) {
          let payloadError: string | null = null;
          try {
            const errJson = (await res.json()) as { error?: string };
            payloadError = errJson.error ?? null;
          } catch {
            payloadError = null;
          }
          const resolved = resolveApiClientError({
            status: res.status,
            retryAfterHeader: res.headers.get('Retry-After'),
            payloadError,
            fallbackMessage:
              'Could not transcribe your cold-camera recording. Retry upload or edit in Quiet-Lab mode.',
          });
          setAudioError(resolved.message);
          setLastFailedBlob(recorded);
          return;
        }

        const data = (await res.json()) as {
          transcript?: string;
          verifiedSpeechSec?: number;
        };
        const text = (data.transcript ?? '').trim();
        if (!text) {
          setAudioError(
            'No clear speech detected — verify headset mute switch or paste/type in Quiet-Lab mode.'
          );
          setLastFailedBlob(recorded);
          return;
        }
        setTranscript(text);
        setElapsedRecordingSec(
          Math.max(1, data.verifiedSpeechSec || recorded.durationSec)
        );
        setLastFailedBlob(null);
        showToast('Cold-camera recording transcribed cleanly.', 'success');
      } catch (err) {
        setAudioError(
          resolveNetworkCatchError(
            err,
            'Cold-camera upload failed on slow Wi-Fi — your recording is safe. Click Retry Upload.'
          )
        );
        setLastFailedBlob(recorded);
      } finally {
        window.clearTimeout(timeoutId);
        setIsTranscribing(false);
      }
    },
    [showToast]
  );

  const finishRecordingPhase = useCallback(async () => {
    setPhase('review');
    setMicLevel(0);
    if (recorderRef.current?.isRecording()) {
      try {
        const recorded = await recorderRef.current.stop();
        if (recorded && recorded.blob.size > 0) {
          await uploadRecordingBlob(recorded);
        }
      } catch (err) {
        setAudioError(mapAudioError(err));
      }
    }
  }, [uploadRecordingBlob]);

  const startRecordingPhase = useCallback(async () => {
    stopSpeechPlayback();
    setAudioError(null);
    setRecordSecondsLeft(studio.recordingHardCutoffSeconds);
    setElapsedRecordingSec(0);
    elapsedRef.current = 0;

    if (inputMode === 'voice') {
      if (!recorderRef.current) {
        recorderRef.current = createAudioRecorder();
      }
      try {
        await recorderRef.current.start({
          onLevels: (frame) => setMicLevel(frame.volume),
        });
      } catch (err) {
        setAudioError(mapAudioError(err));
        setInputMode('typed');
      }
    }
    setPhase('recording');
  }, [inputMode, studio.recordingHardCutoffSeconds]);

  useEffect(() => {
    const unsub = subscribeLabSignOut(() => {
      recorderRef.current?.cancel();
      stopSpeechPlayback();
      setPhase('ready');
    });
    return () => {
      unsub();
      recorderRef.current?.cancel();
      stopSpeechPlayback();
    };
  }, []);

  // Phase 1: 30-second countdown timer -> auto-start recording when reaching 0
  useEffect(() => {
    if (phase !== 'prep_30s') return;
    const id = window.setTimeout(() => {
      if (prepSecondsLeft <= 1) {
        setPrepSecondsLeft(0);
        void startRecordingPhase();
      } else {
        setPrepSecondsLeft((prev) => Math.max(0, prev - 1));
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [phase, prepSecondsLeft, startRecordingPhase]);

  // Phase 2: Cold-camera recording countdown -> auto-lock at hard cutoff
  useEffect(() => {
    if (phase !== 'recording') return;
    const id = window.setTimeout(() => {
      elapsedRef.current += 1;
      setElapsedRecordingSec(elapsedRef.current);
      if (recordSecondsLeft <= 1) {
        setRecordSecondsLeft(0);
        void finishRecordingPhase();
      } else {
        setRecordSecondsLeft((prev) => Math.max(0, prev - 1));
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [phase, recordSecondsLeft, finishRecordingPhase]);

  const liveColdTelemetry = useMemo(() => {
    if (!transcript.trim()) return null;
    return analyzeColdCameraTelemetry({
      transcript,
      durationSec: Math.max(15, elapsedRecordingSec || 75),
      hardCutoffSec: studio.recordingHardCutoffSeconds,
      scratchpadBullets: bullets,
    });
  }, [
    transcript,
    elapsedRecordingSec,
    studio.recordingHardCutoffSeconds,
    bullets,
  ]);

  const handleResetSession = () => {
    recorderRef.current?.cancel();
    stopSpeechPlayback();
    setPhase('ready');
    setPrepSecondsLeft(studio.prepLimitSeconds);
    setRecordSecondsLeft(studio.recordingHardCutoffSeconds);
    setElapsedRecordingSec(0);
    elapsedRef.current = 0;
    setTranscript('');
    setEvaluation(null);
    setAudioError(null);
    setLastFailedBlob(null);
  };

  const handleSubmitColdCamera = async () => {
    if (transcript.trim().length < 10) {
      showToast(
        'Record or type your cold-camera response before scoring.',
        'warn'
      );
      return;
    }
    setIsGrading(true);
    try {
      const res = await submitCareerColdCameraMasteryAction({
        lessonId,
        track: activeTrack,
        employerBar: targetEmployerBar,
        transcript,
        durationSec: Math.max(15, elapsedRecordingSec || 75),
        scratchpadBullets: bullets,
        inputMode,
      });
      if (!res.ok || !res.evaluation) {
        showToast(
          res.error ?? 'Unable to grade cold-camera response right now.',
          'warn'
        );
        return;
      }
      setEvaluation(res.evaluation);
      if (res.evaluation.passed) {
        setStagePassed(true);
      }
      onEvaluationSaved(res.completedStages, res.evaluation.passed);
      showToast(
        res.evaluation.passed
          ? `Cold-Camera Screen Passed (${res.evaluation.overallBars.toFixed(2)} BARS)!`
          : `Scored ${res.evaluation.overallBars.toFixed(2)} BARS — check 15s lead & pacing feedback.`,
        res.evaluation.passed ? 'success' : 'warn'
      );
    } finally {
      setIsGrading(false);
    }
  };

  const handleCheckAnchorCalibration = async () => {
    if (!activeAnchor || !selectedCue) return;
    setIsCheckingCalib(true);
    try {
      const res = await submitCareerBlindCalibrationAction({
        anchorId: activeAnchor.id,
        userScores: blindScores,
        selectedDiagnosticCue: selectedCue,
      });
      if (!res.ok || !res.evaluation) {
        showToast(res.error ?? 'Could not evaluate calibration.', 'warn');
        return;
      }
      setCalibResult(res.evaluation);
    } finally {
      setIsCheckingCalib(false);
    }
  };

  return (
    <section
      className="career-stage-panel"
      data-tour="career-stage-workspace"
      aria-label="Stage 4 HireVue Cold-Camera Async Screening Studio"
    >
      <div className="career-pills-row">
        <span className="career-chip is-gold">
          <Video size={14} aria-hidden="true" />
          Stage 4 · HireVue / Spark Hire Cold-Camera Studio
        </span>
        <span className="career-scope-pill">
          {studio.prepLimitSeconds}s Prep -&gt; {studio.optimalMinSeconds}–
          {studio.optimalMaxSeconds}s Target ({studio.recordingHardCutoffSeconds}
          s Hard Cut)
        </span>
      </div>

      <h2 className="career-stage-heading">{studio.title}</h2>
      <p className="career-subtitle">{studio.instructions}</p>

      {hasBlindAnchors && (
        <div className="career-workbench-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'cold_camera'}
            className={`career-track-btn${studioTab === 'cold_camera' ? ' is-active' : ''}`}
            onClick={() => setStudioTab('cold_camera')}
          >
            <Video size={15} aria-hidden="true" />
            1. 30s -&gt; 90s Cold-Camera Capstone
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'blind_calibration'}
            className={`career-track-btn${studioTab === 'blind_calibration' ? ' is-active' : ''}`}
            onClick={() => setStudioTab('blind_calibration')}
          >
            <Scale size={15} aria-hidden="true" />
            2. Blind Hiring-Committee Calibration ({anchors.length} Anchors)
          </button>
        </div>
      )}

      {studioTab === 'cold_camera' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="career-track-toggle" role="group">
            {ALL_TRACKS.map((trk) => (
              <button
                key={trk}
                type="button"
                className={`career-track-btn${activeTrack === trk ? ' is-active' : ''}`}
                disabled={phase === 'prep_30s' || phase === 'recording'}
                onClick={() => {
                  setActiveTrack(trk);
                  handleResetSession();
                }}
              >
                {TRACK_LABELS[trk]}
              </button>
            ))}
          </div>

          <div className="career-cold-camera-card">
            <div className="career-pills-row">
              <span className="career-gold-crest">
                {packet.companyContextLabel}
              </span>
              <span className="career-scope-pill">
                Zero-Backchannel One-Way Screen
              </span>
            </div>
            <p className="career-cold-question">{packet.screenQuestion}</p>
            <p className="career-cold-hint">
              <strong>15s Target Cue:</strong> {packet.answerFirstTargetCue}
            </p>
          </div>

          {/* ── PHASE 0: Ready ── */}
          {phase === 'ready' && (
            <div className="career-check-card">
              <div className="career-pills-row">
                <button
                  type="button"
                  className={`career-track-btn${inputMode === 'voice' ? ' is-active' : ''}`}
                  onClick={() => setInputMode('voice')}
                >
                  <Mic size={14} aria-hidden="true" />
                  Live Microphone Recording
                </button>
                <button
                  type="button"
                  className={`career-track-btn${inputMode === 'typed' ? ' is-active' : ''}`}
                  onClick={() => setInputMode('typed')}
                >
                  <Keyboard size={14} aria-hidden="true" />
                  Quiet-Lab Timed Typing
                </button>
              </div>
              <p className="career-rule-text">
                Phase 1 gives you exactly {studio.prepLimitSeconds} seconds to
                jot 3 short memory bullets (no verbatim scripts). Phase 2 locks
                the camera for up to {studio.recordingHardCutoffSeconds} seconds
                — deliver your core thesis inside the first 15 seconds and stop
                cleanly around 90–100s.
              </p>
              <div className="career-pills-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setPrepSecondsLeft(studio.prepLimitSeconds);
                    setPhase('prep_30s');
                  }}
                >
                  <Play size={15} aria-hidden="true" />
                  Start {studio.prepLimitSeconds}-Second Prep Countdown
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowModel((prev) => !prev)}
                >
                  {showModel ? (
                    <EyeOff size={14} aria-hidden="true" />
                  ) : (
                    <Eye size={14} aria-hidden="true" />
                  )}
                  {showModel ? 'Hide Model' : 'Preview Answer-First Model'}
                </button>
              </div>
            </div>
          )}

          {/* ── PHASE 1: 30-Second 3-Bullet Scratchpad ── */}
          {phase === 'prep_30s' && (
            <div className="career-check-card">
              <div className="career-checker-head">
                <div className="career-pills-row">
                  <span className="career-chip is-gold">
                    <Clock size={14} aria-hidden="true" />
                    Prep Countdown: {prepSecondsLeft}s left
                  </span>
                  <span className="career-scope-pill">
                    Jot 3 Short Bullets Only (Zero Full Sentences)
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setBullets([...packet.scratchpadStarterHints])}
                >
                  Load Starter Bullet Hints
                </button>
              </div>

              <div className="career-scratchpad-grid">
                {[
                  'Bullet 1 · 15s Answer-First Hook (Date + Outcome)',
                  'Bullet 2 · Personal "I" Actions & Rejected Option',
                  'Bullet 3 · Baseline -> Outcome Metric / Reflection',
                ].map((label, idx) => (
                  <div key={label} className="career-field-stack">
                    <label htmlFor={`career-bullet-${idx}`}>{label}</label>
                    <input
                      id={`career-bullet-${idx}`}
                      type="text"
                      className="career-input"
                      maxLength={140}
                      placeholder={packet.scratchpadStarterHints[idx]}
                      value={bullets[idx]}
                      onChange={(event) => {
                        const next: [string, string, string] = [...bullets];
                        next[idx] = event.target.value;
                        setBullets(next);
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="career-pills-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void startRecordingPhase()}
                >
                  <Video size={15} aria-hidden="true" />
                  Begin Cold-Camera Recording Now
                </button>
              </div>
            </div>
          )}

          {/* ── PHASE 2: Cold-Camera Recording Lock ── */}
          {phase === 'recording' && (
            <div className="career-recording-lock-box">
              <div className="career-checker-head">
                <div className="career-pills-row">
                  <span className="career-chip is-alert">
                    <Lock size={14} aria-hidden="true" />
                    LIVE COLD-CAMERA · {recordSecondsLeft}s until hard cutoff
                  </span>
                  <span
                    className={`career-chip${elapsedRecordingSec <= 15 ? ' is-gold' : ''}`}
                  >
                    Elapsed: {elapsedRecordingSec}s
                    {elapsedRecordingSec <= 15
                      ? ' (15s Answer-First Window!)'
                      : elapsedRecordingSec >= studio.optimalMinSeconds
                        ? ' (Optimal Landing Zone)'
                        : ''}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void finishRecordingPhase()}
                >
                  <Square size={14} aria-hidden="true" />
                  Finish &amp; Stop Cleanly
                </button>
              </div>

              {bullets.some((b) => b.trim()) && (
                <div className="career-pills-row">
                  {bullets
                    .filter((b) => b.trim())
                    .map((b, idx) => (
                      <span key={idx} className="career-chip">
                        #{idx + 1}: {b}
                      </span>
                    ))}
                </div>
              )}

              {inputMode === 'voice' ? (
                <div className="career-mic-meter" aria-label="Cold camera mic level">
                  <div
                    className="career-mic-meter-fill"
                    style={{
                      width: `${Math.max(10, Math.round(micLevel * 100))}%`,
                    }}
                  />
                </div>
              ) : (
                <textarea
                  className="career-textarea"
                  style={{ minHeight: '140px' }}
                  placeholder="Type your timed Answer-First response now — state your core thesis in Sentence 1..."
                  value={transcript}
                  onChange={(event) => setTranscript(event.target.value)}
                />
              )}
            </div>
          )}

          {/* ── PHASE 3: Review & BARS Debrief ── */}
          {phase === 'review' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {isTranscribing && (
                <div className="career-shared-note">
                  <Loader2
                    size={15}
                    className="career-spin"
                    aria-hidden="true"
                  />
                  <span>Transcribing your cold-camera recording...</span>
                </div>
              )}

              {audioError && (
                <div className="career-review-note is-miss">
                  {audioError}{' '}
                  {lastFailedBlob && !isTranscribing && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ marginLeft: '8px' }}
                      onClick={() => void uploadRecordingBlob(lastFailedBlob)}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      Retry Upload
                    </button>
                  )}
                </div>
              )}

              <div className="career-field-stack">
                <label htmlFor="career-avi-review-text">
                  Recorded Transcript ({elapsedRecordingSec}s · Edit or Refine
                  in Quiet-Lab Mode)
                </label>
                <textarea
                  id="career-avi-review-text"
                  className="career-textarea"
                  style={{ minHeight: '140px' }}
                  value={transcript}
                  onChange={(event) => {
                    setTranscript(event.target.value);
                    if (evaluation) setEvaluation(null);
                  }}
                />
              </div>

              {liveColdTelemetry && (
                <div className="career-hud-strip">
                  <span
                    className={`career-chip${liveColdTelemetry.answeredLeadWithin15Sec ? '' : ' is-alert'}`}
                  >
                    15s Answer-First Lead:{' '}
                    {liveColdTelemetry.answeredLeadWithin15Sec
                      ? 'Locked In'
                      : 'Buried / Throat-Clearing'}
                  </span>
                  <span
                    className={`career-chip${liveColdTelemetry.fillersPerMin > 4 ? ' is-alert' : ''}`}
                  >
                    Fillers: {liveColdTelemetry.fillerCount} (
                    {liveColdTelemetry.fillersPerMin.toFixed(1)}/min)
                  </span>
                  <span
                    className={`career-chip${liveColdTelemetry.hitHardCutoff ? ' is-alert' : ''}`}
                  >
                    {liveColdTelemetry.hitHardCutoff
                      ? 'Clipped at Cutoff'
                      : 'Clean Landing'}
                  </span>
                  <span className="career-scope-pill">
                    Scratchpad Bullets: {liveColdTelemetry.scratchpadBulletsCount}
                    /3
                  </span>
                </div>
              )}

              <div className="career-pills-row">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isGrading || isTranscribing}
                  onClick={handleSubmitColdCamera}
                >
                  {isGrading ? (
                    <Loader2
                      size={15}
                      className="career-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Award size={15} aria-hidden="true" />
                  )}
                  Score Cold-Camera Recording
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleResetSession}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Retake Cold-Camera Screen
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowModel((prev) => !prev)}
                >
                  {showModel ? 'Hide Model' : 'Hear Strong-Hire Model'}
                </button>
              </div>
            </div>
          )}

          {showModel && (
            <div className="career-shift-box">
              <div className="career-pills-row">
                <span className="career-box-label">
                  Answer-First Cold-Camera Model
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    speakEnglishText(
                      packet.modelAnswerFirstTranscript,
                      0.96,
                      packet.speakerGender === 'male' ? 'daniel' : 'diana'
                    )
                  }
                >
                  <Volume2 size={14} aria-hidden="true" />
                  Listen Model (1.0x)
                </button>
              </div>
              <p className="career-rule-text">
                {packet.modelAnswerFirstTranscript}
              </p>
            </div>
          )}

          {evaluation && (
            <div className="career-scorecard-box">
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
                    Cold-Camera BARS: {evaluation.overallBars.toFixed(2)} / 5.00
                    · {evaluation.hireVerdict.replace(/_/g, ' ').toUpperCase()}
                  </span>
                </div>
                {evaluation.ceilingAlerts.length > 0 && (
                  <ul className="career-verdict-reasons">
                    {evaluation.ceilingAlerts.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="career-bars-grid">
                {CAREER_BARS_DIMENSION_KEYS.map((dim: CareerBarsDimensionId) => (
                  <div key={dim} className="career-bar-metric-card">
                    <div className="career-bar-metric-head">
                      <span>{CAREER_BARS_DIMENSION_LABELS[dim]}</span>
                      <strong>
                        {evaluation.dimensionScores[dim].toFixed(1)} / 5.0
                      </strong>
                    </div>
                    <p className="career-card-summary">
                      {evaluation.dimensionNotes[dim]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Tab 2: Embedded Blind Calibration Anchors on C3-L6 ── */}
      {studioTab === 'blind_calibration' && activeAnchor && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="career-nav-dots">
            {anchors.map((anc, idx) => (
              <button
                key={anc.id}
                type="button"
                className={`career-track-btn${idx === anchorIdx ? ' is-active' : ''}`}
                onClick={() => {
                  setAnchorIdx(idx);
                  setSelectedCue('');
                  setCalibResult(null);
                }}
              >
                Anchor #{idx + 1}
              </button>
            ))}
          </div>

          <div className="career-check-card">
            <span className="career-chip is-gold">
              {activeAnchor.roleLabel.split('(')[0]?.trim()}
            </span>
            <p className="career-card-summary">
              <strong>Question:</strong> {activeAnchor.candidateQuestion}
            </p>
            <p className="career-quote-text">
              &quot;{activeAnchor.anonymizedTranscript}&quot;
            </p>
          </div>

          <div className="career-sliders-grid">
            {CAREER_BARS_DIMENSION_KEYS.map((dim) => (
              <div key={dim} className="career-slider-box">
                <label htmlFor={`c3-blind-${dim}`}>
                  {CAREER_BARS_DIMENSION_LABELS[dim]}
                </label>
                <input
                  id={`c3-blind-${dim}`}
                  type="range"
                  min={1}
                  max={5}
                  step={0.1}
                  value={blindScores[dim]}
                  className="career-range-input"
                  onChange={(event) => {
                    const v = Number.parseFloat(event.target.value);
                    setBlindScores((prev) => ({
                      ...prev,
                      [dim]: Number.isFinite(v) ? v : 3.5,
                    }));
                  }}
                />
                <strong style={{ fontSize: '13px', color: '#065F46' }}>
                  {blindScores[dim].toFixed(1)} / 5.0
                </strong>
              </div>
            ))}
          </div>

          <div className="career-check-card">
            <p className="career-quote-text">
              {activeAnchor.diagnosticCueQuestion}
            </p>
            <div className="career-options-stack">
              {activeAnchor.diagnosticCueOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`career-option-btn${selectedCue === opt ? ' is-selected' : ''}`}
                  onClick={() => setSelectedCue(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
            <div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={isCheckingCalib || !selectedCue}
                onClick={handleCheckAnchorCalibration}
              >
                <ClipboardCheck size={15} aria-hidden="true" />
                Verify Calibration vs. Official Anchor
              </button>
            </div>
          </div>

          {calibResult && (
            <div
              className={`career-verdict-banner${calibResult.calibrated ? '' : ' is-fail'}`}
            >
              <div className="career-verdict-headline">
                <span>
                  Official: {activeAnchor.officialOverallBars.toFixed(2)} BARS ·
                  Your MAE: {calibResult.meanAbsoluteBarsError.toFixed(2)} BARS
                </span>
              </div>
              <p className="career-rule-text">{calibResult.coachingFeedback}</p>
              <p className="career-card-summary">
                <strong>Rationale:</strong> {activeAnchor.assessorRationale}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="career-footer-nav">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onBackToTriage}
        >
          Back to Stage 3
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onProceedToRecall}
        >
          {stagePassed
            ? 'Stage 4 Passed — Proceed to Stage 5 Recall'
            : 'Proceed to Stage 5 Recall'}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
