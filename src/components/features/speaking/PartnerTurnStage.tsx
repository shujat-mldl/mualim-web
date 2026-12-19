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
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  Keyboard,
  Link2,
  Loader2,
  Mic,
  RefreshCw,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  Square,
  Trophy,
  Unplug,
  Users,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import { InlineListenRepeatRow } from '@/components/features/speaking/InlineListenRepeatRow';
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
  subscribeLabSignOut,
} from '@/lib/events/student-events';
import type { CuratedSpeakingTopic } from '@/lib/speaking/loader';
import {
  evaluatePartnerCoOpDialogue,
  evaluatePartnerRoundTurn,
  formatPartnerPairCodeDisplay,
  isValidPartnerPairCode,
  PARTNER_COOP_COMPLETION_XP,
} from '@/lib/speaking/partner-evaluator';
import type { PartnerRoomView } from '@/lib/speaking/partner-room-store';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import {
  resolveApiClientError,
  resolveNetworkCatchError,
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
} from '@/lib/ui/api-client-error';

type PartnerSide = 'A' | 'B';
type PartnerMicState = 'idle' | 'recording' | 'transcribing' | 'upload_error';
type PartnerConnectionMode = 'shared_pc' | 'online_pair';

interface PartnerRoundDef {
  roundNumber: number;
  speaker: PartnerSide;
  roleBadge: string;
  instruction: string;
  starterExample: string;
}

export interface PartnerTurnResult {
  roundNumber: number;
  speaker: PartnerSide;
  speakerName: string;
  transcript: string;
  verifiedDurationSec: number;
}

export interface PartnerLabPersistedState {
  partnerAName: string;
  partnerBName: string;
  activeRoundIdx: number;
  completedTurns: Record<number, PartnerTurnResult>;
}

interface PartnerTurnStageProps {
  topic: CuratedSpeakingTopic;
  curatedTopics?: CuratedSpeakingTopic[];
  onSelectTopic?: (topicId: string) => void;
  urduSupport?: boolean;
  studentFirstName: string;
  playbackRate: number;
  hints: string[];
  persistedState?: PartnerLabPersistedState;
  onPersistedStateChange?: (next: PartnerLabPersistedState) => void;
  onSwitchToAiCoach: () => void;
}

const PARTNER_CLIENT_ID_STORAGE_KEY = 'mualim_partner_client_id';
const EMPTY_BARS = new Array<number>(16).fill(0);
const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

function formatCountdownMMSS(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PartnerTurnStage({
  topic,
  curatedTopics = [],
  onSelectTopic,
  urduSupport = false,
  studentFirstName,
  playbackRate,
  hints,
  persistedState,
  onPersistedStateChange,
  onSwitchToAiCoach,
}: PartnerTurnStageProps) {
  const { showToast } = useToast();

  // Dual-Mode State: Shared PC (1 Device) vs Online Pair Key (2 Devices)
  const [connectionMode, setConnectionMode] =
    useState<PartnerConnectionMode>('shared_pc');
  const [partnerAName, setPartnerAName] = useState(
    persistedState?.partnerAName ?? (studentFirstName || 'Partner A')
  );
  const [partnerBName, setPartnerBName] = useState(
    persistedState?.partnerBName ?? 'Classmate Partner'
  );
  const [activeRoundIdx, setActiveRoundIdx] = useState(
    persistedState?.activeRoundIdx ?? 0
  );
  const [micState, setMicState] = useState<PartnerMicState>('idle');
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_BARS);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasRecoverableBlob, setHasRecoverableBlob] = useState(false);
  const [completedTurns, setCompletedTurns] = useState<
    Record<number, PartnerTurnResult>
  >(persistedState?.completedTurns ?? {});
  const [sharedPcXpAwarded, setSharedPcXpAwarded] = useState(false);

  // Online Pair Key State
  const [hostNameInput, setHostNameInput] = useState(
    studentFirstName || 'Partner A'
  );
  const [guestNameInput, setGuestNameInput] = useState(
    studentFirstName || 'Classmate'
  );
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [onlineRoom, setOnlineRoom] = useState<PartnerRoomView | null>(null);
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [pairCountdownSec, setPairCountdownSec] = useState(0);
  const [showTypedTurn, setShowTypedTurn] = useState(false);
  const [typedTurnDraft, setTypedTurnDraft] = useState('');
  const [submittingTypedTurn, setSubmittingTypedTurn] = useState(false);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const timerRef = useRef<number | null>(null);
  const clientIdRef = useRef<string | null>(null);
  const sharedPcXpClaimKeyRef = useRef<string | null>(null);
  const onlineXpDispatchedKeysRef = useRef<Set<string>>(new Set());
  const realtimeChannelRef = useRef<{
    send: (payload: {
      type: 'broadcast';
      event: string;
      payload: Record<string, unknown>;
    }) => Promise<unknown>;
    unsubscribe: () => Promise<unknown>;
  } | null>(null);

  const getPartnerClientId = useCallback((): string => {
    if (clientIdRef.current) return clientIdRef.current;
    if (typeof window !== 'undefined') {
      try {
        const existing = window.sessionStorage.getItem(
          PARTNER_CLIENT_ID_STORAGE_KEY
        );
        if (existing && /^[a-zA-Z0-9_-]{6,48}$/.test(existing)) {
          clientIdRef.current = existing;
          return existing;
        }
        const fresh = `pc_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
        window.sessionStorage.setItem(PARTNER_CLIENT_ID_STORAGE_KEY, fresh);
        clientIdRef.current = fresh;
        return fresh;
      } catch {
        // Fallback when sessionStorage is unavailable
      }
    }
    const fallback = `pc_${Math.random().toString(36).slice(2, 10)}`;
    clientIdRef.current = fallback;
    return fallback;
  }, []);

  const persistSnapshot = useCallback(
    (patch: Partial<PartnerLabPersistedState>) => {
      onPersistedStateChange?.({
        partnerAName: patch.partnerAName ?? partnerAName,
        partnerBName: patch.partnerBName ?? partnerBName,
        activeRoundIdx: patch.activeRoundIdx ?? activeRoundIdx,
        completedTurns: patch.completedTurns ?? completedTurns,
      });
    },
    [
      activeRoundIdx,
      completedTurns,
      onPersistedStateChange,
      partnerAName,
      partnerBName,
    ]
  );

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const isOnlineMode = connectionMode === 'online_pair';
  const isOnlineConnected =
    isOnlineMode &&
    onlineRoom !== null &&
    (onlineRoom.status === 'active' || onlineRoom.status === 'completed');

  const activeTopicTitle = isOnlineConnected
    ? onlineRoom.topicTitle
    : topic.topicTitle;
  const activeTaskPrompt = isOnlineConnected
    ? onlineRoom.taskPrompt
    : topic.taskPrompt;
  const activeTopicId = isOnlineConnected ? onlineRoom.topicId : topic.id;

  const rounds = useMemo<PartnerRoundDef[]>(() => {
    const useTopicHints = !isOnlineConnected || onlineRoom.topicId === topic.id;
    const hint1 =
      (useTopicHints ? hints[0] : undefined) ??
      `In my view, ${activeTopicTitle.toLowerCase()} matters because it helps students build confidence.`;
    const hint2 =
      (useTopicHints ? hints[1] : undefined) ??
      `I see what you mean. Could you tell me why that example stood out to you?`;
    const hint3 =
      (useTopicHints ? hints[2] : undefined) ??
      `For example, last term at our school we worked together and noticed a big improvement.`;
    const hint4 =
      (useTopicHints ? hints[3] : undefined) ??
      `So putting both of our ideas together, practicing clearly step by step makes the biggest difference.`;

    return [
      {
        roundNumber: 1,
        speaker: 'A',
        roleBadge: 'Round 1 · Open the Topic',
        instruction: `Share your main idea on "${activeTopicTitle}" in 2–3 clear sentences.`,
        starterExample: hint1,
      },
      {
        roundNumber: 2,
        speaker: 'B',
        roleBadge: 'Round 2 · Respond & Ask Why/How',
        instruction:
          'Paraphrase one detail your partner shared, add your own thought, and ask a polite "Why" or "How" question.',
        starterExample: hint2,
      },
      {
        roundNumber: 3,
        speaker: 'A',
        roleBadge: 'Round 3 · Give a Concrete Example',
        instruction:
          'Answer your partner’s question with a real school, family, or community example.',
        starterExample: hint3,
      },
      {
        roundNumber: 4,
        speaker: 'B',
        roleBadge: 'Round 4 · Summarize Together',
        instruction:
          'Connect both viewpoints in 2–3 smooth closing sentences to wrap up your pair conversation.',
        starterExample: hint4,
      },
    ];
  }, [activeTopicTitle, hints, isOnlineConnected, onlineRoom?.topicId, topic.id]);

  const effectiveTurns: Record<number, PartnerTurnResult> = isOnlineConnected
    ? onlineRoom.turns
    : completedTurns;
  const effectiveRoundIdx = isOnlineConnected
    ? onlineRoom.activeRoundIdx
    : activeRoundIdx;

  const currentRound = rounds[effectiveRoundIdx] ?? rounds[0]!;
  const activeSpeaker = currentRound.speaker;

  const displayPartnerAName = isOnlineConnected
    ? onlineRoom.hostDisplayName
    : partnerAName.trim() || 'Partner A';
  const displayPartnerBName = isOnlineConnected
    ? onlineRoom.guestDisplayName ?? 'Classmate Partner'
    : partnerBName.trim() || 'Classmate Partner';

  const activeSpeakerName =
    activeSpeaker === 'A' ? displayPartnerAName : displayPartnerBName;

  const canRecordCurrentRound = isOnlineConnected
    ? onlineRoom.status === 'active' && activeSpeaker === onlineRoom.mySeat
    : !isOnlineMode;

  const completedCount = Object.keys(effectiveTurns).length;
  const allRoundsCompleted = completedCount === rounds.length;

  const scorecard = useMemo(
    () =>
      allRoundsCompleted
        ? evaluatePartnerCoOpDialogue(effectiveTurns, activeTopicTitle)
        : null,
    [activeTopicTitle, allRoundsCompleted, effectiveTurns]
  );

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const releaseHardware = useCallback(() => {
    stopTimer();
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopSpeechPlayback();
  }, [stopTimer]);

  const applyOnlineRoomUpdate = useCallback(
    (nextRoom: PartnerRoomView) => {
      setOnlineRoom(nextRoom);
      if (nextRoom.status === 'completed' && nextRoom.xpAwardedToMe) {
        const turnSig = [1, 2, 3, 4]
          .map((n) => nextRoom.turns[n]?.submittedAt ?? '')
          .join('|');
        const dispatchKey = `${nextRoom.roomId}:${turnSig}`;
        if (!onlineXpDispatchedKeysRef.current.has(dispatchKey)) {
          onlineXpDispatchedKeysRef.current.add(dispatchKey);
          dispatchFluencyXpUpdate({
            delta: PARTNER_COOP_COMPLETION_XP,
            ...(typeof nextRoom.newTotalXp === 'number'
              ? { newTotalXp: nextRoom.newTotalXp }
              : {}),
          });
          showToast(
            `4/4 Online Co-Op complete! +${PARTNER_COOP_COMPLETION_XP} Fluency XP earned.`,
            'success'
          );
        }
      }
    },
    [showToast]
  );

  const pingRealtimePartner = useCallback(() => {
    const ch = realtimeChannelRef.current;
    if (!ch) return;
    void ch
      .send({
        type: 'broadcast',
        event: 'sync',
        payload: { at: Date.now() },
      })
      .catch(() => {
        // Polling remains active fallback
      });
  }, []);

  const pollOnlineRoom = useCallback(
    async (roomId: string) => {
      try {
        const response = await fetch(
          `/api/speaking/partner-room?roomId=${encodeURIComponent(roomId)}`,
          {
            method: 'GET',
            headers: {
              'x-partner-client-id': getPartnerClientId(),
            },
            cache: 'no-store',
          }
        );
        if (!response.ok) return;
        const data = (await response.json()) as { room?: PartnerRoomView };
        if (data.room) {
          applyOnlineRoomUpdate(data.room);
        }
      } catch {
        // Ignore transient network hiccups during background polling
      }
    },
    [applyOnlineRoomUpdate, getPartnerClientId]
  );

  // Background polling while waiting for classmate or active online session
  useEffect(() => {
    if (!isOnlineMode || !onlineRoom) return;
    if (onlineRoom.status !== 'waiting' && onlineRoom.status !== 'active') {
      return;
    }

    const intervalMs = onlineRoom.status === 'waiting' ? 1800 : 2200;
    const roomId = onlineRoom.roomId;

    const timerId = window.setInterval(() => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'hidden'
      ) {
        return;
      }
      void pollOnlineRoom(roomId);
    }, intervalMs);

    return () => {
      window.clearInterval(timerId);
    };
  }, [isOnlineMode, onlineRoom, pollOnlineRoom]);

  // Optional Supabase Realtime instant broadcast acceleration when configured
  useEffect(() => {
    if (!isOnlineMode || !onlineRoom || onlineRoom.status === 'closed') return;
    if (!isSupabaseConfigured()) return;

    const roomId = onlineRoom.roomId;
    let cancelled = false;

    try {
      const supabase = createSupabaseBrowserClient();
      const channel = supabase.channel(`partner-room:${roomId}`);
      channel
        .on('broadcast', { event: 'sync' }, () => {
          if (!cancelled) {
            void pollOnlineRoom(roomId);
          }
        })
        .subscribe();

      realtimeChannelRef.current = channel;

      return () => {
        cancelled = true;
        realtimeChannelRef.current = null;
        void supabase.removeChannel(channel);
      };
    } catch {
      return undefined;
    }
  }, [isOnlineMode, onlineRoom, pollOnlineRoom]);

  // Live expiry countdown while waiting for a classmate to enter the Pair Key
  useEffect(() => {
    if (!onlineRoom || onlineRoom.status !== 'waiting') return;
    const expiryMs = Date.parse(onlineRoom.pairExpiresAt);
    if (!Number.isFinite(expiryMs)) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((expiryMs - Date.now()) / 1000));
      setPairCountdownSec(remaining);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [onlineRoom]);

  // Shared Computer Lab sign-out cleanup
  useEffect(() => {
    const unsubscribe = subscribeLabSignOut(() => {
      releaseHardware();
      setMeterBars(EMPTY_BARS);
      setElapsedSec(0);
      setHasRecoverableBlob(false);
      setCompletedTurns({});
      setOnlineRoom(null);
      setOnlineError(null);
      setTypedTurnDraft('');
      setShowTypedTurn(false);
      setMicState('idle');
    });

    return () => {
      unsubscribe();
      releaseHardware();
    };
  }, [releaseHardware]);

  const getRecorder = useCallback((): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  }, []);

  const claimSharedPcCompletionXp = useCallback(
    async (
      turnsMap: Record<number, PartnerTurnResult>,
      completedTopicTitle: string
    ) => {
      const claimKey = `${topic.id}:${[1, 2, 3, 4]
        .map((n) => turnsMap[n]?.transcript.slice(0, 24) ?? '')
        .join('|')}`;
      if (sharedPcXpClaimKeyRef.current === claimKey) return;
      sharedPcXpClaimKeyRef.current = claimKey;

      try {
        const response = await fetch('/api/speaking/partner-complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            completionKey: claimKey.slice(0, 110),
            topicTitle: completedTopicTitle,
            turns: [1, 2, 3, 4].map((roundNumber) => ({
              roundNumber,
              transcript: turnsMap[roundNumber]?.transcript ?? '',
            })),
          }),
        });
        if (!response.ok) return;
        const data = (await response.json()) as {
          ok?: boolean;
          xpAwarded?: number;
          newTotalXp?: number;
        };
        if (data.ok && (data.xpAwarded ?? 0) > 0) {
          setSharedPcXpAwarded(true);
          dispatchFluencyXpUpdate({
            delta: data.xpAwarded,
            ...(typeof data.newTotalXp === 'number'
              ? { newTotalXp: data.newTotalXp }
              : {}),
          });
          showToast(
            `4/4 Co-Op Trophy unlocked! +${data.xpAwarded} Fluency XP earned.`,
            'success'
          );
        }
      } catch {
        // Non-blocking XP telemetry
      }
    },
    [showToast, topic.id]
  );

  const submitTurnToOnlineRoom = useCallback(
    async (
      roomId: string,
      roundNumber: number,
      transcript: string,
      verifiedDurationSec: number,
      inputMode: 'voice' | 'typed_quiet_lab'
    ): Promise<boolean> => {
      const response = await fetch('/api/speaking/partner-room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-partner-client-id': getPartnerClientId(),
        },
        body: JSON.stringify({
          action: 'submit_turn',
          roomId,
          roundNumber,
          transcript,
          verifiedDurationSec,
          inputMode,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        room?: PartnerRoomView;
      };

      if (!response.ok || !payload.room) {
        const resolved = resolveApiClientError({
          status: response.status,
          retryAfterHeader: response.headers.get('Retry-After'),
          payloadError: payload.error,
          fallbackMessage:
            'Could not sync your turn with your online partner. Please try again.',
        });
        setErrorMsg(resolved.message);
        return false;
      }

      applyOnlineRoomUpdate(payload.room);
      pingRealtimePartner();
      return true;
    },
    [applyOnlineRoomUpdate, getPartnerClientId, pingRealtimePartner]
  );

  const uploadAndVerifyTurn = useCallback(
    async (recording: RecordedAudioResult, round: PartnerRoundDef) => {
      // Pre-reject purely silent recordings using WebAudio VAD telemetry
      const vad = recording.vadTelemetry;
      if (vad && vad.sampledFrames >= 12 && vad.phonationRatio < 0.02) {
        recorderRef.current?.clearLastBlob();
        setHasRecoverableBlob(false);
        setErrorMsg(
          "We didn't catch clear speech — pass the headset closer and try recording that turn again."
        );
        setMicState('idle');
        return;
      }

      setMicState('transcribing');
      setErrorMsg(null);

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File(
          [recording.blob],
          `partner-r${round.roundNumber}.${extension}`,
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
        if (vad) {
          formData.append(
            'vadPhonationRatio',
            vad.phonationRatio.toFixed(4)
          );
          formData.append('vadSampledFrames', String(vad.sampledFrames));
        }

        const controller = new AbortController();
        const timeoutId = window.setTimeout(
          () => controller.abort(),
          TRANSCRIBE_UPLOAD_TIMEOUT_MS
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

        const payload = (await response.json().catch(() => ({}))) as
          | {
              error?: string;
              transcript?: string;
              verifiedDurationSec?: number;
            }
          | undefined;

        if (!response.ok) {
          const resolved = resolveApiClientError({
            status: response.status,
            retryAfterHeader: response.headers.get('Retry-After'),
            payloadError: payload?.error,
            fallbackMessage:
              'Upload paused on school Wi-Fi. Your turn audio is saved — click Retry Upload.',
          });
          setHasRecoverableBlob(Boolean(recorderRef.current?.getLastBlob()));
          setErrorMsg(resolved.message);
          setMicState('upload_error');
          return;
        }

        const transcript = (payload?.transcript ?? '').trim();
        const verifiedDurationSec = payload?.verifiedDurationSec ?? 0;

        recorderRef.current?.clearLastBlob();
        setHasRecoverableBlob(false);

        if (!transcript || verifiedDurationSec <= 0) {
          setErrorMsg(
            "We didn't catch clear speech — pass the headset closer and try recording that turn again."
          );
          setMicState('idle');
          return;
        }

        if (isOnlineConnected && onlineRoom) {
          const synced = await submitTurnToOnlineRoom(
            onlineRoom.roomId,
            round.roundNumber,
            transcript,
            verifiedDurationSec,
            'voice'
          );
          setMicState(synced ? 'idle' : 'upload_error');
          if (synced) {
            showToast(
              `Round ${round.roundNumber} sent live to your partner (${verifiedDurationSec}s)`,
              'success'
            );
          }
          return;
        }

        const speakerName =
          round.speaker === 'A'
            ? partnerAName.trim() || 'Partner A'
            : partnerBName.trim() || 'Classmate Partner';

        const nextCompletedTurns: Record<number, PartnerTurnResult> = {
          ...completedTurns,
          [round.roundNumber]: {
            roundNumber: round.roundNumber,
            speaker: round.speaker,
            speakerName,
            transcript,
            verifiedDurationSec,
          },
        };
        const nextRoundIdx =
          [0, 1, 2, 3].find((idx) => !nextCompletedTurns[idx + 1]) ??
          activeRoundIdx;

        setCompletedTurns(nextCompletedTurns);
        setActiveRoundIdx(nextRoundIdx);
        persistSnapshot({
          completedTurns: nextCompletedTurns,
          activeRoundIdx: nextRoundIdx,
        });
        setMicState('idle');

        showToast(
          `Round ${round.roundNumber} verified for ${speakerName} (${verifiedDurationSec}s)`,
          'success'
        );

        if (Object.keys(nextCompletedTurns).length === rounds.length) {
          void claimSharedPcCompletionXp(nextCompletedTurns, topic.topicTitle);
        }
      } catch (err) {
        setHasRecoverableBlob(Boolean(recorderRef.current?.getLastBlob()));
        setErrorMsg(
          resolveNetworkCatchError(
            err,
            'School Wi-Fi dropped during upload. Your turn audio is safe — click Retry Upload.'
          )
        );
        setMicState('upload_error');
      }
    },
    [
      activeRoundIdx,
      claimSharedPcCompletionXp,
      completedTurns,
      isOnlineConnected,
      onlineRoom,
      partnerAName,
      partnerBName,
      persistSnapshot,
      rounds.length,
      showToast,
      submitTurnToOnlineRoom,
      topic.topicTitle,
    ]
  );

  async function handleStartTurnRecording() {
    if (
      micState === 'recording' ||
      micState === 'transcribing' ||
      !canRecordCurrentRound
    ) {
      return;
    }

    stopSpeechPlayback();
    const recorder = getRecorder();
    recorder.clearLastBlob();
    setHasRecoverableBlob(false);
    setErrorMsg(null);
    setMeterBars(EMPTY_BARS);
    setElapsedSec(0);

    try {
      await recorder.start({
        onLevels: (frame) => setMeterBars(frame.bars),
      });
      setMicState('recording');
      stopTimer();
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      recorder.cancel();
      stopTimer();
      setMeterBars(EMPTY_BARS);
      setErrorMsg(mapAudioError(error));
      setMicState('upload_error');
    }
  }

  async function handleFinishTurnRecording() {
    const recorder = recorderRef.current;
    if (!recorder || !recorder.isRecording()) return;

    stopTimer();
    setMeterBars(EMPTY_BARS);
    setMicState('transcribing');

    try {
      const recorded = await recorder.stop();
      setHasRecoverableBlob(true);
      await uploadAndVerifyTurn(recorded, currentRound);
    } catch (error) {
      recorder.cancel();
      setErrorMsg(mapAudioError(error));
      setMicState('upload_error');
    }
  }

  function handleCancelRecording() {
    stopTimer();
    recorderRef.current?.cancel();
    setMeterBars(EMPTY_BARS);
    setElapsedSec(0);
    setMicState('idle');
    showToast('Partner turn cancelled', 'warn');
  }

  function handleRetryUpload() {
    const blob = recorderRef.current?.getLastBlob();
    if (blob) {
      void uploadAndVerifyTurn(blob, currentRound);
      return;
    }
    setHasRecoverableBlob(false);
    setErrorMsg(null);
    setMicState('idle');
  }

  function handlePassBaton() {
    if (
      micState === 'recording' ||
      micState === 'transcribing' ||
      isOnlineConnected
    ) {
      return;
    }
    stopSpeechPlayback();
    setErrorMsg(null);
    const nextIdx = (activeRoundIdx + 1) % rounds.length;
    setActiveRoundIdx(nextIdx);
    persistSnapshot({ activeRoundIdx: nextIdx });
  }

  async function handleCreateOnlineRoom() {
    if (onlineBusy) return;
    setOnlineBusy(true);
    setOnlineError(null);
    try {
      const response = await fetch('/api/speaking/partner-room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-partner-client-id': getPartnerClientId(),
        },
        body: JSON.stringify({
          action: 'create',
          topicId: topic.id,
          topicTitle: topic.topicTitle,
          taskPrompt: topic.taskPrompt,
          displayName: hostNameInput.trim() || studentFirstName || 'Partner A',
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        room?: PartnerRoomView;
      };
      if (!response.ok || !payload.room) {
        const resolved = resolveApiClientError({
          status: response.status,
          retryAfterHeader: response.headers.get('Retry-After'),
          payloadError: payload.error,
          fallbackMessage: 'Could not generate a Pair Key right now.',
        });
        setOnlineError(resolved.message);
        return;
      }
      applyOnlineRoomUpdate(payload.room);
      showToast(
        `Pair Key ${payload.room.pairCodeDisplay} ready! Share it with your classmate.`,
        'success'
      );
    } catch (err) {
      setOnlineError(
        resolveNetworkCatchError(
          err,
          'Could not reach server to generate a Pair Key. Check your connection.'
        )
      );
    } finally {
      setOnlineBusy(false);
    }
  }

  async function handleJoinOnlineRoom() {
    if (onlineBusy) return;
    if (!isValidPartnerPairCode(joinCodeInput)) {
      setOnlineError(
        'Enter all 6 characters of your classmate’s Pair Key (for example, 7K4-9M2).'
      );
      return;
    }
    setOnlineBusy(true);
    setOnlineError(null);
    try {
      const response = await fetch('/api/speaking/partner-room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-partner-client-id': getPartnerClientId(),
        },
        body: JSON.stringify({
          action: 'join',
          pairCode: joinCodeInput,
          displayName: guestNameInput.trim() || studentFirstName || 'Partner B',
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        room?: PartnerRoomView;
      };
      if (!response.ok || !payload.room) {
        const resolved = resolveApiClientError({
          status: response.status,
          retryAfterHeader: response.headers.get('Retry-After'),
          payloadError: payload.error,
          fallbackMessage: 'Could not join with that Pair Key.',
        });
        setOnlineError(resolved.message);
        return;
      }
      applyOnlineRoomUpdate(payload.room);
      setJoinCodeInput('');
      pingRealtimePartner();
      showToast(
        `Paired online with ${payload.room.hostDisplayName}! You are Partner B.`,
        'success'
      );
    } catch (err) {
      setOnlineError(
        resolveNetworkCatchError(
          err,
          'Could not connect with that Pair Key right now. Check Wi-Fi and retry.'
        )
      );
    } finally {
      setOnlineBusy(false);
    }
  }

  async function handleRematchOnlineRoom(nextTopic?: CuratedSpeakingTopic) {
    if (!onlineRoom || onlineBusy) return;
    setOnlineBusy(true);
    setOnlineError(null);
    try {
      const chosen = nextTopic ?? topic;
      const response = await fetch('/api/speaking/partner-room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-partner-client-id': getPartnerClientId(),
        },
        body: JSON.stringify({
          action: 'rematch',
          roomId: onlineRoom.roomId,
          topicId: chosen.id,
          topicTitle: chosen.topicTitle,
          taskPrompt: chosen.taskPrompt,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        room?: PartnerRoomView;
      };
      if (!response.ok || !payload.room) {
        setOnlineError(
          payload.error ?? 'Could not start a rematch right now.'
        );
        return;
      }
      setTypedTurnDraft('');
      setShowTypedTurn(false);
      applyOnlineRoomUpdate(payload.room);
      pingRealtimePartner();
      showToast('Fresh 4-round online rematch ready!', 'success');
    } catch {
      setOnlineError('Network issue starting rematch. Please try again.');
    } finally {
      setOnlineBusy(false);
    }
  }

  async function handleCloseOnlineRoom() {
    if (!onlineRoom) return;
    const roomId = onlineRoom.roomId;
    setOnlineBusy(true);
    setOnlineError(null);
    try {
      await fetch('/api/speaking/partner-room', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-partner-client-id': getPartnerClientId(),
        },
        body: JSON.stringify({ action: 'close', roomId }),
      });
      pingRealtimePartner();
    } catch {
      // Clear local room regardless
    } finally {
      setOnlineRoom(null);
      setShowTypedTurn(false);
      setTypedTurnDraft('');
      setOnlineBusy(false);
    }
  }

  async function handleSubmitTypedTurn() {
    if (!isOnlineConnected || !onlineRoom || submittingTypedTurn) return;
    const cleaned = typedTurnDraft.replace(/\s+/g, ' ').trim();
    if (cleaned.length < 12) {
      setErrorMsg(
        'Write at least 12 characters (one full sentence) for your Quiet-Lab turn.'
      );
      return;
    }
    setSubmittingTypedTurn(true);
    setErrorMsg(null);
    try {
      const estimatedSec = Math.max(
        6,
        Math.min(45, Math.round(cleaned.split(/\s+/).length * 0.65))
      );
      const ok = await submitTurnToOnlineRoom(
        onlineRoom.roomId,
        currentRound.roundNumber,
        cleaned.slice(0, 450),
        estimatedSec,
        'typed_quiet_lab'
      );
      if (ok) {
        setTypedTurnDraft('');
        setShowTypedTurn(false);
        showToast(
          `Round ${currentRound.roundNumber} sent live to your partner`,
          'success'
        );
      }
    } finally {
      setSubmittingTypedTurn(false);
    }
  }

  function handleSelectPartnerTopic(nextTopicId: string) {
    const found = curatedTopics.find((t) => t.id === nextTopicId);
    if (!found) return;
    onSelectTopic?.(nextTopicId);
    if (isOnlineConnected && onlineRoom?.status === 'completed') {
      void handleRematchOnlineRoom(found);
      return;
    }
    if (!isOnlineConnected) {
      setCompletedTurns({});
      setActiveRoundIdx(0);
      setSharedPcXpAwarded(false);
      sharedPcXpClaimKeyRef.current = null;
      setErrorMsg(null);
    }
  }

  function handleShufflePartnerTopic() {
    if (curatedTopics.length <= 1) return;
    const candidates = curatedTopics.filter((t) => t.id !== activeTopicId);
    if (candidates.length === 0) return;
    const pick =
      candidates[Math.floor(Math.random() * candidates.length)] ??
      candidates[0]!;
    handleSelectPartnerTopic(pick.id);
  }

  function handleCopyPairCode() {
    if (!onlineRoom) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard
        .writeText(onlineRoom.pairCodeDisplay)
        .then(() => {
          showToast(`Copied Pair Key ${onlineRoom.pairCodeDisplay}`, 'success');
        })
        .catch(() => {
          showToast(
            `Share Pair Key: ${onlineRoom.pairCodeDisplay}`,
            'success'
          );
        });
    }
  }

  const isRecording = micState === 'recording';
  const isTranscribing = micState === 'transcribing';
  const starterPlaying =
    ttsSnapshot.phase !== 'idle' &&
    ttsSnapshot.activeText === currentRound.starterExample.trim();

  const topicSelectDisabled =
    isRecording ||
    isTranscribing ||
    (isOnlineConnected &&
      (onlineRoom.mySeat === 'B' ||
        (onlineRoom.status === 'active' && completedCount > 0)));

  const partnerALastTurn = effectiveTurns[3] ?? effectiveTurns[1] ?? null;
  const partnerBLastTurn = effectiveTurns[4] ?? effectiveTurns[2] ?? null;
  const showXpBadge = isOnlineConnected
    ? Boolean(onlineRoom.xpAwardedToMe)
    : sharedPcXpAwarded || allRoundsCompleted;

  const previousTurn =
    currentRound.roundNumber > 1
      ? effectiveTurns[currentRound.roundNumber - 1] ?? null
      : null;

  return (
    <section
      className="partner-stage-shell"
      aria-label="2-Up Classmate Partner Lab"
    >
      {/* Illustrated 2-Student Co-Op Game Arena Banner */}
      <div className="partner-arena-banner" data-tour="partner-arena-header">
        <div className="partner-arena-banner-left">
          <div className="partner-arena-art-frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/illustrations/partner-duo.webp"
              alt="Two classmates practicing spoken English together"
              width={320}
              height={180}
              decoding="async"
              className="partner-arena-art"
            />
            <span className="partner-arena-art-pill">
              <Users size={12} aria-hidden="true" />
              <span>{isOnlineMode ? 'ONLINE CO-OP' : '2-UP CO-OP'}</span>
            </span>
          </div>

          <div className="partner-stage-title-block">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <SpeakUpCoachAvatar
                size={56}
                variant={allRoundsCompleted ? 'celebrating' : 'natural'}
                isSpeaking={starterPlaying}
                isRecording={isRecording}
              />
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                  minWidth: 0,
                  flex: 1,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span className="badge badge-amber mono">
                    CO-OP ROUND {currentRound.roundNumber} OF {rounds.length}
                  </span>
                  <span className="badge badge-teal">
                    <Users size={12} aria-hidden="true" />
                    <span>2-Up Classmate Partner</span>
                  </span>
                  <span className="badge badge-emerald mono">
                    {completedCount} / {rounds.length} verified
                  </span>
                </div>
                <h1
                  style={{
                    fontSize: '24px',
                    fontWeight: 800,
                    color: '#FFFFFF',
                    lineHeight: 1.2,
                  }}
                >
                  {activeTopicTitle}
                </h1>
              </div>
            </div>
            <p
              style={{
                fontSize: '15.5px',
                color: '#ECFDF5',
                marginTop: '8px',
                lineHeight: 1.5,
              }}
            >
              {activeTaskPrompt}
            </p>
            {urduSupport ? (
              <p
                className="urdu-text"
                dir="rtl"
                lang="ur"
                style={{
                  fontSize: '15px',
                  color: '#FEF3C7',
                  marginTop: '6px',
                  lineHeight: 1.8,
                }}
              >
                {isOnlineMode
                  ? 'آپ عارضی پیئر کی (Pair Key) کے ذریعے دوسرے کمپیوٹر یا فون پر ہم جماعت کے ساتھ باری باری انگلش بول سکتے ہیں۔'
                  : 'ایک ہی کمپیوٹر پر ہم جماعت کے ساتھ 4 راؤنڈز باری باری بولیں اور +25 XP حاصل کریں۔'}
              </p>
            ) : null}

            {/* Dual Co-Op Mode Selector & In-Header Topic Controls */}
            <div className="partner-mode-topic-bar">
              <div
                className="partner-mode-segmented"
                role="group"
                aria-label="Partner Connection Mode"
              >
                <button
                  type="button"
                  disabled={isRecording || isTranscribing}
                  className={`partner-mode-btn ${!isOnlineMode ? 'active' : ''}`}
                  aria-pressed={!isOnlineMode}
                  onClick={() => {
                    stopSpeechPlayback();
                    setErrorMsg(null);
                    setConnectionMode('shared_pc');
                  }}
                >
                  <Users size={14} aria-hidden="true" />
                  <span>Shared PC (1 Device)</span>
                </button>
                <button
                  type="button"
                  disabled={isRecording || isTranscribing}
                  className={`partner-mode-btn ${isOnlineMode ? 'active' : ''}`}
                  aria-pressed={isOnlineMode}
                  onClick={() => {
                    stopSpeechPlayback();
                    setErrorMsg(null);
                    setConnectionMode('online_pair');
                  }}
                >
                  <Wifi size={14} aria-hidden="true" />
                  <span>Connect Online (Pair Key)</span>
                </button>
              </div>

              {curatedTopics.length > 1 ? (
                <div className="partner-topic-picker-row">
                  <label className="partner-topic-select-wrap">
                    <span className="partner-topic-label">Co-Op Topic</span>
                    <select
                      aria-label="Select partner topic"
                      className="partner-topic-select"
                      value={activeTopicId}
                      disabled={topicSelectDisabled}
                      onChange={(event) =>
                        handleSelectPartnerTopic(event.target.value)
                      }
                    >
                      {curatedTopics.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.topicTitle}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="partner-shuffle-btn"
                    disabled={topicSelectDisabled}
                    onClick={handleShufflePartnerTopic}
                    title="Pick a different Co-Op speaking topic"
                  >
                    <Shuffle size={14} aria-hidden="true" />
                    <span>Shuffle Topic</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Shared-PC Name Pills (hidden while connected online because seats come from Pair Key room) */}
        <div className="partner-name-pills" data-tour="partner-name-inputs">
          {!isOnlineMode ? (
            <>
              <label className="partner-name-field">
                <span className="partner-name-tag">Student 1</span>
                <input
                  type="text"
                  value={partnerAName}
                  onChange={(event) => {
                    const next = event.target.value;
                    setPartnerAName(next);
                    persistSnapshot({ partnerAName: next });
                  }}
                  autoComplete="off"
                  aria-label="Partner A name"
                  className="partner-name-input"
                />
              </label>
              <label className="partner-name-field">
                <span className="partner-name-tag">Student 2</span>
                <input
                  type="text"
                  value={partnerBName}
                  onChange={(event) => {
                    const next = event.target.value;
                    setPartnerBName(next);
                    persistSnapshot({ partnerBName: next });
                  }}
                  autoComplete="off"
                  aria-label="Partner B name"
                  className="partner-name-input"
                />
              </label>
            </>
          ) : (
            <div className="partner-online-seat-summary">
              <span className="badge badge-amber">
                <KeyRound size={12} aria-hidden="true" />
                <span>
                  {isOnlineConnected
                    ? `Seat ${onlineRoom.mySeat} Active`
                    : onlineRoom?.status === 'waiting'
                      ? `Key ${onlineRoom.pairCodeDisplay}`
                      : 'Temporary Pair Key'}
                </span>
              </span>
              <span
                style={{
                  fontSize: '13px',
                  color: '#ECFDF5',
                  fontWeight: 600,
                }}
              >
                {isOnlineConnected
                  ? `${displayPartnerAName} ↔ ${displayPartnerBName}`
                  : 'Pair 2 student accounts across any devices'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Online Pair Key Connection Panel (when in Online Pair Key mode) */}
      {isOnlineMode ? (
        isOnlineConnected ? (
          <div
            className="partner-live-connected-bar"
            role="status"
            aria-live="polite"
          >
            <div className="partner-live-connected-info">
              <span className="badge badge-emerald">
                <Wifi size={12} aria-hidden="true" />
                <span>Connected Online</span>
              </span>
              <span className="partner-live-connected-text">
                Seat A: <strong>{onlineRoom.hostDisplayName}</strong> ↔ Seat B:{' '}
                <strong>{onlineRoom.guestDisplayName ?? 'Classmate'}</strong> ·
                You are <strong>Partner {onlineRoom.mySeat}</strong>
              </span>
            </div>

            <div className="partner-live-connected-actions">
              {onlineRoom.status === 'completed' ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={onlineBusy}
                  onClick={() => void handleRematchOnlineRoom()}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>New Topic Rematch</span>
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={onlineBusy || isRecording || isTranscribing}
                onClick={() => void handleCloseOnlineRoom()}
              >
                <Unplug size={14} aria-hidden="true" />
                <span>Disconnect</span>
              </button>
            </div>
          </div>
        ) : (
          <section
            className="partner-pair-lobby-card"
            aria-label="Cross-Account Temporary Pair Key Setup"
          >
            <div className="partner-pair-lobby-head">
              <div>
                <div className="kpi-eyebrow">
                  Cross-Account Online Co-Op · 10-Minute Temporary Key
                </div>
                <h2 className="partner-pair-lobby-title">
                  Pair with a Classmate on Another Device
                </h2>
              </div>
              <span className="badge badge-teal">
                <Link2 size={12} aria-hidden="true" />
                <span>No Permanent Friends List Required</span>
              </span>
            </div>

            {onlineError ? (
              <div
                role="alert"
                className="partner-pair-error-banner"
              >
                <span>{onlineError}</span>
              </div>
            ) : null}

            <div className="partner-pair-lobby-grid">
              {/* Host Column */}
              <div className="partner-pair-col">
                <div className="partner-pair-col-head">
                  <span className="badge badge-emerald">Seat A · Host</span>
                  <h3>Host a Room</h3>
                </div>
                <p className="partner-pair-col-desc">
                  Generate a temporary 6-character key and read or message it to
                  your classmate.
                </p>

                <label className="partner-pair-field">
                  <span className="partner-pair-field-label">
                    Your Display Name (Seat A)
                  </span>
                  <input
                    type="text"
                    className="form-input"
                    aria-label="Your display name as Host"
                    autoComplete="off"
                    maxLength={40}
                    disabled={onlineRoom?.status === 'waiting' || onlineBusy}
                    value={hostNameInput}
                    onChange={(event) => setHostNameInput(event.target.value)}
                    placeholder="Enter your first name"
                  />
                </label>

                {onlineRoom?.status === 'waiting' ? (
                  <div className="partner-pair-waiting-plaque" role="status">
                    <div className="partner-pair-code-row">
                      <span
                        className="partner-pair-code-display mono"
                        data-testid="partner-pair-code-display"
                      >
                        {onlineRoom.pairCodeDisplay}
                      </span>
                      <span className="badge badge-amber mono partner-pair-countdown">
                        Expires in {formatCountdownMMSS(pairCountdownSec)}
                      </span>
                    </div>
                    <p className="partner-pair-waiting-note">
                      Waiting for your classmate to enter this Pair Key on their
                      device…
                    </p>
                    <div className="partner-pair-waiting-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={handleCopyPairCode}
                      >
                        <Copy size={14} aria-hidden="true" />
                        <span>Copy Key</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={onlineBusy}
                        onClick={() => void handleCloseOnlineRoom()}
                      >
                        <X size={14} aria-hidden="true" />
                        <span>Cancel Key</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={onlineBusy}
                    onClick={() => void handleCreateOnlineRoom()}
                  >
                    {onlineBusy ? (
                      <>
                        <Loader2
                          size={15}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                        <span>Generating Key…</span>
                      </>
                    ) : (
                      <>
                        <KeyRound size={15} aria-hidden="true" />
                        <span>Generate Pair Key</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Guest Column */}
              <div className="partner-pair-col">
                <div className="partner-pair-col-head">
                  <span className="badge badge-amber">Seat B · Guest</span>
                  <h3>Join with Pair Key</h3>
                </div>
                <p className="partner-pair-col-desc">
                  Enter your classmate’s 6-character key to connect live across
                  accounts.
                </p>

                <label className="partner-pair-field">
                  <span className="partner-pair-field-label">
                    Your Display Name (Seat B)
                  </span>
                  <input
                    type="text"
                    className="form-input"
                    aria-label="Your display name as Guest"
                    autoComplete="off"
                    maxLength={40}
                    disabled={onlineRoom?.status === 'waiting' || onlineBusy}
                    value={guestNameInput}
                    onChange={(event) => setGuestNameInput(event.target.value)}
                    placeholder="Enter your first name"
                  />
                </label>

                <label className="partner-pair-field">
                  <span className="partner-pair-field-label">
                    6-Character Pair Key
                  </span>
                  <input
                    type="text"
                    className="form-input mono partner-pair-code-input"
                    aria-label="Enter 6-character Pair Key"
                    placeholder="e.g. 7K4-9M2"
                    maxLength={7}
                    autoComplete="off"
                    disabled={onlineRoom?.status === 'waiting' || onlineBusy}
                    value={joinCodeInput}
                    onChange={(event) => {
                      const raw = event.target.value.toUpperCase();
                      setJoinCodeInput(
                        raw.length >= 4 && !raw.includes('-')
                          ? formatPartnerPairCodeDisplay(raw)
                          : raw
                      );
                    }}
                  />
                </label>

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={
                    onlineBusy ||
                    onlineRoom?.status === 'waiting' ||
                    joinCodeInput.trim().length < 6
                  }
                  onClick={() => void handleJoinOnlineRoom()}
                >
                  {onlineBusy ? (
                    <>
                      <Loader2
                        size={15}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      <span>Pairing…</span>
                    </>
                  ) : (
                    <>
                      <Link2 size={15} aria-hidden="true" />
                      <span>Pair &amp; Join</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        )
      ) : null}

      {/* Celebratory 4/4 Round Co-Op Trophy & Scorecard Banner */}
      {allRoundsCompleted && scorecard ? (
        <div className="partner-trophy-banner" role="status" aria-live="polite">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: '1 1 380px' }}>
            <span className="partner-trophy-crest" aria-hidden="true">
              <Trophy size={22} />
            </span>
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                  marginBottom: '4px',
                }}
              >
                <span
                  style={{
                    fontSize: '17px',
                    fontWeight: 800,
                    color: '#04483C',
                  }}
                >
                  4/4 Co-Op Trophy Unlocked — {scorecard.headline}
                </span>
                <span className="badge badge-emerald mono">
                  {scorecard.overallScore}% Dialogue Score
                </span>
                <span className="badge badge-teal mono">
                  {scorecard.rolesMetCount}/4 Role Goals Met
                </span>
                {showXpBadge ? (
                  <span className="badge badge-amber mono">
                    +{PARTNER_COOP_COMPLETION_XP} Fluency XP Earned
                  </span>
                ) : null}
              </div>
              <div style={{ fontSize: '14.5px', color: '#1E293B', lineHeight: 1.5 }}>
                {scorecard.coachTip}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isOnlineConnected ? (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={onlineBusy}
                onClick={() => void handleRematchOnlineRoom()}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>New Topic Rematch</span>
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-primary"
              onClick={onSwitchToAiCoach}
            >
              <span>Continue with 1-on-1 AI Coach</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* 4-Round Baton Progress Strip */}
      <div
        className="partner-rounds-strip"
        data-tour="partner-rounds-strip"
        role="group"
        aria-label="Partner conversation rounds"
      >
        {rounds.map((round, idx) => {
          const done = Boolean(effectiveTurns[round.roundNumber]);
          const isCurrent = idx === effectiveRoundIdx;
          return (
            <button
              key={round.roundNumber}
              type="button"
              disabled={isRecording || isTranscribing || isOnlineMode}
              className={`partner-round-pill ${isCurrent ? 'is-current' : ''} ${
                done ? 'is-done' : ''
              }`}
              aria-pressed={isCurrent}
              onClick={() => {
                if (isOnlineMode) return;
                setActiveRoundIdx(idx);
                persistSnapshot({ activeRoundIdx: idx });
              }}
            >
              <span className="mono">R{round.roundNumber}</span>
              <span>
                {round.speaker === 'A'
                  ? displayPartnerAName
                  : displayPartnerBName}
              </span>
              {done ? <Check size={12} aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>

      {/* 2-Up Side-by-Side Baton Cards (Partner A Left <-> Partner B Right) */}
      {!isOnlineMode || isOnlineConnected ? (
        <div className="partner-stage-grid">
          {(['A', 'B'] as const).map((side) => {
            const isTurnOwner = activeSpeaker === side;
            const name =
              side === 'A' ? displayPartnerAName : displayPartnerBName;
            const lastTurn =
              side === 'A' ? partnerALastTurn : partnerBLastTurn;
            const sideRounds = rounds.filter((r) => r.speaker === side);
            const sideDoneCount = sideRounds.filter((r) =>
              Boolean(effectiveTurns[r.roundNumber])
            ).length;
            const isMyOnlineSeat =
              isOnlineConnected && onlineRoom.mySeat === side;

            return (
              <article
                key={side}
                data-tour={isTurnOwner ? 'partner-active-baton' : undefined}
                className={`partner-baton-card ${
                  isTurnOwner ? 'has-baton' : 'is-waiting'
                } ${isTurnOwner && isRecording ? 'is-recording' : ''}`}
              >
                <div className="partner-baton-top">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <SpeakUpCoachAvatar
                      size={52}
                      variant={
                        allRoundsCompleted
                          ? 'celebrating'
                          : side === 'A'
                            ? 'natural'
                            : 'calm'
                      }
                      isRecording={isTurnOwner && isRecording}
                      isSpeaking={isTurnOwner && starterPlaying}
                    />
                    <div>
                      <div className="kpi-eyebrow">
                        Partner {side}
                        {isMyOnlineSeat ? ' · You' : ''}
                      </div>
                      <h2 style={{ fontSize: '17px', fontWeight: 800 }}>
                        {name}
                      </h2>
                    </div>
                  </div>

                  {isTurnOwner ? (
                    <span className="badge badge-emerald">
                      <Sparkles size={11} aria-hidden="true" />
                      <span>Holds the Mic</span>
                    </span>
                  ) : (
                    <span className="badge badge-neutral">
                      {sideDoneCount}/{sideRounds.length} turns done
                    </span>
                  )}
                </div>

                {isTurnOwner ? (
                  <div className="partner-active-prompt">
                    <span className="badge badge-teal">
                      {currentRound.roleBadge}
                    </span>
                    <p
                      className="partner-prompt-text"
                      style={{
                        fontSize: '17.5px',
                        fontWeight: 700,
                        lineHeight: 1.5,
                      }}
                    >
                      {currentRound.instruction}
                    </p>
                    <div className="partner-starter-box">
                      <div className="partner-starter-head">
                        <span className="kpi-eyebrow">Starter Idea</span>
                      </div>
                      <p
                        style={{
                          fontSize: '15.5px',
                          color: 'var(--ink-900)',
                          marginTop: '6px',
                          fontWeight: 600,
                        }}
                      >
                        &ldquo;{currentRound.starterExample}&rdquo;
                      </p>
                      <div style={{ marginTop: '8px' }}>
                        <InlineListenRepeatRow
                          key={`partner-starter-${activeTopicId}-${currentRound.roundNumber}-${currentRound.starterExample}`}
                          targetText={currentRound.starterExample}
                          mode="sentence"
                          compact
                          disabled={isRecording || isTranscribing}
                          defaultRate={playbackRate}
                          contextLabel={`Round ${currentRound.roundNumber} Starter Example`}
                          listenLabel="Hear Starter Example"
                          repeatLabel="Practice Starter"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="partner-waiting-box">
                    <p
                      style={{
                        fontSize: '15.5px',
                        color: 'var(--ink-700)',
                        lineHeight: 1.55,
                      }}
                    >
                      Listen closely to <strong>{activeSpeakerName}</strong>!
                      Notice one key idea so you can build on it when the mic
                      passes to you.
                    </p>
                  </div>
                )}

                {/* Active Recording Meter (Cobalt strictly when recording) */}
                {isTurnOwner && isRecording ? (
                  <div className="partner-recording-panel" role="status" aria-live="polite">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '7px',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          color: 'var(--cobalt-700)',
                        }}
                      >
                        <span
                          className="live-dot"
                          style={{ marginTop: 0 }}
                          aria-hidden="true"
                        />
                        <span>Listening to {name}…</span>
                      </span>
                      <span className="recording-status-pill mono">
                        00:{String(elapsedSec).padStart(2, '0')}
                      </span>
                    </div>
                    <div
                      className="studio-meter-track"
                      role="meter"
                      aria-label={`${name} microphone level`}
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
                            className={`studio-meter-seg ${lit ? 'recording-lit' : ''}`}
                            style={{ transform: `scaleY(${scaleY.toFixed(2)})` }}
                          />
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {isTurnOwner && errorMsg ? (
                  <div
                    role="alert"
                    style={{
                      padding: '9px 11px',
                      borderRadius: '10px',
                      background: 'var(--crimson-50)',
                      border: '1px solid var(--crimson-200)',
                      color: 'var(--crimson-700)',
                      fontSize: '12.5px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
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

                {isTurnOwner ? (
                  isOnlineConnected &&
                  !canRecordCurrentRound &&
                  onlineRoom.status === 'active' ? (
                    <div
                      className="partner-online-waiting-turn"
                      role="status"
                      aria-live="polite"
                    >
                      <div className="partner-online-waiting-row">
                        <span
                          className="partner-online-wait-dot"
                          aria-hidden="true"
                        />
                        <span>
                          Waiting for <strong>{activeSpeakerName}</strong> to
                          submit Round {currentRound.roundNumber} over the
                          internet…
                        </span>
                      </div>
                      {previousTurn ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            if (
                              ttsSnapshot.phase !== 'idle' &&
                              ttsSnapshot.activeText === previousTurn.transcript
                            ) {
                              stopSpeechPlayback();
                            } else {
                              void speakEnglishText(
                                previousTurn.transcript,
                                playbackRate
                              );
                            }
                          }}
                        >
                          <Volume2 size={14} aria-hidden="true" />
                          <span>Hear Previous Turn</span>
                        </button>
                      ) : null}
                    </div>
                  ) : !isOnlineConnected || canRecordCurrentRound ? (
                    <>
                      <div className="partner-baton-actions">
                        {isRecording ? (
                          <>
                            <button
                              type="button"
                              className="btn"
                              style={{
                                background: 'var(--cobalt-600)',
                                color: '#FFFFFF',
                                flex: '1 1 170px',
                                minHeight: '46px',
                              }}
                              onClick={() => void handleFinishTurnRecording()}
                            >
                              <Square size={14} aria-hidden="true" />
                              <span>Finish {name}&apos;s Turn</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={handleCancelRecording}
                            >
                              <X size={14} aria-hidden="true" />
                              <span>Cancel</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ flex: '1 1 170px', minHeight: '46px' }}
                              disabled={isTranscribing || submittingTypedTurn}
                              onClick={() => void handleStartTurnRecording()}
                            >
                              {isTranscribing ? (
                                <>
                                  <Loader2
                                    size={15}
                                    className="animate-spin"
                                    aria-hidden="true"
                                  />
                                  <span>Verifying Speech…</span>
                                </>
                              ) : (
                                <>
                                  <Mic size={15} aria-hidden="true" />
                                  <span>
                                    {effectiveTurns[currentRound.roundNumber]
                                      ? `Re-Record Round ${currentRound.roundNumber}`
                                      : `Record Round ${currentRound.roundNumber}`}
                                  </span>
                                </>
                              )}
                            </button>

                            {isOnlineConnected ? (
                              <button
                                type="button"
                                className="btn btn-secondary"
                                style={{ minHeight: '46px' }}
                                aria-expanded={showTypedTurn}
                                disabled={isTranscribing || submittingTypedTurn}
                                onClick={() =>
                                  setShowTypedTurn((prev) => !prev)
                                }
                              >
                                <Keyboard size={15} aria-hidden="true" />
                                <span>Quiet-Lab Typed Turn</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-secondary"
                                style={{ minHeight: '46px' }}
                                disabled={isTranscribing}
                                onClick={handlePassBaton}
                              >
                                <span>Pass Mic to Partner →</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>

                      {isOnlineConnected && showTypedTurn && !isRecording ? (
                        <div className="partner-typed-turn-box">
                          <label className="partner-pair-field">
                            <span className="partner-pair-field-label">
                              Quiet-Lab Typed Turn (No Mic Needed · 12–450 chars)
                            </span>
                            <textarea
                              className="form-textarea"
                              rows={3}
                              maxLength={450}
                              aria-label="Type your speaking turn for Quiet-Lab mode"
                              placeholder={`Type your Round ${currentRound.roundNumber} response for ${name}…`}
                              value={typedTurnDraft}
                              onChange={(event) =>
                                setTypedTurnDraft(event.target.value)
                              }
                            />
                          </label>
                          <div className="partner-typed-turn-actions">
                            <span className="mono" style={{ fontSize: '12px', color: 'var(--ink-500)' }}>
                              {typedTurnDraft.trim().length} / 450 chars
                            </span>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={
                                submittingTypedTurn ||
                                typedTurnDraft.trim().length < 12
                              }
                              onClick={() => void handleSubmitTypedTurn()}
                            >
                              {submittingTypedTurn ? (
                                <>
                                  <Loader2
                                    size={14}
                                    className="animate-spin"
                                    aria-hidden="true"
                                  />
                                  <span>Sending…</span>
                                </>
                              ) : (
                                <>
                                  <Send size={14} aria-hidden="true" />
                                  <span>Submit Turn</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </>
                  ) : null
                ) : null}

                {/* Verified Spoken Transcript Preview */}
                {lastTurn ? (
                  <div className="partner-transcript-box">
                    <div className="partner-transcript-meta">
                      <span className="badge badge-emerald">
                        <Check size={11} aria-hidden="true" />
                        <span>Round {lastTurn.roundNumber} Verified</span>
                      </span>
                      <span className="badge badge-neutral mono">
                        {lastTurn.verifiedDurationSec}s
                      </span>
                    </div>
                    <p className="partner-transcript-text">
                      &ldquo;{lastTurn.transcript}&rdquo;
                    </p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : null}

      {/* Full 4-Round Co-Op Dialogue Timeline (R1 -> R2 -> R3 -> R4) with Role Badges & TTS */}
      {completedCount > 0 ? (
        <section
          className="partner-dialogue-timeline"
          aria-label="Co-Op Dialogue Script"
        >
          <div className="partner-timeline-head">
            <div>
              <div className="kpi-eyebrow">Live Co-Op Dialogue Script</div>
              <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#04483C' }}>
                Conversation Replay ({completedCount} / {rounds.length} Rounds)
              </h2>
            </div>
          </div>

          <div className="partner-timeline-list">
            {rounds.map((round) => {
              const turn = effectiveTurns[round.roundNumber];
              if (!turn) return null;
              const evaluation = evaluatePartnerRoundTurn({
                roundNumber: round.roundNumber,
                transcript: turn.transcript,
                verifiedDurationSec: turn.verifiedDurationSec,
                topicTitle: activeTopicTitle,
              });
              const isPlayingThisTurn =
                ttsSnapshot.phase !== 'idle' &&
                ttsSnapshot.activeText === turn.transcript;

              return (
                <article
                  key={`timeline-r${round.roundNumber}`}
                  className={`partner-timeline-entry is-seat-${turn.speaker.toLowerCase()}`}
                >
                  <div className="partner-timeline-meta">
                    <div className="partner-timeline-badges">
                      <span className="badge badge-teal mono">
                        R{turn.roundNumber}
                      </span>
                      <span className="partner-timeline-speaker">
                        {turn.speakerName} (Seat {turn.speaker})
                      </span>
                      <span className="badge badge-neutral mono">
                        {turn.verifiedDurationSec}s
                      </span>
                      <span
                        className={`badge ${evaluation.roleGoalMet ? 'badge-emerald' : 'badge-amber'}`}
                      >
                        {evaluation.roleBadgeLabel}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm print-hide"
                      onClick={() => {
                        if (isPlayingThisTurn) {
                          stopSpeechPlayback();
                        } else {
                          void speakEnglishText(turn.transcript, playbackRate);
                        }
                      }}
                    >
                      {isPlayingThisTurn ? (
                        <>
                          <Square size={13} aria-hidden="true" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Volume2 size={13} aria-hidden="true" />
                          <span>Hear Turn</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="partner-timeline-transcript">
                    &ldquo;{turn.transcript}&rdquo;
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Bottom Partner Footer */}
      <div className="partner-stage-footer" data-tour="partner-footer-handoff">
        {isOnlineConnected ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={isRecording || isTranscribing || onlineBusy}
            onClick={() => void handleCloseOnlineRoom()}
          >
            <Unplug size={14} aria-hidden="true" />
            <span>Disconnect Online Room</span>
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={isRecording || isTranscribing}
            onClick={() => {
              setCompletedTurns({});
              setActiveRoundIdx(0);
              setSharedPcXpAwarded(false);
              sharedPcXpClaimKeyRef.current = null;
              setErrorMsg(null);
              persistSnapshot({ completedTurns: {}, activeRoundIdx: 0 });
              showToast(
                'Partner rounds reset — ready for another pair!',
                'success'
              );
            }}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset Pair Rounds</span>
          </button>
        )}

        <button
          type="button"
          className="btn btn-primary"
          disabled={isRecording || isTranscribing}
          onClick={onSwitchToAiCoach}
        >
          <span>Continue with 1-on-1 AI Coach</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
