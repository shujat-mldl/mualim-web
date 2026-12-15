'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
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

export interface SpokenFeedbackModalProps {
  open: boolean;
  onClose: () => void;
  targetText: string;
  mode?: SpokenEvaluationMode;
  requiredPhrase?: string;
  pronunciationHints?: readonly SpokenPronunciationHint[];
  voice?: string;
  contextLabel?: string;
  initialEvaluation: SpokenAttemptEvaluation | null;
  initialStudentAudioUrl?: string | null;
  onMastered?: (payload: {
    transcript: string;
    evaluation: SpokenAttemptEvaluation;
    studentAudioUrl: string | null;
  }) => void | Promise<void>;
  onAttemptChange?: (payload: {
    transcript: string;
    evaluation: SpokenAttemptEvaluation;
    studentAudioUrl: string | null;
  }) => void;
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
const EMPTY_MODAL_BARS = new Array<number>(8).fill(0);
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

interface LocalRetryState {
  forInitialEval: SpokenAttemptEvaluation | null;
  evaluation: SpokenAttemptEvaluation;
  studentAudioUrl: string | null;
}

export function SpokenFeedbackModal({
  open,
  onClose,
  targetText,
  mode = 'sentence',
  requiredPhrase,
  pronunciationHints,
  voice,
  contextLabel,
  initialEvaluation,
  initialStudentAudioUrl = null,
  onMastered,
  onAttemptChange,
}: SpokenFeedbackModalProps) {
  const { showToast } = useToast();

  const [localRetry, setLocalRetry] = useState<LocalRetryState | null>(null);
  const [micPhase, setMicPhase] = useState<'idle' | 'recording' | 'processing'>(
    'idle'
  );
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_MODAL_BARS);
  const [activeTtsRate, setActiveTtsRate] = useState<0.85 | 1.0 | null>(null);
  const [isPlayingSelf, setIsPlayingSelf] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [canRetryUpload, setCanRetryUpload] = useState(false);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const stoppingRef = useRef(false);
  const selfAudioRef = useRef<HTMLAudioElement | null>(null);
  const createdLocalUrlsRef = useRef<Set<string>>(new Set());

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const resolvedVoice = resolveTtsVoice(voice);
  const activeLocalRetry =
    open && localRetry && localRetry.forInitialEval === initialEvaluation
      ? localRetry
      : null;
  const evaluation = activeLocalRetry?.evaluation ?? initialEvaluation;
  const studentAudioUrl =
    activeLocalRetry !== null
      ? activeLocalRetry.studentAudioUrl
      : initialStudentAudioUrl;

  const getRecorder = useCallback((): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  }, []);

  const pauseSelfAudioRefOnly = useCallback(() => {
    if (selfAudioRef.current) {
      const audio = selfAudioRef.current;
      selfAudioRef.current = null;
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore audio reset errors.
      }
    }
  }, []);

  const stopSelfAudio = useCallback(() => {
    pauseSelfAudioRefOnly();
    setIsPlayingSelf(false);
  }, [pauseSelfAudioRefOnly]);

  const revokeLocalUrls = useCallback(() => {
    if (
      typeof URL !== 'undefined' &&
      typeof URL.revokeObjectURL === 'function'
    ) {
      for (const url of createdLocalUrlsRef.current) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore already-revoked object URLs.
        }
      }
    }
    createdLocalUrlsRef.current.clear();
  }, []);

  const releaseImperativeModalMedia = useCallback(() => {
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopSpeechPlayback();
    pauseSelfAudioRefOnly();
    revokeLocalUrls();
  }, [pauseSelfAudioRefOnly, revokeLocalUrls]);

  // Stop imperative audio/mic handles whenever modal closes
  useEffect(() => {
    if (!open) {
      releaseImperativeModalMedia();
    }
  }, [open, releaseImperativeModalMedia]);

  // Deterministic cleanup on unmount and Shared Lab sign-out
  useEffect(() => {
    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseImperativeModalMedia();
      setIsPlayingSelf(false);
      setLocalRetry(null);
      setMicPhase('idle');
      setMeterBars(EMPTY_MODAL_BARS);
      setUploadError(null);
      setCanRetryUpload(false);
    });

    return () => {
      unsubscribeSignOut();
      releaseImperativeModalMedia();
    };
  }, [releaseImperativeModalMedia]);

  const handleClose = useCallback(() => {
    releaseImperativeModalMedia();
    setIsPlayingSelf(false);
    setLocalRetry(null);
    setMicPhase('idle');
    setMeterBars(EMPTY_MODAL_BARS);
    setUploadError(null);
    setCanRetryUpload(false);
    setActiveTtsRate(null);
    onClose();
  }, [onClose, releaseImperativeModalMedia]);

  function handlePlayCoach(rate: 0.85 | 1.0) {
    if (micPhase === 'recording') return;
    stopSelfAudio();
    const trimmed = targetText.trim();
    const isSamePlaying =
      ttsSnapshot.phase !== 'idle' &&
      ttsSnapshot.activeText === trimmed &&
      activeTtsRate === rate;

    if (isSamePlaying) {
      stopSpeechPlayback();
      setActiveTtsRate(null);
      return;
    }

    setActiveTtsRate(rate);
    const spoken = resolvedVoice
      ? speakEnglishText(trimmed, rate, resolvedVoice)
      : speakEnglishText(trimmed, rate);
    if (!spoken) {
      setActiveTtsRate(null);
      showToast(
        'Audio playback is unavailable in this browser — read the target line aloud slowly.',
        'warn'
      );
    }
  }

  function handleToggleSelfAudio() {
    if (!studentAudioUrl || micPhase === 'recording') return;
    if (isPlayingSelf) {
      stopSelfAudio();
      return;
    }
    stopSpeechPlayback();
    setActiveTtsRate(null);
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

  const uploadAndEvaluateRetry = useCallback(
    async (recording: RecordedAudioResult, localUrl: string | null) => {
      setMicPhase('processing');
      setUploadError(null);
      setCanRetryUpload(false);

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File(
          [recording.blob],
          `spoken-retry.${extension}`,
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
          setUploadError(
            data?.error ??
              'Upload failed on school Wi-Fi. Your recording is preserved — click Retry Upload.'
          );
          return;
        }

        const transcript = (data?.transcript ?? '').trim();
        recorderRef.current?.clearLastBlob();
        setCanRetryUpload(false);

        const nextEval = evaluateSpokenAttempt({
          targetText,
          transcript,
          mode,
          requiredPhrase,
          pronunciationHints,
        });

        setLocalRetry({
          forInitialEval: initialEvaluation,
          evaluation: nextEval,
          studentAudioUrl: localUrl,
        });

        onAttemptChange?.({
          transcript,
          evaluation: nextEval,
          studentAudioUrl: localUrl,
        });

        if (nextEval.isGood) {
          await onMastered?.({
            transcript,
            evaluation: nextEval,
            studentAudioUrl: localUrl,
          });
        }
      } catch {
        setCanRetryUpload(Boolean(recorderRef.current?.getLastBlob()));
        setUploadError(
          'School Wi-Fi dropped during upload. Your recording is saved — click Retry Upload.'
        );
      } finally {
        setMicPhase('idle');
      }
    },
    [
      initialEvaluation,
      mode,
      onAttemptChange,
      onMastered,
      pronunciationHints,
      requiredPhrase,
      targetText,
    ]
  );

  async function handleStartRetryRecording() {
    if (micPhase !== 'idle') return;
    stopSpeechPlayback();
    stopSelfAudio();
    setActiveTtsRate(null);
    setUploadError(null);
    setCanRetryUpload(false);
    setMeterBars(EMPTY_MODAL_BARS);

    const recorder = getRecorder();
    recorder.clearLastBlob();

    try {
      await recorder.start({
        onLevels: (frame) => {
          const compactBars = frame.bars
            .filter((_, idx) => idx % 2 === 0)
            .slice(0, 8);
          setMeterBars(
            compactBars.length === 8 ? compactBars : EMPTY_MODAL_BARS
          );
        },
      });
      setMicPhase('recording');
    } catch (error) {
      recorder.cancel();
      setMeterBars(EMPTY_MODAL_BARS);
      setMicPhase('idle');
      setUploadError(mapAudioError(error));
    }
  }

  async function handleStopAndCheckRetry() {
    const recorder = recorderRef.current;
    if (stoppingRef.current || !recorder || !recorder.isRecording()) return;

    stoppingRef.current = true;
    setMeterBars(EMPTY_MODAL_BARS);
    setMicPhase('processing');

    try {
      const recorded = await recorder.stop();
      let nextUrl: string | null = null;
      if (
        recorded.blob.size > 0 &&
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function'
      ) {
        revokeLocalUrls();
        nextUrl = URL.createObjectURL(recorded.blob);
        createdLocalUrlsRef.current.add(nextUrl);
      }
      await uploadAndEvaluateRetry(recorded, nextUrl);
    } catch (error) {
      recorder.cancel();
      setMicPhase('idle');
      setUploadError(mapAudioError(error));
    } finally {
      stoppingRef.current = false;
    }
  }

  function handleCancelRetryRecording() {
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    setMeterBars(EMPTY_MODAL_BARS);
    setMicPhase('idle');
  }

  function handleRetryUpload() {
    if (micPhase !== 'idle') return;
    const lastBlob = recorderRef.current?.getLastBlob();
    if (!lastBlob) {
      setCanRetryUpload(false);
      return;
    }
    const latestUrl = Array.from(createdLocalUrlsRef.current).at(-1) ?? null;
    void uploadAndEvaluateRetry(lastBlob, latestUrl);
  }

  const isRecording = micPhase === 'recording';
  const isProcessing = micPhase === 'processing';
  const isSlowPlaying =
    ttsSnapshot.phase !== 'idle' &&
    ttsSnapshot.activeText === targetText.trim() &&
    activeTtsRate === 0.85;
  const isNaturalPlaying =
    ttsSnapshot.phase !== 'idle' &&
    ttsSnapshot.activeText === targetText.trim() &&
    activeTtsRate === 1.0;

  const modalTitle = evaluation?.isGood
    ? contextLabel
      ? `${contextLabel} — Verified!`
      : 'Spoken Delivery Verified!'
    : contextLabel
      ? `Pronunciation Check · ${contextLabel}`
      : 'Pronunciation & Rhythm Check';

  const footerNode = evaluation?.isGood ? (
    <button
      type="button"
      className="btn btn-primary btn-sm"
      onClick={handleClose}
    >
      <Check size={15} aria-hidden="true" />
      <span>Done — Continue</span>
    </button>
  ) : (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      onClick={handleClose}
    >
      Close
    </button>
  );

  return (
    <Modal
      open={open && Boolean(evaluation)}
      title={modalTitle}
      onClose={handleClose}
      footer={footerNode}
    >
      {evaluation ? (
        <div className="spoken-feedback-modal">
          {/* 1. Diagnostic or Mastery Banner */}
          <div
            className={`spoken-feedback-banner ${
              evaluation.isGood ? 'is-good' : 'is-needs-polish'
            }`}
            role="status"
            aria-live="polite"
          >
            <div className="spoken-feedback-banner-top">
              <strong className="spoken-feedback-headline">
                {evaluation.isGood ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <AlertCircle size={16} aria-hidden="true" />
                )}
                <span>
                  {evaluation.isGood
                    ? 'Full sentence verified — great rhythm and clarity!'
                    : evaluation.coachingHeadline}
                </span>
              </strong>
              <span className="spoken-feedback-score-pill mono">
                {evaluation.matchedWordCount} / {evaluation.totalTargetWords}{' '}
                words clear
              </span>
            </div>
            <p className="spoken-feedback-subtext">
              {evaluation.coachingSubtext}
            </p>
          </div>

          {/* 2. Word-by-Word Sentence Diff Stage */}
          <div
            className="spoken-diff-stage"
            role="region"
            aria-label="Word-by-word pronunciation check"
          >
            <div className="spoken-diff-header">
              <span className="kpi-eyebrow">Target Line Breakdown</span>
              <div className="spoken-diff-legend" aria-label="Color key">
                <span className="spoken-legend-item is-matched">Clear</span>
                <span className="spoken-legend-item is-close">
                  Polish sound/ending
                </span>
                <span className="spoken-legend-item is-missed">
                  Skipped word
                </span>
              </div>
            </div>

            <div className="spoken-diff-tokens">
              {evaluation.tokenDiffs.map((token, idx) => (
                <span
                  key={`${token.normalizedWord}-${idx}`}
                  className={`spoken-diff-token ${
                    token.status === 'matched'
                      ? 'is-matched'
                      : token.status === 'close_pronunciation'
                        ? 'is-close'
                        : 'is-missed'
                  }`}
                  title={
                    token.note ??
                    (token.spokenMatch
                      ? `Heard: "${token.spokenMatch}"`
                      : undefined)
                  }
                >
                  {token.surfaceWord}
                </span>
              ))}
            </div>

            <div className="spoken-heard-strip">
              <span className="spoken-heard-label">What Mualim Heard:</span>
              <span className="spoken-heard-text">
                {evaluation.transcript
                  ? `“${evaluation.transcript}”`
                  : 'No clear speech captured — check your headset mic position.'}
              </span>
            </div>
          </div>

          {/* 3. Targeted Stress & Articulatory Tips */}
          {evaluation.stressAndSoundTips.length > 0 ? (
            <div className="spoken-tips-card">
              <div className="spoken-tips-head">
                <Sparkles size={14} aria-hidden="true" />
                <span>Pronunciation &amp; Stress Tips</span>
              </div>
              <ul className="spoken-tips-list">
                {evaluation.stressAndSoundTips.map((tip) => (
                  <li key={tip.word} className="spoken-tip-item">
                    <div className="spoken-tip-word-row">
                      <strong className="spoken-tip-word">{tip.word}</strong>
                      <span className="spoken-tip-cue mono">{tip.cue}</span>
                    </div>
                    <p className="spoken-tip-body">{tip.tip}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* 4. Listen, Self-Compare & Live In-Modal Retry Stage */}
          <div className="spoken-feedback-audio-bar">
            <button
              type="button"
              className={`btn btn-sm ${
                isSlowPlaying ? 'btn-outline-teal' : 'btn-secondary'
              }`}
              disabled={isRecording}
              aria-pressed={isSlowPlaying}
              onClick={() => handlePlayCoach(0.85)}
            >
              {isSlowPlaying ? (
                <Square size={12} aria-hidden="true" />
              ) : (
                <Volume2 size={14} aria-hidden="true" />
              )}
              <span>{isSlowPlaying ? 'Stop 0.85x' : '0.85x Slow'}</span>
            </button>

            <button
              type="button"
              className={`btn btn-sm ${
                isNaturalPlaying ? 'btn-outline-teal' : 'btn-secondary'
              }`}
              disabled={isRecording}
              aria-pressed={isNaturalPlaying}
              onClick={() => handlePlayCoach(1.0)}
            >
              {isNaturalPlaying ? (
                <Square size={12} aria-hidden="true" />
              ) : (
                <Volume2 size={14} aria-hidden="true" />
              )}
              <span>{isNaturalPlaying ? 'Stop 1.0x' : '1.0x Natural'}</span>
            </button>

            {studentAudioUrl ? (
              <button
                type="button"
                className={`btn btn-sm ${
                  isPlayingSelf ? 'btn-outline-teal' : 'btn-secondary'
                }`}
                disabled={isRecording}
                aria-pressed={isPlayingSelf}
                onClick={handleToggleSelfAudio}
              >
                {isPlayingSelf ? (
                  <Square size={12} aria-hidden="true" />
                ) : (
                  <Play size={13} aria-hidden="true" />
                )}
                <span>{isPlayingSelf ? 'Stop My Voice' : 'Play My Voice'}</span>
              </button>
            ) : null}
          </div>

          <div
            className={`spoken-feedback-retry-stage ${
              isRecording ? 'is-recording' : ''
            }`}
          >
            {isRecording ? (
              <div className="spoken-feedback-recording-live">
                <div
                  className="spoken-feedback-meter"
                  role="meter"
                  aria-label="In-modal retry microphone input level"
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
                    const scaleY = lit
                      ? Math.max(0.25, Math.min(1, level))
                      : 0.22;
                    return (
                      <div
                        key={idx}
                        className={`spoken-feedback-meter-seg ${
                          lit ? 'is-lit' : ''
                        }`}
                        style={{ transform: `scaleY(${scaleY.toFixed(2)})` }}
                      />
                    );
                  })}
                </div>

                <div className="spoken-feedback-retry-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleCancelRetryRecording}
                  >
                    <X size={14} aria-hidden="true" />
                    <span>Cancel</span>
                  </button>
                  <button
                    type="button"
                    className="btn spoken-feedback-mic-btn is-recording"
                    onClick={() => void handleStopAndCheckRetry()}
                  >
                    <Square size={14} aria-hidden="true" />
                    <span>Stop &amp; Check</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="spoken-feedback-retry-idle">
                <span className="spoken-feedback-retry-hint">
                  {evaluation.isGood
                    ? 'You nailed it — record once more anytime or click Done.'
                    : 'Listen at 0.85x Slow if helpful, then tap Record Again to try right here.'}
                </span>
                <button
                  type="button"
                  className={`btn spoken-feedback-mic-btn ${
                    evaluation.isGood ? 'btn-secondary' : 'btn-primary'
                  }`}
                  disabled={isProcessing}
                  onClick={() => void handleStartRetryRecording()}
                >
                  {isProcessing ? (
                    <>
                      <Loader2
                        size={15}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      <span>Checking…</span>
                    </>
                  ) : (
                    <>
                      <Mic size={15} aria-hidden="true" />
                      <span>Record Again</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {uploadError && !isRecording ? (
              <div className="spoken-feedback-error" role="alert">
                <span>{uploadError}</span>
                {canRetryUpload ? (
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
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
