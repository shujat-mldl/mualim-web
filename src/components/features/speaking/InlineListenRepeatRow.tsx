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
import {
  dispatchActiveMediaPing,
  subscribeLabSignOut,
} from '@/lib/events/student-events';
import type { TtsVoice } from '@/lib/groq/schemas';
import {
  evaluateSpokenAttempt,
  type SpokenAttemptEvaluation,
  type SpokenEvaluationMode,
  type SpokenPronunciationHint,
} from '@/lib/speech/spoken-feedback';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';

export interface InlineListenRepeatRowProps {
  targetText: string;
  mode?: SpokenEvaluationMode;
  requiredPhrase?: string;
  pronunciationHints?: readonly SpokenPronunciationHint[];
  voice?: string;
  contextLabel?: string;
  compact?: boolean;
  showSlowButton?: boolean;
  defaultRate?: number;
  listenLabel?: string;
  slowLabel?: string;
  repeatLabel?: string;
  listenAriaLabel?: string;
  slowAriaLabel?: string;
  repeatAriaLabel?: string;
  disabled?: boolean;
  verifiedLabel?: string;
  xpBadgeText?: string;
  isVerifiedExternal?: boolean;
  onListen?: (rate: number) => void;
  onVerified?: (payload: {
    transcript: string;
    evaluation: SpokenAttemptEvaluation;
  }) => void | Promise<void>;
  onAttemptEvaluated?: (payload: {
    transcript: string;
    evaluation: SpokenAttemptEvaluation;
  }) => void;
  dataTour?: string;
  className?: string;
}

const VALID_TTS_VOICES = new Set<string>([
  'autumn',
  'diana',
  'hannah',
  'austin',
  'daniel',
  'troy',
]);

const TRANSCRIBE_TIMEOUT_MS = 18_000;
const EMPTY_COMPACT_BARS = new Array<number>(6).fill(0);
const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

function resolveTtsVoice(voice?: string): TtsVoice | undefined {
  if (!voice) return undefined;
  return VALID_TTS_VOICES.has(voice) ? (voice as TtsVoice) : undefined;
}

export function InlineListenRepeatRow({
  targetText,
  mode = 'sentence',
  requiredPhrase,
  pronunciationHints,
  voice,
  contextLabel,
  compact = false,
  showSlowButton = true,
  defaultRate = 1.0,
  listenLabel = 'Listen',
  slowLabel = '0.85x Slow',
  repeatLabel,
  listenAriaLabel,
  slowAriaLabel,
  repeatAriaLabel,
  disabled = false,
  verifiedLabel = 'Verified',
  xpBadgeText,
  isVerifiedExternal = false,
  onListen,
  onVerified,
  onAttemptEvaluated,
  dataTour,
  className,
}: InlineListenRepeatRowProps) {
  const { showToast } = useToast();

  const resolvedRepeatLabel =
    repeatLabel ?? (mode === 'word_or_chunk' ? 'Say Aloud' : 'Repeat');
  const resolvedVoice = resolveTtsVoice(voice);

  const [micPhase, setMicPhase] = useState<'idle' | 'recording' | 'processing'>(
    'idle'
  );
  const [elapsedSec, setElapsedSec] = useState(0);
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_COMPACT_BARS);
  const [activeTtsTarget, setActiveTtsTarget] = useState<
    'slow' | 'default' | null
  >(null);
  const [localVerified, setLocalVerified] = useState(false);
  const [lastEvaluation, setLastEvaluation] =
    useState<SpokenAttemptEvaluation | null>(null);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [studentAudioUrl, setStudentAudioUrl] = useState<string | null>(null);
  const [isPlayingSelf, setIsPlayingSelf] = useState(false);
  const [canRetryUpload, setCanRetryUpload] = useState(false);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const stoppingRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const selfAudioRef = useRef<HTMLAudioElement | null>(null);
  const createdUrlsRef = useRef<Set<string>>(new Set());

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const isVerified = isVerifiedExternal || localVerified;
  const isRecording = micPhase === 'recording';
  const isProcessing = micPhase === 'processing';

  const getRecorder = useCallback((): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  }, []);

  const clearElapsedTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopSelfAudio = useCallback(() => {
    if (selfAudioRef.current) {
      const audio = selfAudioRef.current;
      selfAudioRef.current = null;
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore pause/reset errors.
      }
    }
    setIsPlayingSelf(false);
  }, []);

  const revokeAllObjectUrls = useCallback(() => {
    stopSelfAudio();
    if (
      typeof URL !== 'undefined' &&
      typeof URL.revokeObjectURL === 'function'
    ) {
      for (const url of createdUrlsRef.current) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore already-revoked object URLs.
        }
      }
    }
    createdUrlsRef.current.clear();
    setStudentAudioUrl(null);
  }, [stopSelfAudio]);

  const storeStudentAudioBlob = useCallback(
    (blob: Blob): string | null => {
      if (
        blob.size <= 0 ||
        typeof URL === 'undefined' ||
        typeof URL.createObjectURL !== 'function'
      ) {
        return null;
      }
      revokeAllObjectUrls();
      const nextUrl = URL.createObjectURL(blob);
      createdUrlsRef.current.add(nextUrl);
      setStudentAudioUrl(nextUrl);
      return nextUrl;
    },
    [revokeAllObjectUrls]
  );

  const releaseAllMedia = useCallback(() => {
    clearElapsedTimer();
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopSpeechPlayback();
    revokeAllObjectUrls();
  }, [clearElapsedTimer, revokeAllObjectUrls]);

  // Deterministic cleanup on unmount and Shared Lab sign-out
  useEffect(() => {
    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseAllMedia();
      setMicPhase('idle');
      setElapsedSec(0);
      setMeterBars(EMPTY_COMPACT_BARS);
      setFeedbackModalOpen(false);
      setCanRetryUpload(false);
    });

    return () => {
      unsubscribeSignOut();
      releaseAllMedia();
    };
  }, [releaseAllMedia]);

  // Track recording duration while active
  useEffect(() => {
    if (micPhase !== 'recording') {
      clearElapsedTimer();
      return;
    }

    timerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    return clearElapsedTimer;
  }, [clearElapsedTimer, micPhase]);

  function handleListenClick(which: 'slow' | 'default') {
    if (disabled || isRecording) return;
    stopSelfAudio();
    const rate = which === 'slow' ? 0.85 : defaultRate;
    const trimmed = targetText.trim();
    const isSamePlaying =
      ttsSnapshot.phase !== 'idle' &&
      ttsSnapshot.activeText === trimmed &&
      activeTtsTarget === which;

    if (isSamePlaying) {
      stopSpeechPlayback();
      setActiveTtsTarget(null);
      return;
    }

    setActiveTtsTarget(which);
    onListen?.(rate);
    const spoken = resolvedVoice
      ? speakEnglishText(trimmed, rate, resolvedVoice)
      : speakEnglishText(trimmed, rate);

    if (!spoken) {
      setActiveTtsTarget(null);
      showToast(
        'Audio playback is unavailable in this browser — read the model line aloud slowly.',
        'warn'
      );
    }
  }

  function handleTogglePlaySelf() {
    if (disabled || !studentAudioUrl || isRecording) return;
    if (isPlayingSelf) {
      stopSelfAudio();
      return;
    }
    stopSpeechPlayback();
    setActiveTtsTarget(null);
    stopSelfAudio();

    if (typeof Audio === 'undefined') return;
    const audio = new Audio(studentAudioUrl);
    selfAudioRef.current = audio;
    setIsPlayingSelf(true);
    dispatchActiveMediaPing();

    const cleanup = () => {
      if (selfAudioRef.current === audio) {
        selfAudioRef.current = null;
      }
      setIsPlayingSelf(false);
    };

    audio.onended = cleanup;
    audio.onerror = cleanup;
    audio.play().catch(cleanup);
  }

  const uploadAndEvaluate = useCallback(
    async (recording: RecordedAudioResult) => {
      setMicPhase('processing');
      setCanRetryUpload(false);

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File(
          [recording.blob],
          `listen-repeat.${extension}`,
          { type: recording.mimeType || 'audio/webm' }
        );

        const formData = new FormData();
        formData.append('audio', file);
        formData.append(
          'clientDurationSec',
          String(Math.max(1, recording.durationSec))
        );
        formData.append('previewTargetText', targetText.trim());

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

        const data = (await response.json()) as
          | {
              error?: string;
              transcript?: string;
              verifiedDurationSec?: number;
            }
          | undefined;

        if (!response.ok) {
          setCanRetryUpload(Boolean(recorderRef.current?.getLastBlob()));
          showToast(
            data?.error ??
              'Upload failed on school Wi-Fi — your recording is safe. Click Retry Upload.',
            'warn'
          );
          return;
        }

        const transcript = (data?.transcript ?? '').trim();
        recorderRef.current?.clearLastBlob();
        setCanRetryUpload(false);

        const evaluation = evaluateSpokenAttempt({
          targetText,
          transcript,
          mode,
          requiredPhrase,
          pronunciationHints,
        });

        setLastEvaluation(evaluation);
        onAttemptEvaluated?.({ transcript, evaluation });

        if (evaluation.isGood) {
          setLocalVerified(true);
          setFeedbackModalOpen(false);
          await onVerified?.({ transcript, evaluation });
          showToast(
            xpBadgeText
              ? `✓ Clear spoken delivery! (${xpBadgeText})`
              : '✓ Clear spoken delivery verified!',
            'success'
          );
        } else {
          setFeedbackModalOpen(true);
        }
      } catch {
        setCanRetryUpload(Boolean(recorderRef.current?.getLastBlob()));
        showToast(
          'School Wi-Fi dropped during upload — your recording is preserved. Click Retry Upload.',
          'warn'
        );
      } finally {
        setMicPhase('idle');
      }
    },
    [
      mode,
      onAttemptEvaluated,
      onVerified,
      pronunciationHints,
      requiredPhrase,
      showToast,
      targetText,
      xpBadgeText,
    ]
  );

  async function handleStartRecording() {
    if (disabled || micPhase !== 'idle') return;
    stopSpeechPlayback();
    stopSelfAudio();
    setActiveTtsTarget(null);
    setCanRetryUpload(false);
    setElapsedSec(0);
    setMeterBars(EMPTY_COMPACT_BARS);

    const recorder = getRecorder();
    recorder.clearLastBlob();

    try {
      await recorder.start({
        onLevels: (frame) => {
          const sampled = [
            frame.bars[0] ?? 0,
            frame.bars[3] ?? 0,
            frame.bars[6] ?? 0,
            frame.bars[9] ?? 0,
            frame.bars[12] ?? 0,
            frame.bars[15] ?? 0,
          ];
          setMeterBars(sampled);
        },
      });
      setMicPhase('recording');
    } catch (error) {
      recorder.cancel();
      setMeterBars(EMPTY_COMPACT_BARS);
      setMicPhase('idle');
      showToast(mapAudioError(error), 'warn');
    }
  }

  async function handleStopAndCheck() {
    const recorder = recorderRef.current;
    if (stoppingRef.current || !recorder || !recorder.isRecording()) return;

    stoppingRef.current = true;
    clearElapsedTimer();
    setMeterBars(EMPTY_COMPACT_BARS);
    setMicPhase('processing');

    try {
      const recorded = await recorder.stop();
      storeStudentAudioBlob(recorded.blob);
      await uploadAndEvaluate(recorded);
    } catch (error) {
      recorder.cancel();
      setMicPhase('idle');
      showToast(mapAudioError(error), 'warn');
    } finally {
      stoppingRef.current = false;
    }
  }

  function handleCancelRecording() {
    clearElapsedTimer();
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    setMeterBars(EMPTY_COMPACT_BARS);
    setElapsedSec(0);
    setMicPhase('idle');
  }

  function handleRetryUpload() {
    if (disabled || micPhase !== 'idle') return;
    const lastBlob = recorderRef.current?.getLastBlob();
    if (!lastBlob) {
      setCanRetryUpload(false);
      return;
    }
    void uploadAndEvaluate(lastBlob);
  }

  const trimmedTarget = targetText.trim();
  const isSlowLoading =
    ttsSnapshot.phase === 'loading' &&
    ttsSnapshot.activeText === trimmedTarget &&
    activeTtsTarget === 'slow';
  const isSlowPlaying =
    ttsSnapshot.phase === 'playing' &&
    ttsSnapshot.activeText === trimmedTarget &&
    activeTtsTarget === 'slow';
  const isDefaultLoading =
    ttsSnapshot.phase === 'loading' &&
    ttsSnapshot.activeText === trimmedTarget &&
    activeTtsTarget === 'default';
  const isDefaultPlaying =
    ttsSnapshot.phase === 'playing' &&
    ttsSnapshot.activeText === trimmedTarget &&
    activeTtsTarget === 'default';

  const rowClassNames = [
    'listen-repeat-row',
    compact ? 'is-compact' : '',
    isRecording ? 'is-recording' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <div
        className={rowClassNames}
        data-tour={dataTour}
        role="group"
        aria-label={
          contextLabel
            ? `Listen and repeat controls for ${contextLabel}`
            : 'Listen and repeat controls'
        }
      >
        {showSlowButton ? (
          <button
            type="button"
            className={`btn btn-sm ${
              isSlowLoading || isSlowPlaying
                ? 'btn-outline-teal'
                : 'btn-secondary'
            } listen-repeat-btn`}
            disabled={disabled || isRecording}
            aria-label={
              !isSlowLoading && !isSlowPlaying ? slowAriaLabel : undefined
            }
            aria-pressed={isSlowLoading || isSlowPlaying}
            onClick={() => handleListenClick('slow')}
          >
            {isSlowLoading ? (
              <Loader2
                size={13}
                className="animate-spin"
                aria-hidden="true"
              />
            ) : isSlowPlaying ? (
              <Square size={12} aria-hidden="true" />
            ) : (
              <Volume2 size={14} aria-hidden="true" />
            )}
            <span>{isSlowPlaying ? 'Stop 0.85x' : slowLabel}</span>
          </button>
        ) : null}

        <button
          type="button"
          className={`btn btn-sm ${
            isDefaultLoading || isDefaultPlaying
              ? 'btn-outline-teal'
              : 'btn-secondary'
          } listen-repeat-btn`}
          disabled={disabled || isRecording}
          aria-label={
            !isDefaultLoading && !isDefaultPlaying ? listenAriaLabel : undefined
          }
          aria-pressed={isDefaultLoading || isDefaultPlaying}
          onClick={() => handleListenClick('default')}
        >
          {isDefaultLoading ? (
            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
          ) : isDefaultPlaying ? (
            <Square size={12} aria-hidden="true" />
          ) : (
            <Volume2 size={14} aria-hidden="true" />
          )}
          <span>
            {isDefaultLoading
              ? 'Loading…'
              : isDefaultPlaying
                ? 'Stop'
                : listenLabel}
          </span>
        </button>

        {isRecording ? (
          <div className="listen-repeat-recording-wrap">
            <div
              className="listen-repeat-live-meter"
              role="meter"
              aria-label="Recording microphone level"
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
                const scaleY = lit ? Math.max(0.28, Math.min(1, level)) : 0.24;
                return (
                  <span
                    key={idx}
                    className={`listen-repeat-meter-bar ${lit ? 'is-lit' : ''}`}
                    style={{ transform: `scaleY(${scaleY.toFixed(2)})` }}
                  />
                );
              })}
            </div>
            <span className="listen-repeat-timer mono" aria-live="polite">
              00:{String(elapsedSec).padStart(2, '0')}
            </span>
            <button
              type="button"
              className="btn btn-sm listen-repeat-mic-btn is-recording"
              onClick={() => void handleStopAndCheck()}
            >
              <Square size={12} aria-hidden="true" />
              <span>Stop &amp; Check</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm listen-repeat-btn"
              aria-label="Cancel recording"
              onClick={handleCancelRecording}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className={`btn btn-sm listen-repeat-mic-btn ${
              isVerified ? 'btn-secondary' : 'btn-primary'
            }`}
            disabled={disabled || isProcessing}
            aria-label={!isProcessing ? repeatAriaLabel : undefined}
            onClick={() => void handleStartRecording()}
          >
            {isProcessing ? (
              <>
                <Loader2
                  size={13}
                  className="animate-spin"
                  aria-hidden="true"
                />
                <span>Checking…</span>
              </>
            ) : (
              <>
                <Mic size={14} aria-hidden="true" />
                <span>{isVerified ? 'Repeat Again' : resolvedRepeatLabel}</span>
              </>
            )}
          </button>
        )}

        {canRetryUpload && !isRecording && !isProcessing ? (
          <button
            type="button"
            className="btn btn-primary btn-sm listen-repeat-btn"
            disabled={disabled}
            onClick={handleRetryUpload}
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>Retry Upload</span>
          </button>
        ) : null}

        {isVerified && !isRecording ? (
          <span className="badge badge-emerald listen-repeat-verified-badge">
            <Check size={12} aria-hidden="true" />
            <span>
              {xpBadgeText
                ? `${verifiedLabel} · ${xpBadgeText}`
                : verifiedLabel}
            </span>
          </span>
        ) : null}

        {isVerified && studentAudioUrl && !isRecording ? (
          <button
            type="button"
            className={`btn btn-sm ${
              isPlayingSelf ? 'btn-outline-teal' : 'btn-ghost'
            } listen-repeat-btn`}
            disabled={disabled}
            aria-pressed={isPlayingSelf}
            onClick={handleTogglePlaySelf}
          >
            {isPlayingSelf ? (
              <Square size={12} aria-hidden="true" />
            ) : (
              <Play size={13} aria-hidden="true" />
            )}
            <span>{isPlayingSelf ? 'Stop' : 'My Voice'}</span>
          </button>
        ) : null}
      </div>

      <SpokenFeedbackModal
        open={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        targetText={targetText}
        mode={mode}
        requiredPhrase={requiredPhrase}
        pronunciationHints={pronunciationHints}
        voice={voice}
        contextLabel={contextLabel}
        initialEvaluation={lastEvaluation}
        initialStudentAudioUrl={studentAudioUrl}
        onAttemptChange={({ evaluation, transcript }) => {
          setLastEvaluation(evaluation);
          onAttemptEvaluated?.({ transcript, evaluation });
        }}
        onMastered={async ({ transcript, evaluation }) => {
          setLocalVerified(true);
          setLastEvaluation(evaluation);
          await onVerified?.({ transcript, evaluation });
        }}
      />
    </>
  );
}
