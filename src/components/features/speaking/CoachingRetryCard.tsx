'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  Award,
  Check,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { SpokenFeedbackModal } from '@/components/features/speaking/SpokenFeedbackModal';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import { subscribeLabSignOut } from '@/lib/events/student-events';
import type { PersistedCoachingCard } from '@/lib/groq/schemas';
import {
  evaluateSpokenAttempt,
  type SpokenAttemptEvaluation,
} from '@/lib/speech/spoken-feedback';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import type { MicModeDb } from '@/types/database';

interface CoachingRetryCardProps {
  sessionId: string;
  card: PersistedCoachingCard;
  micMode: MicModeDb;
  isAnotherCardRecording: boolean;
  onRecordingStateChange: (recording: boolean) => void;
  onMastered: (result: {
    cardId: string;
    xpAwarded: number;
    allRetriesMastered: boolean;
    newTotalXp?: number;
  }) => void;
}

type CardRetryState = 'idle' | 'recording' | 'processing' | 'upload_error';

const EMPTY_BARS = new Array<number>(16).fill(0);
const RETRY_API_TIMEOUT_MS = 25_000;
const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

function computeWordMatchPct(spoken: string, target: string): number {
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter((token) => token.length > 0);

  const targetWords = normalize(target);
  if (targetWords.length === 0) return 100;
  const spokenSet = new Set(normalize(spoken));
  let matched = 0;
  for (const word of targetWords) {
    if (spokenSet.has(word)) matched += 1;
  }
  return Math.round((matched / targetWords.length) * 100);
}

export function CoachingRetryCard({
  sessionId,
  card,
  micMode,
  isAnotherCardRecording,
  onRecordingStateChange,
  onMastered,
}: CoachingRetryCardProps) {
  const { showToast } = useToast();
  const [retryState, setRetryState] = useState<CardRetryState>('idle');
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_BARS);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasRecoverableBlob, setHasRecoverableBlob] = useState(false);
  const [lastRetryTranscript, setLastRetryTranscript] = useState<string | null>(
    null
  );
  const [retryAudioUrl, setRetryAudioUrl] = useState<string | null>(null);
  const [isPlayingRetry, setIsPlayingRetry] = useState(false);
  const [activeModelRate, setActiveModelRate] = useState<0.85 | 1.0 | null>(
    null
  );
  const [earnedRetryXp, setEarnedRetryXp] = useState<number>(0);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [modalEvaluation, setModalEvaluation] =
    useState<SpokenAttemptEvaluation | null>(null);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const holdStartMsRef = useRef<number>(0);
  const keyboardHoldActiveRef = useRef(false);
  const createdAudioUrlsRef = useRef<Set<string>>(new Set());
  const retryAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const getRecorder = useCallback((): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  }, []);

  const stopRetryAudioPlayback = useCallback(() => {
    const audio = retryAudioRef.current;
    retryAudioRef.current = null;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore audio pause/reset errors.
      }
    }
    setIsPlayingRetry(false);
  }, []);

  const revokeAllRetryAudioUrls = useCallback(() => {
    stopRetryAudioPlayback();
    if (
      typeof URL !== 'undefined' &&
      typeof URL.revokeObjectURL === 'function'
    ) {
      for (const url of createdAudioUrlsRef.current) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore already-revoked object URLs.
        }
      }
    }
    createdAudioUrlsRef.current.clear();
  }, [stopRetryAudioPlayback]);

  // Deterministic mic hardware & in-memory blob URL cleanup on unmount and Shared Lab sign-out
  useEffect(() => {
    const releaseMedia = () => {
      recorderRef.current?.cancel();
      recorderRef.current?.clearLastBlob();
      stopSpeechPlayback();
      revokeAllRetryAudioUrls();
    };

    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseMedia();
      setHasRecoverableBlob(false);
      setRetryAudioUrl(null);
      setLastRetryTranscript(null);
      setFeedbackModalOpen(false);
      setModalEvaluation(null);
      setMeterBars(EMPTY_BARS);
      setRetryState('idle');
      onRecordingStateChange(false);
    });

    return () => {
      unsubscribeSignOut();
      releaseMedia();
    };
  }, [onRecordingStateChange, revokeAllRetryAudioUrls]);

  const isModelLoading =
    ttsSnapshot.phase === 'loading' &&
    ttsSnapshot.activeText === card.improvedText.trim();
  const isModelPlaying =
    ttsSnapshot.phase === 'playing' &&
    ttsSnapshot.activeText === card.improvedText.trim();
  const isModelActive = isModelLoading || isModelPlaying;
  const isSlowActive = isModelActive && activeModelRate === 0.85;
  const isNaturalActive = isModelActive && activeModelRate === 1.0;

  function handleHearModelAtRate(rate: 0.85 | 1.0) {
    if (isModelActive && activeModelRate === rate) {
      stopSpeechPlayback();
      setActiveModelRate(null);
      return;
    }
    stopRetryAudioPlayback();
    setActiveModelRate(rate);
    const ok = speakEnglishText(card.improvedText, rate);
    if (!ok) {
      setActiveModelRate(null);
      showToast(
        'Audio playback is unavailable in this browser — read the recommended sentence aloud.',
        'warn'
      );
    }
  }

  function handleTogglePlayRetry() {
    if (!retryAudioUrl) return;

    if (isPlayingRetry) {
      stopRetryAudioPlayback();
      return;
    }

    stopSpeechPlayback();
    stopRetryAudioPlayback();

    if (typeof Audio === 'undefined') {
      showToast('Audio playback is unavailable in this browser.', 'warn');
      return;
    }

    const audio = new Audio(retryAudioUrl);
    retryAudioRef.current = audio;
    setIsPlayingRetry(true);

    audio.onended = () => {
      if (retryAudioRef.current === audio) {
        retryAudioRef.current = null;
        setIsPlayingRetry(false);
      }
    };

    audio.onerror = () => {
      if (retryAudioRef.current === audio) {
        retryAudioRef.current = null;
        setIsPlayingRetry(false);
      }
      showToast('Could not replay your recorded retry in this browser.', 'warn');
    };

    void audio.play().catch(() => {
      if (retryAudioRef.current === audio) {
        retryAudioRef.current = null;
        setIsPlayingRetry(false);
      }
      showToast('Could not replay your recorded retry in this browser.', 'warn');
    });
  }

  const submitVerifiedRetry = useCallback(
    async (verifiedTranscript: string, audioUrlToKeep: string | null) => {
      try {
        const retryController = new AbortController();
        const retryTimeoutId = window.setTimeout(
          () => retryController.abort(),
          RETRY_API_TIMEOUT_MS
        );

        let retryRes: Response;
        try {
          retryRes = await fetch('/api/speaking/retry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: retryController.signal,
            body: JSON.stringify({
              sessionId,
              cardId: card.id,
              retryTranscript: verifiedTranscript,
            }),
          });
        } finally {
          window.clearTimeout(retryTimeoutId);
        }

        const retryData = (await retryRes.json()) as
          | {
              error?: string;
              cardId?: string;
              retried?: boolean;
              xpAwarded?: number;
              allRetriesMastered?: boolean;
              newTotalXp?: number;
            }
          | undefined;

        if (!retryRes.ok || !retryData?.retried) {
          setErrorMsg(
            retryData?.error ??
              'Could not save your retry right now. Click Retry Upload to try again.'
          );
          setRetryState('upload_error');
          return;
        }

        recorderRef.current?.clearLastBlob();
        setHasRecoverableBlob(false);
        setRetryAudioUrl(audioUrlToKeep);
        setLastRetryTranscript(verifiedTranscript);
        setNotice(null);
        setRetryState('idle');

        const xp = retryData.xpAwarded ?? 0;
        if (xp > 0) {
          setEarnedRetryXp(xp);
        }
        onMastered({
          cardId: card.id,
          xpAwarded: xp,
          allRetriesMastered: Boolean(retryData.allRetriesMastered),
          newTotalXp: retryData.newTotalXp,
        });

        showToast(
          xp > 0
            ? `Great retry! Mastered (+${xp} Fluency XP)`
            : 'Great retry practice!',
          'success'
        );
      } catch {
        setErrorMsg(
          'School Wi-Fi dropped during upload. Your recording is still preserved — click Retry Upload.'
        );
        setRetryState('upload_error');
      }
    },
    [card.id, onMastered, sessionId, showToast]
  );

  const uploadAndSubmitRetry = useCallback(
    async (recording: RecordedAudioResult) => {
      setRetryState('processing');
      setErrorMsg(null);
      setNotice(null);

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File([recording.blob], `retry-${card.id}.${extension}`, {
          type: recording.mimeType || 'audio/webm',
        });

        const formData = new FormData();
        formData.append('audio', file);
        formData.append(
          'clientDurationSec',
          String(Math.max(1, recording.durationSec))
        );
        formData.append('previewTargetText', card.improvedText.trim());

        const transcribeController = new AbortController();
        const transcribeTimeoutId = window.setTimeout(
          () => transcribeController.abort(),
          RETRY_API_TIMEOUT_MS
        );

        let transcribeRes: Response;
        try {
          transcribeRes = await fetch('/api/speaking/transcribe', {
            method: 'POST',
            body: formData,
            signal: transcribeController.signal,
          });
        } finally {
          window.clearTimeout(transcribeTimeoutId);
        }

        const transcribeData = (await transcribeRes.json()) as
          | {
              error?: string;
              transcript?: string;
              verifiedDurationSec?: number;
            }
          | undefined;

        if (!transcribeRes.ok) {
          setErrorMsg(
            transcribeData?.error ??
              'Upload failed on school Wi-Fi. Your retry audio is saved — click Retry Upload.'
          );
          setRetryState('upload_error');
          return;
        }

        const transcript = (transcribeData?.transcript ?? '').trim();
        const verifiedDurationSec = transcribeData?.verifiedDurationSec ?? 0;

        revokeAllRetryAudioUrls();
        let nextRetryAudioUrl: string | null = null;
        if (
          recording.blob.size > 0 &&
          typeof URL !== 'undefined' &&
          typeof URL.createObjectURL === 'function'
        ) {
          nextRetryAudioUrl = URL.createObjectURL(recording.blob);
          createdAudioUrlsRef.current.add(nextRetryAudioUrl);
        }
        setRetryAudioUrl(nextRetryAudioUrl);

        const evaluation = evaluateSpokenAttempt({
          targetText: card.improvedText,
          transcript: verifiedDurationSec > 0 ? transcript : '',
          mode: 'sentence',
        });

        if (!evaluation.isGood) {
          recorderRef.current?.clearLastBlob();
          setHasRecoverableBlob(false);
          setLastRetryTranscript(transcript || null);
          setNotice(evaluation.coachingHeadline);
          setModalEvaluation(evaluation);
          setFeedbackModalOpen(true);
          setRetryState('idle');
          return;
        }

        await submitVerifiedRetry(transcript, nextRetryAudioUrl);
      } catch {
        setErrorMsg(
          'School Wi-Fi dropped during upload. Your recording is still preserved — click Retry Upload.'
        );
        setRetryState('upload_error');
      }
    },
    [
      card.id,
      card.improvedText,
      revokeAllRetryAudioUrls,
      submitVerifiedRetry,
    ]
  );

  const handleStartRecording = useCallback(async () => {
    if (isAnotherCardRecording || retryState === 'processing') return;

    stopSpeechPlayback();
    stopRetryAudioPlayback();
    setErrorMsg(null);
    setNotice(null);
    setMeterBars(EMPTY_BARS);

    try {
      const recorder = getRecorder();
      await recorder.start({
        onLevels: (frame) => setMeterBars(frame.bars),
      });
      holdStartMsRef.current = Date.now();
      setRetryState('recording');
      onRecordingStateChange(true);
    } catch (error) {
      recorderRef.current?.cancel();
      setMeterBars(EMPTY_BARS);
      onRecordingStateChange(false);
      setErrorMsg(mapAudioError(error));
      setRetryState('upload_error');
    }
  }, [
    getRecorder,
    isAnotherCardRecording,
    onRecordingStateChange,
    retryState,
    stopRetryAudioPlayback,
  ]);

  const handleStopRecording = useCallback(
    async (enforceHoldMinimum: boolean) => {
      const recorder = recorderRef.current;
      if (!recorder || !recorder.isRecording()) return;

      const heldMs = holdStartMsRef.current
        ? Date.now() - holdStartMsRef.current
        : 0;
      holdStartMsRef.current = 0;
      setMeterBars(EMPTY_BARS);
      onRecordingStateChange(false);

      if (enforceHoldMinimum && heldMs < 2000) {
        recorder.cancel();
        setRetryState('idle');
        showToast(
          'Hold the button for at least 2 seconds while speaking the full sentence.',
          'warn'
        );
        return;
      }

      try {
        const result = await recorder.stop();
        setHasRecoverableBlob(true);
        await uploadAndSubmitRetry(result);
      } catch (error) {
        recorderRef.current?.cancel();
        setErrorMsg(mapAudioError(error));
        setRetryState('upload_error');
      }
    },
    [onRecordingStateChange, showToast, uploadAndSubmitRetry]
  );

  function handleCancelRecording() {
    recorderRef.current?.cancel();
    setMeterBars(EMPTY_BARS);
    onRecordingStateChange(false);
    setRetryState('idle');
  }

  function handleRetryUpload() {
    const lastBlob = recorderRef.current?.getLastBlob();
    if (lastBlob) {
      void uploadAndSubmitRetry(lastBlob);
      return;
    }
    setErrorMsg(null);
    setRetryState('idle');
  }

  const isRecording = retryState === 'recording';
  const isProcessing = retryState === 'processing';
  const disabled = isAnotherCardRecording || isProcessing;
  const wordMatchPct = lastRetryTranscript
    ? computeWordMatchPct(lastRetryTranscript, card.improvedText)
    : null;

  return (
    <article
      className={`coaching-card ${card.retried ? 'mastered' : ''} ${isRecording ? 'is-recording' : ''}`}
    >
      {/* Card Header: Focus Area, Title & Trophy Badge */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span
            className={`badge ${card.retried ? 'badge-emerald' : 'badge-amber'}`}
          >
            {card.focusArea}
          </span>
          <h3 style={{ fontSize: '15.5px', fontWeight: 700, marginTop: '6px' }}>
            {card.title}
          </h3>
        </div>

        {card.retried ? (
          <span className="badge badge-emerald">
            <Award size={13} aria-hidden="true" />
            <span>
              {earnedRetryXp > 0
                ? `Mastered (+${earnedRetryXp} XP)`
                : 'Mastered (+10 XP)'}
            </span>
          </span>
        ) : null}
      </div>

      {/* Side-by-Side Voice-Duel Comparison Stage */}
      <div className="voice-duel-grid">
        <div
          className="voice-duel-panel coaching-step-box original"
          aria-label="What you said during your session"
        >
          <div className="voice-duel-panel-head">
            <div className="coaching-step-label" style={{ margin: 0 }}>
              1. What You Said
            </div>
            <span className="badge badge-amber" style={{ fontSize: '10.5px' }}>
              Area to Polish
            </span>
          </div>
          <div style={{ fontSize: '14px', color: 'var(--ink-900)' }}>
            <span className="sr-only">Original spoken phrase: </span>
            &ldquo;{card.originalText}&rdquo;
          </div>
          <div
            style={{
              fontSize: '12.5px',
              color: 'var(--ink-700)',
              marginTop: '8px',
            }}
          >
            <strong>What to notice:</strong> {card.mistakeSummary}
          </div>
        </div>

        <div
          className="voice-duel-panel coaching-step-box improved"
          aria-label="Recommended improved phrasing"
        >
          <div className="voice-duel-panel-head">
            <div className="coaching-step-label" style={{ margin: 0 }}>
              2. Try Saying It Like This
            </div>
            <span className="badge badge-emerald" style={{ fontSize: '10.5px' }}>
              Coach Target
            </span>
          </div>
          <div
            style={{
              fontSize: '14.5px',
              fontWeight: 700,
              color: 'var(--emerald-700)',
              lineHeight: 1.45,
            }}
          >
            <span className="sr-only">Recommended phrasing: </span>
            &ldquo;{card.improvedText}&rdquo;
          </div>
          <div
            style={{
              fontSize: '12.5px',
              color: 'var(--ink-700)',
              marginTop: '8px',
            }}
          >
            <strong>Why it helps:</strong> {card.explanation}
          </div>

          <div
            className="voice-duel-audio-pills"
            role="group"
            aria-label="Coach model audio comparison"
          >
            <button
              type="button"
              className={`btn ${isSlowActive ? 'btn-outline-teal' : 'btn-secondary'} btn-sm`}
              style={{ padding: '4px 10px', fontSize: '11.5px' }}
              aria-label="Listen to model at 0.85x Slow speed"
              aria-pressed={isSlowActive}
              onClick={() => handleHearModelAtRate(0.85)}
            >
              {isSlowActive && isModelLoading ? (
                <Loader2
                  size={12}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : isSlowActive && isModelPlaying ? (
                <Square size={11} aria-hidden="true" />
              ) : (
                <Volume2 size={12} aria-hidden="true" />
              )}
              <span>{isSlowActive ? 'Stop 0.85x' : '0.85x Slow'}</span>
            </button>

            <button
              type="button"
              className={`btn ${isNaturalActive ? 'btn-outline-teal' : 'btn-secondary'} btn-sm`}
              style={{ padding: '4px 10px', fontSize: '11.5px' }}
              aria-label="Listen to model at 1.0x Natural speed"
              aria-pressed={isNaturalActive}
              onClick={() => handleHearModelAtRate(1.0)}
            >
              {isNaturalActive && isModelLoading ? (
                <Loader2
                  size={12}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : isNaturalActive && isModelPlaying ? (
                <Square size={11} aria-hidden="true" />
              ) : (
                <Volume2 size={12} aria-hidden="true" />
              )}
              <span>{isNaturalActive ? 'Stop 1.0x' : '1.0x Natural'}</span>
            </button>

            {retryAudioUrl ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ padding: '4px 10px', fontSize: '11.5px' }}
                aria-pressed={isPlayingRetry}
                aria-label={
                  isPlayingRetry
                    ? 'Stop playing your recorded retry'
                    : 'Play your recorded retry to compare with the model'
                }
                onClick={handleTogglePlayRetry}
              >
                {isPlayingRetry ? (
                  <>
                    <Square size={11} aria-hidden="true" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Play size={11} aria-hidden="true" />
                    <span>Play My Retry</span>
                  </>
                )}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Step 4: Active Recording Pulse + Live 16-Segment Cobalt Meter */}
      {isRecording ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginBottom: '10px',
          }}
        >
          <div className="retry-pulse-bar" role="status" aria-live="polite">
            <span
              className="live-dot"
              style={{ marginTop: 0 }}
              aria-hidden="true"
            />
            <span>
              Listening to your improved sentence…{' '}
              {micMode === 'hold'
                ? 'release when finished.'
                : 'click Stop when finished.'}
            </span>
          </div>

          <div
            className="studio-meter-track"
            role="meter"
            aria-label="Retry microphone input level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(
              (meterBars.reduce((s, v) => s + v, 0) /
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

      {notice ? (
        <div
          role="alert"
          style={{
            padding: '8px 12px',
            borderRadius: '9px',
            background: 'var(--crimson-50)',
            border: '1px solid var(--crimson-200)',
            color: 'var(--crimson-700)',
            fontSize: '12.5px',
            marginBottom: '10px',
          }}
        >
          {notice}
        </div>
      ) : null}

      {retryState === 'upload_error' && errorMsg ? (
        <div
          role="alert"
          style={{
            padding: '9px 12px',
            borderRadius: '9px',
            background: 'var(--crimson-50)',
            border: '1px solid var(--crimson-200)',
            color: 'var(--crimson-700)',
            fontSize: '12.5px',
            marginBottom: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <span>{errorMsg}</span>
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
        </div>
      ) : null}

      {lastRetryTranscript ? (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'var(--emerald-50)',
            border: '1px solid var(--emerald-100)',
            color: 'var(--emerald-700)',
            fontSize: '12.5px',
            marginBottom: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <span>
            <strong>Your retry:</strong> &ldquo;{lastRetryTranscript}&rdquo;
          </span>
          {wordMatchPct !== null ? (
            <span className="badge badge-emerald" style={{ fontSize: '11px' }}>
              <Check size={12} aria-hidden="true" />
              <span>
                {wordMatchPct >= 75
                  ? `Strong match (${wordMatchPct}%)`
                  : `${wordMatchPct}% target words matched`}
              </span>
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Say It Aloud Retry Action Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          paddingTop: '10px',
          borderTop: '1px solid var(--border-subtle)',
          marginTop: '6px',
        }}
      >
        <div style={{ fontSize: '12.5px', color: 'var(--ink-500)' }}>
          {card.retried
            ? 'Mastered! You can practice saying it again anytime.'
            : 'Speak the recommended phrasing aloud to earn +35 Fluency XP.'}
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {isRecording ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleCancelRecording}
            >
              <X size={14} aria-hidden="true" />
              <span>Cancel</span>
            </button>
          ) : null}

          {micMode === 'hold' ? (
            <button
              type="button"
              className={`btn btn-sm ${!isRecording && card.retried ? 'btn-secondary' : ''}`}
              style={
                isRecording
                  ? { background: 'var(--cobalt-600)', color: '#FFFFFF' }
                  : card.retried
                    ? undefined
                    : { background: 'var(--emerald-600)', color: '#FFFFFF' }
              }
              disabled={disabled}
              onPointerDown={(event) => {
                if (disabled || isRecording) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                void handleStartRecording();
              }}
              onPointerUp={() => void handleStopRecording(true)}
              onPointerCancel={() => void handleStopRecording(true)}
              onKeyDown={(event) => {
                if (
                  !disabled &&
                  !isRecording &&
                  !event.repeat &&
                  (event.key === ' ' || event.key === 'Enter')
                ) {
                  event.preventDefault();
                  keyboardHoldActiveRef.current = true;
                  void handleStartRecording();
                }
              }}
              onKeyUp={(event) => {
                if (
                  keyboardHoldActiveRef.current &&
                  (event.key === ' ' || event.key === 'Enter')
                ) {
                  event.preventDefault();
                  keyboardHoldActiveRef.current = false;
                  void handleStopRecording(true);
                }
              }}
              onBlur={() => {
                if (keyboardHoldActiveRef.current && isRecording) {
                  keyboardHoldActiveRef.current = false;
                  void handleStopRecording(true);
                }
              }}
            >
              {isProcessing ? (
                <>
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  <span>Checking…</span>
                </>
              ) : isRecording ? (
                <>
                  <Mic size={14} aria-hidden="true" />
                  <span>Release to Check</span>
                </>
              ) : (
                <>
                  <Mic size={14} aria-hidden="true" />
                  <span>
                    {card.retried ? 'Hold to Say Again' : 'Hold to Say Aloud'}
                  </span>
                </>
              )}
            </button>
          ) : isRecording ? (
            <button
              type="button"
              className="btn btn-sm"
              style={{
                background: 'var(--cobalt-600)',
                color: '#FFFFFF',
              }}
              onClick={() => void handleStopRecording(false)}
            >
              <Square size={14} aria-hidden="true" />
              <span>Stop &amp; Check</span>
            </button>
          ) : (
            <button
              type="button"
              className={`btn btn-sm ${card.retried ? 'btn-secondary' : ''}`}
              style={
                card.retried
                  ? undefined
                  : { background: 'var(--emerald-600)', color: '#FFFFFF' }
              }
              disabled={disabled}
              onClick={() => void handleStartRecording()}
            >
              {isProcessing ? (
                <>
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  <span>Checking…</span>
                </>
              ) : (
                <>
                  <Mic size={14} aria-hidden="true" />
                  <span>
                    {card.retried ? 'Say It Again' : 'Try Saying It Again'}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
      <SpokenFeedbackModal
        open={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        targetText={card.improvedText}
        mode="sentence"
        contextLabel={`Coaching Retry · ${card.focusArea}`}
        initialEvaluation={modalEvaluation}
        initialStudentAudioUrl={retryAudioUrl}
        onMastered={async ({
          transcript: retryTranscript,
          studentAudioUrl: retryStudentUrl,
        }) => {
          setFeedbackModalOpen(false);
          setRetryState('processing');
          await submitVerifiedRetry(
            retryTranscript,
            retryAudioUrl ?? retryStudentUrl
          );
        }}
      />
    </article>
  );
}
