'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Clock,
  Compass,
  Headphones,
  Loader2,
  Mic,
  Square,
  Users,
  Volume2,
} from 'lucide-react';
import { SpeakingStudioProgressiveGuide } from '@/components/features/onboarding/SpeakingStudioProgressiveGuide';
import { MicCheckModal } from '@/components/features/speaking/MicCheckModal';
import {
  PartnerTurnStage,
  type PartnerLabPersistedState,
} from '@/components/features/speaking/PartnerTurnStage';
import { RecordingDock } from '@/components/features/speaking/RecordingDock';
import { StudioContextRail } from '@/components/features/speaking/StudioContextRail';
import {
  TranscriptFeed,
  type StudioTranscriptMessage,
} from '@/components/features/speaking/TranscriptFeed';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import {
  dispatchFluencyXpUpdate,
  dispatchOpenContextualGuide,
  subscribeLabSignOut,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { updateSpeakingPreferencesAction } from '@/lib/progress/actions';
import {
  canTriggerSpacebarShortcut,
  formatDurationMMSS,
  resolveRetryRecoveryStrategy,
  type StudioMachineState,
} from '@/lib/speaking/helpers';
import type {
  CuratedSpeakingTopic,
  SpeakingStudioContext,
} from '@/lib/speaking/loader';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import { resolveApiClientError } from '@/lib/ui/api-client-error';
import { getActiveOverlayCount } from '@/lib/ui/overlay-stack';
import type { MicModeDb } from '@/types/database';

interface SpeakingStudioClientProps {
  studentId?: string;
  hasZeroProgress?: boolean;
  context: SpeakingStudioContext;
  initialPlaybackRate?: 0.85 | 1.0 | 1.15;
  initialStudioMode?: 'coach' | 'partner';
}

const EMPTY_BARS = new Array<number>(16).fill(0);
const STUDIO_API_TIMEOUT_MS = 25_000;
const PLAYBACK_SPEEDS = [
  { label: '0.85x Calm', rate: 0.85 as const },
  { label: '1.0x Natural', rate: 1.0 as const },
  { label: '1.15x Energetic', rate: 1.15 as const },
];
const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

export function SpeakingStudioClient({
  studentId = 'student',
  hasZeroProgress = false,
  context,
  initialPlaybackRate = 1.0,
  initialStudioMode = 'coach',
}: SpeakingStudioClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [studioInitiallyUntouched] = useState(
    () => context.todaySpeakingSec === 0
  );
  const [urduSupport, setUrduSupport] = useState<boolean>(context.urduSupport);
  const [studioMode, setStudioMode] = useState<'coach' | 'partner'>(
    initialStudioMode
  );
  const [partnerStateByTopicId, setPartnerStateByTopicId] = useState<
    Record<string, PartnerLabPersistedState>
  >({});
  const [selectedTopic, setSelectedTopic] = useState<CuratedSpeakingTopic>(
    context.initialTopic
  );
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionInitNonce, setSessionInitNonce] = useState<number>(0);
  const [studioState, setStudioState] =
    useState<StudioMachineState>('initializing');

  const [messages, setMessages] = useState<StudioTranscriptMessage[]>([]);
  const [hints, setHints] = useState<string[]>([]);
  const [activeSpeakingSec, setActiveSpeakingSec] = useState(0);
  const [studentTurnCount, setStudentTurnCount] = useState(0);
  const [shouldWrapUp, setShouldWrapUp] = useState(false);

  const [micMode, setMicMode] = useState<MicModeDb>(context.initialMicMode);
  const [spaceShortcut, setSpaceShortcut] = useState<boolean>(
    context.initialSpaceShortcut
  );
  const [playbackRate, setPlaybackRate] = useState<number>(initialPlaybackRate);

  const [micCheckOpen, setMicCheckOpen] = useState(false);
  const [micChecked, setMicChecked] = useState(false);
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_BARS);

  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingTurnRetry, setPendingTurnRetry] = useState<{
    transcript: string;
    durationSec: number;
    audioBlob?: Blob;
  } | null>(null);
  const [hasRecoverableBlob, setHasRecoverableBlob] = useState(false);
  const [playingStudentMessageId, setPlayingStudentMessageId] = useState<
    string | null
  >(null);

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const holdStartMsRef = useRef<number>(0);
  const recTimerRef = useRef<number | null>(null);
  const sessionInitVersionRef = useRef<number>(0);
  const createdAudioUrlsRef = useRef<Set<string>>(new Set());
  const studentAudioRef = useRef<HTMLAudioElement | null>(null);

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

  const cleanupHardware = useCallback(() => {
    stopRecTimer();
    recorderRef.current?.cancel();
    setMeterBars(EMPTY_BARS);
    setRecordingElapsedSec(0);
  }, [stopRecTimer]);

  const stopStudentAudioPlayback = useCallback(() => {
    const audio = studentAudioRef.current;
    studentAudioRef.current = null;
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
    setPlayingStudentMessageId(null);
  }, []);

  const revokeAllStudentAudioUrls = useCallback(() => {
    stopStudentAudioPlayback();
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
  }, [stopStudentAudioPlayback]);

  // Live Topbar Urdu support sync for contextual studio tips
  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  // Guarantee hardware & in-memory blob URL cleanup on unmount and Shared Lab sign-out
  useEffect(() => {
    const releaseAllMedia = () => {
      stopRecTimer();
      recorderRef.current?.cancel();
      recorderRef.current?.clearLastBlob();
      stopSpeechPlayback();
      revokeAllStudentAudioUrls();
    };

    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseAllMedia();
      setHasRecoverableBlob(false);
      setPendingTurnRetry(null);
      setMessages((prev) =>
        prev.map((m) => (m.audioUrl ? { ...m, audioUrl: undefined } : m))
      );
      setMeterBars(EMPTY_BARS);
      setRecordingElapsedSec(0);
      setMicCheckOpen(false);
      setPartnerStateByTopicId({});
    });

    return () => {
      unsubscribeSignOut();
      releaseAllMedia();
    };
  }, [revokeAllStudentAudioUrls, stopRecTimer]);

  const retryInitSession = useCallback(() => {
    setErrorMessage(null);
    setStudioState('initializing');
    setSessionInitNonce((prev) => prev + 1);
  }, []);

  // Create speaking session once per selected topic (always runs on mount so AI Coach is ready immediately)
  useEffect(() => {
    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, STUDIO_API_TIMEOUT_MS);
    const version = sessionInitVersionRef.current + 1;
    sessionInitVersionRef.current = version;

    async function initSession() {
      try {
        const response = await fetch('/api/speaking/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            unitId: selectedTopic.unitId,
            lessonId: selectedTopic.lessonId,
            topicTitle: selectedTopic.topicTitle,
            taskPrompt: selectedTopic.taskPrompt,
            spaceShortcut,
          }),
        });

        let payload:
          | {
              error?: string;
              sessionId?: string;
              openingTurn?: {
                speaker: 'ai';
                turnIndex: number;
                transcript: string;
              };
              initialHints?: string[];
            }
          | undefined;
        try {
          payload = (await response.json()) as typeof payload;
        } catch {
          payload = undefined;
        }

        if (
          (!timedOut && controller.signal.aborted) ||
          sessionInitVersionRef.current !== version
        ) {
          return;
        }

        if (!response.ok || !payload?.sessionId || !payload.openingTurn) {
          const resolved = resolveApiClientError({
            status: response.status,
            retryAfterHeader: response.headers.get('Retry-After'),
            payloadError: payload?.error,
            fallbackMessage:
              'Could not start speaking session. Check your connection and reload.',
          });
          setErrorMessage(resolved.message);
          setStudioState('upload_error');
          return;
        }

        revokeAllStudentAudioUrls();
        setSessionId(payload.sessionId);
        setMessages([
          {
            id: `turn-0-${payload.sessionId}`,
            speaker: 'ai',
            transcript: payload.openingTurn.transcript,
          },
        ]);
        setHints(payload.initialHints ?? []);
        setActiveSpeakingSec(0);
        setStudentTurnCount(0);
        setShouldWrapUp(false);
        setSpeechNotice(null);
        setErrorMessage(null);
        setPendingTurnRetry(null);
        setStudioState('idle');
      } catch {
        if (controller.signal.aborted && !timedOut) return;
        setErrorMessage(
          timedOut
            ? 'Starting your speaking session timed out on school Wi-Fi. Click Retry.'
            : 'Unable to reach the speaking server. Check school Wi-Fi and refresh.'
        );
        setStudioState('upload_error');
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    void initSession();
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
    // Intentionally re-run ONLY when selectedTopic or explicit retryInitSession nonce changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTopic, sessionInitNonce]);

  const handleReplayCoach = useCallback(
    (text: string) => {
      stopStudentAudioPlayback();
      const trimmed = text.trim();
      if (ttsSnapshot.phase !== 'idle' && ttsSnapshot.activeText === trimmed) {
        stopSpeechPlayback();
        return;
      }
      const ok = speakEnglishText(trimmed, playbackRate);
      if (!ok) {
        showToast(
          'Audio playback is unavailable in this browser — read your coach’s prompt above.',
          'warn'
        );
      }
    },
    [
      playbackRate,
      showToast,
      stopStudentAudioPlayback,
      ttsSnapshot.activeText,
      ttsSnapshot.phase,
    ]
  );

  const handleTogglePlayStudentAudio = useCallback(
    (messageId: string, audioUrl: string) => {
      if (playingStudentMessageId === messageId) {
        stopStudentAudioPlayback();
        return;
      }

      stopSpeechPlayback();
      stopStudentAudioPlayback();

      if (typeof Audio === 'undefined') {
        showToast(
          'Audio playback is unavailable in this browser.',
          'warn'
        );
        return;
      }

      const audio = new Audio(audioUrl);
      studentAudioRef.current = audio;
      setPlayingStudentMessageId(messageId);

      audio.onended = () => {
        if (studentAudioRef.current === audio) {
          studentAudioRef.current = null;
          setPlayingStudentMessageId(null);
        }
      };

      audio.onerror = () => {
        if (studentAudioRef.current === audio) {
          studentAudioRef.current = null;
          setPlayingStudentMessageId(null);
        }
        showToast(
          'Could not replay your recording in this browser.',
          'warn'
        );
      };

      void audio.play().catch(() => {
        if (studentAudioRef.current === audio) {
          studentAudioRef.current = null;
          setPlayingStudentMessageId(null);
        }
        showToast(
          'Could not replay your recording in this browser.',
          'warn'
        );
      });
    },
    [playingStudentMessageId, showToast, stopStudentAudioPlayback]
  );

  const submitStudentTurn = useCallback(
    async (
      transcript: string,
      verifiedDurationSec: number,
      audioBlob?: Blob
    ) => {
      if (!sessionId) {
        setErrorMessage('Speaking session is not ready yet. Please wait.');
        setStudioState('upload_error');
        return;
      }

      const clampedDuration = Math.min(120, Math.max(2, verifiedDurationSec));
      setStudioState('thinking');
      setErrorMessage(null);
      setSpeechNotice(null);

      try {
        const recentTurns = messages.slice(-10).map((m) => ({
          speaker: m.speaker,
          transcript: m.transcript,
        }));

        const controller = new AbortController();
        const timeoutId = window.setTimeout(
          () => controller.abort(),
          STUDIO_API_TIMEOUT_MS
        );

        let response: Response;
        try {
          response = await fetch('/api/speaking/turn', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              sessionId,
              topicTitle: selectedTopic.topicTitle,
              stage: context.stageDb,
              recentTurns,
              studentTranscript: transcript,
              durationSec: clampedDuration,
            }),
          });
        } finally {
          window.clearTimeout(timeoutId);
        }

        let payload:
          | {
              error?: string;
              coachReply?: string;
              inlineTip?: string | null;
              nextHints?: string[];
              shouldWrapUp?: boolean;
              activeSpeakingSec?: number;
              xpAwarded?: number;
              newTotalXp?: number;
            }
          | undefined;
        try {
          payload = (await response.json()) as typeof payload;
        } catch {
          payload = undefined;
        }

        if (!response.ok || !payload?.coachReply) {
          setPendingTurnRetry({
            transcript,
            durationSec: clampedDuration,
            audioBlob,
          });
          const resolved = resolveApiClientError({
            status: response.status,
            retryAfterHeader: response.headers.get('Retry-After'),
            payloadError: payload?.error,
            fallbackMessage:
              'Could not reach SpeakUp Coach right now. Your transcript is saved — click Retry Coach Reply.',
          });
          setErrorMessage(resolved.message);
          setStudioState('upload_error');
          return;
        }

        const xp = payload.xpAwarded ?? 0;
        const turnNonce = Date.now();
        let studentAudioUrl: string | undefined;
        if (
          audioBlob &&
          typeof URL !== 'undefined' &&
          typeof URL.createObjectURL === 'function'
        ) {
          studentAudioUrl = URL.createObjectURL(audioBlob);
          createdAudioUrlsRef.current.add(studentAudioUrl);
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `student-${turnNonce}`,
            speaker: 'student',
            transcript,
            durationSec: clampedDuration,
            xpAwarded: xp,
            ...(studentAudioUrl ? { audioUrl: studentAudioUrl } : {}),
          },
          {
            id: `ai-${turnNonce}`,
            speaker: 'ai',
            transcript: payload.coachReply!,
            inlineTip: payload.inlineTip ?? null,
          },
        ]);

        if (typeof payload.activeSpeakingSec === 'number') {
          setActiveSpeakingSec(payload.activeSpeakingSec);
        } else {
          setActiveSpeakingSec((prev) => prev + clampedDuration);
        }

        setStudentTurnCount((prev) => prev + 1);
        if (payload.nextHints && payload.nextHints.length > 0) {
          setHints(payload.nextHints);
        }
        if (payload.shouldWrapUp) {
          setShouldWrapUp(true);
        }

        setPendingTurnRetry(null);
        recorderRef.current?.clearLastBlob();
        setHasRecoverableBlob(false);
        setStudioState('idle');

        if (xp > 0 || typeof payload.newTotalXp === 'number') {
          dispatchFluencyXpUpdate({
            delta: xp > 0 ? xp : undefined,
            newTotalXp: payload.newTotalXp,
          });
        }

        if (xp > 0) {
          showToast(`Nice turn! +${xp} Fluency XP`, 'success');
        }
      } catch {
        setPendingTurnRetry({
          transcript,
          durationSec: clampedDuration,
          audioBlob,
        });
        setErrorMessage(
          'School Wi-Fi dropped while waiting for your coach’s reply. Your transcript is safe — click Retry Coach Reply.'
        );
        setStudioState('upload_error');
      }
    },
    [context.stageDb, messages, selectedTopic.topicTitle, sessionId, showToast]
  );

  const transcribeAndSubmitAudio = useCallback(
    async (recording: RecordedAudioResult) => {
      setStudioState('transcribing');
      setErrorMessage(null);
      setSpeechNotice(null);

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File([recording.blob], `turn.${extension}`, {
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
          STUDIO_API_TIMEOUT_MS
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

        let payload:
          | {
              error?: string;
              transcript?: string;
              verifiedDurationSec?: number;
            }
          | undefined;
        try {
          payload = (await response.json()) as typeof payload;
        } catch {
          payload = undefined;
        }

        if (!response.ok) {
          const resolved = resolveApiClientError({
            status: response.status,
            retryAfterHeader: response.headers.get('Retry-After'),
            payloadError: payload?.error,
            fallbackMessage:
              'Upload failed on lab Wi-Fi. Your recording is preserved — click Resend Saved Audio.',
          });
          setErrorMessage(resolved.message);
          setStudioState('upload_error');
          return;
        }

        const transcript = (payload?.transcript ?? '').trim();
        const verifiedDurationSec = payload?.verifiedDurationSec ?? 0;

        if (!transcript || verifiedDurationSec <= 0) {
          recorderRef.current?.clearLastBlob();
          setHasRecoverableBlob(false);
          setSpeechNotice(
            "We didn't catch clear speech — check your headset mic and try again."
          );
          setStudioState('idle');
          return;
        }

        const effectiveDuration = Math.max(2, verifiedDurationSec);
        await submitStudentTurn(transcript, effectiveDuration, recording.blob);
      } catch {
        setErrorMessage(
          'School Wi-Fi dropped while uploading your audio. Your recording is preserved — click Resend Saved Audio.'
        );
        setStudioState('upload_error');
      }
    },
    [submitStudentTurn]
  );

  const handleStartRecording = useCallback(async () => {
    if (studioState !== 'idle' && studioState !== 'upload_error') return;
    if (!sessionId) return;

    stopSpeechPlayback();
    stopStudentAudioPlayback();
    setSpeechNotice(null);
    setErrorMessage(null);
    setPendingTurnRetry(null);
    setRecordingElapsedSec(0);
    setMeterBars(EMPTY_BARS);

    try {
      const recorder = getRecorder();
      await recorder.start({
        onLevels: (frame) => {
          setMeterBars(frame.bars);
        },
      });

      holdStartMsRef.current = Date.now();
      setStudioState('recording');

      stopRecTimer();
      recTimerRef.current = window.setInterval(() => {
        setRecordingElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      cleanupHardware();
      setErrorMessage(mapAudioError(error));
      setStudioState('upload_error');
    }
  }, [
    cleanupHardware,
    getRecorder,
    sessionId,
    stopRecTimer,
    stopStudentAudioPlayback,
    studioState,
  ]);

  const handleStopAndSubmit = useCallback(
    async (enforceHoldMinimum: boolean) => {
      const recorder = recorderRef.current;
      if (!recorder || !recorder.isRecording()) return;

      const heldMs = holdStartMsRef.current
        ? Date.now() - holdStartMsRef.current
        : 0;
      holdStartMsRef.current = 0;
      stopRecTimer();
      setMeterBars(EMPTY_BARS);

      if (enforceHoldMinimum && heldMs < 2000) {
        recorder.cancel();
        setRecordingElapsedSec(0);
        setStudioState('idle');
        showToast(
          'Hold the microphone for at least 2 seconds while speaking, then release.',
          'warn'
        );
        return;
      }

      try {
        const result = await recorder.stop();
        setHasRecoverableBlob(true);
        setRecordingElapsedSec(0);
        await transcribeAndSubmitAudio(result);
      } catch (error) {
        cleanupHardware();
        setErrorMessage(mapAudioError(error));
        setStudioState('upload_error');
      }
    },
    [cleanupHardware, showToast, stopRecTimer, transcribeAndSubmitAudio]
  );

  const handleCancelRecording = useCallback(() => {
    cleanupHardware();
    setStudioState('idle');
    showToast('Recording cancelled — ready when you are', 'warn');
  }, [cleanupHardware, showToast]);

  const handleClickMic = useCallback(() => {
    if (studioState === 'recording') {
      void handleStopAndSubmit(false);
    } else if (studioState === 'idle' || studioState === 'upload_error') {
      void handleStartRecording();
    }
  }, [handleStartRecording, handleStopAndSubmit, studioState]);

  const handleHoldPointerDown = useCallback(() => {
    if (studioState === 'idle' || studioState === 'upload_error') {
      void handleStartRecording();
    }
  }, [handleStartRecording, studioState]);

  const handleHoldPointerUp = useCallback(() => {
    if (studioState === 'recording') {
      void handleStopAndSubmit(true);
    }
  }, [handleStopAndSubmit, studioState]);

  // Opt-in Spacebar shortcut (OFF by default, blocked in modals, partner mode, & interactive inputs)
  useEffect(() => {
    if (studioMode !== 'coach') return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.code !== 'Space') return;

      const activeEl = document.activeElement;
      const activeTagName = activeEl?.tagName ?? '';
      const isContentEditable =
        activeEl instanceof HTMLElement ? activeEl.isContentEditable : false;

      const allowed = canTriggerSpacebarShortcut({
        spaceShortcutEnabled: spaceShortcut,
        modalOpen: micCheckOpen || getActiveOverlayCount() > 0,
        activeTagName,
        isContentEditable,
        isRepeat: event.repeat,
        studioState,
      });

      if (!allowed) return;
      event.preventDefault();

      if (studioState === 'recording') {
        void handleStopAndSubmit(false);
      } else if (studioState === 'idle') {
        void handleStartRecording();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    handleStartRecording,
    handleStopAndSubmit,
    micCheckOpen,
    spaceShortcut,
    studioMode,
    studioState,
  ]);

  const handleRetryUploadOrTurn = useCallback(() => {
    if (!sessionId) {
      retryInitSession();
      return;
    }

    if (pendingTurnRetry) {
      void submitStudentTurn(
        pendingTurnRetry.transcript,
        pendingTurnRetry.durationSec,
        pendingTurnRetry.audioBlob
      );
      return;
    }

    const lastBlob = recorderRef.current?.getLastBlob();
    if (lastBlob) {
      void transcribeAndSubmitAudio(lastBlob);
      return;
    }

    setErrorMessage(null);
    setStudioState('idle');
  }, [
    pendingTurnRetry,
    retryInitSession,
    sessionId,
    submitStudentTurn,
    transcribeAndSubmitAudio,
  ]);

  const handleDismissErrorAndRecordAgain = useCallback(() => {
    if (!sessionId) {
      retryInitSession();
      return;
    }

    setErrorMessage(null);
    setPendingTurnRetry(null);
    recorderRef.current?.clearLastBlob();
    setHasRecoverableBlob(false);
    setStudioState('idle');
  }, [retryInitSession, sessionId]);

  const handleOpenMicCheck = useCallback(() => {
    if (recorderRef.current?.isRecording()) {
      cleanupHardware();
      setStudioState('idle');
    }
    setMicCheckOpen(true);
  }, [cleanupHardware]);

  const handleSwitchStudioMode = useCallback(
    (nextMode: 'coach' | 'partner') => {
      if (nextMode === studioMode) return;
      if (recorderRef.current?.isRecording()) {
        cleanupHardware();
        setStudioState('idle');
      }
      stopSpeechPlayback();
      stopStudentAudioPlayback();
      setStudioMode(nextMode);
    },
    [cleanupHardware, stopStudentAudioPlayback, studioMode]
  );

  const handleMicModeChange = useCallback(
    (nextMode: MicModeDb) => {
      if (nextMode === micMode) return;
      setMicMode(nextMode);
      void updateSpeakingPreferencesAction({ micMode: nextMode });
      showToast(
        nextMode === 'hold'
          ? 'Hold to Speak enabled for noisy labs'
          : 'Click to Speak enabled',
        'success'
      );
    },
    [micMode, showToast]
  );

  const handleSpaceShortcutToggle = useCallback(() => {
    const next = !spaceShortcut;
    setSpaceShortcut(next);
    void updateSpeakingPreferencesAction({ spaceShortcut: next });
    showToast(`Spacebar shortcut turned ${next ? 'ON' : 'OFF'}`, 'success');
  }, [showToast, spaceShortcut]);

  const handleSelectTopic = useCallback(
    (topicId: string) => {
      if (studentTurnCount > 0 || studioState !== 'idle') return;
      const match = context.curatedTopics.find((t) => t.id === topicId);
      if (!match || match.id === selectedTopic.id) return;
      setStudioState('initializing');
      setSelectedTopic(match);
    },
    [context.curatedTopics, selectedTopic.id, studentTurnCount, studioState]
  );

  const handleViewFeedback = useCallback(async () => {
    if (!sessionId || studentTurnCount < 1) return;

    cleanupHardware();
    setStudioState('generating_feedback');
    setErrorMessage(null);

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        STUDIO_API_TIMEOUT_MS
      );

      let response: Response;
      try {
        response = await fetch('/api/speaking/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({ sessionId }),
        });
      } finally {
        window.clearTimeout(timeoutId);
      }

      let payload: { error?: string } | undefined;
      try {
        payload = (await response.json()) as typeof payload;
      } catch {
        payload = undefined;
      }

      if (!response.ok) {
        const resolved = resolveApiClientError({
          status: response.status,
          retryAfterHeader: response.headers.get('Retry-After'),
          payloadError: payload?.error,
          fallbackMessage:
            'Could not generate feedback right now. Your spoken turns are safely saved — click View Feedback again.',
        });
        setErrorMessage(resolved.message);
        setStudioState('upload_error');
        return;
      }

      router.push(`/feedback/${sessionId}`);
    } catch {
      setErrorMessage(
        'Network drop while generating speaking feedback. Your session is saved — please try again.'
      );
      setStudioState('upload_error');
    }
  }, [cleanupHardware, router, sessionId, studentTurnCount]);

  const recoveryStrategy = resolveRetryRecoveryStrategy({
    pendingTranscript: pendingTurnRetry?.transcript ?? null,
    hasLastBlob: hasRecoverableBlob,
  });

  const isCoachSpeaking =
    ttsSnapshot.phase === 'playing' || ttsSnapshot.phase === 'loading';
  const isRecording = studioState === 'recording';

  const latestCoachMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i];
      if (msg?.speaker === 'ai') return msg;
    }
    return null;
  }, [messages]);

  const coachAvatarVariant =
    studioState === 'generating_feedback'
      ? 'celebrating'
      : playbackRate <= 0.86
        ? 'calm'
        : playbackRate >= 1.14
          ? 'fast'
          : 'natural';

  const coachStateLabel = isRecording
    ? 'Listening to You…'
    : studioState === 'thinking' || studioState === 'transcribing'
      ? 'Coach Thinking…'
      : isCoachSpeaking
        ? 'Coach Speaking…'
        : studioState === 'initializing'
          ? 'Connecting Coach…'
          : 'Your Turn to Speak';

  const todayStudioHref = selectedTopic.unitId
    ? `/dashboard?unit=${encodeURIComponent(selectedTopic.unitId)}`
    : '/dashboard';

  const isLatestPromptPlaying = Boolean(
    latestCoachMessage &&
      ttsSnapshot.phase !== 'idle' &&
      ttsSnapshot.activeText === latestCoachMessage.transcript.trim()
  );

  return (
    <div
      className="studio-shell-stack"
      data-tour="studio-stage"
      data-studio-mode={studioMode}
    >
      {/* Top Studio Mode & Playback Bar */}
      <div className="studio-top-hud">
        <div className="studio-top-hud-left">
          <Link href={todayStudioHref} className="lesson-node-link">
            <Compass size={13} aria-hidden="true" />
            <span>{"← Today's Studio"}</span>
          </Link>

          <span className="badge badge-teal">{context.stageLabel} Stage</span>

          <div
            className="segmented"
            role="group"
            aria-label="Speaking Studio Mode"
            data-tour="studio-mode-switch"
          >
            <button
              type="button"
              className={`segmented-btn ${studioMode === 'coach' ? 'active' : ''}`}
              aria-pressed={studioMode === 'coach'}
              onClick={() => handleSwitchStudioMode('coach')}
            >
              <Mic
                size={13}
                aria-hidden="true"
                style={{ display: 'inline', marginRight: '5px' }}
              />
              <span>1-on-1 AI Coach</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${studioMode === 'partner' ? 'active' : ''}`}
              aria-pressed={studioMode === 'partner'}
              onClick={() => handleSwitchStudioMode('partner')}
            >
              <Users
                size={13}
                aria-hidden="true"
                style={{ display: 'inline', marginRight: '5px' }}
              />
              <span>2-Up Partner Lab</span>
            </button>
          </div>
        </div>

        <div className="studio-top-hud-right" data-tour="studio-audio-controls">
          <div
            className="segmented"
            role="group"
            aria-label="Coach Playback Speed"
            style={{ padding: '2px' }}
          >
            {PLAYBACK_SPEEDS.map((sp) => (
              <button
                key={sp.label}
                type="button"
                className={`segmented-btn ${playbackRate === sp.rate ? 'active' : ''}`}
                aria-pressed={playbackRate === sp.rate}
                onClick={() => setPlaybackRate(sp.rate)}
              >
                {sp.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleOpenMicCheck}
          >
            <Headphones size={14} aria-hidden="true" />
            <span>Mic &amp; Speakers Check</span>
          </button>

          {micChecked ? (
            <span className="badge badge-emerald">✓ Mic Ready</span>
          ) : null}

          <span
            className="badge badge-teal mono"
            title="Verified active speaking duration in this session"
          >
            <Clock size={12} aria-hidden="true" />
            <span>{formatDurationMMSS(activeSpeakingSec)}</span>
          </span>
        </div>
      </div>

      {/* Turn- & Mode-Aware Progressive Disclosure Guide */}
      <SpeakingStudioProgressiveGuide
        studentId={studentId}
        hasZeroProgress={hasZeroProgress}
        studioInitiallyUntouched={studioInitiallyUntouched}
        studioMode={studioMode}
        studentTurnCount={studentTurnCount}
        micChecked={micChecked}
        urduSupport={urduSupport}
        onOpenMicCheck={handleOpenMicCheck}
        onOpenFullTour={() =>
          dispatchOpenContextualGuide({
            routeKey: 'speaking-studio',
            restart: true,
          })
        }
      />

      {studioMode === 'partner' ? (
        <PartnerTurnStage
          topic={selectedTopic}
          curatedTopics={context.curatedTopics}
          onSelectTopic={handleSelectTopic}
          urduSupport={urduSupport}
          studentFirstName={context.studentFirstName}
          playbackRate={playbackRate}
          hints={hints}
          persistedState={partnerStateByTopicId[selectedTopic.id]}
          onPersistedStateChange={(next) =>
            setPartnerStateByTopicId((prev) => ({
              ...prev,
              [selectedTopic.id]: next,
            }))
          }
          onSwitchToAiCoach={() => handleSwitchStudioMode('coach')}
        />
      ) : (
        <div className="studio-workspace-grid">
          {/* ZONE 1: Compact Mission & Cue Deck */}
          <StudioContextRail
            selectedTopic={selectedTopic}
            curatedTopics={context.curatedTopics}
            canChangeTopic={studentTurnCount === 0}
            onSelectTopic={handleSelectTopic}
            activeSpeakingSec={activeSpeakingSec}
            studentTurnCount={studentTurnCount}
            studioState={studioState}
            micMode={micMode}
            spaceShortcut={spaceShortcut}
            onMicModeChange={handleMicModeChange}
            onSpaceShortcutToggle={handleSpaceShortcutToggle}
            onSpeakHint={handleReplayCoach}
            hints={hints}
          />

          {/* ZONES 2 & 3: Face-to-Face Coach Spotlight + Glass Stream + Tactile Dock */}
          <section className="studio-conversation-col">
            {/* Face-to-Face Expressive Coach Spotlight */}
            <div
              className={`studio-coach-spotlight ${isRecording ? 'is-recording' : ''}`}
            >
              <div className="studio-spotlight-avatar-wrap">
                <SpeakUpCoachAvatar
                  size={104}
                  variant={coachAvatarVariant}
                  isSpeaking={isCoachSpeaking}
                  isRecording={isRecording}
                />
              </div>

              <div className="studio-spotlight-body">
                <div className="studio-spotlight-meta">
                  <span
                    className={`studio-state-pill ${
                      isRecording
                        ? 'is-recording'
                        : isCoachSpeaking
                          ? 'is-speaking'
                          : ''
                    }`}
                  >
                    {coachStateLabel}
                  </span>

                  <div
                    className="studio-turn-dots"
                    aria-label={`${studentTurnCount} of 5 turns completed`}
                  >
                    {[1, 2, 3, 4, 5].map((num) => (
                      <span
                        key={num}
                        className={`studio-turn-dot ${
                          studentTurnCount >= num
                            ? 'is-done'
                            : studentTurnCount + 1 === num
                              ? 'is-current'
                              : ''
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                    <span className="studio-turn-label mono">
                      Turn {Math.min(studentTurnCount + 1, 5)}/5
                    </span>
                  </div>
                </div>

                <p className="studio-spotlight-question">
                  {latestCoachMessage ? (
                    latestCoachMessage.transcript
                  ) : studioState === 'initializing' ? (
                    <span className="meta-inline">
                      <Loader2
                        size={14}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      <span>Preparing your opening question…</span>
                    </span>
                  ) : (
                    selectedTopic.taskPrompt
                  )}
                </p>

                {latestCoachMessage ? (
                  <div className="studio-spotlight-actions">
                    <button
                      type="button"
                      className="btn btn-outline-white btn-sm"
                      disabled={isRecording}
                      aria-pressed={isLatestPromptPlaying}
                      onClick={() =>
                        handleReplayCoach(latestCoachMessage.transcript)
                      }
                    >
                      {isLatestPromptPlaying ? (
                        <>
                          <Square size={12} aria-hidden="true" />
                          <span>Stop Audio</span>
                        </>
                      ) : (
                        <>
                          <Volume2 size={14} aria-hidden="true" />
                          <span>Replay Question</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <TranscriptFeed
              messages={messages}
              studentFirstName={context.studentFirstName}
              studioState={studioState}
              speechNotice={speechNotice}
              playingStudentMessageId={playingStudentMessageId}
              onReplayCoach={handleReplayCoach}
              onTogglePlayStudentAudio={handleTogglePlayStudentAudio}
            />

            <RecordingDock
              studioState={studioState}
              sessionReady={sessionId !== null}
              micMode={micMode}
              spaceShortcut={spaceShortcut}
              recordingElapsedSec={recordingElapsedSec}
              meterBars={meterBars}
              studentTurnCount={studentTurnCount}
              shouldWrapUp={shouldWrapUp}
              errorMessage={errorMessage}
              recoveryStrategy={recoveryStrategy}
              onClickMic={handleClickMic}
              onHoldPointerDown={handleHoldPointerDown}
              onHoldPointerUp={handleHoldPointerUp}
              onCancelRecording={handleCancelRecording}
              onRetryUploadOrTurn={handleRetryUploadOrTurn}
              onDismissErrorAndRecordAgain={handleDismissErrorAndRecordAgain}
              onViewFeedback={() => void handleViewFeedback()}
            />
          </section>
        </div>
      )}

      <MicCheckModal
        open={micCheckOpen}
        onClose={() => setMicCheckOpen(false)}
        onComplete={() => {
          setMicChecked(true);
          setMicCheckOpen(false);
          showToast('Headset & microphone check complete', 'success');
        }}
      />
    </div>
  );
}
