'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  Eye,
  EyeOff,
  Headphones,
  Layers,
  Loader2,
  Lock,
  Mic,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Unlock,
  Volume2,
  X,
} from 'lucide-react';
import { MasteryCriteriaBar } from '@/components/features/lesson/MasteryCriteriaBar';
import { PracticeLabProgressiveGuide } from '@/components/features/onboarding/PracticeLabProgressiveGuide';
import { PracticeSubNav } from '@/components/features/practice/PracticeSubNav';
import { InlineListenRepeatRow } from '@/components/features/speaking/InlineListenRepeatRow';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  createAudioRecorder,
  mapAudioError,
  type AudioRecorderController,
  type RecordedAudioResult,
} from '@/lib/audio/recorder';
import {
  evaluateListeningSummaryMastery,
  type ListeningSummaryMasteryEvaluation,
  type ListeningUnitQuestsSummary,
} from '@/lib/curriculum/listening-quests';
import {
  dispatchActiveMediaPing,
  dispatchFluencyXpUpdate,
  dispatchOpenContextualGuide,
  subscribeLabSignOut,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { completeListeningQuestSummaryAction } from '@/lib/progress/actions';
import {
  getTtsPlaybackSnapshot,
  playDialogueSequence,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type DialogueSequenceController,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import type { ProficiencyStage } from '@/types/domain';

interface ListeningQuestsClientProps {
  studentId?: string;
  hasZeroProgress?: boolean;
  initialUrduSupport?: boolean;
  unlockedUnits: ListeningUnitQuestsSummary[];
  initialUnitId: string;
  initialQuestId?: string;
}

type SummaryMicState = 'idle' | 'recording' | 'verifying' | 'upload_error';

interface SummaryAttemptRecord {
  transcript: string;
  verifiedDurationSec: number;
  evaluation: ListeningSummaryMasteryEvaluation;
}

const CANONICAL_STAGES: ProficiencyStage[] = [
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

const OPTION_LETTERS = ['A', 'B', 'C'] as const;
const SUMMARY_SECONDS = 20;
const TRANSCRIBE_TIMEOUT_MS = 25_000;
const EMPTY_BARS = new Array<number>(16).fill(0);

const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

function renderHighlightedPhrase(line: string, highlight?: string): ReactNode {
  if (!highlight || !highlight.trim()) return line;
  const target = highlight.trim();
  const idx = line.toLowerCase().indexOf(target.toLowerCase());
  if (idx === -1) return line;
  return (
    <>
      {line.slice(0, idx)}
      <strong style={{ color: 'var(--teal-700)', fontWeight: 800 }}>
        {line.slice(idx, idx + target.length)}
      </strong>
      {line.slice(idx + target.length)}
    </>
  );
}

export function ListeningQuestsClient({
  studentId = 'student',
  hasZeroProgress = false,
  initialUrduSupport = true,
  unlockedUnits,
  initialUnitId,
  initialQuestId,
}: ListeningQuestsClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [selectedUnitId, setSelectedUnitId] = useState(initialUnitId);
  const [selectedQuestId, setSelectedQuestId] = useState<string>(
    () =>
      initialQuestId ??
      unlockedUnits.find((u) => u.id === initialUnitId)?.quests[0]?.questId ??
      unlockedUnits[0]?.quests[0]?.questId ??
      ''
  );
  const [listenRate, setListenRate] = useState<0.85 | 1.0>(1.0);
  const [playingTurnIndex, setPlayingTurnIndex] = useState<number | null>(null);
  const [showTranscriptUrdu, setShowTranscriptUrdu] = useState(true);
  const [noSpeakersFallback, setNoSpeakersFallback] = useState(false);

  // Per-quest interactive progress state (in-memory session state)
  const [listenCountByQuest, setListenCountByQuest] = useState<
    Record<string, number>
  >({});
  const [answersByQuest, setAnswersByQuest] = useState<
    Record<string, Record<string, string>>
  >({});
  const [lockedCorrectByQuest, setLockedCorrectByQuest] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [missedIdsByQuest, setMissedIdsByQuest] = useState<
    Record<string, string[]>
  >({});
  const [comprehensionPassedByQuest, setComprehensionPassedByQuest] = useState<
    Record<string, boolean>
  >({});
  const [summaryMasteredByQuest, setSummaryMasteredByQuest] = useState<
    Record<string, boolean>
  >({});
  const [summaryAttemptByQuest, setSummaryAttemptByQuest] = useState<
    Record<string, SummaryAttemptRecord>
  >({});

  // Beat 3 20-second spoken summary recording & in-memory replay state
  const [micState, setMicState] = useState<SummaryMicState>('idle');
  const [secondsLeft, setSecondsLeft] = useState(SUMMARY_SECONDS);
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_BARS);
  const [micErrorMsg, setMicErrorMsg] = useState<string | null>(null);
  const [silenceNotice, setSilenceNotice] = useState<string | null>(null);
  const [hasRecoverableBlob, setHasRecoverableBlob] = useState(false);

  const [summaryAudioUrls, setSummaryAudioUrls] = useState<
    Record<string, string>
  >({});
  const summaryAudioUrlsRef = useRef<Record<string, string>>({});
  const createdSummaryUrlsRef = useRef<Set<string>>(new Set());
  const [playingSummaryQuestId, setPlayingSummaryQuestId] = useState<
    string | null
  >(null);
  const summaryAudioRef = useRef<HTMLAudioElement | null>(null);

  const dialogueControllerRef = useRef<DialogueSequenceController | null>(null);
  const recorderRef = useRef<AudioRecorderController | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const stoppingRef = useRef(false);

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const selectedUnit = useMemo(
    () =>
      unlockedUnits.find((u) => u.id === selectedUnitId) ?? unlockedUnits[0],
    [selectedUnitId, unlockedUnits]
  );

  const activeQuest = useMemo(() => {
    if (!selectedUnit) return null;
    return (
      selectedUnit.quests.find((q) => q.questId === selectedQuestId) ??
      selectedUnit.quests[0] ??
      null
    );
  }, [selectedQuestId, selectedUnit]);

  const totalQuestsCount = useMemo(
    () => unlockedUnits.reduce((sum, u) => sum + u.quests.length, 0),
    [unlockedUnits]
  );

  const completedQuestsCount = useMemo(
    () => Object.values(summaryMasteredByQuest).filter(Boolean).length,
    [summaryMasteredByQuest]
  );

  const getRecorder = useCallback((): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  }, []);

  const clearCountdownTimer = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  const stopScenePlayback = useCallback(() => {
    dialogueControllerRef.current?.stop();
    dialogueControllerRef.current = null;
    stopSpeechPlayback();
    setPlayingTurnIndex(null);
  }, []);

  const stopSummaryAudioPlayback = useCallback(() => {
    if (summaryAudioRef.current) {
      const audio = summaryAudioRef.current;
      summaryAudioRef.current = null;
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore audio reset errors.
      }
    }
    setPlayingSummaryQuestId(null);
  }, []);

  const cancelSceneSequenceOnly = useCallback(() => {
    stopSummaryAudioPlayback();
    if (playingTurnIndex !== null) {
      dialogueControllerRef.current?.stop();
      dialogueControllerRef.current = null;
      setPlayingTurnIndex(null);
    }
  }, [playingTurnIndex, stopSummaryAudioPlayback]);

  const revokeAllSummaryAudioUrls = useCallback(() => {
    stopSummaryAudioPlayback();
    if (
      typeof URL !== 'undefined' &&
      typeof URL.revokeObjectURL === 'function'
    ) {
      for (const url of createdSummaryUrlsRef.current) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore already-revoked object URLs.
        }
      }
    }
    createdSummaryUrlsRef.current.clear();
    summaryAudioUrlsRef.current = {};
    setSummaryAudioUrls({});
  }, [stopSummaryAudioPlayback]);

  const storeSummaryAudioUrl = useCallback((questId: string, blob: Blob) => {
    if (
      blob.size <= 0 ||
      typeof URL === 'undefined' ||
      typeof URL.createObjectURL !== 'function'
    ) {
      return;
    }
    const previous = summaryAudioUrlsRef.current[questId];
    if (previous) {
      if (typeof URL.revokeObjectURL === 'function') {
        try {
          URL.revokeObjectURL(previous);
        } catch {
          // Ignore already-revoked object URLs.
        }
      }
      createdSummaryUrlsRef.current.delete(previous);
    }

    const nextUrl = URL.createObjectURL(blob);
    createdSummaryUrlsRef.current.add(nextUrl);
    summaryAudioUrlsRef.current = {
      ...summaryAudioUrlsRef.current,
      [questId]: nextUrl,
    };
    setSummaryAudioUrls((prev) => ({ ...prev, [questId]: nextUrl }));
  }, []);

  const releaseAllMedia = useCallback(() => {
    clearCountdownTimer();
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopScenePlayback();
    revokeAllSummaryAudioUrls();
  }, [clearCountdownTimer, revokeAllSummaryAudioUrls, stopScenePlayback]);

  // Live Topbar Urdu sync
  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  // Browser Back/Forward URL sync
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const rawUnit = params.get('unit');
      const matchedUnit = rawUnit
        ? unlockedUnits.find((u) => u.id === rawUnit)
        : undefined;
      if (matchedUnit) {
        setSelectedUnitId(matchedUnit.id);
        const rawQuest = params.get('quest');
        const matchedQuest = rawQuest
          ? matchedUnit.quests.find((q) => q.questId === rawQuest)
          : undefined;
        setSelectedQuestId(
          matchedQuest?.questId ?? matchedUnit.quests[0]?.questId ?? ''
        );
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [unlockedUnits]);

  // Deterministic hardware + object-URL wipe on unmount and Shared Lab sign-out
  useEffect(() => {
    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseAllMedia();
      setMeterBars(EMPTY_BARS);
      setSecondsLeft(SUMMARY_SECONDS);
      setHasRecoverableBlob(false);
      setMicState('idle');
    });

    return () => {
      unsubscribeSignOut();
      releaseAllMedia();
    };
  }, [releaseAllMedia]);

  const syncUrl = useCallback(
    (nextUnitId: string, nextQuestId: string) => {
      const params = new URLSearchParams();
      params.set('unit', nextUnitId);
      if (nextQuestId) params.set('quest', nextQuestId);
      if (
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('onboarding') === '1'
      ) {
        params.set('onboarding', '1');
      }
      router.replace(`/practice/listening?${params.toString()}`, {
        scroll: false,
      });
    },
    [router]
  );

  const uploadAndVerifySummary = useCallback(
    async (
      unitId: string,
      questId: string,
      targetKeywords: readonly string[],
      recording: RecordedAudioResult
    ) => {
      setMicState('verifying');
      setMicErrorMsg(null);
      setSilenceNotice(null);

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File(
          [recording.blob],
          `listening-summary-${questId}.${extension}`,
          { type: recording.mimeType || 'audio/webm' }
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
          setMicErrorMsg(
            payload?.error ??
              'Upload failed on school Wi-Fi. Your summary recording is preserved — click Retry Upload.'
          );
          setMicState('upload_error');
          return;
        }

        const transcript = (payload?.transcript ?? '').trim();
        const verifiedDurationSec = payload?.verifiedDurationSec ?? 0;

        recorderRef.current?.clearLastBlob();
        setHasRecoverableBlob(false);

        if (!transcript && verifiedDurationSec <= 0) {
          setSilenceNotice(
            "We didn't catch clear speech yet — check your headset mic, summarize the scene in 2–3 sentences, and try again."
          );
          setMicState('idle');
          return;
        }

        const evaluation = evaluateListeningSummaryMastery({
          verifiedDurationSec,
          transcript,
          targetKeywords,
        });

        setSummaryAttemptByQuest((prev) => ({
          ...prev,
          [questId]: { transcript, verifiedDurationSec, evaluation },
        }));

        if (!evaluation.passed) {
          setMicState('idle');
          showToast(
            'Good summary effort — check the criteria above and try once more.',
            'warn'
          );
          return;
        }

        const actionRes = await completeListeningQuestSummaryAction({
          unitId,
          questId,
        });
        setSummaryMasteredByQuest((prev) => ({ ...prev, [questId]: true }));
        setMicState('idle');

        if (actionRes.ok && actionRes.xpAwarded > 0) {
          dispatchFluencyXpUpdate({
            delta: actionRes.xpAwarded,
            ...(actionRes.newTotalXp !== undefined
              ? { newTotalXp: actionRes.newTotalXp }
              : {}),
          });
          showToast(
            `✓ Listening Quest Summary Mastered! (+${actionRes.xpAwarded} Fluency XP)`,
            'success'
          );
        } else {
          showToast('✓ Listening Quest Summary Mastered!', 'success');
        }
      } catch {
        setHasRecoverableBlob(Boolean(recorderRef.current?.getLastBlob()));
        setMicErrorMsg(
          'School Wi-Fi dropped during upload. Your recording is still preserved — click Retry Upload.'
        );
        setMicState('upload_error');
      }
    },
    [showToast]
  );

  const handleFinishSummary = useCallback(async () => {
    const recorder = recorderRef.current;
    if (
      stoppingRef.current ||
      !recorder ||
      !recorder.isRecording() ||
      !selectedUnit ||
      !activeQuest
    ) {
      return;
    }

    stoppingRef.current = true;
    clearCountdownTimer();
    setMeterBars(EMPTY_BARS);
    setMicState('verifying');

    try {
      const recording = await recorder.stop();
      storeSummaryAudioUrl(activeQuest.questId, recording.blob);
      setHasRecoverableBlob(true);
      await uploadAndVerifySummary(
        selectedUnit.id,
        activeQuest.questId,
        activeQuest.targetKeywords,
        recording
      );
    } catch (error) {
      recorder.cancel();
      setMicErrorMsg(mapAudioError(error));
      setMicState('upload_error');
    } finally {
      stoppingRef.current = false;
    }
  }, [
    activeQuest,
    clearCountdownTimer,
    selectedUnit,
    storeSummaryAudioUrl,
    uploadAndVerifySummary,
  ]);

  const finishSummaryRef = useRef(handleFinishSummary);
  useEffect(() => {
    finishSummaryRef.current = handleFinishSummary;
  }, [handleFinishSummary]);

  // 20-second spoken summary countdown timer
  useEffect(() => {
    if (micState !== 'recording') {
      clearCountdownTimer();
      return;
    }

    countdownTimerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearCountdownTimer();
          void finishSummaryRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return clearCountdownTimer;
  }, [micState, clearCountdownTimer]);

  if (!selectedUnit || !activeQuest) {
    return (
      <section className="mualim-card">
        <p style={{ color: 'var(--ink-700)' }}>
          No listening quests are available yet.
        </p>
      </section>
    );
  }

  const questId = activeQuest.questId;
  const listenCount = listenCountByQuest[questId] ?? 0;
  const hasListenedActiveQuest = listenCount > 0;
  const isComprehensionPassed = Boolean(comprehensionPassedByQuest[questId]);
  const isTranscriptUnlocked = isComprehensionPassed || noSpeakersFallback;
  const isCurrentQuestSummaryMastered = Boolean(
    summaryMasteredByQuest[questId]
  );
  const currentAnswers = answersByQuest[questId] ?? {};
  const currentLockedCorrect = lockedCorrectByQuest[questId] ?? {};
  const currentMissedIds = missedIdsByQuest[questId] ?? [];
  const currentAttempt = summaryAttemptByQuest[questId] ?? null;
  const currentSummaryAudioUrl = summaryAudioUrls[questId] ?? null;
  const isScenePlaying = playingTurnIndex !== null;
  const isRecording = micState === 'recording';
  const isVerifying = micState === 'verifying';
  const isUploadError = micState === 'upload_error';

  const activeSpeakerName =
    playingTurnIndex !== null
      ? activeQuest.turns[playingTurnIndex]?.speaker ?? null
      : null;

  const currentEvaluation = currentAttempt
    ? currentAttempt.evaluation
    : evaluateListeningSummaryMastery({
        verifiedDurationSec: 0,
        transcript: '',
        targetKeywords: activeQuest.targetKeywords,
      });

  const matchedKeywordSet = new Set(
    currentEvaluation.matchedKeywords.map((kw) => kw.toLowerCase())
  );

  function handleSelectUnit(nextUnitId: string) {
    if (isRecording) {
      clearCountdownTimer();
      recorderRef.current?.cancel();
      setMicState('idle');
      setMeterBars(EMPTY_BARS);
    }
    stopScenePlayback();
    stopSummaryAudioPlayback();
    setMicErrorMsg(null);
    setSilenceNotice(null);
    setHasRecoverableBlob(false);

    const nextUnit = unlockedUnits.find((u) => u.id === nextUnitId);
    const nextQuestId = nextUnit?.quests[0]?.questId ?? '';
    setSelectedUnitId(nextUnitId);
    setSelectedQuestId(nextQuestId);
    syncUrl(nextUnitId, nextQuestId);
  }

  function handleSelectQuest(nextQuestId: string) {
    if (!selectedUnit) return;
    if (isRecording) {
      clearCountdownTimer();
      recorderRef.current?.cancel();
      setMicState('idle');
      setMeterBars(EMPTY_BARS);
    }
    stopScenePlayback();
    stopSummaryAudioPlayback();
    setMicErrorMsg(null);
    setSilenceNotice(null);
    setHasRecoverableBlob(false);
    setSelectedQuestId(nextQuestId);
    syncUrl(selectedUnit.id, nextQuestId);
  }

  function startSceneAudio(rateOverride?: 0.85 | 1.0) {
    if (!activeQuest || isRecording) return;
    const targetRate = rateOverride ?? listenRate;
    stopSummaryAudioPlayback();
    stopScenePlayback();

    const turns = activeQuest.turns;
    const controller = playDialogueSequence(
      turns.map((turn) => turn.line),
      {
        rate: targetRate,
        speakers: turns.map((turn) => turn.speaker),
        voices: turns.map((turn) => turn.voice),
        onLineStart: (idx) => setPlayingTurnIndex(idx),
        onComplete: () => {
          dialogueControllerRef.current = null;
          setPlayingTurnIndex(null);
        },
        onError: () => {
          dialogueControllerRef.current = null;
          setPlayingTurnIndex(null);
          showToast(
            'Audio playback was interrupted — press Play Scene Audio to listen again.',
            'warn'
          );
        },
      }
    );

    setListenCountByQuest((prev) => ({
      ...prev,
      [activeQuest.questId]: (prev[activeQuest.questId] ?? 0) + 1,
    }));

    if (!controller) {
      showToast(
        'Audio playback is unavailable in this browser — enable the no-speakers transcript checkbox below.',
        'warn'
      );
      return;
    }

    dialogueControllerRef.current = controller;
  }

  function handleToggleScenePlayback() {
    if (isScenePlaying) {
      stopScenePlayback();
      return;
    }
    startSceneAudio();
  }

  function handleSelectOption(qId: 'lq1' | 'lq2', option: string) {
    if (currentLockedCorrect[qId]) return;
    setAnswersByQuest((prev) => ({
      ...prev,
      [questId]: {
        ...(prev[questId] ?? {}),
        [qId]: option,
      },
    }));
    setMissedIdsByQuest((prev) => ({
      ...prev,
      [questId]: (prev[questId] ?? []).filter((id) => id !== qId),
    }));
  }

  function handleCheckComprehension() {
    if (!activeQuest) return;
    const answers = answersByQuest[questId] ?? {};
    const nextLocked: Record<string, boolean> = {
      ...(lockedCorrectByQuest[questId] ?? {}),
    };
    const missed: string[] = [];

    for (const q of activeQuest.comprehensionQs) {
      if (answers[q.id] === q.ans) {
        nextLocked[q.id] = true;
      } else {
        missed.push(q.id);
      }
    }

    setLockedCorrectByQuest((prev) => ({ ...prev, [questId]: nextLocked }));
    setMissedIdsByQuest((prev) => ({ ...prev, [questId]: missed }));

    if (missed.length === 0) {
      setComprehensionPassedByQuest((prev) => ({ ...prev, [questId]: true }));
      showToast(
        '✓ 2/2 Comprehension Passed — Full synced transcript & Urdu glosses unlocked!',
        'success'
      );
    } else {
      showToast(
        `${2 - missed.length}/2 correct — replay the scene at 0.85x Calm and retry the missed check.`,
        'warn'
      );
    }
  }

  function handleReplayAndRetryMissed() {
    setListenRate(0.85);
    const missed = missedIdsByQuest[questId] ?? [];
    setAnswersByQuest((prev) => {
      const existing = { ...(prev[questId] ?? {}) };
      for (const qId of missed) {
        delete existing[qId];
      }
      return { ...prev, [questId]: existing };
    });
    setMissedIdsByQuest((prev) => ({ ...prev, [questId]: [] }));
    startSceneAudio(0.85);
  }

  async function handleStartSummaryRecording() {
    if (isRecording || isVerifying) return;
    stopScenePlayback();
    stopSummaryAudioPlayback();

    const prevUrl = summaryAudioUrlsRef.current[questId];
    if (prevUrl) {
      if (
        typeof URL !== 'undefined' &&
        typeof URL.revokeObjectURL === 'function'
      ) {
        try {
          URL.revokeObjectURL(prevUrl);
        } catch {
          // Ignore already-revoked object URLs.
        }
      }
      createdSummaryUrlsRef.current.delete(prevUrl);
      const nextRefMap = { ...summaryAudioUrlsRef.current };
      delete nextRefMap[questId];
      summaryAudioUrlsRef.current = nextRefMap;
      setSummaryAudioUrls((prev) => {
        const next = { ...prev };
        delete next[questId];
        return next;
      });
    }

    const recorder = getRecorder();
    recorder.clearLastBlob();
    setHasRecoverableBlob(false);
    setMicErrorMsg(null);
    setSilenceNotice(null);
    setMeterBars(EMPTY_BARS);
    setSecondsLeft(SUMMARY_SECONDS);

    try {
      await recorder.start({
        onLevels: (frame) => setMeterBars(frame.bars),
      });
      setMicState('recording');
    } catch (error) {
      recorder.cancel();
      setMeterBars(EMPTY_BARS);
      setMicErrorMsg(mapAudioError(error));
      setMicState('upload_error');
    }
  }

  function handleCancelSummaryRecording() {
    clearCountdownTimer();
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopSummaryAudioPlayback();
    setMeterBars(EMPTY_BARS);
    setSecondsLeft(SUMMARY_SECONDS);
    setHasRecoverableBlob(false);
    setMicState('idle');
    showToast('Summary recording cancelled', 'warn');
  }

  function handleRetrySummaryUpload() {
    if (!selectedUnit || !activeQuest) return;
    const lastBlob = recorderRef.current?.getLastBlob();
    if (lastBlob) {
      void uploadAndVerifySummary(
        selectedUnit.id,
        activeQuest.questId,
        activeQuest.targetKeywords,
        lastBlob
      );
      return;
    }
    setHasRecoverableBlob(false);
    setMicErrorMsg(null);
    setMicState('idle');
  }

  function handleTogglePlaySummary() {
    if (!currentSummaryAudioUrl || isRecording || isVerifying) return;
    if (playingSummaryQuestId === questId) {
      stopSummaryAudioPlayback();
      return;
    }
    stopScenePlayback();
    stopSummaryAudioPlayback();

    if (typeof Audio === 'undefined') return;
    const audio = new Audio(currentSummaryAudioUrl);
    summaryAudioRef.current = audio;
    setPlayingSummaryQuestId(questId);
    dispatchActiveMediaPing();

    const cleanup = () => {
      if (summaryAudioRef.current === audio) {
        summaryAudioRef.current = null;
      }
      setPlayingSummaryQuestId((prev) => (prev === questId ? null : prev));
    };

    audio.onended = cleanup;
    audio.onerror = cleanup;
    audio.play().catch(cleanup);
  }

  const allTwoAnswered = activeQuest.comprehensionQs.every((q) =>
    Boolean(currentAnswers[q.id])
  );
  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = (SUMMARY_SECONDS - secondsLeft) / SUMMARY_SECONDS;
  const ringDashOffset = ringCircumference * (1 - ringProgress);
  const todayHref = `/dashboard?unit=${encodeURIComponent(selectedUnit.id)}`;

  return (
    <div className="vocab-studio-shell">
      <PracticeSubNav
        activeStudio="listening"
        unitId={selectedUnit.id}
        todayHref={todayHref}
      />

      {/* Ear-First Listening Quests Hero */}
      <section className="vocab-studio-hero">
        <div className="vocab-hero-left">
          <div className="vocab-hero-identity">
            <SpeakUpCoachAvatar
              size={64}
              variant={
                isCurrentQuestSummaryMastered ? 'celebrating' : 'natural'
              }
              isSpeaking={isScenePlaying || ttsSnapshot.phase !== 'idle'}
              isRecording={isRecording}
            />
            <div>
              <h1
                style={{ fontSize: '23px', fontWeight: 800, color: '#FFFFFF' }}
              >
                Ear-First Listening Quests
              </h1>
              <p
                style={{
                  fontSize: '13.5px',
                  color: '#CBD5E1',
                  marginTop: '3px',
                }}
              >
                Listen to multi-voice Pakistani scenes first, pass 2 quick
                checks to unlock the synced transcript, then record a 20-second
                spoken summary for +20 Fluency XP.
              </p>
            </div>
          </div>
        </div>

        <div className="vocab-hero-right">
          <div className="vocab-progress-pill">
            <Headphones size={22} color="#A7F3D0" aria-hidden="true" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span
                className="mono"
                style={{ fontSize: '14px', fontWeight: 800, color: '#FFFFFF' }}
              >
                {completedQuestsCount} / {totalQuestsCount} Quests Mastered
              </span>
              <span
                style={{ fontSize: '12.5px', fontWeight: 600, color: '#A7F3D0' }}
              >
                Unit {selectedUnit.orderIndex} · {selectedUnit.stage} Stage
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Progressive Coaching Guide */}
      <PracticeLabProgressiveGuide
        variant="listening"
        studentId={studentId}
        hasZeroProgress={hasZeroProgress}
        labInitiallyUntouched={completedQuestsCount === 0}
        hasListened={hasListenedActiveQuest}
        transcriptUnlocked={isTranscriptUnlocked}
        summaryMastered={isCurrentQuestSummaryMastered}
        urduSupport={urduSupport}
        onOpenFullTour={() =>
          dispatchOpenContextualGuide({
            routeKey: 'listening',
            restart: true,
          })
        }
      />

      {/* Unit & Quest Selector Toolbar */}
      <section className="vocab-toolbar-card">
        <div className="vocab-toolbar-left">
          <div
            className="game-unit-select-wrap"
            data-tour="listening-unit-filter"
          >
            <span className="game-unit-selector-tag" aria-hidden="true">
              <Compass size={15} />
              <span>UNIT</span>
            </span>
            <label htmlFor="listeningUnitSelect" className="sr-only">
              Select curriculum unit for listening quests
            </label>
            <select
              id="listeningUnitSelect"
              className="form-select game-unit-select"
              aria-label="Select curriculum unit for listening quests"
              value={selectedUnit.id}
              onChange={(event) => handleSelectUnit(event.target.value)}
            >
              {CANONICAL_STAGES.map((stage) => {
                const stageUnits = [...unlockedUnits]
                  .filter((unit) => unit.stage === stage)
                  .sort((a, b) => a.orderIndex - b.orderIndex);
                if (stageUnits.length === 0) return null;
                return (
                  <optgroup key={stage} label={`${stage} Stage`}>
                    {stageUnits.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        Unit {unit.orderIndex}: {unit.title} (
                        {unit.quests.length} Quests)
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
            <span className="select-chevron-badge" aria-hidden="true">
              <ChevronDown size={19} strokeWidth={2.6} />
            </span>
          </div>

          <div
            style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
            role="group"
            aria-label={`Select listening quest in Unit ${selectedUnit.orderIndex}`}
          >
            {selectedUnit.quests.map((quest) => {
              const isSelected = quest.questId === activeQuest.questId;
              const isDone = Boolean(summaryMasteredByQuest[quest.questId]);
              return (
                <button
                  key={quest.questId}
                  type="button"
                  className={`studio-pill-btn ${isSelected ? 'active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectQuest(quest.questId)}
                >
                  {isDone ? <Check size={13} aria-hidden="true" /> : null}
                  <span>
                    Quest {quest.questNumberInUnit} · {quest.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="vocab-toolbar-right">
          <Link
            href={`/units/${selectedUnit.id}`}
            className="btn btn-secondary btn-sm"
          >
            <BookOpen size={14} aria-hidden="true" />
            <span>Unit {selectedUnit.orderIndex} Quest Hub</span>
          </Link>
          <Link
            href={`/practice/vocabulary?unit=${encodeURIComponent(selectedUnit.id)}`}
            className="btn btn-ghost btn-sm"
          >
            <Layers size={14} aria-hidden="true" />
            <span>Unit Vocabulary Deck</span>
          </Link>
        </div>
      </section>

      {/* BEAT 1 — Ear-First Multi-Voice Audio Scene */}
      <section
        className="mualim-card"
        data-tour="listening-audio-stage"
        aria-label="Beat 1: Ear-first multi-voice audio scene"
        style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <span className="badge badge-teal">
              Beat 1 · Listen Before Reading
            </span>
            <h2
              style={{
                fontSize: '20px',
                fontWeight: 800,
                color: '#09111E',
                marginTop: '6px',
              }}
            >
              Quest {activeQuest.questNumberInUnit}: {activeQuest.title}
            </h2>
            <p
              style={{
                fontSize: '14.5px',
                color: '#334155',
                marginTop: '4px',
                marginBottom: 0,
              }}
            >
              Setting: <strong>{activeQuest.setting}</strong>
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${
                listenRate === 0.85 ? 'btn-outline-teal' : 'btn-secondary'
              }`}
              aria-pressed={listenRate === 0.85}
              onClick={() => setListenRate(0.85)}
            >
              0.85x Calm
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                listenRate === 1.0 ? 'btn-outline-teal' : 'btn-secondary'
              }`}
              aria-pressed={listenRate === 1.0}
              onClick={() => setListenRate(1.0)}
            >
              1.0x Natural
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                isScenePlaying ? 'btn-secondary' : 'btn-primary'
              }`}
              disabled={isRecording}
              onClick={handleToggleScenePlayback}
            >
              {isScenePlaying ? (
                <>
                  <Square size={13} aria-hidden="true" />
                  <span>Stop Scene</span>
                </>
              ) : (
                <>
                  <Play size={14} aria-hidden="true" />
                  <span>Play Scene Audio</span>
                </>
              )}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${noSpeakersFallback ? 'btn-outline-teal' : 'btn-secondary'}`}
              aria-pressed={noSpeakersFallback}
              onClick={() => setNoSpeakersFallback((prev) => !prev)}
            >
              <Unlock size={13} aria-hidden="true" />
              <span>
                {noSpeakersFallback ? 'Quiet-Lab: ON' : 'No Speakers / Quiet-Lab'}
              </span>
            </button>
          </div>
        </div>

        {/* Cast Chips + Live Speaker Progress */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            padding: '10px 14px',
            borderRadius: '12px',
            background: '#F8FAFC',
            border: '1.5px solid #E2E8F0',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#475569' }}>
              Speakers:
            </span>
            {activeQuest.speakers.map((speaker) => {
              const isSpeakingNow = activeSpeakerName === speaker;
              return (
                <span
                  key={speaker}
                  className={`badge ${
                    isSpeakingNow ? 'badge-emerald' : 'badge-neutral'
                  }`}
                  style={
                    isSpeakingNow
                      ? {
                          boxShadow: '0 0 0 2px rgba(15, 118, 110, 0.25)',
                          fontWeight: 800,
                        }
                      : undefined
                  }
                >
                  {isSpeakingNow ? (
                    <Volume2 size={12} aria-hidden="true" />
                  ) : null}
                  <span>{speaker}</span>
                </span>
              );
            })}
          </div>

          <div role="status" aria-live="polite" style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--teal-700)' }}>
            {isScenePlaying && playingTurnIndex !== null ? (
              <span>
                Turn {playingTurnIndex + 1} of {activeQuest.turns.length} ·{' '}
                {activeSpeakerName} speaking…
              </span>
            ) : hasListenedActiveQuest ? (
              <span style={{ color: 'var(--emerald-700)' }}>
                Listened {listenCount}x ✓
              </span>
            ) : (
              <span style={{ color: '#475569' }}>
                Press Play Scene Audio to start ({activeQuest.turns.length}{' '}
                turns)
              </span>
            )}
          </div>
        </div>

        {/* Ear-First Transcript Veil vs. Unlocked Synced Transcript */}
        {!isTranscriptUnlocked ? (
          <div
            style={{
              padding: '16px',
              borderRadius: '14px',
              background: 'linear-gradient(180deg, #F0FDFA 0%, #F8FAFC 100%)',
              border: '1.5px dashed #5EEAD4',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: 'var(--teal-700)',
                fontWeight: 800,
                fontSize: '14.5px',
              }}
            >
              <Lock size={15} aria-hidden="true" />
              <span>
                Ear-First Listening Active — Transcript Hidden Until
                Comprehension Check Passes
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '8px',
              }}
            >
              {activeQuest.turns.map((turn, idx) => {
                const isActiveTurn = playingTurnIndex === idx;
                return (
                  <div
                    key={`${turn.speaker}-${idx}`}
                    style={{
                      padding: '9px 12px',
                      borderRadius: '10px',
                      background: isActiveTurn ? '#CCFBF1' : '#FFFFFF',
                      border: isActiveTurn
                        ? '1.5px solid var(--teal-600)'
                        : '1px solid #E2E8F0',
                      fontSize: '13.5px',
                      fontWeight: isActiveTurn ? 800 : 600,
                      color: isActiveTurn ? 'var(--teal-700)' : '#334155',
                    }}
                  >
                    Turn {idx + 1} · {turn.speaker}
                  </div>
                );
              })}
            </div>

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13.5px',
                color: '#334155',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={noSpeakersFallback}
                onChange={(event) =>
                  setNoSpeakersFallback(event.target.checked)
                }
                style={{
                  accentColor: 'var(--teal-600)',
                  width: '15px',
                  height: '15px',
                }}
              />
              <span>
                My lab PC has no speakers — unlock reading transcript
              </span>
            </label>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              padding: '14px',
              borderRadius: '14px',
              background: '#F8FAFC',
              border: '1.5px solid #A7F3D0',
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
                className="badge badge-emerald"
                style={{ fontSize: '13px' }}
              >
                <Unlock size={13} aria-hidden="true" />
                <span>Synced Transcript Unlocked</span>
              </span>

              {urduSupport ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-pressed={showTranscriptUrdu}
                  onClick={() => setShowTranscriptUrdu((prev) => !prev)}
                >
                  {showTranscriptUrdu ? (
                    <>
                      <EyeOff size={13} aria-hidden="true" />
                      <span>Hide Urdu</span>
                    </>
                  ) : (
                    <>
                      <Eye size={13} aria-hidden="true" />
                      <span>Show Urdu</span>
                    </>
                  )}
                </button>
              ) : null}
            </div>

            <div className="karaoke-dialogue-list">
              {activeQuest.turns.map((turn, idx) => {
                const isActiveTurn = playingTurnIndex === idx;
                const isTurnPlaying =
                  playingTurnIndex === null &&
                  ttsSnapshot.phase !== 'idle' &&
                  ttsSnapshot.activeText === turn.line.trim();
                const isPrimary = turn.speaker === activeQuest.speakers[0];
                return (
                  <div
                    key={`${turn.speaker}-${idx}`}
                    className={`karaoke-turn-card ${
                      isPrimary ? 'is-primary' : 'is-partner'
                    } ${isActiveTurn || isTurnPlaying ? 'is-active-turn' : ''}`}
                  >
                    <div className="karaoke-turn-top">
                      <span
                        className={`badge ${
                          isPrimary ? 'badge-teal' : 'badge-neutral'
                        }`}
                      >
                        Turn {idx + 1} · {turn.speaker}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: '15.5px',
                        color: '#09111E',
                        lineHeight: 1.55,
                      }}
                    >
                      {renderHighlightedPhrase(turn.line, turn.highlight)}
                    </div>

                    <div style={{ marginTop: '8px' }}>
                      <InlineListenRepeatRow
                        key={`lq-turn-${activeQuest.questId}-${idx}`}
                        targetText={turn.line}
                        mode="sentence"
                        compact
                        disabled={isRecording}
                        defaultRate={listenRate}
                        voice={turn.voice}
                        contextLabel={`${turn.speaker} · Turn ${idx + 1}`}
                        listenAriaLabel={`Listen to ${turn.speaker} turn ${idx + 1}`}
                        listenLabel="Listen"
                        repeatLabel="Repeat Turn"
                        onListen={() => {
                          cancelSceneSequenceOnly();
                        }}
                      />
                    </div>

                    {urduSupport && showTranscriptUrdu && turn.urduGloss ? (
                      <UrduGloss text={turn.urduGloss} />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* BEAT 2 — 2 Quick Comprehension Checks */}
      <section
        className="mualim-card"
        data-tour="listening-comprehension"
        aria-label="Beat 2: Comprehension checks"
        style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <span className="badge badge-teal">
              Beat 2 · 2 Comprehension Checks → Transcript Unlock
            </span>
            <h2
              style={{
                fontSize: '19px',
                fontWeight: 800,
                color: '#09111E',
                marginTop: '6px',
              }}
            >
              Check Your Listening Comprehension
            </h2>
          </div>
          {isComprehensionPassed ? (
            <span className="badge badge-emerald">
              <Check size={13} aria-hidden="true" />
              <span>2 / 2 Passed</span>
            </span>
          ) : null}
        </div>

        {!hasListenedActiveQuest && !noSpeakersFallback ? (
          <div
            role="status"
            style={{
              padding: '10px 14px',
              borderRadius: '10px',
              background: '#FFFBEB',
              border: '1px solid #FDE68A',
              color: 'var(--amber-700)',
              fontSize: '14px',
              fontWeight: 600,
            }}
          >
            Press Play Scene Audio above at least once to unlock the 2
            comprehension checks.
          </div>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {activeQuest.comprehensionQs.map((q) => {
            const selectedOpt = currentAnswers[q.id];
            const isLockedRight = Boolean(currentLockedCorrect[q.id]);
            const isMissed = currentMissedIds.includes(q.id);

            return (
              <div
                key={q.id}
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  background: isLockedRight ? 'var(--emerald-50)' : '#F8FAFC',
                  border: isLockedRight
                    ? '1.5px solid var(--emerald-600)'
                    : isMissed
                      ? '1.5px solid var(--crimson-200)'
                      : '1.5px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <p
                  style={{
                    fontSize: '15.5px',
                    fontWeight: 700,
                    color: '#09111E',
                    margin: 0,
                  }}
                >
                  {q.prompt}
                </p>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                  role="group"
                  aria-label={q.prompt}
                >
                  {q.opts.map((opt, optIdx) => {
                    const isPicked = selectedOpt === opt;
                    const isRightPicked = isLockedRight && isPicked;
                    const isWrongPicked = isMissed && isPicked;
                    return (
                      <button
                        key={`${q.id}-${optIdx}`}
                        type="button"
                        disabled={isLockedRight}
                        aria-pressed={isPicked}
                        onClick={() => handleSelectOption(q.id, opt)}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '10px',
                          textAlign: 'left',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          fontSize: '14.5px',
                          lineHeight: 1.5,
                          cursor: isLockedRight ? 'default' : 'pointer',
                          border: isRightPicked
                            ? '2px solid var(--emerald-600)'
                            : isWrongPicked
                              ? '2px solid var(--crimson-600)'
                              : isPicked
                                ? '2px solid var(--teal-600)'
                                : '1.5px solid #CBD5E1',
                          background: isRightPicked
                            ? '#ECFDF5'
                            : isWrongPicked
                              ? 'var(--crimson-50)'
                              : isPicked
                                ? '#F0FDFA'
                                : '#FFFFFF',
                          color: '#09111E',
                          fontWeight: isPicked ? 700 : 500,
                        }}
                      >
                        <span
                          className="mono"
                          style={{
                            minWidth: '24px',
                            height: '24px',
                            borderRadius: '6px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12.5px',
                            fontWeight: 800,
                            flexShrink: 0,
                            background: isPicked ? 'var(--teal-600)' : '#E2E8F0',
                            color: isPicked ? '#FFFFFF' : '#334155',
                          }}
                        >
                          {OPTION_LETTERS[optIdx]}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {isLockedRight ? (
                  <div
                    role="status"
                    style={{
                      fontSize: '13.5px',
                      color: 'var(--emerald-700)',
                      fontWeight: 600,
                    }}
                  >
                    ✓ {q.explanation}
                  </div>
                ) : isMissed ? (
                  <div
                    role="alert"
                    style={{
                      fontSize: '13.5px',
                      color: 'var(--crimson-700)',
                      fontWeight: 600,
                    }}
                  >
                    Listen closely again — one detail in the scene points to a
                    different option.
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={
              isComprehensionPassed ||
              (!hasListenedActiveQuest && !noSpeakersFallback) ||
              !allTwoAnswered
            }
            onClick={handleCheckComprehension}
          >
            <Check size={14} aria-hidden="true" />
            <span>
              {isComprehensionPassed
                ? 'Transcript Unlocked ✓'
                : 'Check & Unlock Transcript'}
            </span>
          </button>

          {currentMissedIds.length > 0 && !isComprehensionPassed ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleReplayAndRetryMissed}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Replay Scene at 0.85x &amp; Retry Missed</span>
            </button>
          ) : null}
        </div>
      </section>

      {/* BEAT 3 — 20-Second Spoken Summary Challenge (+20 Fluency XP) */}
      <section
        className={`mualim-card voice-coach-stage ${isRecording ? 'is-recording' : ''} ${
          isCurrentQuestSummaryMastered ? 'is-mastered' : ''
        }`}
        data-tour="listening-summary-mic"
        aria-label="Beat 3: 20-second spoken summary challenge"
        style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <span className="badge badge-teal">
              Beat 3 · 20-Second Spoken Summary (+20 Fluency XP)
            </span>
            <h2
              style={{
                fontSize: '19px',
                fontWeight: 800,
                color: '#09111E',
                marginTop: '6px',
              }}
            >
              Summarize What You Heard Aloud
            </h2>
            <p
              style={{
                fontSize: '15px',
                color: '#1E293B',
                lineHeight: 1.55,
                marginTop: '5px',
                marginBottom: 0,
              }}
            >
              {activeQuest.summaryPrompt}
            </p>
          </div>

          <div className="rehearsal-ring-wrap">
            <svg width="78" height="78" viewBox="0 0 78 78" aria-hidden="true">
              <circle
                cx="39"
                cy="39"
                r={ringRadius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="6"
              />
              <circle
                cx="39"
                cy="39"
                r={ringRadius}
                fill="none"
                stroke={isRecording ? '#1D4ED8' : '#0F766E'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference.toFixed(1)}
                strokeDashoffset={ringDashOffset.toFixed(1)}
                transform="rotate(-90 39 39)"
              />
              <text
                x="39"
                y="43"
                textAnchor="middle"
                fontFamily="var(--font-ibm-plex-mono), monospace"
                fontSize="13.5"
                fontWeight="700"
                fill={isRecording ? '#1E40AF' : '#0F172A'}
              >
                00:{String(secondsLeft).padStart(2, '0')}
              </text>
            </svg>
          </div>
        </div>

        {/* Live-Lighting Target Keyword Chips */}
        {activeQuest.targetKeywords.length > 0 ? (
          <div className="keyword-radar-block">
            <div className="keyword-radar-label">
              <Sparkles size={13} aria-hidden="true" />
              <span>
                Target scene keywords (light up green when heard in your
                summary):
              </span>
            </div>
            <div className="keyword-radar-chips">
              {activeQuest.targetKeywords.map((kw) => {
                const used = matchedKeywordSet.has(kw.toLowerCase());
                return (
                  <span
                    key={kw}
                    className={`keyword-chip-live ${used ? 'is-lit' : ''}`}
                  >
                    {used ? <Check size={12} aria-hidden="true" /> : null}
                    <span>{kw}</span>
                  </span>
                );
              })}
            </div>
          </div>
        ) : null}

        <MasteryCriteriaBar
          title="Spoken Summary Pass Criteria"
          checks={currentEvaluation.checks}
          passed={isCurrentQuestSummaryMastered || currentEvaluation.passed}
          coachingHint={currentEvaluation.coachingHint}
          showHint={Boolean(currentAttempt) && !currentEvaluation.passed}
        />

        {/* Active Cobalt Recording Banner + 16-Segment Meter */}
        {isRecording ? (
          <div
            className="live-stt-bubble"
            role="status"
            aria-live="polite"
            style={{ flexDirection: 'column', gap: '10px' }}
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
              <strong style={{ fontSize: '14.5px', color: 'var(--cobalt-700)' }}>
                Recording Spoken Summary
              </strong>
              <span className="recording-status-pill mono">
                00:{String(secondsLeft).padStart(2, '0')} remaining
              </span>
            </div>

            <div
              className="studio-meter-track"
              style={{ width: '100%' }}
              role="meter"
              aria-label="Listening summary microphone input level"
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
              fontSize: '14px',
            }}
          >
            {silenceNotice}
          </div>
        ) : null}

        {isUploadError && micErrorMsg ? (
          <div
            role="alert"
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              background: 'var(--crimson-50)',
              border: '1px solid var(--crimson-200)',
              color: 'var(--crimson-700)',
              fontSize: '14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <span>{micErrorMsg}</span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {hasRecoverableBlob ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleRetrySummaryUpload}
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Retry Upload</span>
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void handleStartSummaryRecording()}
              >
                <Mic size={14} aria-hidden="true" />
                <span>Record Again</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Recording CTA Row */}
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
                onClick={() => void handleFinishSummary()}
              >
                <Square size={15} aria-hidden="true" />
                <span>Finish &amp; Verify Summary</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCancelSummaryRecording}
              >
                <X size={15} aria-hidden="true" />
                <span>Cancel</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`btn btn-lg ${
                isCurrentQuestSummaryMastered ? 'btn-secondary' : ''
              }`}
              style={
                isCurrentQuestSummaryMastered
                  ? { flex: '1 1 220px' }
                  : {
                      flex: '1 1 220px',
                      background: 'var(--emerald-600)',
                      color: '#FFFFFF',
                    }
              }
              disabled={isVerifying}
              onClick={() => void handleStartSummaryRecording()}
            >
              {isVerifying ? (
                <>
                  <Loader2
                    size={16}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  <span>Verifying Your Summary…</span>
                </>
              ) : (
                <>
                  <Mic size={16} aria-hidden="true" />
                  <span>
                    {isCurrentQuestSummaryMastered
                      ? 'Record Another Summary (Verified ✓)'
                      : 'Start 20-Second Summary'}
                  </span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Verified Transcript & In-Memory Replay Strip */}
        {currentAttempt && !isRecording && !isVerifying ? (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '11px',
              background: currentAttempt.evaluation.passed
                ? 'var(--emerald-50)'
                : 'var(--amber-50)',
              border: currentAttempt.evaluation.passed
                ? '1.5px solid var(--emerald-100)'
                : '1.5px solid var(--amber-200)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <strong
              style={{
                fontSize: '14.5px',
                color: currentAttempt.evaluation.passed
                  ? 'var(--emerald-700)'
                  : 'var(--amber-700)',
              }}
            >
              {currentAttempt.evaluation.passed
                ? `✓ Spoken Summary Verified (${currentAttempt.verifiedDurationSec}s · ${currentAttempt.evaluation.wordCount} words · +20 Fluency XP)`
                : `Your Summary Transcript (${currentAttempt.verifiedDurationSec}s · ${currentAttempt.evaluation.wordCount} words)`}
            </strong>
            <p
              style={{
                fontSize: '15px',
                color: '#09111E',
                fontStyle: 'italic',
                lineHeight: 1.55,
                margin: 0,
              }}
            >
              &ldquo;{currentAttempt.transcript}&rdquo;
            </p>
          </div>
        ) : null}

        {currentSummaryAudioUrl && !isRecording && !isVerifying ? (
          <div
            role="group"
            aria-label="Replay your recorded listening summary"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              padding: '10px 12px',
              borderRadius: '11px',
              background: 'linear-gradient(180deg, #F0FDFA 0%, #F8FAFC 100%)',
              border: '1.5px solid #99F6E4',
            }}
          >
            <span
              style={{
                fontSize: '13px',
                fontWeight: 700,
                color: 'var(--teal-700)',
              }}
            >
              In-memory summary replay (auto-cleared on sign-out)
            </span>
            <button
              type="button"
              className={`btn btn-sm ${
                playingSummaryQuestId === questId
                  ? 'btn-outline-teal'
                  : 'btn-secondary'
              }`}
              aria-pressed={playingSummaryQuestId === questId}
              onClick={handleTogglePlaySummary}
            >
              {playingSummaryQuestId === questId ? (
                <>
                  <Square size={12} aria-hidden="true" />
                  <span>Stop My Summary</span>
                </>
              ) : (
                <>
                  <Play size={13} aria-hidden="true" />
                  <span>Play My Summary</span>
                </>
              )}
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
