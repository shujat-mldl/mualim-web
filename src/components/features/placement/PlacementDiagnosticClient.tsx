'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
} from '@/lib/audio/recorder';
import { countWords } from '@/lib/curriculum/progress-logic';
import {
  dispatchFluencyXpUpdate,
  subscribeLabSignOut,
} from '@/lib/events/student-events';
import type { PlacementEvaluateResponse } from '@/lib/groq/schemas';
import {
  PLACEMENT_PROMPTS,
  type PlacementPromptId,
} from '@/lib/placement/evaluator';
import { formatDurationMMSS } from '@/lib/speaking/helpers';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type { ProficiencyStage } from '@/types/domain';

interface PlacementDiagnosticClientProps {
  studentStage: ProficiencyStage;
  placedStage: ProficiencyStage | null;
  placementCompleted: boolean;
  activeUnitId: string;
  activeUnitTitle: string;
}

interface RecordedPromptAnswer {
  promptId: PlacementPromptId;
  transcript: string;
  verifiedDurationSec: number;
  wordCount: number;
  audioUrl?: string;
}

type DiagnosticUiState =
  | 'idle'
  | 'recording'
  | 'transcribing'
  | 'evaluating'
  | 'skipping';

const EMPTY_BARS = new Array<number>(16).fill(0);
const TOTAL_SEGMENTS = 16;
const PLACEMENT_API_TIMEOUT_MS = 25_000;
const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

function isPromptAnswerReady(answer: RecordedPromptAnswer | undefined): boolean {
  return Boolean(
    answer &&
      answer.transcript.trim().length > 0 &&
      answer.verifiedDurationSec >= 3 &&
      answer.wordCount >= 5
  );
}

export function PlacementDiagnosticClient({
  studentStage,
  placedStage,
  placementCompleted,
  activeUnitId,
  activeUnitTitle,
}: PlacementDiagnosticClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [stepIndex, setStepIndex] = useState(0);
  const [uiState, setUiState] = useState<DiagnosticUiState>('idle');
  const [answersByPromptId, setAnswersByPromptId] = useState<
    Partial<Record<PlacementPromptId, RecordedPromptAnswer>>
  >({});
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_BARS);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shortNotice, setShortNotice] = useState<string | null>(null);
  const [isPlayingSelf, setIsPlayingSelf] = useState(false);
  const [result, setResult] = useState<PlacementEvaluateResponse | null>(null);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const selfAudioRef = useRef<HTMLAudioElement | null>(null);
  const createdAudioUrlsRef = useRef<Set<string>>(new Set());
  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const currentPrompt = PLACEMENT_PROMPTS[stepIndex] ?? PLACEMENT_PROMPTS[0]!;
  const currentAnswer = answersByPromptId[currentPrompt.id];
  const isRecording = uiState === 'recording';
  const isBusy =
    uiState === 'transcribing' ||
    uiState === 'evaluating' ||
    uiState === 'skipping';

  const getRecorder = useCallback((): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  }, []);

  const stopRecTimer = useCallback(() => {
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
  }, []);

  const stopSelfAudio = useCallback(() => {
    const audio = selfAudioRef.current;
    selfAudioRef.current = null;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore playback reset errors.
      }
    }
    setIsPlayingSelf(false);
  }, []);

  const revokeAllAudioUrls = useCallback(() => {
    stopSelfAudio();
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
  }, [stopSelfAudio]);

  // Deterministic hardware + object URL cleanup on unmount and Shared Lab sign-out
  useEffect(() => {
    const releaseAllMedia = () => {
      stopRecTimer();
      recorderRef.current?.cancel();
      recorderRef.current?.clearLastBlob();
      stopSpeechPlayback();
      revokeAllAudioUrls();
    };

    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseAllMedia();
      setUiState('idle');
      setMeterBars(EMPTY_BARS);
      setRecordingElapsedSec(0);
      setAnswersByPromptId((prev) => {
        const cleaned: Partial<Record<PlacementPromptId, RecordedPromptAnswer>> =
          {};
        for (const [key, value] of Object.entries(prev)) {
          if (value) {
            cleaned[key as PlacementPromptId] = {
              ...value,
              audioUrl: undefined,
            };
          }
        }
        return cleaned;
      });
    });

    return () => {
      unsubscribeSignOut();
      releaseAllMedia();
    };
  }, [revokeAllAudioUrls, stopRecTimer]);

  const isPromptLoading =
    ttsSnapshot.phase === 'loading' &&
    ttsSnapshot.activeText === currentPrompt.prompt.trim();
  const isPromptPlaying =
    ttsSnapshot.phase === 'playing' &&
    ttsSnapshot.activeText === currentPrompt.prompt.trim();
  const isPromptTtsActive = isPromptLoading || isPromptPlaying;

  const handleListenPrompt = () => {
    if (isPromptTtsActive) {
      stopSpeechPlayback();
      return;
    }
    stopSelfAudio();
    speakEnglishText(currentPrompt.prompt, 0.96);
  };

  const handleStartRecording = async () => {
    if (isBusy || isRecording) return;
    setErrorMessage(null);
    setShortNotice(null);
    stopSpeechPlayback();
    stopSelfAudio();

    try {
      const recorder = getRecorder();
      await recorder.start({
        onLevels: (frame) => {
          setMeterBars(frame.bars);
        },
      });
      setUiState('recording');
      setRecordingElapsedSec(0);
      const startedAt = Date.now();
      stopRecTimer();
      recTimerRef.current = window.setInterval(() => {
        setRecordingElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
      }, 250);
    } catch (error) {
      stopRecTimer();
      setUiState('idle');
      setMeterBars(EMPTY_BARS);
      setErrorMessage(mapAudioError(error));
    }
  };

  const handleCancelRecording = () => {
    stopRecTimer();
    recorderRef.current?.cancel();
    setMeterBars(EMPTY_BARS);
    setRecordingElapsedSec(0);
    setUiState('idle');
  };

  const handleStopAndTranscribe = async () => {
    if (!isRecording) return;
    stopRecTimer();
    setMeterBars(EMPTY_BARS);
    setUiState('transcribing');

    try {
      const recorder = getRecorder();
      const recorded = await recorder.stop();

      const extension = recorded.mimeType.includes('mp4') ? 'm4a' : 'webm';
      const formData = new FormData();
      formData.append(
        'audio',
        recorded.blob,
        `placement-${currentPrompt.id}.${extension}`
      );
      formData.append(
        'clientDurationSec',
        String(Math.max(1, Math.round(recorded.durationSec)))
      );

      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        PLACEMENT_API_TIMEOUT_MS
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

      const payload = (await response.json().catch(() => ({}))) as {
        transcript?: string;
        verifiedDurationSec?: number;
        error?: string;
      };

      if (!response.ok || typeof payload.transcript !== 'string') {
        setErrorMessage(
          payload.error ??
            'Could not verify your audio right now. Please click Record Again.'
        );
        setUiState('idle');
        return;
      }

      const transcript = payload.transcript.trim();
      const verifiedDurationSec = Math.max(
        0,
        Math.round(payload.verifiedDurationSec ?? 0)
      );
      const wordCount = countWords(transcript);

      let audioUrl: string | undefined;
      if (
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function' &&
        recorded.blob.size > 0
      ) {
        audioUrl = URL.createObjectURL(recorded.blob);
        createdAudioUrlsRef.current.add(audioUrl);
      }

      // Revoke any previous recording for this prompt so memory stays clean
      const previousUrl = answersByPromptId[currentPrompt.id]?.audioUrl;
      if (previousUrl && previousUrl !== audioUrl) {
        try {
          URL.revokeObjectURL(previousUrl);
        } catch {
          // Ignore revoke failure.
        }
        createdAudioUrlsRef.current.delete(previousUrl);
      }

      setAnswersByPromptId((prev) => ({
        ...prev,
        [currentPrompt.id]: {
          promptId: currentPrompt.id,
          transcript,
          verifiedDurationSec,
          wordCount,
          audioUrl,
        },
      }));

      if (wordCount < 5 || verifiedDurationSec < 3) {
        setShortNotice(
          'We captured a very short clip — please try speaking 2–3 clear sentences so we can place you accurately.'
        );
      } else {
        setShortNotice(null);
      }
    } catch (error) {
      const isAbort =
        error instanceof Error && error.name === 'AbortError';
      setErrorMessage(
        isAbort
          ? 'School Wi-Fi timed out while verifying your audio. Please try again.'
          : error instanceof Error
            ? error.message
            : 'Could not transcribe your recording. Please try again.'
      );
    } finally {
      setRecordingElapsedSec(0);
      setUiState('idle');
    }
  };

  const handleToggleSelfPlayback = () => {
    if (!currentAnswer?.audioUrl) return;
    if (isPlayingSelf) {
      stopSelfAudio();
      return;
    }

    stopSpeechPlayback();
    stopSelfAudio();
    const audio = new Audio(currentAnswer.audioUrl);
    selfAudioRef.current = audio;
    audio.onended = () => {
      if (selfAudioRef.current === audio) {
        selfAudioRef.current = null;
      }
      setIsPlayingSelf(false);
    };
    audio.onerror = () => {
      if (selfAudioRef.current === audio) {
        selfAudioRef.current = null;
      }
      setIsPlayingSelf(false);
    };
    setIsPlayingSelf(true);
    void audio.play().catch(() => {
      setIsPlayingSelf(false);
    });
  };

  const handleGoNextPrompt = () => {
    stopSpeechPlayback();
    stopSelfAudio();
    setErrorMessage(null);
    setShortNotice(null);
    setStepIndex((idx) => Math.min(PLACEMENT_PROMPTS.length - 1, idx + 1));
  };

  const handleSkipPlacement = async () => {
    if (isBusy || isRecording) return;
    stopSpeechPlayback();
    stopSelfAudio();
    setUiState('skipping');
    setErrorMessage(null);

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 12_000);
      let response: Response;
      try {
        response = await fetch('/api/placement/skip', {
          method: 'POST',
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timeoutId);
      }

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setErrorMessage(
          data.error ?? 'Could not save your starting stage right now.'
        );
        setUiState('idle');
        return;
      }

      showToast('Starting at Foundation Stage — Unit 1 ready!', 'success');
      router.push('/dashboard');
      router.refresh();
    } catch (error) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      setErrorMessage(
        isAbort
          ? 'School network took too long to respond. Please check Wi-Fi and try again.'
          : 'Network issue — please retry in a moment.'
      );
      setUiState('idle');
    }
  };

  const handleFinishPlacement = async () => {
    if (isBusy || isRecording) return;
    stopSpeechPlayback();
    stopSelfAudio();

    const orderedResponses = PLACEMENT_PROMPTS.map(
      (p) => answersByPromptId[p.id]
    )
      .filter((item): item is RecordedPromptAnswer => Boolean(item?.transcript))
      .map((item) => ({
        promptId: item.promptId,
        transcript: item.transcript,
        verifiedDurationSec: item.verifiedDurationSec,
      }));

    if (orderedResponses.length === 0) {
      setErrorMessage('Record at least one spoken response before finishing.');
      return;
    }

    setUiState('evaluating');
    setErrorMessage(null);

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        PLACEMENT_API_TIMEOUT_MS
      );

      let response: Response;
      try {
        response = await fetch('/api/placement/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ responses: orderedResponses }),
        });
      } finally {
        window.clearTimeout(timeoutId);
      }

      const payload = (await response.json().catch(() => ({}))) as
        | PlacementEvaluateResponse
        | { error?: string };

      if (!response.ok || !('recommendedStage' in payload)) {
        setErrorMessage(
          'error' in payload && payload.error
            ? payload.error
            : 'Could not evaluate your spoken check right now. Please try again.'
        );
        setUiState('idle');
        return;
      }

      setResult(payload);
      router.refresh();
      if (payload.xpAwarded > 0) {
        dispatchFluencyXpUpdate({
          delta: payload.xpAwarded,
          newTotalXp: payload.newTotalXp,
        });
        showToast(
          `Placed at ${payload.stageDisplayLabel} Stage (+${payload.xpAwarded} Fluency XP)`,
          'success'
        );
      } else {
        showToast(
          `Your placement stage is ${payload.stageDisplayLabel}.`,
          'success'
        );
      }
    } catch {
      setErrorMessage(
        'School Wi-Fi interrupted the check — your recordings are still here. Click Finish to retry.'
      );
    } finally {
      setUiState('idle');
    }
  };

  // Already-completed guard view (prevents duplicate XP farming)
  if (placementCompleted && !result) {
    const resolvedStage = placedStage ?? studentStage;
    return (
      <section
        className="mualim-card"
        style={{
          maxWidth: '720px',
          margin: '0 auto',
          padding: '28px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '10px',
          }}
        >
          <span className="badge badge-emerald">
            <CheckCircle2 size={13} aria-hidden="true" />
            <span>Spoken Placement Complete</span>
          </span>
          <span className="badge badge-teal">{resolvedStage} Stage</span>
        </div>

        <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#064E3B' }}>
          Your starting stage is already set to {resolvedStage} Stage
        </h1>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--ink-700)',
            marginTop: '8px',
            lineHeight: 1.55,
          }}
        >
          You have already completed or skipped the initial 3-minute placement
          check. Continue building real fluency in your active unit or explore
          unlocked review units along your Learning Path.
        </p>

        <div
          style={{
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap',
            marginTop: '20px',
          }}
        >
          <Link href={`/units/${activeUnitId}`} className="btn btn-primary">
            <span>Continue {activeUnitTitle}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <Link href="/learning-path" className="btn btn-secondary">
            View Full Learning Path
          </Link>
          <Link href="/dashboard" className="btn btn-ghost">
            Back to Today
          </Link>
        </div>
      </section>
    );
  }

  // Placement Result Card
  if (result) {
    const skillBars = [
      { label: 'Fluency & Pacing', score: result.fluencyScore },
      { label: 'Grammar & Tense Control', score: result.grammarScore },
      { label: 'Vocabulary Range', score: result.vocabularyScore },
    ];

    return (
      <section
        className="mualim-card"
        aria-label="Spoken Placement Recommendation"
        style={{
          maxWidth: '780px',
          margin: '0 auto',
          padding: '28px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="badge badge-teal">
              <Award size={13} aria-hidden="true" />
              <span>Recommended Starting Stage</span>
            </span>
            {result.xpAwarded > 0 ? (
              <span className="badge badge-emerald mono">
                <Sparkles size={12} aria-hidden="true" />
                <span>+{result.xpAwarded} XP</span>
              </span>
            ) : null}
          </div>

          <span className="badge badge-neutral mono">
            {result.totalVerifiedSec}s verified speech · {result.totalWords}{' '}
            words
          </span>
        </div>

        <h1 style={{ fontSize: '26px', fontWeight: 800, color: '#064E3B' }}>
          {result.stageDisplayLabel} Stage Unlocked
        </h1>
        <p
          style={{
            fontSize: '14px',
            color: 'var(--ink-700)',
            marginTop: '6px',
            marginBottom: '20px',
            lineHeight: 1.55,
          }}
        >
          Based on your verified spoken responses, your Learning Path now opens
          at <strong>{result.unlockedUnitTitle}</strong>
          {result.recommendedStage !== 'foundation'
            ? ' — with earlier-stage units also open anytime for quick review.'
            : ' so you can build clear, steady speaking momentum from Day 1.'}
        </p>

        {/* 3 Skill Bars */}
        <div
          style={{
            padding: '16px 18px',
            borderRadius: '12px',
            background: 'var(--surface-muted)',
            border: '1px solid var(--border-subtle)',
            marginBottom: '18px',
          }}
        >
          {skillBars.map((bar) => {
            const barTone = getProgressTone(bar.score);
            return (
              <div key={bar.label} className="skill-row">
                <div className="skill-row-top">
                  <span
                    style={{
                      fontSize: '15px',
                      fontWeight: 700,
                      color: '#09111E',
                    }}
                  >
                    {bar.label}
                  </span>
                  <span
                    className="mono"
                    style={{
                      fontSize: '14.5px',
                      fontWeight: 800,
                      color: barTone.textHex,
                    }}
                  >
                    {bar.score}%
                  </span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label={`${bar.label}: ${bar.score}%`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={barTone.clampedPct}
                >
                  <div
                    className={barTone.fillClass}
                    style={{ width: barTone.barWidthCss }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Strength & Next Focus */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '12px',
            marginBottom: '22px',
          }}
        >
          <div
            style={{
              padding: '14px',
              borderRadius: '11px',
              background: 'var(--emerald-50)',
              border: '1px solid var(--emerald-100)',
            }}
          >
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--emerald-700)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '4px',
              }}
            >
              Strength
            </div>
            <p style={{ fontSize: '13.5px', color: 'var(--ink-800)', margin: 0 }}>
              {result.strengthSummary}
            </p>
          </div>

          <div
            style={{
              padding: '14px',
              borderRadius: '11px',
              background: 'var(--teal-50)',
              border: '1px solid var(--teal-100)',
            }}
          >
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--teal-700)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: '4px',
              }}
            >
              Next Focus
            </div>
            <p style={{ fontSize: '13.5px', color: 'var(--ink-800)', margin: 0 }}>
              {result.focusNextTip}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link
            href={`/units/${result.unlockedUnitId}`}
            className="btn btn-primary"
          >
            <span>
              Start {result.stageDisplayLabel} Stage ({result.unlockedUnitTitle}
              ) →
            </span>
          </Link>
          <Link href="/learning-path" className="btn btn-secondary">
            View Full Learning Path
          </Link>
        </div>
      </section>
    );
  }

  const canAdvance = isPromptAnswerReady(currentAnswer) && !isRecording && !isBusy;
  const isFinalStep = stepIndex === PLACEMENT_PROMPTS.length - 1;

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto' }}>
      {/* Header Banner */}
      <section
        className="mualim-card"
        data-tour="placement-hero"
        style={{
          marginBottom: '18px',
          background:
            'linear-gradient(to right, var(--teal-50), var(--surface) 64%)',
          borderColor: 'var(--teal-100)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: '6px',
          }}
        >
          <span className="badge badge-teal">
            <Mic size={12} aria-hidden="true" />
            <span>3-Minute Spoken Check</span>
          </span>
          <span className="badge badge-emerald">+30 Fluency XP</span>
        </div>

        <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#064E3B' }}>
          Adaptive Spoken Placement Check
        </h1>
        <p
          style={{
            fontSize: '13.5px',
            color: 'var(--ink-700)',
            marginTop: '4px',
          }}
        >
          Answer 3 short voice prompts aloud so SpeakUp by Mualim can recommend
          whether you start at <strong>Foundation</strong>,{' '}
          <strong>Developing</strong>, or <strong>Intermediate</strong> Stage.
        </p>

        {/* Step Progress Pills */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            marginTop: '14px',
          }}
        >
          {PLACEMENT_PROMPTS.map((promptItem, idx) => {
            const answered = isPromptAnswerReady(
              answersByPromptId[promptItem.id]
            );
            const active = idx === stepIndex;
            return (
              <button
                key={promptItem.id}
                type="button"
                disabled={isRecording || isBusy}
                onClick={() => {
                  stopSpeechPlayback();
                  stopSelfAudio();
                  setStepIndex(idx);
                  setErrorMessage(null);
                  setShortNotice(null);
                }}
                className={`btn btn-sm ${
                  active
                    ? 'btn-primary'
                    : answered
                      ? 'btn-secondary'
                      : 'btn-ghost'
                }`}
                style={
                  !active && answered
                    ? {
                        borderColor: 'var(--emerald-200)',
                        background: 'var(--emerald-50)',
                        color: 'var(--emerald-700)',
                      }
                    : undefined
                }
              >
                <span>
                  {answered ? '✓ ' : ''}Prompt {promptItem.stepNumber} ·{' '}
                  {promptItem.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Prompt Card + Recording Dock */}
      <section
        className="mualim-card"
        style={{ padding: 0, overflow: 'hidden', marginBottom: '18px' }}
      >
        <div style={{ padding: '22px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              marginBottom: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="badge badge-teal">
                Prompt {currentPrompt.stepNumber} of {PLACEMENT_PROMPTS.length}
              </span>
              <span className="badge badge-neutral mono">
                <Clock size={12} aria-hidden="true" />
                <span>Target: {currentPrompt.targetDurationLabel}</span>
              </span>
            </div>

            <button
              type="button"
              className={`btn ${isPromptTtsActive ? 'btn-outline-teal' : 'btn-secondary'} btn-sm`}
              disabled={isRecording || isBusy}
              aria-pressed={isPromptTtsActive}
              onClick={handleListenPrompt}
            >
              {isPromptLoading ? (
                <Loader2
                  size={14}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : isPromptPlaying ? (
                <Square size={12} aria-hidden="true" />
              ) : (
                <Volume2 size={14} aria-hidden="true" />
              )}
              <span>
                {isPromptLoading
                  ? 'Loading Prompt…'
                  : isPromptPlaying
                    ? 'Stop Prompt'
                    : 'Listen to Prompt'}
              </span>
            </button>
          </div>

          <h2
            style={{
              fontSize: '20px',
              fontWeight: 800,
              color: '#064E3B',
              marginBottom: '8px',
            }}
          >
            {currentPrompt.title}
          </h2>
          <p
            style={{
              fontSize: '15px',
              color: 'var(--ink-800)',
              lineHeight: 1.55,
              marginBottom: '14px',
            }}
          >
            {currentPrompt.prompt}
          </p>

          <div
            style={{
              padding: '11px 14px',
              borderRadius: '10px',
              background: 'var(--teal-50)',
              border: '1px solid var(--teal-100)',
              fontSize: '13px',
              color: 'var(--teal-700)',
            }}
          >
            <strong>Sentence starter:</strong> &ldquo;{currentPrompt.starter}
            &rdquo;
          </div>

          {errorMessage ? (
            <div
              role="alert"
              style={{
                marginTop: '14px',
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'var(--crimson-50)',
                border: '1px solid var(--crimson-200)',
                color: 'var(--crimson-700)',
                fontSize: '13px',
                fontWeight: 500,
              }}
            >
              {errorMessage}
            </div>
          ) : null}

          {shortNotice ? (
            <div
              role="status"
              style={{
                marginTop: '14px',
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'var(--amber-50)',
                border: '1px solid var(--amber-200)',
                color: 'var(--amber-700)',
                fontSize: '13px',
                fontWeight: 500,
              }}
            >
              {shortNotice}
            </div>
          ) : null}

          {/* Verified Transcript Review */}
          {currentAnswer && !isRecording ? (
            <div
              style={{
                marginTop: '16px',
                padding: '14px',
                borderRadius: '11px',
                background: 'var(--surface-muted)',
                border: '1px solid var(--border-subtle)',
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
                <span className="badge badge-emerald mono">
                  <CheckCircle2 size={12} aria-hidden="true" />
                  <span>
                    {currentAnswer.verifiedDurationSec}s verified ·{' '}
                    {currentAnswer.wordCount} words
                  </span>
                </span>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {currentAnswer.audioUrl ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleToggleSelfPlayback}
                    >
                      {isPlayingSelf ? (
                        <>
                          <Square size={12} aria-hidden="true" />
                          <span>Stop Playback</span>
                        </>
                      ) : (
                        <>
                          <Play size={12} aria-hidden="true" />
                          <span>Play My Voice</span>
                        </>
                      )}
                    </button>
                  ) : null}

                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={isBusy}
                    onClick={() => void handleStartRecording()}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Record Again</span>
                  </button>
                </div>
              </div>

              <p
                style={{
                  fontSize: '13.5px',
                  color: 'var(--ink-800)',
                  margin: 0,
                  lineHeight: 1.5,
                }}
              >
                &ldquo;{currentAnswer.transcript}&rdquo;
              </p>
            </div>
          ) : null}
        </div>

        {/* Recording Dock (Cobalt strictly while isRecording === true) */}
        <div
          className={`recording-dock ${isRecording ? 'is-recording' : ''}`}
          data-tour="placement-recorder"
          style={{
            padding: '18px 22px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {isRecording ? (
                <span
                  className="recording-status-pill mono"
                  role="status"
                  aria-live="polite"
                >
                  <span
                    className="live-dot"
                    style={{ marginTop: 0 }}
                    aria-hidden="true"
                  />
                  <span>REC {formatDurationMMSS(recordingElapsedSec)}</span>
                </span>
              ) : null}
              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: isRecording ? 'var(--cobalt-700)' : 'var(--ink-700)',
                }}
              >
                {isRecording
                  ? 'Listening — speak naturally, then click Stop & Verify'
                  : uiState === 'transcribing'
                    ? 'Verifying your spoken response with Whisper…'
                    : uiState === 'evaluating'
                      ? 'Evaluating your 3 spoken responses…'
                      : 'Click the microphone and answer aloud'}
              </span>
            </div>
          </div>

          {/* 16-bar AnalyserNode Live Meter */}
          <div
            className="studio-meter-track"
            role="meter"
            aria-label="Live microphone input level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={
              isRecording
                ? Math.round(
                    (meterBars.reduce((sum, v) => sum + v, 0) /
                      Math.max(1, meterBars.length)) *
                      100
                  )
                : 0
            }
          >
            {Array.from({ length: TOTAL_SEGMENTS }).map((_, index) => {
              const level = isRecording ? (meterBars[index] ?? 0) : 0;
              const isLit = isRecording && level > 0.08;
              const scaleY = isLit ? Math.max(0.25, Math.min(1, level)) : 0.22;
              return (
                <div
                  key={index}
                  className={`studio-meter-seg ${isLit ? 'recording-lit' : ''}`}
                  style={{ transform: `scaleY(${scaleY.toFixed(2)})` }}
                />
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ minWidth: '120px' }}>
              {isRecording ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCancelRecording}
                >
                  <X size={14} aria-hidden="true" />
                  <span>Cancel</span>
                </button>
              ) : (
                <span style={{ fontSize: '12px', color: 'var(--ink-500)' }}>
                  Aim for {currentPrompt.targetDurationLabel}
                </span>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <button
                type="button"
                className={`studio-mic-btn ${isRecording ? 'recording' : ''}`}
                disabled={isBusy}
                aria-label={
                  isRecording ? 'Stop & Verify Speech' : 'Start Recording'
                }
                onClick={() => {
                  if (isRecording) {
                    void handleStopAndTranscribe();
                  } else {
                    void handleStartRecording();
                  }
                }}
              >
                {isBusy ? (
                  <Loader2
                    size={24}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : isRecording ? (
                  <Square size={22} aria-hidden="true" />
                ) : (
                  <Mic size={26} aria-hidden="true" />
                )}
              </button>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: isRecording ? 'var(--cobalt-700)' : 'var(--ink-700)',
                }}
              >
                {isRecording
                  ? 'Stop & Verify Speech'
                  : uiState === 'transcribing'
                    ? 'Verifying…'
                    : currentAnswer
                      ? 'Record Again'
                      : 'Click to Speak'}
              </span>
            </div>

            <div
              style={{
                minWidth: '170px',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
              {isFinalStep ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!canAdvance}
                  onClick={() => void handleFinishPlacement()}
                >
                  {uiState === 'evaluating' ? (
                    <>
                      <Loader2
                        size={14}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      <span>Evaluating…</span>
                    </>
                  ) : (
                    <>
                      <span>Finish &amp; Get My Stage Recommendation</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!canAdvance}
                  onClick={handleGoNextPrompt}
                >
                  <span>Next Prompt →</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer Escape Hatch */}
      <div
        data-tour="placement-skip"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: '12.5px', color: 'var(--ink-500)' }}>
          No headset or prefer to start from the beginning?
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={isRecording || isBusy}
          onClick={() => void handleSkipPlacement()}
        >
          {uiState === 'skipping'
            ? 'Skipping…'
            : 'Skip Check & Start at Unit 1'}
        </button>
      </div>
    </div>
  );
}
