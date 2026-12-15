'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Mic,
  RefreshCw,
  Sparkles,
  Square,
  Target,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import type { CoachRate } from '@/components/features/lesson/LessonCoachDock';
import { MasteryCriteriaBar } from '@/components/features/lesson/MasteryCriteriaBar';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import { evaluateWarmUpMastery } from '@/lib/curriculum/mastery-rules';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import type { CurriculumLesson, CurriculumUnit } from '@/types/domain';

interface QuickWarmUpProps {
  unit: CurriculumUnit;
  lesson: CurriculumLesson;
  urduSupport: boolean;
  coachRate?: CoachRate;
  warmupDone: boolean;
  onCompleteWarmUp: () => Promise<void>;
}

type WarmUpMicState = 'idle' | 'recording' | 'verifying' | 'upload_error';

interface WarmUpAttempt {
  transcript: string;
  verifiedDurationSec: number;
}

const WARMUP_SECONDS = 15;
const TRANSCRIBE_TIMEOUT_MS = 25_000;
const EMPTY_BARS = new Array<number>(16).fill(0);
const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

export function QuickWarmUp({
  unit,
  lesson,
  urduSupport,
  coachRate = 1.0,
  warmupDone,
  onCompleteWarmUp,
}: QuickWarmUpProps) {
  const { showToast } = useToast();
  const lc = lesson.content;
  const hasSpotTheSlip = Boolean(lc.spotTheSlip);

  const [micState, setMicState] = useState<WarmUpMicState>('idle');
  const [secondsLeft, setSecondsLeft] = useState(WARMUP_SECONDS);
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_BARS);
  const [saving, setSaving] = useState(false);
  const [slipExpanded, setSlipExpanded] = useState(false);
  const [slipRevealedEver, setSlipRevealedEver] = useState(warmupDone);
  const [showWhyMatters, setShowWhyMatters] = useState(false);
  const [showSpiralHint, setShowSpiralHint] = useState(false);
  const [lastAttempt, setLastAttempt] = useState<WarmUpAttempt | null>(null);
  const [hasAttempted, setHasAttempted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasRecoverableBlob, setHasRecoverableBlob] = useState(false);

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const timerRef = useRef<number | null>(null);
  const stoppingRef = useRef(false);
  const slipRevealedRef = useRef(slipRevealedEver);
  const warmupDoneRef = useRef(warmupDone);

  useEffect(() => {
    slipRevealedRef.current = slipRevealedEver;
  }, [slipRevealedEver]);

  useEffect(() => {
    warmupDoneRef.current = warmupDone;
  }, [warmupDone]);

  const getRecorder = useCallback((): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  }, []);

  const clearCountdownTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const releaseMediaAndTimer = useCallback(() => {
    clearCountdownTimer();
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopSpeechPlayback();
  }, [clearCountdownTimer]);

  // Deterministic mic hardware cleanup on unmount and immediate Shared Lab sign-out
  useEffect(() => {
    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseMediaAndTimer();
      setMeterBars(EMPTY_BARS);
      setSecondsLeft(WARMUP_SECONDS);
      setHasRecoverableBlob(false);
      setMicState('idle');
    });

    return () => {
      unsubscribeSignOut();
      releaseMediaAndTimer();
    };
  }, [releaseMediaAndTimer]);

  const triggerWarmUpCompletion = useCallback(async () => {
    setSaving(true);
    try {
      await onCompleteWarmUp();
    } finally {
      setSaving(false);
    }
  }, [onCompleteWarmUp]);

  const uploadAndVerifyWarmUp = useCallback(
    async (recording: RecordedAudioResult) => {
      setMicState('verifying');
      setErrorMsg(null);

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File([recording.blob], `warmup.${extension}`, {
          type: recording.mimeType || 'audio/webm',
        });

        const formData = new FormData();
        formData.append('audio', file);
        formData.append(
          'clientDurationSec',
          String(Math.max(1, recording.durationSec))
        );

        const controller = new AbortController();
        const timeoutId = window.setTimeout(
          () => controller.abort(),
          TRANSCRIBE_TIMEOUT_MS
        );

        let response: Response;
        try {
          response = await fetch('/api/speaking/transcribe', {
            method: 'POST',
            body: formData,
            signal: controller.signal,
          });
        } finally {
          window.clearTimeout(timeoutId);
        }

        const payload = (await response.json()) as
          | {
              error?: string;
              transcript?: string;
              verifiedDurationSec?: number;
            }
          | undefined;

        if (!response.ok) {
          setHasRecoverableBlob(Boolean(recorderRef.current?.getLastBlob()));
          setErrorMsg(
            payload?.error ??
              'Upload failed on school Wi-Fi. Your warm-up audio is saved — click Retry Upload.'
          );
          setMicState('upload_error');
          return;
        }

        const transcript = (payload?.transcript ?? '').trim();
        const verifiedDurationSec = payload?.verifiedDurationSec ?? 0;

        recorderRef.current?.clearLastBlob();
        setHasRecoverableBlob(false);

        const attempt: WarmUpAttempt = { transcript, verifiedDurationSec };
        setLastAttempt(attempt);
        setHasAttempted(true);

        const evaluation = evaluateWarmUpMastery({
          hasSpotTheSlip,
          spotSlipRevealed: slipRevealedRef.current || warmupDoneRef.current,
          verifiedDurationSec,
          transcript,
        });

        setMicState('idle');

        if (evaluation.passed) {
          await triggerWarmUpCompletion();
        } else {
          showToast(
            'Warm-up recorded — check the criteria strip above for what is left to master Step 1.',
            'warn'
          );
        }
      } catch {
        setHasRecoverableBlob(Boolean(recorderRef.current?.getLastBlob()));
        setErrorMsg(
          'School Wi-Fi dropped during upload. Your warm-up recording is still saved — click Retry Upload.'
        );
        setMicState('upload_error');
      }
    },
    [hasSpotTheSlip, showToast, triggerWarmUpCompletion]
  );

  const handleFinishRecording = useCallback(async () => {
    const recorder = recorderRef.current;
    if (stoppingRef.current || !recorder || !recorder.isRecording()) return;

    stoppingRef.current = true;
    clearCountdownTimer();
    setMeterBars(EMPTY_BARS);
    setMicState('verifying');

    try {
      const recording = await recorder.stop();
      setHasRecoverableBlob(true);
      await uploadAndVerifyWarmUp(recording);
    } catch (error) {
      recorder.cancel();
      setErrorMsg(mapAudioError(error));
      setMicState('upload_error');
    } finally {
      stoppingRef.current = false;
    }
  }, [clearCountdownTimer, uploadAndVerifyWarmUp]);

  const finishRecordingRef = useRef(handleFinishRecording);
  useEffect(() => {
    finishRecordingRef.current = handleFinishRecording;
  }, [handleFinishRecording]);

  // 15-second warm-up countdown while actively recording
  useEffect(() => {
    if (micState !== 'recording') {
      clearCountdownTimer();
      return;
    }

    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearCountdownTimer();
          void finishRecordingRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return clearCountdownTimer;
  }, [micState, clearCountdownTimer]);

  async function handleStartWarmUp() {
    if (micState === 'recording' || micState === 'verifying' || saving) return;

    stopSpeechPlayback();
    const recorder = getRecorder();
    recorder.clearLastBlob();
    setHasRecoverableBlob(false);
    setErrorMsg(null);
    setMeterBars(EMPTY_BARS);
    setSecondsLeft(WARMUP_SECONDS);

    try {
      await recorder.start({
        onLevels: (frame) => setMeterBars(frame.bars),
      });
      setMicState('recording');
    } catch (error) {
      recorder.cancel();
      setMeterBars(EMPTY_BARS);
      setErrorMsg(mapAudioError(error));
      setMicState('upload_error');
    }
  }

  function handleCancel() {
    releaseMediaAndTimer();
    setMeterBars(EMPTY_BARS);
    setSecondsLeft(WARMUP_SECONDS);
    setHasRecoverableBlob(false);
    setMicState('idle');
    showToast('Warm-up recording cancelled', 'warn');
  }

  function handleRetryUpload() {
    const lastBlob = recorderRef.current?.getLastBlob();
    if (lastBlob) {
      void uploadAndVerifyWarmUp(lastBlob);
      return;
    }
    setHasRecoverableBlob(false);
    setErrorMsg(null);
    setMicState('idle');
  }

  function handleRecordAgain() {
    recorderRef.current?.clearLastBlob();
    setHasRecoverableBlob(false);
    setErrorMsg(null);
    setMicState('idle');
    void handleStartWarmUp();
  }

  function handleToggleSpotSlip() {
    const nextExpanded = !slipExpanded;
    setSlipExpanded(nextExpanded);

    if (nextExpanded && !slipRevealedEver) {
      setSlipRevealedEver(true);
      slipRevealedRef.current = true;

      // If the student already recorded a qualifying warm-up attempt, complete Step 1 now
      if (!warmupDone && lastAttempt) {
        const evaluation = evaluateWarmUpMastery({
          hasSpotTheSlip,
          spotSlipRevealed: true,
          verifiedDurationSec: lastAttempt.verifiedDurationSec,
          transcript: lastAttempt.transcript,
        });
        if (evaluation.passed) {
          void triggerWarmUpCompletion();
        }
      }
    }
  }

  function handleHearNaturalFix(sentence: string) {
    if (isRecording) return;
    const trimmed = sentence.trim();
    if (ttsSnapshot.phase !== 'idle' && ttsSnapshot.activeText === trimmed) {
      stopSpeechPlayback();
      return;
    }
    const spoken = speakEnglishText(trimmed, coachRate);
    if (!spoken) {
      showToast(
        'Audio playback is unavailable in this browser — read the natural English fix aloud.',
        'warn'
      );
    }
  }

  const effectiveEvaluation =
    warmupDone && !lastAttempt
      ? evaluateWarmUpMastery({
          hasSpotTheSlip,
          spotSlipRevealed: true,
          verifiedDurationSec: 5,
          transcript: 'Previously verified spoken warm up completed by student',
        })
      : evaluateWarmUpMastery({
          hasSpotTheSlip,
          spotSlipRevealed: slipRevealedEver || warmupDone,
          verifiedDurationSec: lastAttempt?.verifiedDurationSec ?? 0,
          transcript: lastAttempt?.transcript ?? '',
        });

  const isRecording = micState === 'recording';
  const isVerifying = micState === 'verifying';
  const isUploadError = micState === 'upload_error';

  const slipFixText = lc.spotTheSlip?.correctedSentence.trim() ?? '';
  const isSlipFixPlaying =
    Boolean(slipFixText) &&
    ttsSnapshot.phase !== 'idle' &&
    ttsSnapshot.activeText === slipFixText;

  const coachVariant = warmupDone
    ? 'celebrating'
    : coachRate === 0.85
      ? 'calm'
      : coachRate === 1.15
        ? 'fast'
        : 'natural';

  const elapsedPct = Math.round(
    ((WARMUP_SECONDS - secondsLeft) / WARMUP_SECONDS) * 100
  );

  const transcriptPreview = lastAttempt?.transcript
    ? lastAttempt.transcript.length > 180
      ? `${lastAttempt.transcript.slice(0, 177).trimEnd()}…`
      : lastAttempt.transcript
    : null;

  return (
    <>
      <div className="stage-step-eyebrow-row">
        <span className="badge badge-teal">
          Step 1 · Goal &amp; 15-Second Spoken Warm-Up
        </span>
        <h2>{lesson.title}</h2>
      </div>

      <div data-tour="step1-pass-criteria">
        <MasteryCriteriaBar
          title="Step 1 Pass Criteria"
          checks={effectiveEvaluation.checks}
          passed={warmupDone || effectiveEvaluation.passed}
          coachingHint={effectiveEvaluation.coachingHint}
          showHint={hasAttempted && !warmupDone}
        />
      </div>

      <div className="stage-split-grid">
        {/* LEFT COLUMN — Compact Mission Ticket & Interactive Tap-to-Flip Ear Check */}
        <div className="stage-split-col">
          <div className="mission-ticket-card" data-tour="step1-mission-briefing">
            <div className="mission-ticket-head">
              <span className="kpi-eyebrow" style={{ color: 'var(--teal-700)' }}>
                Mission Briefing
              </span>
              <button
                type="button"
                className="mission-why-chip"
                aria-expanded={showWhyMatters}
                onClick={() => setShowWhyMatters((prev) => !prev)}
              >
                <span>Why this matters</span>
                {showWhyMatters ? (
                  <ChevronUp size={13} aria-hidden="true" />
                ) : (
                  <ChevronDown size={13} aria-hidden="true" />
                )}
              </button>
            </div>

            <p className="mission-ticket-lead">{lc.whatToDo}</p>

            {showWhyMatters ? (
              <div className="mission-why-drawer">
                <p
                  style={{
                    fontSize: '15.5px',
                    color: '#1E293B',
                    lineHeight: 1.6,
                  }}
                >
                  {lc.whyMatters}
                </p>
                <p
                  style={{
                    fontSize: '14.5px',
                    color: '#334155',
                    marginTop: '8px',
                    lineHeight: 1.55,
                  }}
                >
                  Unit focus: {unit.summary}
                </p>
              </div>
            ) : null}

            {urduSupport ? <UrduGloss text={lc.urduIntro} /> : null}

            {lc.scenario ? (
              <div className="scenario-badge-strip">
                <div className="scenario-mini-pill">
                  <MapPin size={14} aria-hidden="true" />
                  <div>
                    <span className="scenario-mini-label">Setting</span>
                    <span className="scenario-mini-val">
                      {lc.scenario.setting}
                    </span>
                  </div>
                </div>
                <div className="scenario-mini-pill">
                  <UserCheck size={14} aria-hidden="true" />
                  <div>
                    <span className="scenario-mini-label">Your Role</span>
                    <span className="scenario-mini-val">
                      {lc.scenario.role}
                    </span>
                  </div>
                </div>
                <div className="scenario-mini-pill">
                  <Target size={14} aria-hidden="true" />
                  <div>
                    <span className="scenario-mini-label">Goal</span>
                    <span className="scenario-mini-val">
                      {lc.scenario.goal}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* Optional Spiral Recall Booster Card (additive — never blocks Step 1 pass) */}
          {lc.spiralReview ? (
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '14px',
                background: 'linear-gradient(180deg, #F0FDF4 0%, #ECFDF5 100%)',
                border: '1.5px solid #A7F3D0',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <Sparkles
                    size={15}
                    style={{ color: 'var(--emerald-700)' }}
                    aria-hidden="true"
                  />
                  <strong
                    style={{ fontSize: '14.5px', color: 'var(--emerald-700)' }}
                  >
                    Quick Recall from Earlier Unit
                  </strong>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-expanded={showSpiralHint}
                  onClick={() => setShowSpiralHint((prev) => !prev)}
                >
                  {showSpiralHint ? (
                    <>
                      <EyeOff size={13} aria-hidden="true" />
                      <span>Hide Hint</span>
                    </>
                  ) : (
                    <>
                      <Eye size={13} aria-hidden="true" />
                      <span>Show Hint</span>
                    </>
                  )}
                </button>
              </div>
              <p
                style={{
                  fontSize: '15px',
                  color: '#0F172A',
                  lineHeight: 1.55,
                  margin: 0,
                }}
              >
                {lc.spiralReview.prompt}
              </p>
              {showSpiralHint ? (
                <div
                  role="status"
                  style={{
                    padding: '9px 12px',
                    borderRadius: '10px',
                    background: '#FFFFFF',
                    border: '1px solid #A7F3D0',
                    color: '#065F46',
                    fontSize: '14.5px',
                    lineHeight: 1.5,
                  }}
                >
                  <strong>Recall hint:</strong> {lc.spiralReview.answerHint}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Tap-to-Flip Spot the Slip Challenge Card */}
          {lc.spotTheSlip ? (
            <div
              data-tour="step1-spot-slip"
              className={`flip-slip-card ${slipExpanded ? 'is-flipped' : ''}`}
            >
              <div className="flip-slip-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <Sparkles
                    size={15}
                    style={{ color: 'var(--amber-700)' }}
                    aria-hidden="true"
                  />
                  <strong style={{ fontSize: '15.5px', color: 'var(--amber-700)' }}>
                    Spot the Slip
                  </strong>
                  {slipRevealedEver ? (
                    <span className="badge badge-emerald">
                      <Check size={11} aria-hidden="true" />
                      <span>Reviewed</span>
                    </span>
                  ) : null}
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-expanded={slipExpanded}
                  onClick={handleToggleSpotSlip}
                >
                  {slipExpanded ? (
                    <>
                      <EyeOff size={14} aria-hidden="true" />
                      <span>Hide Natural Fix</span>
                    </>
                  ) : (
                    <>
                      <Eye size={14} aria-hidden="true" />
                      <span>Reveal Natural Fix</span>
                    </>
                  )}
                </button>
              </div>

              <p
                style={{
                  fontSize: '15.5px',
                  color: '#1E293B',
                  lineHeight: 1.55,
                  marginBottom: '10px',
                }}
              >
                {lc.spotTheSlip.prompt}
              </p>

              <div className="flip-slip-front">
                <span className="flip-slip-tag is-slip">Awkward Slip</span>
                <span>&ldquo;{lc.spotTheSlip.slipSentence}&rdquo;</span>
              </div>

              {slipExpanded ? (
                <div className="flip-slip-back" role="status">
                  <div className="flip-slip-back-top">
                    <span className="flip-slip-tag is-fix">Natural English</span>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        isSlipFixPlaying ? 'btn-outline-teal' : 'btn-secondary'
                      }`}
                      style={{
                        padding: '6px 13px',
                        minHeight: '38px',
                        fontSize: '14px',
                        fontWeight: 700,
                      }}
                      disabled={isRecording}
                      onClick={() =>
                        handleHearNaturalFix(lc.spotTheSlip!.correctedSentence)
                      }
                    >
                      {isSlipFixPlaying ? (
                        <Square size={12} aria-hidden="true" />
                      ) : (
                        <Volume2 size={13} aria-hidden="true" />
                      )}
                      <span>
                        {isSlipFixPlaying ? 'Stop' : 'Hear Natural Fix'}
                      </span>
                    </button>
                  </div>
                  <div className="flip-slip-corrected">
                    &ldquo;{lc.spotTheSlip.correctedSentence}&rdquo;
                  </div>
                  <p
                    style={{
                      fontSize: '15px',
                      color: '#1E293B',
                      lineHeight: 1.55,
                      marginTop: '8px',
                    }}
                  >
                    <strong>Why it works:</strong> {lc.spotTheSlip.why}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* RIGHT COLUMN — Face-to-Face Coach 15-Second Voice Stage */}
        <div
          data-tour="step1-warmup-stage"
          className={`voice-coach-stage ${isRecording ? 'is-recording' : ''} ${
            warmupDone ? 'is-mastered' : ''
          }`}
        >
          <div className="voice-coach-stage-top">
            <strong style={{ fontSize: '15.5px', color: 'var(--teal-700)' }}>
              Quick 15-Second Spoken Warm-Up
            </strong>
            {warmupDone ? (
              <span className="badge badge-emerald">
                <Check size={13} aria-hidden="true" />
                <span>Mastered (+10 XP)</span>
              </span>
            ) : (
              <span className="badge badge-teal">Verified Speech</span>
            )}
          </div>

          <div className="voice-coach-avatar-well">
            <SpeakUpCoachAvatar
              size={76}
              variant={coachVariant}
              isRecording={isRecording}
              isSpeaking={isSlipFixPlaying}
            />
            <div className="voice-coach-timer-meta">
              <span
                className={`mono voice-coach-clock ${
                  isRecording ? 'is-recording' : ''
                }`}
              >
                00:{String(secondsLeft).padStart(2, '0')}
              </span>
              <span className="voice-coach-clock-sub">
                {isRecording
                  ? `${elapsedPct}% elapsed · speak naturally`
                  : 'Target: ≥ 5s & ≥ 8 words'}
              </span>
            </div>
          </div>

          <p className="voice-coach-prompt">
            Say 1–2 full sentences aloud right now: <em>{lc.speakPrompt}</em>
          </p>

          {/* Active Cobalt Recording Banner + Live 16-Segment AnalyserNode Meter */}
          {isRecording ? (
            <div
              className="live-stt-bubble"
              role="status"
              aria-live="polite"
              style={{
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  width: '100%',
                  flexWrap: 'wrap',
                }}
              >
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <span
                    className="live-dot"
                    style={{ marginTop: 0 }}
                    aria-hidden="true"
                  />
                  <strong
                    style={{ fontSize: '14.5px', color: 'var(--cobalt-700)' }}
                  >
                    Listening to your 15-second warm-up…
                  </strong>
                </div>
                <span
                  className="recording-status-pill mono"
                  style={{ fontWeight: 700 }}
                >
                  00:{String(secondsLeft).padStart(2, '0')}
                </span>
              </div>

              <div
                className="studio-meter-track"
                style={{ width: '100%' }}
                role="meter"
                aria-label="Warm-up microphone input level"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(
                  (meterBars.reduce((sum, v) => sum + v, 0) /
                    Math.max(1, meterBars.length)) *
                    100
                )}
              >
                {meterBars.map((level, idx) => {
                  const lit = level > 0.08;
                  const scaleY = lit ? Math.max(0.25, Math.min(1, level)) : 0.22;
                  return (
                    <div
                      key={idx}
                      className={`studio-meter-seg ${lit ? 'recording-lit' : ''}`}
                      style={{ transform: `scaleY(${scaleY.toFixed(2)})` }}
                    />
                  );
                })}
              </div>
            </div>
          ) : null}

          {isUploadError && errorMsg ? (
            <div
              role="alert"
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'var(--crimson-50)',
                border: '1px solid var(--crimson-200)',
                color: 'var(--crimson-700)',
                fontSize: '14.5px',
                lineHeight: 1.5,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <span>{errorMsg}</span>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {hasRecoverableBlob ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleRetryUpload}
                  >
                    <RefreshCw size={13} aria-hidden="true" />
                    <span>Retry Upload</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleRecordAgain}
                >
                  <Mic size={13} aria-hidden="true" />
                  <span>Record Again</span>
                </button>
              </div>
            </div>
          ) : null}

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {isRecording ? (
              <>
                <button
                  type="button"
                  className="btn"
                  style={{
                    background: 'var(--cobalt-600)',
                    color: '#FFFFFF',
                    flex: '1 1 180px',
                  }}
                  disabled={isVerifying || saving}
                  onClick={() => void handleFinishRecording()}
                >
                  <Square size={14} aria-hidden="true" />
                  <span>Finish &amp; Verify Warm-Up</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCancel}
                >
                  <X size={14} aria-hidden="true" />
                  <span>Cancel</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className={`btn ${warmupDone ? 'btn-secondary' : 'btn-primary'}`}
                style={{ width: '100%' }}
                disabled={isVerifying || saving}
                onClick={() => void handleStartWarmUp()}
              >
                {isVerifying || saving ? (
                  <>
                    <Loader2
                      size={15}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    <span>
                      {isVerifying ? 'Verifying Speech…' : 'Saving Warm-Up…'}
                    </span>
                  </>
                ) : (
                  <>
                    <Mic size={15} aria-hidden="true" />
                    <span>
                      {warmupDone
                        ? 'Try Warm-Up Again'
                        : hasAttempted
                          ? 'Record Warm-Up Again'
                          : 'Record 15-Sec Warm-Up'}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>

          {transcriptPreview && !isRecording && !isVerifying ? (
            <div
              role={
                !warmupDone && !effectiveEvaluation.passed ? 'alert' : 'status'
              }
              style={{
                padding: '9px 12px',
                borderRadius: '10px',
                background:
                  !warmupDone && !effectiveEvaluation.passed
                    ? 'var(--crimson-50)'
                    : '#FFFFFF',
                border: `1px solid ${
                  !warmupDone && !effectiveEvaluation.passed
                    ? 'var(--crimson-200)'
                    : 'var(--border-subtle)'
                }`,
                fontSize: '14.5px',
                lineHeight: 1.55,
                color:
                  !warmupDone && !effectiveEvaluation.passed
                    ? 'var(--crimson-700)'
                    : '#1E293B',
              }}
            >
              <strong>
                What we heard ({lastAttempt?.verifiedDurationSec}s):
              </strong>{' '}
              <span style={{ fontStyle: 'italic' }}>
                &ldquo;{transcriptPreview}&rdquo;
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
