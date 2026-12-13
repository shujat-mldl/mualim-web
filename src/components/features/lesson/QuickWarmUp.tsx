'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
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
  X,
} from 'lucide-react';
import { MasteryCriteriaBar } from '@/components/features/lesson/MasteryCriteriaBar';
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
import { stopSpeechPlayback } from '@/lib/speech/tts';
import type { CurriculumLesson, CurriculumUnit } from '@/types/domain';

interface QuickWarmUpProps {
  unit: CurriculumUnit;
  lesson: CurriculumLesson;
  urduSupport: boolean;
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

export function QuickWarmUp({
  unit,
  lesson,
  urduSupport,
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
  const [lastAttempt, setLastAttempt] = useState<WarmUpAttempt | null>(null);
  const [hasAttempted, setHasAttempted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasRecoverableBlob, setHasRecoverableBlob] = useState(false);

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

  const transcriptPreview = lastAttempt?.transcript
    ? lastAttempt.transcript.length > 180
      ? `${lastAttempt.transcript.slice(0, 177).trimEnd()}…`
      : lastAttempt.transcript
    : null;

  return (
    <>
      <div className="instruction-strip">
        <div className="instruction-strip-title">
          Step 1 · Goal &amp; 15-Second Spoken Warm-Up
        </div>
        <div className="instruction-strip-text">{lc.whatToDo}</div>
      </div>

      <MasteryCriteriaBar
        title="Step 1 Pass Criteria"
        checks={effectiveEvaluation.checks}
        passed={warmupDone || effectiveEvaluation.passed}
        coachingHint={effectiveEvaluation.coachingHint}
        showHint={hasAttempted && !warmupDone}
      />

      <h2
        style={{
          fontSize: '21px',
          fontWeight: 800,
          marginBottom: '8px',
        }}
      >
        {lesson.title}
      </h2>
      <p
        style={{
          color: 'var(--ink-700)',
          fontSize: '14.5px',
          maxWidth: '760px',
        }}
      >
        {unit.summary}
      </p>

      {urduSupport ? <UrduGloss text={lc.urduIntro} /> : null}

      {/* Real-World Scenario Card (Milestone 6A optional) */}
      {lc.scenario ? (
        <div
          className="mualim-card"
          style={{
            marginTop: '16px',
            background: 'var(--surface-muted)',
            padding: '15px 18px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              marginBottom: '10px',
              flexWrap: 'wrap',
            }}
          >
            <strong
              style={{
                fontSize: '12.5px',
                color: 'var(--teal-700)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Real-World Scenario
            </strong>
            <span className="badge badge-teal">Context</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
            }}
          >
            <div
              style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}
            >
              <MapPin
                size={15}
                style={{
                  color: 'var(--teal-700)',
                  marginTop: '2px',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
              <div>
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--ink-500)',
                  }}
                >
                  Setting
                </div>
                <div style={{ fontSize: '13.5px', color: 'var(--ink-900)' }}>
                  {lc.scenario.setting}
                </div>
              </div>
            </div>

            <div
              style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}
            >
              <UserCheck
                size={15}
                style={{
                  color: 'var(--teal-700)',
                  marginTop: '2px',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
              <div>
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--ink-500)',
                  }}
                >
                  Your Role
                </div>
                <div style={{ fontSize: '13.5px', color: 'var(--ink-900)' }}>
                  {lc.scenario.role}
                </div>
              </div>
            </div>

            <div
              style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}
            >
              <Target
                size={15}
                style={{
                  color: 'var(--teal-700)',
                  marginTop: '2px',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
              <div>
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--ink-500)',
                  }}
                >
                  Goal
                </div>
                <div style={{ fontSize: '13.5px', color: 'var(--ink-900)' }}>
                  {lc.scenario.goal}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Interactive Spot the Slip Warm-Up Card (Milestone 6A optional) */}
      {lc.spotTheSlip ? (
        <div
          className="mualim-card"
          style={{
            marginTop: '14px',
            background: 'var(--amber-50)',
            borderColor: 'var(--amber-200)',
            padding: '15px 18px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
              marginBottom: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Sparkles
                size={15}
                style={{ color: 'var(--amber-700)' }}
                aria-hidden="true"
              />
              <strong style={{ fontSize: '13.5px', color: 'var(--amber-700)' }}>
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
                  <span>Hide Natural English</span>
                </>
              ) : (
                <>
                  <Eye size={14} aria-hidden="true" />
                  <span>Reveal Natural English</span>
                </>
              )}
            </button>
          </div>

          <p
            style={{
              fontSize: '13px',
              color: 'var(--ink-700)',
              marginBottom: '8px',
            }}
          >
            {lc.spotTheSlip.prompt}
          </p>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: '9px',
              background: '#FFFFFF',
              border: '1px solid var(--amber-200)',
              fontSize: '14px',
              color: 'var(--ink-900)',
              fontStyle: 'italic',
            }}
          >
            &ldquo;{lc.spotTheSlip.slipSentence}&rdquo;
          </div>

          {slipExpanded ? (
            <div
              role="status"
              style={{
                marginTop: '10px',
                padding: '11px 13px',
                borderRadius: '9px',
                background: 'var(--emerald-50)',
                border: '1px solid var(--emerald-100)',
              }}
            >
              <div
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: 'var(--emerald-700)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  marginBottom: '3px',
                }}
              >
                Natural English
              </div>
              <div
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--emerald-700)',
                }}
              >
                &ldquo;{lc.spotTheSlip.correctedSentence}&rdquo;
              </div>
              <p
                style={{
                  fontSize: '12.5px',
                  color: 'var(--ink-700)',
                  marginTop: '5px',
                }}
              >
                <strong>Why it works:</strong> {lc.spotTheSlip.why}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="grid-12" style={{ marginTop: '16px' }}>
        <div
          className="mualim-card col-7"
          style={{
            background: 'var(--teal-50)',
            borderColor: 'var(--teal-100)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '6px',
              flexWrap: 'wrap',
            }}
          >
            <strong style={{ fontSize: '13.5px', color: 'var(--teal-700)' }}>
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

          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--ink-900)',
              marginBottom: '12px',
            }}
          >
            Say 1–2 full sentences aloud right now (at least 5s &amp; 8 words):{' '}
            <em>{lc.speakPrompt}</em>
          </p>

          {/* Active Cobalt Recording Banner + Live 16-Segment AnalyserNode Meter */}
          {isRecording ? (
            <div
              className="live-stt-bubble"
              role="status"
              aria-live="polite"
              style={{
                marginBottom: '12px',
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
                    style={{ fontSize: '12.5px', color: 'var(--cobalt-700)' }}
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
                marginBottom: '12px',
                padding: '10px 12px',
                borderRadius: '9px',
                background: 'var(--crimson-50)',
                border: '1px solid var(--crimson-200)',
                color: 'var(--crimson-700)',
                fontSize: '12.5px',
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
                  className="btn btn-sm"
                  style={{
                    background: 'var(--cobalt-600)',
                    color: '#FFFFFF',
                  }}
                  disabled={isVerifying || saving}
                  onClick={() => void handleFinishRecording()}
                >
                  <Square size={14} aria-hidden="true" />
                  <span>Finish &amp; Verify Warm-Up</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCancel}
                >
                  <X size={14} aria-hidden="true" />
                  <span>Cancel</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className={`btn ${warmupDone ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                disabled={isVerifying || saving}
                onClick={() => void handleStartWarmUp()}
              >
                {isVerifying || saving ? (
                  <>
                    <Loader2
                      size={14}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    <span>
                      {isVerifying ? 'Verifying Speech…' : 'Saving Warm-Up…'}
                    </span>
                  </>
                ) : (
                  <>
                    <Mic size={14} aria-hidden="true" />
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
              role={!warmupDone && !effectiveEvaluation.passed ? 'alert' : 'status'}
              style={{
                marginTop: '12px',
                padding: '9px 12px',
                borderRadius: '9px',
                background:
                  !warmupDone && !effectiveEvaluation.passed
                    ? 'var(--crimson-50)'
                    : '#FFFFFF',
                border: `1px solid ${
                  !warmupDone && !effectiveEvaluation.passed
                    ? 'var(--crimson-200)'
                    : 'var(--border-subtle)'
                }`,
                fontSize: '12.5px',
                color:
                  !warmupDone && !effectiveEvaluation.passed
                    ? 'var(--crimson-700)'
                    : 'var(--ink-700)',
              }}
            >
              <strong>What we heard ({lastAttempt?.verifiedDurationSec}s):</strong>{' '}
              <span style={{ fontStyle: 'italic' }}>
                &ldquo;{transcriptPreview}&rdquo;
              </span>
            </div>
          ) : null}
        </div>

        <div
          className="mualim-card col-5"
          style={{ background: 'var(--surface-muted)' }}
        >
          <div
            style={{
              fontSize: '12.5px',
              fontWeight: 700,
              color: 'var(--teal-700)',
              marginBottom: '6px',
            }}
          >
            Why This Matters
          </div>
          <p style={{ fontSize: '13.5px', color: 'var(--ink-700)' }}>
            {lc.whyMatters}
          </p>
        </div>
      </div>
    </>
  );
}
