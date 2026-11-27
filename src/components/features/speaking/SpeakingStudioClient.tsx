'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MicCheckModal } from '@/components/features/speaking/MicCheckModal';
import { RecordingDock } from '@/components/features/speaking/RecordingDock';
import { StudioContextRail } from '@/components/features/speaking/StudioContextRail';
import {
  TranscriptFeed,
  type StudioTranscriptMessage,
} from '@/components/features/speaking/TranscriptFeed';
import { useToast } from '@/components/ui/Toast';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import {
  dispatchFluencyXpUpdate,
  subscribeLabSignOut,
} from '@/lib/events/student-events';
import { updateSpeakingPreferencesAction } from '@/lib/progress/actions';
import {
  canTriggerSpacebarShortcut,
  resolveRetryRecoveryStrategy,
  type StudioMachineState,
} from '@/lib/speaking/helpers';
import type {
  CuratedSpeakingTopic,
  SpeakingStudioContext,
} from '@/lib/speaking/loader';
import { speakEnglishText } from '@/lib/speech/tts';
import type { MicModeDb } from '@/types/database';

interface SpeakingStudioClientProps {
  context: SpeakingStudioContext;
}

const EMPTY_BARS = new Array<number>(16).fill(0);
const PLAYBACK_SPEEDS = [
  { label: '0.85x', rate: 0.85 },
  { label: '1.0x', rate: 1.0 },
  { label: '1.15x', rate: 1.15 },
] as const;

export function SpeakingStudioClient({ context }: SpeakingStudioClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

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
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);

  const [micCheckOpen, setMicCheckOpen] = useState(false);
  const [micChecked, setMicChecked] = useState(false);
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_BARS);

  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingTurnRetry, setPendingTurnRetry] = useState<{
    transcript: string;
    durationSec: number;
  } | null>(null);
  const [hasRecoverableBlob, setHasRecoverableBlob] = useState(false);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const holdStartMsRef = useRef<number>(0);
  const recTimerRef = useRef<number | null>(null);
  const sessionInitVersionRef = useRef<number>(0);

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

  // Guarantee hardware cleanup on unmount and immediate Shared Lab sign-out
  useEffect(() => {
    const releaseAllMedia = () => {
      stopRecTimer();
      recorderRef.current?.cancel();
      recorderRef.current?.clearLastBlob();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore synthesis cancellation errors.
        }
      }
    };

    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseAllMedia();
      setHasRecoverableBlob(false);
      setMeterBars(EMPTY_BARS);
      setRecordingElapsedSec(0);
      setMicCheckOpen(false);
    });

    return () => {
      unsubscribeSignOut();
      releaseAllMedia();
    };
  }, [stopRecTimer]);

  const retryInitSession = useCallback(() => {
    setErrorMessage(null);
    setStudioState('initializing');
    setSessionInitNonce((prev) => prev + 1);
  }, []);

  // Create speaking session once per selected topic
  useEffect(() => {
    const controller = new AbortController();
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

        const payload = (await response.json()) as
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

        if (controller.signal.aborted || sessionInitVersionRef.current !== version) {
          return;
        }

        if (!response.ok || !payload?.sessionId || !payload.openingTurn) {
          setErrorMessage(
            payload?.error ??
              'Could not start speaking session. Check your connection and reload.'
          );
          setStudioState('upload_error');
          return;
        }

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
        if (controller.signal.aborted) return;
        setErrorMessage(
          'Unable to reach the speaking server. Check school Wi-Fi and refresh.'
        );
        setStudioState('upload_error');
      }
    }

    void initSession();
    return () => controller.abort();
    // Intentionally re-run ONLY when selectedTopic or explicit retryInitSession nonce changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTopic, sessionInitNonce]);

  const handleReplayCoach = useCallback(
    (text: string) => {
      const ok = speakEnglishText(text, playbackRate);
      if (!ok) {
        showToast(
          'Audio playback is unavailable in this browser — read your coach’s prompt above.',
          'warn'
        );
      }
    },
    [playbackRate, showToast]
  );

  const submitStudentTurn = useCallback(
    async (transcript: string, verifiedDurationSec: number) => {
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

        const response = await fetch('/api/speaking/turn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            topicTitle: selectedTopic.topicTitle,
            stage: context.stageDb,
            recentTurns,
            studentTranscript: transcript,
            durationSec: clampedDuration,
          }),
        });

        const payload = (await response.json()) as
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

        if (!response.ok || !payload?.coachReply) {
          // Preserve transcript so student can Retry Coach Reply without re-recording
          setPendingTurnRetry({ transcript, durationSec: clampedDuration });
          setErrorMessage(
            payload?.error ??
              'Could not reach Mualim Coach right now. Your transcript is saved — click Retry Coach Reply.'
          );
          setStudioState('upload_error');
          return;
        }

        const xp = payload.xpAwarded ?? 0;
        const turnNonce = Date.now();
        setMessages((prev) => [
          ...prev,
          {
            id: `student-${turnNonce}`,
            speaker: 'student',
            transcript,
            durationSec: clampedDuration,
            xpAwarded: xp,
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
        setPendingTurnRetry({ transcript, durationSec: clampedDuration });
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
        formData.append('clientDurationSec', String(Math.max(1, recording.durationSec)));

        const response = await fetch('/api/speaking/transcribe', {
          method: 'POST',
          body: formData,
        });

        const payload = (await response.json()) as
          | {
              error?: string;
              transcript?: string;
              verifiedDurationSec?: number;
            }
          | undefined;

        if (!response.ok) {
          setErrorMessage(
            payload?.error ??
              'Upload failed on lab Wi-Fi. Your recording is preserved — click Retry Upload.'
          );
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

        // Enforce 2-second minimum active speech for turn API
        const effectiveDuration = Math.max(2, verifiedDurationSec);
        await submitStudentTurn(transcript, effectiveDuration);
      } catch {
        setErrorMessage(
          'School Wi-Fi dropped while uploading your audio. Your recording is preserved — click Retry Upload.'
        );
        setStudioState('upload_error');
      }
    },
    [submitStudentTurn]
  );

  const handleStartRecording = useCallback(async () => {
    if (studioState !== 'idle' && studioState !== 'upload_error') return;
    if (!sessionId) return;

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
  }, [cleanupHardware, getRecorder, sessionId, stopRecTimer, studioState]);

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

  // Opt-in Spacebar shortcut (OFF by default, blocked in modals & interactive inputs, ignores key repeat)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code !== 'Space') return;

      const activeEl = document.activeElement;
      const activeTagName = activeEl?.tagName ?? '';
      const isContentEditable =
        activeEl instanceof HTMLElement ? activeEl.isContentEditable : false;

      const allowed = canTriggerSpacebarShortcut({
        spaceShortcutEnabled: spaceShortcut,
        modalOpen: micCheckOpen,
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
        pendingTurnRetry.durationSec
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
    // Never hold two simultaneous getUserMedia streams
    if (recorderRef.current?.isRecording()) {
      cleanupHardware();
      setStudioState('idle');
    }
    setMicCheckOpen(true);
  }, [cleanupHardware]);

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
      const response = await fetch('/api/speaking/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });

      const payload = (await response.json()) as { error?: string } | undefined;

      if (!response.ok) {
        setErrorMessage(
          payload?.error ??
            'Could not generate feedback right now. Your spoken turns are safely saved — click View Feedback again.'
        );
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

  return (
    <>
      <div className="studio-workspace-grid">
        {/* ZONE 1: Context & Controls Rail */}
        <StudioContextRail
          selectedTopic={selectedTopic}
          curatedTopics={context.curatedTopics}
          canChangeTopic={studentTurnCount === 0}
          onSelectTopic={handleSelectTopic}
          activeSpeakingSec={activeSpeakingSec}
          todaySpeakingSec={context.todaySpeakingSec}
          dailySpeakingGoalMin={context.dailySpeakingGoalMin}
          studentTurnCount={studentTurnCount}
          studioState={studioState}
          micMode={micMode}
          spaceShortcut={spaceShortcut}
          micChecked={micChecked}
          onMicModeChange={handleMicModeChange}
          onSpaceShortcutToggle={handleSpaceShortcutToggle}
          onOpenMicCheck={handleOpenMicCheck}
          hints={hints}
        />

        {/* ZONES 2 & 3: Live Transcript + Recording Dock */}
        <section className="studio-conversation-col">
          <div className="studio-stage-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <strong style={{ fontSize: '14.5px', color: 'var(--ink-900)' }}>
                Live AI Speaking Studio
              </strong>
              <span className="badge badge-neutral">
                {context.stageLabel} Stage
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: 'var(--ink-500)' }}>
                Coach Speed:
              </span>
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
                    style={{ padding: '2px 7px', fontSize: '11px' }}
                    onClick={() => setPlaybackRate(sp.rate)}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <TranscriptFeed
            messages={messages}
            studentFirstName={context.studentFirstName}
            studioState={studioState}
            speechNotice={speechNotice}
            onReplayCoach={handleReplayCoach}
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

      <MicCheckModal
        open={micCheckOpen}
        onClose={() => setMicCheckOpen(false)}
        onComplete={() => {
          setMicChecked(true);
          setMicCheckOpen(false);
          showToast('Headset & microphone check complete', 'success');
        }}
      />
    </>
  );
}
