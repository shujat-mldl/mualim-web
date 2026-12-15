'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  AudioLines,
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
import type { CoachRate } from '@/components/features/lesson/LessonCoachDock';
import { MasteryCriteriaBar } from '@/components/features/lesson/MasteryCriteriaBar';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import {
  evaluateGuidedSpeakingMastery,
  type GuidedSpeakingMasteryEvaluation,
} from '@/lib/curriculum/mastery-rules';
import {
  dispatchActiveMediaPing,
  subscribeLabSignOut,
} from '@/lib/events/student-events';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import type { LessonContent } from '@/types/domain';

interface GuidedCountdownProps {
  content: LessonContent;
  coachRate?: CoachRate;
  guidedSpeakingDone: boolean;
  onCompleteRehearsal: () => Promise<void>;
}

type RehearsalState = 'idle' | 'recording' | 'verifying' | 'upload_error';

interface VerifiedRehearsalSummary {
  transcript: string;
  verifiedDurationSec: number;
  evaluation: GuidedSpeakingMasteryEvaluation;
}

const REHEARSAL_SECONDS = 30;
const TRANSCRIBE_TIMEOUT_MS = 25_000;
const EMPTY_BARS = new Array<number>(16).fill(0);
const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

export function GuidedCountdown({
  content,
  coachRate = 1.0,
  guidedSpeakingDone,
  onCompleteRehearsal,
}: GuidedCountdownProps) {
  const { showToast } = useToast();
  const hasShadowLines = Boolean(
    content.shadowLines && content.shadowLines.length > 0
  );
  const [cueTab, setCueTab] = useState<'frame' | 'echo'>('frame');
  const [echoChecked, setEchoChecked] = useState<Record<number, boolean>>({});
  const [rehearsalState, setRehearsalState] = useState<RehearsalState>('idle');
  const [secondsLeft, setSecondsLeft] = useState(REHEARSAL_SECONDS);
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_BARS);
  const [silenceNotice, setSilenceNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasRecoverableBlob, setHasRecoverableBlob] = useState(false);
  const [verifiedSummary, setVerifiedSummary] =
    useState<VerifiedRehearsalSummary | null>(null);
  const [hasAttempted, setHasAttempted] = useState(false);

  // Zero-storage in-memory rehearsal voice self-comparison state
  const [rehearsalAudioUrl, setRehearsalAudioUrl] = useState<string | null>(
    null
  );
  const [isPlayingRehearsal, setIsPlayingRehearsal] = useState(false);
  const [isComparingRehearsal, setIsComparingRehearsal] = useState(false);
  const createdRehearsalUrlsRef = useRef<Set<string>>(new Set());
  const comparePhaseRef = useRef<
    'idle' | 'waiting_tts_start' | 'waiting_tts_end' | 'playing_student'
  >('idle');
  const rehearsalAudioRef = useRef<HTMLAudioElement | null>(null);
  const compareTimerRef = useRef<number | null>(null);

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const targetKeywords = useMemo(() => {
    const rawList = [
      ...(content.rubricKeywords ?? []),
      ...(content.pronunciationFocus ?? []).map((item) => item.word),
    ];
    const deduped: string[] = [];
    const seen = new Set<string>();
    for (const raw of rawList) {
      const cleaned = raw.trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        deduped.push(cleaned);
      }
    }
    return deduped;
  }, [content.pronunciationFocus, content.rubricKeywords]);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const timerRef = useRef<number | null>(null);
  const stoppingRef = useRef(false);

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

  const stopRehearsalPlayback = useCallback(() => {
    if (compareTimerRef.current !== null) {
      window.clearTimeout(compareTimerRef.current);
      compareTimerRef.current = null;
    }
    comparePhaseRef.current = 'idle';
    if (rehearsalAudioRef.current) {
      const audio = rehearsalAudioRef.current;
      rehearsalAudioRef.current = null;
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore audio reset errors.
      }
    }
    setIsPlayingRehearsal(false);
    setIsComparingRehearsal(false);
  }, []);

  const revokeAllRehearsalUrls = useCallback(() => {
    stopRehearsalPlayback();
    if (
      typeof URL !== 'undefined' &&
      typeof URL.revokeObjectURL === 'function'
    ) {
      for (const url of createdRehearsalUrlsRef.current) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore already-revoked object URLs.
        }
      }
    }
    createdRehearsalUrlsRef.current.clear();
    setRehearsalAudioUrl(null);
  }, [stopRehearsalPlayback]);

  const storeRehearsalAudioUrl = useCallback(
    (blob: Blob) => {
      if (
        blob.size <= 0 ||
        typeof URL === 'undefined' ||
        typeof URL.createObjectURL !== 'function'
      ) {
        return;
      }
      revokeAllRehearsalUrls();
      const nextUrl = URL.createObjectURL(blob);
      createdRehearsalUrlsRef.current.add(nextUrl);
      setRehearsalAudioUrl(nextUrl);
    },
    [revokeAllRehearsalUrls]
  );

  const playRehearsalBlob = useCallback(
    (blobUrl: string, onDone?: () => void) => {
      if (typeof Audio === 'undefined') {
        onDone?.();
        return;
      }

      if (rehearsalAudioRef.current) {
        const existing = rehearsalAudioRef.current;
        rehearsalAudioRef.current = null;
        existing.onended = null;
        existing.onerror = null;
        try {
          existing.pause();
        } catch {
          // Ignore pause errors.
        }
      }

      const audio = new Audio(blobUrl);
      rehearsalAudioRef.current = audio;
      setIsPlayingRehearsal(true);
      dispatchActiveMediaPing();

      const cleanup = () => {
        if (rehearsalAudioRef.current === audio) {
          rehearsalAudioRef.current = null;
        }
        setIsPlayingRehearsal(false);
        onDone?.();
      };

      audio.onended = cleanup;
      audio.onerror = cleanup;
      audio.play().catch(cleanup);
    },
    []
  );

  // Chain Coach Starter TTS -> 220ms pause -> in-memory Student Rehearsal playback
  useEffect(() => {
    if (!isComparingRehearsal || !rehearsalAudioUrl) return;

    if (comparePhaseRef.current === 'waiting_tts_start') {
      if (ttsSnapshot.phase !== 'idle') {
        comparePhaseRef.current = 'waiting_tts_end';
        return;
      }

      const fallbackId = window.setTimeout(() => {
        if (comparePhaseRef.current !== 'waiting_tts_start') return;
        comparePhaseRef.current = 'playing_student';
        playRehearsalBlob(rehearsalAudioUrl, () => {
          comparePhaseRef.current = 'idle';
          setIsComparingRehearsal(false);
        });
      }, 450);

      return () => window.clearTimeout(fallbackId);
    }

    if (
      comparePhaseRef.current === 'waiting_tts_end' &&
      ttsSnapshot.phase === 'idle'
    ) {
      compareTimerRef.current = window.setTimeout(() => {
        compareTimerRef.current = null;
        if (comparePhaseRef.current !== 'waiting_tts_end') return;
        comparePhaseRef.current = 'playing_student';
        playRehearsalBlob(rehearsalAudioUrl, () => {
          comparePhaseRef.current = 'idle';
          setIsComparingRehearsal(false);
        });
      }, 220);

      return () => {
        if (compareTimerRef.current !== null) {
          window.clearTimeout(compareTimerRef.current);
          compareTimerRef.current = null;
        }
      };
    }
  }, [
    isComparingRehearsal,
    playRehearsalBlob,
    rehearsalAudioUrl,
    ttsSnapshot.phase,
  ]);

  const releaseMediaAndTimer = useCallback(() => {
    clearCountdownTimer();
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopSpeechPlayback();
    revokeAllRehearsalUrls();
  }, [clearCountdownTimer, revokeAllRehearsalUrls]);

  // Deterministic hardware cleanup on unmount and immediate Shared Lab sign-out
  useEffect(() => {
    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseMediaAndTimer();
      setMeterBars(EMPTY_BARS);
      setSecondsLeft(REHEARSAL_SECONDS);
      setHasRecoverableBlob(false);
      setRehearsalState('idle');
    });

    return () => {
      unsubscribeSignOut();
      releaseMediaAndTimer();
    };
  }, [releaseMediaAndTimer]);

  const uploadAndVerifyRehearsal = useCallback(
    async (recording: RecordedAudioResult) => {
      setRehearsalState('verifying');
      setErrorMsg(null);
      setSilenceNotice(null);

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File(
          [recording.blob],
          `guided-rehearsal.${extension}`,
          {
            type: recording.mimeType || 'audio/webm',
          }
        );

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
              'Upload failed on school Wi-Fi. Your 30-second rehearsal is saved — click Retry Upload.'
          );
          setRehearsalState('upload_error');
          return;
        }

        const transcript = (payload?.transcript ?? '').trim();
        const verifiedDurationSec = payload?.verifiedDurationSec ?? 0;

        recorderRef.current?.clearLastBlob();
        setHasRecoverableBlob(false);

        const evaluation = evaluateGuidedSpeakingMastery({
          verifiedDurationSec,
          transcript,
          targetKeywords,
        });

        setHasAttempted(true);

        if (!transcript && verifiedDurationSec <= 0) {
          setVerifiedSummary(null);
          setSilenceNotice(
            "We didn't hear clear speech yet — check your headset mic, speak 2–3 full sentences aloud, and try again."
          );
          setRehearsalState('idle');
          return;
        }

        setVerifiedSummary({ transcript, verifiedDurationSec, evaluation });

        if (!evaluation.passed) {
          setRehearsalState('idle');
          showToast(
            'Good rehearsal attempt — check the criteria above to hit all speaking targets.',
            'warn'
          );
          return;
        }

        await onCompleteRehearsal();
        setRehearsalState('idle');
      } catch {
        setHasRecoverableBlob(Boolean(recorderRef.current?.getLastBlob()));
        setErrorMsg(
          'School Wi-Fi dropped during upload. Your rehearsal recording is still saved — click Retry Upload.'
        );
        setRehearsalState('upload_error');
      }
    },
    [onCompleteRehearsal, showToast, targetKeywords]
  );

  const handleFinishRehearsal = useCallback(async () => {
    const recorder = recorderRef.current;
    if (stoppingRef.current || !recorder || !recorder.isRecording()) return;

    stoppingRef.current = true;
    clearCountdownTimer();
    setMeterBars(EMPTY_BARS);
    setRehearsalState('verifying');

    try {
      const recording = await recorder.stop();
      storeRehearsalAudioUrl(recording.blob);
      setHasRecoverableBlob(true);
      await uploadAndVerifyRehearsal(recording);
    } catch (error) {
      recorder.cancel();
      setErrorMsg(mapAudioError(error));
      setRehearsalState('upload_error');
    } finally {
      stoppingRef.current = false;
    }
  }, [clearCountdownTimer, storeRehearsalAudioUrl, uploadAndVerifyRehearsal]);

  const finishRehearsalRef = useRef(handleFinishRehearsal);
  useEffect(() => {
    finishRehearsalRef.current = handleFinishRehearsal;
  }, [handleFinishRehearsal]);

  // 30-second rehearsal countdown timer while actively recording
  useEffect(() => {
    if (rehearsalState !== 'recording') {
      clearCountdownTimer();
      return;
    }

    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearCountdownTimer();
          void finishRehearsalRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return clearCountdownTimer;
  }, [rehearsalState, clearCountdownTimer]);

  async function handleStartRecording() {
    if (rehearsalState === 'recording' || rehearsalState === 'verifying') {
      return;
    }

    stopSpeechPlayback();
    revokeAllRehearsalUrls();
    const recorder = getRecorder();
    recorder.clearLastBlob();
    setHasRecoverableBlob(false);
    setErrorMsg(null);
    setSilenceNotice(null);
    setMeterBars(EMPTY_BARS);
    setSecondsLeft(REHEARSAL_SECONDS);

    try {
      await recorder.start({
        onLevels: (frame) => setMeterBars(frame.bars),
      });
      setRehearsalState('recording');
    } catch (error) {
      recorder.cancel();
      setMeterBars(EMPTY_BARS);
      setErrorMsg(mapAudioError(error));
      setRehearsalState('upload_error');
    }
  }

  function handleCancel() {
    releaseMediaAndTimer();
    setMeterBars(EMPTY_BARS);
    setSecondsLeft(REHEARSAL_SECONDS);
    setHasRecoverableBlob(false);
    setRehearsalState('idle');
    showToast('Rehearsal cancelled', 'warn');
  }

  function handleRetryUpload() {
    const lastBlob = recorderRef.current?.getLastBlob();
    if (lastBlob) {
      void uploadAndVerifyRehearsal(lastBlob);
      return;
    }
    setHasRecoverableBlob(false);
    setErrorMsg(null);
    setRehearsalState('idle');
  }

  function handleRecordAgain() {
    recorderRef.current?.clearLastBlob();
    setHasRecoverableBlob(false);
    setErrorMsg(null);
    setSilenceNotice(null);
    setRehearsalState('idle');
    void handleStartRecording();
  }

  const isRecording = rehearsalState === 'recording';
  const isVerifying = rehearsalState === 'verifying';
  const isUploadError = rehearsalState === 'upload_error';

  const currentEvaluation = useMemo(() => {
    if (verifiedSummary) {
      return verifiedSummary.evaluation;
    }
    if (guidedSpeakingDone) {
      const sampleWords = Array.from({ length: 20 }, (_, i) => `word${i}`).join(
        ' '
      );
      const firstKw = targetKeywords[0] ?? '';
      return evaluateGuidedSpeakingMastery({
        verifiedDurationSec: 12,
        transcript: firstKw ? `${sampleWords} ${firstKw}` : sampleWords,
        targetKeywords,
      });
    }
    return evaluateGuidedSpeakingMastery({
      verifiedDurationSec: 0,
      transcript: '',
      targetKeywords,
    });
  }, [guidedSpeakingDone, targetKeywords, verifiedSummary]);

  const matchedKeywordSet = useMemo(
    () =>
      new Set(
        currentEvaluation.matchedKeywords.map((kw) => kw.toLowerCase())
      ),
    [currentEvaluation.matchedKeywords]
  );
  const displayKeywords = targetKeywords.slice(0, 6);

  const transcriptPreview = verifiedSummary
    ? verifiedSummary.transcript.length > 220
      ? `${verifiedSummary.transcript.slice(0, 217).trimEnd()}…`
      : verifiedSummary.transcript
    : null;

  function handleListenCueText(text: string, rate: number = coachRate) {
    if (isRecording) return;
    stopRehearsalPlayback();
    const trimmed = text.trim();
    if (ttsSnapshot.phase !== 'idle' && ttsSnapshot.activeText === trimmed) {
      stopSpeechPlayback();
      return;
    }
    const spoken = speakEnglishText(trimmed, rate);
    if (!spoken) {
      showToast(
        'Audio playback is unavailable in this browser — read the prompt line aloud slowly.',
        'warn'
      );
    }
  }

  function handleTogglePlayRehearsal() {
    if (!rehearsalAudioUrl || isRecording || isVerifying) return;
    if (isPlayingRehearsal && !isComparingRehearsal) {
      stopRehearsalPlayback();
      return;
    }
    stopSpeechPlayback();
    stopRehearsalPlayback();
    playRehearsalBlob(rehearsalAudioUrl);
  }

  function handleToggleCompareRehearsal() {
    if (!rehearsalAudioUrl || isRecording || isVerifying) return;
    if (isComparingRehearsal) {
      stopSpeechPlayback();
      stopRehearsalPlayback();
      return;
    }
    stopRehearsalPlayback();
    stopSpeechPlayback();

    const trimmedStarter = content.speakStarter.trim();
    const spoken = speakEnglishText(trimmedStarter, coachRate);
    if (!spoken) {
      playRehearsalBlob(rehearsalAudioUrl);
      return;
    }

    comparePhaseRef.current = 'waiting_tts_start';
    setIsComparingRehearsal(true);
  }

  const coachVariant = guidedSpeakingDone
    ? 'celebrating'
    : coachRate === 0.85
      ? 'calm'
      : coachRate === 1.15
        ? 'fast'
        : 'natural';

  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = (REHEARSAL_SECONDS - secondsLeft) / REHEARSAL_SECONDS;
  const ringDashOffset = ringCircumference * (1 - ringProgress);

  const starterPreviewActive =
    ttsSnapshot.phase !== 'idle' &&
    ttsSnapshot.activeText === content.speakStarter.trim();

  return (
    <>
      <div className="stage-step-eyebrow-row">
        <span className="badge badge-teal">
          Step 3 · Guided Speaking (30-Second Rehearsal)
        </span>
        <h2>Practice Saying It Aloud</h2>
      </div>

      <div data-tour="step3-pass-criteria">
        <MasteryCriteriaBar
          title="Step 3 Pass Criteria"
          checks={currentEvaluation.checks}
          passed={guidedSpeakingDone || currentEvaluation.passed}
          coachingHint={currentEvaluation.coachingHint}
          showHint={hasAttempted && !currentEvaluation.passed}
        />
      </div>

      <div className="stage-split-grid">
        {/* LEFT COLUMN — 2-Tab Coaching Cue Deck */}
        <div className="stage-split-col">
          {hasShadowLines ? (
            <div
              className="cue-deck-tabs"
              data-tour="step3-cue-tabs"
              role="group"
              aria-label="Rehearsal cue deck"
            >
              <button
                type="button"
                className={`beat-pill-btn ${cueTab === 'frame' ? 'active' : ''}`}
                aria-pressed={cueTab === 'frame'}
                onClick={() => setCueTab('frame')}
              >
                Speaking Frame &amp; Target Words
              </button>
              <button
                type="button"
                className={`beat-pill-btn ${cueTab === 'echo' ? 'active' : ''}`}
                aria-pressed={cueTab === 'echo'}
                onClick={() => setCueTab('echo')}
              >
                Echo &amp; Shadow Lines ({content.shadowLines?.length ?? 0})
              </button>
            </div>
          ) : null}

          {cueTab === 'frame' || !hasShadowLines ? (
            <div className="mission-ticket-card" data-tour="step3-starter-frame">
              <div className="kpi-eyebrow" style={{ color: 'var(--teal-700)', marginBottom: '6px' }}>
                Your Rehearsal Prompt
              </div>
              <p className="mission-ticket-lead">{content.speakPrompt}</p>

              {/* Starter Sentence Preview with Orpheus Audio */}
              <div className="starter-preview-box">
                <div className="starter-preview-head">
                  <span className="kpi-eyebrow">Sentence Starter</span>
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      starterPreviewActive ? 'btn-outline-teal' : 'btn-secondary'
                    }`}
                    style={{
                      padding: '6px 14px',
                      minHeight: '40px',
                      fontSize: '14.5px',
                      fontWeight: 800,
                    }}
                    disabled={isRecording}
                    onClick={() =>
                      handleListenCueText(content.speakStarter, coachRate)
                    }
                  >
                    {starterPreviewActive ? (
                      <Square size={14} aria-hidden="true" />
                    ) : (
                      <Volume2 size={15} aria-hidden="true" />
                    )}
                    <span>{starterPreviewActive ? 'Stop' : 'Hear Starter'}</span>
                  </button>
                </div>
                <p
                  style={{
                    fontSize: '16px',
                    fontWeight: 600,
                    color: '#0F172A',
                    lineHeight: 1.6,
                    marginTop: '6px',
                  }}
                >
                  {content.speakStarter}
                </p>
              </div>

              {/* Fill-in Speaking Frame Steps */}
              {content.speakingFrame && content.speakingFrame.length > 0 ? (
                <div className="speaking-frame-box">
                  <div className="kpi-eyebrow" style={{ marginBottom: '6px' }}>
                    {content.speakingFrame.length}-Step Speaking Frame
                  </div>
                  <ol className="speaking-frame-list">
                    {content.speakingFrame.map((frameLine, idx) => (
                      <li key={`${idx}-${frameLine}`}>
                        {frameLine.replace(/^\d+\.\s*/, '')}
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}

              {/* Optional Conversational Repair & Thinking-Time Helper */}
              {content.conversationalRepair ? (
                <div
                  style={{
                    marginTop: '12px',
                    padding: '13px 15px',
                    borderRadius: '14px',
                    background: 'linear-gradient(180deg, #F8FAFC 0%, #F0FDF4 100%)',
                    border: '1.5px solid #A7F3D0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div
                    className="kpi-eyebrow"
                    style={{ color: 'var(--teal-700)' }}
                  >
                    If You Need Thinking Time or Clarification
                  </div>
                  <p
                    style={{
                      fontSize: '14.5px',
                      color: '#334155',
                      lineHeight: 1.5,
                      margin: 0,
                    }}
                  >
                    {content.conversationalRepair.situation}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    {content.conversationalRepair.phrases.map((phrase) => {
                      const isPhrasePlaying =
                        ttsSnapshot.phase !== 'idle' &&
                        ttsSnapshot.activeText === phrase.trim();
                      return (
                        <button
                          key={phrase}
                          type="button"
                          className={`btn btn-sm ${
                            isPhrasePlaying
                              ? 'btn-outline-teal'
                              : 'btn-secondary'
                          }`}
                          style={{
                            padding: '6px 12px',
                            minHeight: '38px',
                            fontSize: '14px',
                            fontWeight: 700,
                            textAlign: 'left',
                          }}
                          disabled={isRecording}
                          aria-pressed={isPhrasePlaying}
                          onClick={() => handleListenCueText(phrase, coachRate)}
                        >
                          {isPhrasePlaying ? (
                            <Square size={12} aria-hidden="true" />
                          ) : (
                            <Volume2 size={14} aria-hidden="true" />
                          )}
                          <span>&ldquo;{phrase}&rdquo;</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Live-Lighting Target Keyword Chips */}
              {displayKeywords.length > 0 ? (
                <div className="keyword-radar-block" data-tour="step3-target-words">
                  <div className="keyword-radar-label">
                    <Sparkles size={13} aria-hidden="true" />
                    <span>
                      Target words (light up green when heard in your speech):
                    </span>
                  </div>
                  <div className="keyword-radar-chips">
                    {displayKeywords.map((word) => {
                      const used = matchedKeywordSet.has(word.toLowerCase());
                      return (
                        <span
                          key={word}
                          className={`keyword-chip-live ${used ? 'is-lit' : ''}`}
                        >
                          {used ? <Check size={12} aria-hidden="true" /> : null}
                          <span>{word}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="mission-ticket-card">
              <div className="kpi-eyebrow" style={{ color: 'var(--teal-700)', marginBottom: '8px' }}>
                Echo &amp; Shadow Lines (Listen, then Repeat Aloud)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {content.shadowLines?.map((line, index) => {
                  const isLineLoading =
                    ttsSnapshot.phase === 'loading' &&
                    ttsSnapshot.activeText === line.trim();
                  const isLinePlaying =
                    ttsSnapshot.phase === 'playing' &&
                    ttsSnapshot.activeText === line.trim();
                  const isChecked = Boolean(echoChecked[index]);

                  return (
                    <div
                      key={line}
                      className={`echo-line-card ${isChecked ? 'is-done' : ''}`}
                    >
                      <label className="echo-line-check">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(event) =>
                            setEchoChecked((prev) => ({
                              ...prev,
                              [index]: event.target.checked,
                            }))
                          }
                          style={{
                            accentColor: 'var(--emerald-600)',
                            width: '16px',
                            height: '16px',
                            flexShrink: 0,
                          }}
                        />
                        <span>&ldquo;{line}&rdquo;</span>
                      </label>

                      <div className="echo-line-btns">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{
                            padding: '6px 12px',
                            minHeight: '38px',
                            fontSize: '14px',
                          }}
                          disabled={isRecording}
                          aria-label={`Listen slowly to echo line ${index + 1}`}
                          onClick={() => handleListenCueText(line, 0.85)}
                        >
                          <Volume2 size={14} aria-hidden="true" />
                          <span>0.85x</span>
                        </button>
                        <button
                          type="button"
                          className={`btn ${
                            isLineLoading || isLinePlaying
                              ? 'btn-outline-teal'
                              : 'btn-secondary'
                          } btn-sm`}
                          style={{
                            padding: '6px 12px',
                            minHeight: '38px',
                            fontSize: '14px',
                          }}
                          disabled={isRecording}
                          aria-label={`Listen to echo model line ${index + 1}`}
                          aria-pressed={isLineLoading || isLinePlaying}
                          onClick={() => handleListenCueText(line, coachRate)}
                        >
                          {isLineLoading ? (
                            <Loader2
                              size={14}
                              className="animate-spin"
                              aria-hidden="true"
                            />
                          ) : isLinePlaying ? (
                            <Square size={12} aria-hidden="true" />
                          ) : (
                            <Volume2 size={14} aria-hidden="true" />
                          )}
                          <span>
                            {isLineLoading
                              ? 'Loading…'
                              : isLinePlaying
                                ? 'Playing'
                                : 'Listen'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN — Always-Visible Face-to-Face Coach 30-Second Rehearsal Stage */}
        <div
          data-tour="step3-rehearsal-stage"
          className={`voice-coach-stage ${isRecording ? 'is-recording' : ''} ${
            guidedSpeakingDone ? 'is-mastered' : ''
          }`}
        >
          <div className="voice-coach-stage-top">
            <strong style={{ fontSize: '15.5px', color: 'var(--teal-700)' }}>
              30-Second Voice Rehearsal
            </strong>
            {guidedSpeakingDone ? (
              <span className="badge badge-emerald">
                <Check size={12} aria-hidden="true" />
                <span>Verified (+20 XP)</span>
              </span>
            ) : (
              <span className="badge badge-teal">Goal: 2–3 sentences</span>
            )}
          </div>

          <div className="voice-coach-avatar-well">
            <SpeakUpCoachAvatar
              size={78}
              variant={coachVariant}
              isRecording={isRecording}
              isSpeaking={ttsSnapshot.phase !== 'idle'}
            />

            <div className="rehearsal-ring-wrap">
              <svg
                width="86"
                height="86"
                viewBox="0 0 86 86"
                aria-hidden="true"
              >
                <circle
                  cx="43"
                  cy="43"
                  r={ringRadius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="6"
                />
                <circle
                  cx="43"
                  cy="43"
                  r={ringRadius}
                  fill="none"
                  stroke={isRecording ? '#1D4ED8' : '#0F766E'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference.toFixed(1)}
                  strokeDashoffset={ringDashOffset.toFixed(1)}
                  transform="rotate(-90 43 43)"
                />
                <text
                  x="43"
                  y="47"
                  textAnchor="middle"
                  fontFamily="var(--font-ibm-plex-mono), monospace"
                  fontSize="14"
                  fontWeight="700"
                  fill={isRecording ? '#1E40AF' : '#0F172A'}
                >
                  00:{String(secondsLeft).padStart(2, '0')}
                </text>
              </svg>
            </div>
          </div>

          {/* Active Cobalt Recording Banner + Live 16-Segment Meter */}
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
                  alignItems: 'flex-start',
                  gap: '10px',
                  width: '100%',
                }}
              >
                <span className="live-dot" aria-hidden="true" />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <strong
                      style={{ fontSize: '14.5px', color: 'var(--cobalt-700)' }}
                    >
                      Recording Guided Rehearsal
                    </strong>
                    <span
                      className="recording-status-pill mono"
                      style={{ fontWeight: 700 }}
                    >
                      00:{String(secondsLeft).padStart(2, '0')} remaining
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '14.5px',
                      color: '#1E293B',
                      lineHeight: 1.5,
                      marginTop: '4px',
                    }}
                  >
                    Speak 2–3 clear sentences at a steady pace. Click
                    &ldquo;Finish &amp; Verify Rehearsal&rdquo; when done.
                  </div>
                </div>
              </div>

              <div
                className="studio-meter-track"
                style={{ width: '100%' }}
                role="meter"
                aria-label="Guided rehearsal microphone input level"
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

          {silenceNotice && !isRecording ? (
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
              }}
            >
              {silenceNotice}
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
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {hasRecoverableBlob ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleRetryUpload}
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                    <span>Retry Upload</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleRecordAgain}
                >
                  <Mic size={14} aria-hidden="true" />
                  <span>Record Again</span>
                </button>
              </div>
            </div>
          ) : null}

          {/* Primary Rehearsal CTA (Space/Enter native keyboard activation supported) */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {isRecording ? (
              <>
                <button
                  type="button"
                  className="btn btn-lg"
                  style={{
                    background: 'var(--cobalt-600)',
                    color: '#FFFFFF',
                    flex: '1 1 200px',
                  }}
                  disabled={isVerifying}
                  onClick={() => void handleFinishRehearsal()}
                >
                  <Square size={15} aria-hidden="true" />
                  <span>Finish &amp; Verify Rehearsal</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleCancel}
                >
                  <X size={15} aria-hidden="true" />
                  <span>Cancel</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className={`btn btn-lg ${guidedSpeakingDone ? 'btn-secondary' : ''}`}
                style={
                  guidedSpeakingDone
                    ? { width: '100%' }
                    : {
                        width: '100%',
                        background: 'var(--emerald-600)',
                        color: '#FFFFFF',
                      }
                }
                disabled={isVerifying}
                onClick={() => void handleStartRecording()}
              >
                {isVerifying ? (
                  <>
                    <Loader2
                      size={16}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    <span>Verifying Your Speech…</span>
                  </>
                ) : (
                  <>
                    <Mic size={16} aria-hidden="true" />
                    <span>
                      {guidedSpeakingDone
                        ? 'Record Again (Verified ✓)'
                        : 'Start 30-Second Rehearsal'}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Zero-Storage In-Memory Voice Self-Comparison Strip */}
          {rehearsalAudioUrl && !isRecording && !isVerifying ? (
            <div
              role="group"
              aria-label="Compare coach starter and your rehearsal recording"
              style={{
                padding: '11px 13px',
                borderRadius: '11px',
                background:
                  'linear-gradient(180deg, #F0FDFA 0%, #F8FAFC 100%)',
                border: '1.5px solid #99F6E4',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 800,
                    color: 'var(--teal-700)',
                    letterSpacing: '0.02em',
                  }}
                >
                  {isComparingRehearsal
                    ? isPlayingRehearsal
                      ? 'Comparing · Playing Your Rehearsal…'
                      : 'Comparing · Playing Coach Starter First…'
                    : 'Compare Your Voice With Coach'}
                </span>
                <span style={{ fontSize: '12px', color: '#475569' }}>
                  In-memory only · auto-cleared on sign-out
                </span>
              </div>

              <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${
                    starterPreviewActive && !isComparingRehearsal
                      ? 'btn-outline-teal'
                      : 'btn-secondary'
                  }`}
                  aria-pressed={starterPreviewActive && !isComparingRehearsal}
                  onClick={() =>
                    handleListenCueText(content.speakStarter, coachRate)
                  }
                >
                  {starterPreviewActive && !isComparingRehearsal ? (
                    <Square size={12} aria-hidden="true" />
                  ) : (
                    <Volume2 size={14} aria-hidden="true" />
                  )}
                  <span>
                    {starterPreviewActive && !isComparingRehearsal
                      ? 'Stop Coach Starter'
                      : 'Hear Coach Starter'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`btn btn-sm ${
                    isPlayingRehearsal && !isComparingRehearsal
                      ? 'btn-outline-teal'
                      : 'btn-secondary'
                  }`}
                  aria-pressed={isPlayingRehearsal && !isComparingRehearsal}
                  onClick={handleTogglePlayRehearsal}
                >
                  {isPlayingRehearsal && !isComparingRehearsal ? (
                    <Square size={12} aria-hidden="true" />
                  ) : (
                    <Play size={13} aria-hidden="true" />
                  )}
                  <span>
                    {isPlayingRehearsal && !isComparingRehearsal
                      ? 'Stop My Rehearsal'
                      : 'Play My Rehearsal'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`btn btn-sm ${
                    isComparingRehearsal ? 'btn-outline-teal' : 'btn-primary'
                  }`}
                  aria-pressed={isComparingRehearsal}
                  onClick={handleToggleCompareRehearsal}
                >
                  {isComparingRehearsal ? (
                    <Square size={12} aria-hidden="true" />
                  ) : (
                    <AudioLines size={13} aria-hidden="true" />
                  )}
                  <span>
                    {isComparingRehearsal
                      ? 'Stop Compare'
                      : 'Compare (Coach → Me)'}
                  </span>
                </button>
              </div>
            </div>
          ) : null}

          {!guidedSpeakingDone &&
          verifiedSummary &&
          !verifiedSummary.evaluation.passed &&
          !isRecording &&
          !isVerifying ? (
            <div
              role="alert"
              style={{
                padding: '11px 13px',
                borderRadius: '10px',
                background: 'var(--crimson-50)',
                border: '1px solid var(--crimson-200)',
              }}
            >
              <div
                style={{
                  fontSize: '14.5px',
                  fontWeight: 800,
                  color: 'var(--crimson-700)',
                  marginBottom: '5px',
                }}
              >
                Not Mastered Yet — Your Rehearsal Transcript (
                {verifiedSummary.verifiedDurationSec}s ·{' '}
                {verifiedSummary.evaluation.wordCount} words)
              </div>
              {transcriptPreview ? (
                <p
                  style={{
                    fontSize: '15px',
                    color: '#09111E',
                    fontStyle: 'italic',
                    lineHeight: 1.55,
                    marginBottom: '6px',
                  }}
                >
                  &ldquo;{transcriptPreview}&rdquo;
                </p>
              ) : null}
              <p
                style={{
                  fontSize: '14px',
                  color: 'var(--crimson-700)',
                  lineHeight: 1.5,
                }}
              >
                Tap <strong>Start 30-Second Rehearsal</strong> above whenever
                you are ready for another try.
              </p>
            </div>
          ) : null}

          {guidedSpeakingDone && !isRecording && !isVerifying ? (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '11px',
                background: 'var(--emerald-50)',
                border: '1px solid var(--emerald-100)',
              }}
            >
              <strong
                style={{
                  color: 'var(--emerald-700)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '15.5px',
                }}
              >
                <Check size={16} aria-hidden="true" />
                <span>
                  {verifiedSummary
                    ? `${verifiedSummary.verifiedDurationSec}s of clear speech verified (+20 Fluency XP)`
                    : 'Guided Rehearsal Verified (+20 Fluency XP)'}
                </span>
              </strong>

              {transcriptPreview ? (
                <p
                  style={{
                    fontSize: '15px',
                    color: '#09111E',
                    lineHeight: 1.55,
                    marginTop: '7px',
                    fontStyle: 'italic',
                  }}
                >
                  &ldquo;{transcriptPreview}&rdquo;
                </p>
              ) : null}

              <p
                style={{
                  fontSize: '14.5px',
                  color: '#1E293B',
                  lineHeight: 1.55,
                  marginTop: '5px',
                }}
              >
                Great pacing and clarity! Click Continue for your quick Grammar
                &amp; Writing practice.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
