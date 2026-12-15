'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  GalleryHorizontalEnd,
  Layers,
  LayoutGrid,
  Loader2,
  Mic,
  RefreshCw,
  RotateCcw,
  Search,
  Shuffle,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { PracticeLabProgressiveGuide } from '@/components/features/onboarding/PracticeLabProgressiveGuide';
import { PracticeSubNav } from '@/components/features/practice/PracticeSubNav';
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
  dispatchFluencyXpUpdate,
  dispatchOpenContextualGuide,
  subscribeLabSignOut,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { toggleVocabProgressAction } from '@/lib/progress/actions';
import { getProgressTone } from '@/lib/ui/progress-tone';
import { matchSpokenVocabularyWord } from '@/lib/speaking/helpers';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import type {
  CurriculumUnitMetadata,
  ProficiencyStage,
  VocabItem,
  VocabProgressItem,
} from '@/types/domain';

const CANONICAL_STAGES: ProficiencyStage[] = [
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

interface EnrichedVocabCard extends VocabItem {
  unitId: string;
  unitNumber: number;
  unitTitle: string;
  stage: ProficiencyStage;
}

interface VocabularyLabClientProps {
  studentId?: string;
  hasZeroProgress?: boolean;
  unlockedUnits: CurriculumUnitMetadata[];
  initialFilterUnitId: string;
  initialVocabProgress: VocabProgressItem[];
  initialUrduSupport: boolean;
  initialSearchQuery?: string;
  initialViewMode?: 'deck' | 'grid';
}

interface CardFeedbackNotice {
  tone: 'success' | 'warn' | 'error';
  message: string;
}

type CardMicPhase = 'idle' | 'recording' | 'processing';
type VocabStatusFilter = 'all' | 'needs_practice' | 'verified';
type VocabViewMode = 'deck' | 'grid';
type AudioTarget = 'word-slow' | 'word-natural' | 'sentence';

const EMPTY_BARS = new Array<number>(16).fill(0);
const TRANSCRIBE_TIMEOUT_MS = 25_000;
const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

function vocabKey(unitId: string, word: string): string {
  return `${unitId}::${word}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedSentence(sentence: string, word: string) {
  const cleaned = word.trim();
  if (!cleaned) return sentence;
  const regex = new RegExp(`(${escapeRegExp(cleaned)})`, 'gi');
  const parts = sentence.split(regex);
  return parts.map((part, idx) =>
    part.toLowerCase() === cleaned.toLowerCase() ? (
      <mark key={`${part}-${idx}`} className="vocab-example-highlight">
        {part}
      </mark>
    ) : (
      <span key={`${part}-${idx}`}>{part}</span>
    )
  );
}

export function VocabularyLabClient({
  studentId = 'student',
  hasZeroProgress = false,
  unlockedUnits,
  initialFilterUnitId,
  initialVocabProgress,
  initialUrduSupport,
  initialSearchQuery = '',
  initialViewMode = 'deck',
}: VocabularyLabClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [labInitiallyUntouched] = useState(() =>
    initialVocabProgress.every((item) => !item.practiced)
  );
  const [filterUnitId, setFilterUnitId] = useState(initialFilterUnitId);
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [statusFilter, setStatusFilter] = useState<VocabStatusFilter>('all');
  const [viewMode, setViewMode] = useState<VocabViewMode>(initialViewMode);
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);

  // Flashcard Deck state
  const [deckIndex, setDeckIndex] = useState(0);
  const [recallMode, setRecallMode] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [shuffleOrder, setShuffleOrder] = useState<string[] | null>(null);
  const [activeAudio, setActiveAudio] = useState<{
    key: string;
    target: AudioTarget;
  } | null>(null);

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  // Single-card real microphone recording state
  const [activeCardKey, setActiveCardKey] = useState<string | null>(null);
  const [micPhase, setMicPhase] = useState<CardMicPhase>('idle');
  const [meterBars, setMeterBars] = useState<number[]>(EMPTY_BARS);
  const [retryableCardKey, setRetryableCardKey] = useState<string | null>(null);
  const [cardNotices, setCardNotices] = useState<
    Record<string, CardFeedbackNotice>
  >({});

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const stoppingRef = useRef(false);

  const [practicedMap, setPracticedMap] = useState<Record<string, boolean>>(
    () => {
      const map: Record<string, boolean> = {};
      for (const item of initialVocabProgress) {
        if (item.practiced) {
          map[vocabKey(item.unitId, item.word)] = true;
        }
      }
      return map;
    }
  );

  const [pronunciationMap, setPronunciationMap] = useState<
    Record<string, boolean>
  >(() => {
    const map: Record<string, boolean> = {};
    for (const item of initialVocabProgress) {
      if (item.pronunciationVerified) {
        map[vocabKey(item.unitId, item.word)] = true;
      }
    }
    return map;
  });

  const pronunciationMapRef = useRef<Record<string, boolean>>(pronunciationMap);
  useEffect(() => {
    pronunciationMapRef.current = pronunciationMap;
  }, [pronunciationMap]);

  // Live Topbar Urdu sync
  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  // Sync unit filter, query, and view mode on Browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const rawUnit = params.get('unit');
      const nextUnit =
        rawUnit && unlockedUnits.some((unit) => unit.id === rawUnit)
          ? rawUnit
          : 'all';
      const nextQuery = params.get('q') ?? '';
      const nextView: VocabViewMode =
        params.get('view') === 'grid' ? 'grid' : 'deck';

      setFilterUnitId(nextUnit);
      setSearchQuery(nextQuery);
      setViewMode(nextView);
      setDeckIndex(0);
      setIsFlipped(false);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [unlockedUnits]);

  const getRecorder = useCallback((): AudioRecorderController => {
    if (!recorderRef.current) {
      recorderRef.current = createAudioRecorder();
    }
    return recorderRef.current;
  }, []);

  const releaseAllMedia = useCallback(() => {
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopSpeechPlayback();
  }, []);

  const cancelActiveRecording = useCallback(() => {
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    setMeterBars(EMPTY_BARS);
    setActiveCardKey(null);
    setRetryableCardKey(null);
    setMicPhase('idle');
  }, []);

  // Deterministic hardware cleanup on unmount and Shared Lab sign-out
  useEffect(() => {
    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseAllMedia();
      setMeterBars(EMPTY_BARS);
      setActiveCardKey(null);
      setRetryableCardKey(null);
      setMicPhase('idle');
    });

    return () => {
      unsubscribeSignOut();
      releaseAllMedia();
    };
  }, [releaseAllMedia]);

  const allCards = useMemo<EnrichedVocabCard[]>(() => {
    const list: EnrichedVocabCard[] = [];
    for (const unit of unlockedUnits) {
      for (const item of unit.vocab) {
        list.push({
          ...item,
          unitId: unit.id,
          unitNumber: unit.orderIndex,
          unitTitle: unit.title,
          stage: unit.stage,
        });
      }
    }
    return list;
  }, [unlockedUnits]);

  const visibleCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCards.filter((card) => {
      if (filterUnitId !== 'all' && card.unitId !== filterUnitId) {
        return false;
      }
      const key = vocabKey(card.unitId, card.word);
      if (
        statusFilter === 'needs_practice' &&
        (practicedMap[key] || pronunciationMap[key])
      ) {
        return false;
      }
      if (statusFilter === 'verified' && !pronunciationMap[key]) {
        return false;
      }
      if (
        q &&
        !card.word.toLowerCase().includes(q) &&
        !card.ex.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    allCards,
    filterUnitId,
    practicedMap,
    pronunciationMap,
    searchQuery,
    statusFilter,
  ]);

  const orderedCards = useMemo(() => {
    if (!shuffleOrder || shuffleOrder.length === 0) {
      return visibleCards;
    }
    const orderIndex = new Map<string, number>();
    shuffleOrder.forEach((k, idx) => orderIndex.set(k, idx));
    return [...visibleCards].sort((a, b) => {
      const ia = orderIndex.get(vocabKey(a.unitId, a.word)) ?? 99999;
      const ib = orderIndex.get(vocabKey(b.unitId, b.word)) ?? 99999;
      return ia - ib;
    });
  }, [shuffleOrder, visibleCards]);

  const safeDeckIndex =
    orderedCards.length === 0
      ? 0
      : Math.min(Math.max(0, deckIndex), orderedCards.length - 1);
  const currentCard = orderedCards[safeDeckIndex] ?? null;

  const practicedCount = useMemo(
    () =>
      allCards.filter((card) => practicedMap[vocabKey(card.unitId, card.word)])
        .length,
    [allCards, practicedMap]
  );

  const verifiedCount = useMemo(
    () =>
      allCards.filter(
        (card) => pronunciationMap[vocabKey(card.unitId, card.word)]
      ).length,
    [allCards, pronunciationMap]
  );

  const progressPct =
    allCards.length > 0
      ? Math.round((practicedCount / allCards.length) * 100)
      : 0;
  const vocabTone = getProgressTone(progressPct);
  const ringR = 24;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (vocabTone.ringEffectivePct / 100) * ringCirc;

  const syncUrl = useCallback(
    (nextUnit: string, nextView: VocabViewMode, nextQuery: string) => {
      const params = new URLSearchParams();
      if (nextUnit !== 'all') params.set('unit', nextUnit);
      if (nextQuery.trim()) params.set('q', nextQuery.trim());
      if (nextView === 'grid') params.set('view', 'grid');
      if (
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('onboarding') === '1'
      ) {
        params.set('onboarding', '1');
      }
      const query = params.toString();
      router.replace(
        query ? `/practice/vocabulary?${query}` : '/practice/vocabulary',
        { scroll: false }
      );
    },
    [router]
  );

  const navigateDeck = useCallback(
    (nextIdx: number) => {
      if (orderedCards.length === 0) return;
      if (micPhase === 'recording') {
        cancelActiveRecording();
      }
      stopSpeechPlayback();
      const wrapped =
        ((nextIdx % orderedCards.length) + orderedCards.length) %
        orderedCards.length;
      setDeckIndex(wrapped);
      setIsFlipped(false);
    },
    [cancelActiveRecording, micPhase, orderedCards.length]
  );

  // Keyboard ArrowLeft / ArrowRight navigation in Flashcard Deck mode
  useEffect(() => {
    if (viewMode !== 'deck' || orderedCards.length <= 1) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        navigateDeck(safeDeckIndex + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        navigateDeck(safeDeckIndex - 1);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigateDeck, orderedCards.length, safeDeckIndex, viewMode]);

  function handleFilterChange(nextUnit: string) {
    if (micPhase === 'recording') {
      cancelActiveRecording();
    }
    setFilterUnitId(nextUnit);
    setDeckIndex(0);
    setIsFlipped(false);
    setShuffleOrder(null);
    syncUrl(nextUnit, viewMode, searchQuery);
  }

  function handleViewModeChange(nextMode: VocabViewMode) {
    if (micPhase === 'recording') {
      cancelActiveRecording();
    }
    setViewMode(nextMode);
    syncUrl(filterUnitId, nextMode, searchQuery);
  }

  function handleShuffleDeck() {
    if (visibleCards.length <= 1) return;
    if (micPhase === 'recording') {
      cancelActiveRecording();
    }
    const keys = visibleCards.map((c) => vocabKey(c.unitId, c.word));
    for (let i = keys.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = keys[i]!;
      keys[i] = keys[j]!;
      keys[j] = tmp;
    }
    setShuffleOrder(keys);
    setDeckIndex(0);
    setIsFlipped(false);
    showToast(`Shuffled ${keys.length} flashcards`, 'success');
  }

  function handlePlayAudio(
    card: EnrichedVocabCard,
    target: AudioTarget
  ) {
    const key = vocabKey(card.unitId, card.word);
    const text = target === 'sentence' ? card.ex : card.word;
    const rate = target === 'word-slow' ? 0.85 : 1.0;

    const isSamePlaying =
      ttsSnapshot.phase !== 'idle' &&
      ttsSnapshot.activeText === text.trim() &&
      activeAudio?.key === key &&
      activeAudio?.target === target;

    if (isSamePlaying) {
      stopSpeechPlayback();
      setActiveAudio(null);
      return;
    }

    setActiveAudio({ key, target });
    const spoken = speakEnglishText(text, rate);
    if (!spoken) {
      setActiveAudio(null);
      showToast(
        `Audio playback is unavailable in this browser — practice saying "${card.word}" (${card.ipa}).`,
        'warn'
      );
    }
  }

  const transcribeAndVerifyCard = useCallback(
    async (card: EnrichedVocabCard, recording: RecordedAudioResult) => {
      const key = vocabKey(card.unitId, card.word);
      setActiveCardKey(key);
      setMicPhase('processing');

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File(
          [recording.blob],
          `vocab-${card.unitId}.${extension}`,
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

        let transcribeRes: Response;
        try {
          transcribeRes = await fetch('/api/speaking/transcribe', {
            method: 'POST',
            body: formData,
            signal: controller.signal,
          });
        } finally {
          window.clearTimeout(timeoutId);
        }

        const transcribeData = (await transcribeRes.json()) as
          | {
              error?: string;
              transcript?: string;
              verifiedDurationSec?: number;
            }
          | undefined;

        if (!transcribeRes.ok) {
          setRetryableCardKey(key);
          setCardNotices((prev) => ({
            ...prev,
            [key]: {
              tone: 'error',
              message:
                transcribeData?.error ??
                'Upload failed on school Wi-Fi. Your recording is preserved — click Retry Upload.',
            },
          }));
          return;
        }

        const transcript = (transcribeData?.transcript ?? '').trim();
        const verifiedDurationSec = transcribeData?.verifiedDurationSec ?? 0;

        recorderRef.current?.clearLastBlob();
        setRetryableCardKey(null);

        if (verifiedDurationSec <= 0 || !transcript) {
          setCardNotices((prev) => ({
            ...prev,
            [key]: {
              tone: 'error',
              message:
                "We didn't catch clear speech — check your headset mic and say the word aloud again.",
            },
          }));
          return;
        }

        const matchResult = matchSpokenVocabularyWord(card.word, transcript);
        if (!matchResult.matched) {
          setCardNotices((prev) => ({
            ...prev,
            [key]: {
              tone: 'error',
              message: `We heard "${transcript}" — listen at 0.85x Slow once and try saying "${card.word}" clearly.`,
            },
          }));
          return;
        }

        const alreadyVerified = Boolean(pronunciationMapRef.current[key]);
        const res = await toggleVocabProgressAction({
          unitId: card.unitId,
          word: card.word,
          practiced: true,
          pronunciationVerified: true,
        });

        if (!res.ok) {
          const message = res.error ?? 'Could not save pronunciation check.';
          setCardNotices((prev) => ({
            ...prev,
            [key]: { tone: 'error', message },
          }));
          showToast(message, 'warn');
          return;
        }

        setPracticedMap((prev) => ({ ...prev, [key]: true }));
        setPronunciationMap((prev) => ({ ...prev, [key]: true }));
        setCardNotices((prev) => ({
          ...prev,
          [key]: {
            tone: 'success',
            message: `Heard: "${transcript}" — clear pronunciation verified!`,
          },
        }));

        if (!alreadyVerified) {
          dispatchFluencyXpUpdate({
            delta: res.xpAwarded > 0 ? res.xpAwarded : 5,
            ...(res.newTotalXp !== undefined
              ? { newTotalXp: res.newTotalXp }
              : {}),
          });
        }

        showToast(
          alreadyVerified
            ? `✓ Verified "${card.word}" (Heard: "${transcript}")`
            : `✓ Verified "${card.word}" — Heard: "${transcript}" (+5 Fluency XP)`,
          'success'
        );
      } catch {
        setRetryableCardKey(key);
        setCardNotices((prev) => ({
          ...prev,
          [key]: {
            tone: 'error',
            message:
              'School Wi-Fi dropped during upload. Your recording is preserved — click Retry Upload.',
          },
        }));
      } finally {
        setActiveCardKey(null);
        setMicPhase('idle');
      }
    },
    [showToast]
  );

  async function handleStartSayAloud(card: EnrichedVocabCard) {
    if (micPhase !== 'idle') return;

    stopSpeechPlayback();
    const key = vocabKey(card.unitId, card.word);
    const recorder = getRecorder();
    recorder.clearLastBlob();
    setRetryableCardKey(null);
    setMeterBars(EMPTY_BARS);
    setCardNotices((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    try {
      await recorder.start({
        onLevels: (frame) => setMeterBars(frame.bars),
      });
      setActiveCardKey(key);
      setMicPhase('recording');
    } catch (error) {
      recorder.cancel();
      setMeterBars(EMPTY_BARS);
      setActiveCardKey(null);
      setMicPhase('idle');
      setCardNotices((prev) => ({
        ...prev,
        [key]: {
          tone: 'error',
          message: mapAudioError(error),
        },
      }));
    }
  }

  async function handleStopAndCheck(card: EnrichedVocabCard) {
    const recorder = recorderRef.current;
    if (stoppingRef.current || !recorder || !recorder.isRecording()) return;

    const key = vocabKey(card.unitId, card.word);
    stoppingRef.current = true;
    setMeterBars(EMPTY_BARS);
    setMicPhase('processing');

    try {
      const recorded = await recorder.stop();
      await transcribeAndVerifyCard(card, recorded);
    } catch (error) {
      recorder.cancel();
      setActiveCardKey(null);
      setMicPhase('idle');
      setCardNotices((prev) => ({
        ...prev,
        [key]: {
          tone: 'error',
          message: mapAudioError(error),
        },
      }));
    } finally {
      stoppingRef.current = false;
    }
  }

  function handleRetryUpload(card: EnrichedVocabCard) {
    if (micPhase !== 'idle') return;
    const key = vocabKey(card.unitId, card.word);
    if (retryableCardKey !== key) return;

    const lastBlob = recorderRef.current?.getLastBlob();
    if (!lastBlob) {
      setRetryableCardKey(null);
      return;
    }

    void transcribeAndVerifyCard(card, lastBlob);
  }

  async function handleTogglePracticed(card: EnrichedVocabCard) {
    const key = vocabKey(card.unitId, card.word);
    const nextPracticed = !practicedMap[key];

    setPracticedMap((prev) => ({ ...prev, [key]: nextPracticed }));

    const res = await toggleVocabProgressAction({
      unitId: card.unitId,
      word: card.word,
      practiced: nextPracticed,
    });

    if (!res.ok) {
      setPracticedMap((prev) => ({ ...prev, [key]: !nextPracticed }));
      showToast(res.error ?? 'Could not update vocabulary status.', 'warn');
      return;
    }

    if (nextPracticed) {
      showToast(`"${card.word}" marked practiced`, 'success');
    }
  }

  const todayHref =
    filterUnitId !== 'all'
      ? `/dashboard?unit=${encodeURIComponent(filterUnitId)}`
      : '/dashboard';

  // Quick-jump chip window centered around current deck card
  const quickJumpStart = Math.max(
    0,
    Math.min(safeDeckIndex - 5, Math.max(0, orderedCards.length - 14))
  );
  const quickJumpSlice = orderedCards.slice(
    quickJumpStart,
    quickJumpStart + 14
  );

  return (
    <div className="vocab-studio-shell">
      <PracticeSubNav
        activeStudio="vocabulary"
        unitId={filterUnitId !== 'all' ? filterUnitId : undefined}
        todayHref={todayHref}
      />

      {/* Vocabulary Flashcard Studio Hero */}
      <section className="vocab-studio-hero">
        <div className="vocab-hero-left">
          <div className="vocab-hero-identity">
            <SpeakUpCoachAvatar
              size={64}
              variant={
                micPhase === 'recording'
                  ? 'natural'
                  : verifiedCount > 0 && verifiedCount === allCards.length
                    ? 'celebrating'
                    : 'natural'
              }
              isSpeaking={ttsSnapshot.phase !== 'idle'}
              isRecording={micPhase === 'recording'}
            />
            <div>
              <h1 style={{ fontSize: '23px', fontWeight: 800, color: '#FFFFFF' }}>
                Vocabulary Flashcard Studio
              </h1>
              <p
                style={{
                  fontSize: '13.5px',
                  color: '#CBD5E1',
                  marginTop: '3px',
                }}
              >
                Hear words at 0.85x slow or natural pace, flip to test recall,
                and say each word aloud for Whisper pronunciation verification.
              </p>
            </div>
          </div>
        </div>

        <div className="vocab-hero-right">
          {/* Live Progress Ring */}
          <div className="vocab-progress-pill">
            <svg
              width="58"
              height="58"
              viewBox="0 0 58 58"
              role="img"
              aria-label={`Vocabulary practiced: ${practicedCount} of ${allCards.length} words (${progressPct}%)`}
            >
              <circle
                cx="29"
                cy="29"
                r={ringR}
                fill="none"
                stroke="rgba(255, 255, 255, 0.2)"
                strokeWidth="5.5"
              />
              <circle
                cx="29"
                cy="29"
                r={ringR}
                fill="none"
                stroke={vocabTone.ringStrokeHex}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={ringCirc.toFixed(1)}
                strokeDashoffset={ringOffset.toFixed(1)}
                transform="rotate(-90 29 29)"
              />
              <text
                x="29"
                y="33"
                textAnchor="middle"
                fontFamily="var(--font-ibm-plex-mono), monospace"
                fontSize="12"
                fontWeight="800"
                fill="#FFFFFF"
              >
                {progressPct}%
              </text>
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span
                className="mono"
                style={{ fontSize: '14px', fontWeight: 800, color: '#FFFFFF' }}
              >
                {verifiedCount} verified · {practicedCount} of {allCards.length}
              </span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#A7F3D0' }}>
                Words practiced aloud
              </span>
            </div>
          </div>

          <div className="vocab-hero-controls">
            <div
              className="deck-view-switcher"
              role="group"
              aria-label="Vocabulary view mode"
              data-tour="vocab-view-switcher"
            >
              <button
                type="button"
                className={`deck-view-btn ${viewMode === 'deck' ? 'active' : ''}`}
                aria-pressed={viewMode === 'deck'}
                onClick={() => handleViewModeChange('deck')}
              >
                <GalleryHorizontalEnd size={17} aria-hidden="true" />
                <span>Flashcard Deck</span>
              </button>
              <button
                type="button"
                className={`deck-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                aria-pressed={viewMode === 'grid'}
                onClick={() => handleViewModeChange('grid')}
              >
                <LayoutGrid size={17} aria-hidden="true" />
                <span>All Cards Grid</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Progressive Coaching Strip for Flashcard Studio */}
      <PracticeLabProgressiveGuide
        variant="vocabulary"
        studentId={studentId}
        hasZeroProgress={hasZeroProgress}
        labInitiallyUntouched={labInitiallyUntouched}
        practicedCount={practicedCount}
        totalCount={allCards.length}
        viewMode={viewMode}
        urduSupport={urduSupport}
        onOpenFullTour={() =>
          dispatchOpenContextualGuide({
            routeKey: 'vocabulary',
            restart: true,
          })
        }
      />

      {/* Filter & Search Toolbar */}
      <section className="vocab-toolbar-card">
        <div className="vocab-toolbar-left">
          <div className="game-unit-select-wrap" data-tour="vocab-unit-filter">
            <span className="game-unit-selector-tag" aria-hidden="true">
              <Compass size={15} />
              <span>UNIT</span>
            </span>
            <label htmlFor="vocabUnitSelect" className="sr-only">
              Filter vocabulary by unit
            </label>
            <select
              id="vocabUnitSelect"
              className="form-select game-unit-select"
              aria-label="Filter vocabulary by unit"
              value={filterUnitId}
              onChange={(event) => handleFilterChange(event.target.value)}
            >
              <option value="all">
                All {unlockedUnits.length} Units ({allCards.length} words)
              </option>
              {CANONICAL_STAGES.map((stage) => {
                const stageItems = [...unlockedUnits]
                  .filter((unit) => unit.stage === stage)
                  .sort((a, b) => a.orderIndex - b.orderIndex);
                if (stageItems.length === 0) return null;
                return (
                  <optgroup key={stage} label={`${stage} Stage`}>
                    {stageItems.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        Unit {unit.orderIndex}: {unit.title} ({unit.vocab.length})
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
            style={{
              position: 'relative',
              flex: '1 1 220px',
              maxWidth: '340px',
            }}
          >
            <Search
              size={15}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ink-500)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="search"
              autoComplete="off"
              className="form-input"
              aria-label="Search vocabulary words"
              placeholder="Search word or example..."
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setDeckIndex(0);
                setIsFlipped(false);
              }}
              style={{ paddingLeft: '36px' }}
            />
          </div>
        </div>

        <div className="vocab-toolbar-right">
          <div
            className="segmented"
            role="group"
            aria-label="Vocabulary Practice Status"
          >
            <button
              type="button"
              className={`segmented-btn ${statusFilter === 'all' ? 'active' : ''}`}
              aria-pressed={statusFilter === 'all'}
              onClick={() => {
                setStatusFilter('all');
                setDeckIndex(0);
              }}
            >
              All
            </button>
            <button
              type="button"
              className={`segmented-btn ${statusFilter === 'needs_practice' ? 'active' : ''}`}
              aria-pressed={statusFilter === 'needs_practice'}
              onClick={() => {
                setStatusFilter('needs_practice');
                setDeckIndex(0);
              }}
            >
              Needs Practice
            </button>
            <button
              type="button"
              className={`segmented-btn ${statusFilter === 'verified' ? 'active' : ''}`}
              aria-pressed={statusFilter === 'verified'}
              onClick={() => {
                setStatusFilter('verified');
                setDeckIndex(0);
              }}
            >
              Verified
            </button>
          </div>

          {searchQuery.trim() !== '' ||
          statusFilter !== 'all' ||
          filterUnitId !== 'all' ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setFilterUnitId('all');
                setShuffleOrder(null);
                setDeckIndex(0);
                syncUrl('all', viewMode, '');
              }}
            >
              Clear Filters
            </button>
          ) : null}
        </div>
      </section>

      {orderedCards.length === 0 ? (
        <section
          className="mualim-card"
          style={{ textAlign: 'center', padding: '32px 20px' }}
        >
          <p
            style={{
              fontSize: '15px',
              fontWeight: 700,
              color: 'var(--ink-900)',
              marginBottom: '6px',
            }}
          >
            No vocabulary cards match your current search or filter.
          </p>
          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--ink-500)',
              marginBottom: '14px',
            }}
          >
            Try clearing your search text or switching back to All words.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('all');
              setDeckIndex(0);
            }}
          >
            Clear Search
          </button>
        </section>
      ) : viewMode === 'deck' && currentCard ? (
        /* Focused 1-Card-at-a-Time Tactile Flashcard Deck Stage */
        (() => {
          const card = currentCard;
          const key = vocabKey(card.unitId, card.word);
          const isMastered = Boolean(practicedMap[key]);
          const isVerified = Boolean(pronunciationMap[key]);
          const isThisRecording =
            activeCardKey === key && micPhase === 'recording';
          const isThisProcessing =
            activeCardKey === key && micPhase === 'processing';
          const cardNotice = cardNotices[key] ?? null;
          const canRetryUpload =
            retryableCardKey === key && micPhase === 'idle';

          const isSlowActive =
            ttsSnapshot.phase !== 'idle' &&
            activeAudio?.key === key &&
            activeAudio.target === 'word-slow';
          const isNaturalActive =
            ttsSnapshot.phase !== 'idle' &&
            activeAudio?.key === key &&
            activeAudio.target === 'word-natural';
          const isSentenceActive =
            ttsSnapshot.phase !== 'idle' &&
            activeAudio?.key === key &&
            activeAudio.target === 'sentence';
          const showMeaningFace = !recallMode || isFlipped;

          return (
            <section
              className="vocab-deck-stage"
              data-tour="vocab-stage"
              aria-label="Vocabulary flashcard deck"
            >
              {/* Deck Mode & Order Controls */}
              <div className="vocab-deck-topbar">
                <div className="vocab-deck-mode-group">
                  <button
                    type="button"
                    className={`studio-pill-btn ${!recallMode ? 'active' : ''}`}
                    aria-pressed={!recallMode}
                    onClick={() => {
                      setRecallMode(false);
                      setIsFlipped(false);
                    }}
                  >
                    Study Open
                  </button>
                  <button
                    type="button"
                    className={`studio-pill-btn ${recallMode ? 'active' : ''}`}
                    aria-pressed={recallMode}
                    onClick={() => {
                      setRecallMode(true);
                      setIsFlipped(false);
                    }}
                  >
                    Recall Flip Challenge
                  </button>
                </div>

                <div className="vocab-deck-meta-group">
                  <span className="badge badge-neutral mono">
                    Card {safeDeckIndex + 1} of {orderedCards.length}
                  </span>
                  <span
                    style={{ fontSize: '12px', color: 'var(--ink-500)' }}
                    aria-hidden="true"
                  >
                    Tip: use ← / → keys
                  </span>
                  {shuffleOrder ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setShuffleOrder(null);
                        setDeckIndex(0);
                      }}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Reset Order</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={orderedCards.length <= 1}
                      onClick={handleShuffleDeck}
                    >
                      <Shuffle size={13} aria-hidden="true" />
                      <span>Shuffle Deck</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Centerpiece Flashcard */}
              <article
                className={`vocab-flashcard ${isMastered ? 'mastered' : ''} ${
                  isThisRecording ? 'is-recording' : ''
                }`}
              >
                <div className="vocab-flashcard-head">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span className="badge badge-teal" style={{ fontSize: '13.5px' }}>
                      Unit {card.unitNumber} · {card.stage}
                    </span>
                    <span style={{ fontSize: '14.5px', fontWeight: 600, color: '#334155' }}>
                      {card.unitTitle}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      flexWrap: 'wrap',
                    }}
                  >
                    {isVerified ? (
                      <span className="badge badge-emerald" style={{ fontSize: '13.5px' }}>
                        <Check size={13} aria-hidden="true" />
                        <span>Spoken Verified</span>
                      </span>
                    ) : null}
                    {isMastered && !isVerified ? (
                      <span className="badge badge-neutral" style={{ fontSize: '13.5px' }}>
                        Practiced
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Headword & Dual-Speed Orpheus Audio Controls */}
                <div className="vocab-flashcard-wordblock">
                  <h2 className="vocab-flashcard-word">{card.word}</h2>
                  <span className="vocab-flashcard-ipa mono">{card.ipa}</span>

                  <div
                    className="vocab-audio-row"
                    role="group"
                    aria-label={`Audio playback for ${card.word}`}
                  >
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        isSlowActive ? 'btn-outline-teal' : 'btn-secondary'
                      }`}
                      aria-pressed={isSlowActive}
                      onClick={() => handlePlayAudio(card, 'word-slow')}
                    >
                      {isSlowActive && ttsSnapshot.phase === 'loading' ? (
                        <Loader2
                          size={13}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : isSlowActive ? (
                        <Square size={12} aria-hidden="true" />
                      ) : (
                        <Volume2 size={14} aria-hidden="true" />
                      )}
                      <span>{isSlowActive ? 'Stop 0.85x' : '0.85x Slow'}</span>
                    </button>

                    <button
                      type="button"
                      className={`btn btn-sm ${
                        isNaturalActive ? 'btn-outline-teal' : 'btn-secondary'
                      }`}
                      aria-pressed={isNaturalActive}
                      onClick={() => handlePlayAudio(card, 'word-natural')}
                    >
                      {isNaturalActive && ttsSnapshot.phase === 'loading' ? (
                        <Loader2
                          size={13}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : isNaturalActive ? (
                        <Square size={12} aria-hidden="true" />
                      ) : (
                        <Volume2 size={14} aria-hidden="true" />
                      )}
                      <span>
                        {isNaturalActive ? 'Stop 1.0x' : '1.0x Natural'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className={`btn btn-sm ${
                        isSentenceActive ? 'btn-outline-teal' : 'btn-ghost'
                      }`}
                      aria-pressed={isSentenceActive}
                      onClick={() => handlePlayAudio(card, 'sentence')}
                    >
                      {isSentenceActive ? (
                        <Square size={12} aria-hidden="true" />
                      ) : (
                        <Volume2 size={14} aria-hidden="true" />
                      )}
                      <span>
                        {isSentenceActive ? 'Stop Sentence' : 'Hear Sentence'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Flip / Meaning & Context Face */}
                <div className="vocab-flashcard-meaning">
                  {!showMeaningFace ? (
                    <button
                      type="button"
                      className="vocab-flip-curtain"
                      onClick={() => setIsFlipped(true)}
                    >
                      <Eye size={18} aria-hidden="true" />
                      <div>
                        <strong>Recall Challenge: Think of the meaning first</strong>
                        <span>
                          Tap to Flip &amp; Reveal Urdu meaning and context sentence
                        </span>
                      </div>
                    </button>
                  ) : (
                    <div className="vocab-meaning-revealed">
                      {urduSupport ? <UrduGloss text={card.urdu} /> : null}
                      <p className="vocab-example-sentence">
                        &ldquo;{renderHighlightedSentence(card.ex, card.word)}&rdquo;
                      </p>
                      {recallMode ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ alignSelf: 'flex-start' }}
                          onClick={() => setIsFlipped(false)}
                        >
                          <EyeOff size={13} aria-hidden="true" />
                          <span>Hide Meaning Again</span>
                        </button>
                      ) : null}
                    </div>
                  )}
                </div>

                {/* Say Aloud Whisper Verification Stage (Cobalt strictly while recording) */}
                <div
                  className={`vocab-mic-stage ${
                    isThisRecording ? 'is-recording' : ''
                  }`}
                >
                  <div className="vocab-mic-stage-row">
                    <div>
                      <div className="kpi-eyebrow">Spoken Pronunciation Check</div>
                      <p
                        style={{
                          fontSize: '15px',
                          color: '#1E293B',
                          lineHeight: 1.55,
                          marginTop: '4px',
                        }}
                      >
                        {isVerified
                          ? 'Pronunciation verified! You can say it aloud again anytime.'
                          : `Say "${card.word}" aloud into your headset to earn +5 Fluency XP.`}
                      </p>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      {isThisRecording ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={cancelActiveRecording}
                          >
                            <X size={14} aria-hidden="true" />
                            <span>Cancel</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{
                              background: 'var(--cobalt-600)',
                              color: '#FFFFFF',
                            }}
                            onClick={() => void handleStopAndCheck(card)}
                          >
                            <Square size={13} aria-hidden="true" />
                            <span>Stop &amp; Check</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className={`btn btn-sm ${isVerified ? 'btn-secondary' : ''}`}
                          style={
                            !isVerified
                              ? {
                                  background: 'var(--emerald-600)',
                                  color: '#FFFFFF',
                                }
                              : undefined
                          }
                          disabled={isThisProcessing}
                          onClick={() => void handleStartSayAloud(card)}
                        >
                          {isThisProcessing ? (
                            <>
                              <Loader2
                                size={14}
                                className="animate-spin"
                                aria-hidden="true"
                              />
                              <span>Checking…</span>
                            </>
                          ) : (
                            <>
                              <Mic size={14} aria-hidden="true" />
                              <span>
                                {isVerified
                                  ? 'Say Again'
                                  : 'Say Aloud to Verify (+5 XP)'}
                              </span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {isThisRecording ? (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        marginTop: '10px',
                      }}
                    >
                      <div
                        className="retry-pulse-bar"
                        role="status"
                        aria-live="polite"
                      >
                        <span
                          className="live-dot"
                          style={{ marginTop: 0 }}
                          aria-hidden="true"
                        />
                        <span>
                          Recording — say &ldquo;{card.word}&rdquo; clearly, then
                          click Stop &amp; Check.
                        </span>
                      </div>
                      <div
                        className="studio-meter-track"
                        role="meter"
                        aria-label={`Microphone input level for ${card.word}`}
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

                  {cardNotice && !isThisRecording ? (
                    <div
                      role={cardNotice.tone === 'error' ? 'alert' : 'status'}
                      style={{
                        marginTop: '10px',
                        padding: '9px 12px',
                        borderRadius: '9px',
                        fontSize: '12.5px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap',
                        ...(cardNotice.tone === 'success'
                          ? {
                              background: 'var(--emerald-50)',
                              border: '1px solid var(--emerald-100)',
                              color: 'var(--emerald-700)',
                            }
                          : cardNotice.tone === 'warn'
                            ? {
                                background: 'var(--amber-50)',
                                border: '1px solid var(--amber-200)',
                                color: 'var(--amber-700)',
                              }
                            : {
                                background: 'var(--crimson-50)',
                                border: '1px solid var(--crimson-200)',
                                color: 'var(--crimson-700)',
                              }),
                      }}
                    >
                      <span>{cardNotice.message}</span>
                      {canRetryUpload ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleRetryUpload(card)}
                        >
                          <RefreshCw size={13} aria-hidden="true" />
                          <span>Retry Upload</span>
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {/* Deck Footer Navigation */}
                <div className="vocab-flashcard-footer">
                  <button
                    type="button"
                    className={`btn ${isMastered ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                    onClick={() => void handleTogglePracticed(card)}
                  >
                    {isMastered ? (
                      <>
                        <Check size={14} aria-hidden="true" />
                        <span>Practiced</span>
                      </>
                    ) : (
                      'Mark Practiced'
                    )}
                  </button>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={orderedCards.length <= 1}
                      onClick={() => navigateDeck(safeDeckIndex - 1)}
                    >
                      <ChevronLeft size={15} aria-hidden="true" />
                      <span>Previous Word</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={orderedCards.length <= 1}
                      onClick={() => navigateDeck(safeDeckIndex + 1)}
                    >
                      <span>Next Word</span>
                      <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>

              {/* Quick-Jump Word Chips */}
              {quickJumpSlice.length > 1 ? (
                <div
                  className="vocab-quick-chips"
                  role="navigation"
                  aria-label="Quick-jump vocabulary words"
                >
                  {quickJumpSlice.map((item, offset) => {
                    const actualIdx = quickJumpStart + offset;
                    const itemKey = vocabKey(item.unitId, item.word);
                    const isCurrent = actualIdx === safeDeckIndex;
                    const itemVerified = Boolean(pronunciationMap[itemKey]);
                    return (
                      <button
                        key={itemKey}
                        type="button"
                        className={`vocab-jump-chip ${isCurrent ? 'active' : ''} ${
                          itemVerified ? 'verified' : ''
                        }`}
                        aria-current={isCurrent ? 'true' : undefined}
                        onClick={() => navigateDeck(actualIdx)}
                      >
                        {itemVerified ? (
                          <Check size={11} aria-hidden="true" />
                        ) : null}
                        <span>{item.word}</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </section>
          );
        })()
      ) : (
        /* All Cards Grid Mode */
        <div className="vocab-grid" data-tour="vocab-stage">
          {orderedCards.map((card, cardIdx) => {
            const key = vocabKey(card.unitId, card.word);
            const isMastered = Boolean(practicedMap[key]);
            const isVerified = Boolean(pronunciationMap[key]);
            const isWordTtsActive =
              ttsSnapshot.phase !== 'idle' &&
              activeAudio?.key === key &&
              activeAudio.target === 'word-natural';
            const isThisRecording =
              activeCardKey === key && micPhase === 'recording';
            const isThisProcessing =
              activeCardKey === key && micPhase === 'processing';
            const isLockedByAnother =
              activeCardKey !== null && activeCardKey !== key;
            const cardNotice = cardNotices[key] ?? null;
            const canRetryUpload =
              retryableCardKey === key && micPhase === 'idle';

            return (
              <article
                key={key}
                className={`vocab-card ${isMastered ? 'mastered' : ''}`}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className="badge badge-neutral">
                        Unit {card.unitNumber} · {card.stage}
                      </span>
                      {isVerified ? (
                        <span className="badge badge-emerald">
                          <Check size={12} aria-hidden="true" />
                          <span>Verified</span>
                        </span>
                      ) : null}
                    </div>

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`btn ${isWordTtsActive ? 'btn-outline-teal' : 'btn-ghost'} btn-sm`}
                        style={{ padding: '4px 8px' }}
                        aria-label={`Listen to ${card.word}`}
                        aria-pressed={isWordTtsActive}
                        onClick={() => handlePlayAudio(card, 'word-natural')}
                      >
                        {isWordTtsActive ? (
                          <Square size={13} aria-hidden="true" />
                        ) : (
                          <Volume2 size={15} aria-hidden="true" />
                        )}
                        <span>{isWordTtsActive ? 'Stop' : 'Listen'}</span>
                      </button>

                      {isThisRecording ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '4px 8px' }}
                            onClick={cancelActiveRecording}
                          >
                            <X size={14} aria-hidden="true" />
                            <span>Cancel</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{
                              padding: '4px 10px',
                              background: 'var(--cobalt-600)',
                              color: '#FFFFFF',
                            }}
                            onClick={() => void handleStopAndCheck(card)}
                          >
                            <Square size={13} aria-hidden="true" />
                            <span>Stop &amp; Check</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className={`btn btn-sm ${isVerified ? 'btn-secondary' : ''}`}
                          style={{
                            padding: '4px 10px',
                            ...(!isVerified
                              ? {
                                  background: 'var(--emerald-600)',
                                  color: '#FFFFFF',
                                }
                              : {}),
                          }}
                          disabled={isLockedByAnother || isThisProcessing}
                          onClick={() => void handleStartSayAloud(card)}
                        >
                          {isThisProcessing ? (
                            <>
                              <Loader2
                                size={14}
                                className="animate-spin"
                                aria-hidden="true"
                              />
                              <span>Checking…</span>
                            </>
                          ) : (
                            <>
                              <Mic size={14} aria-hidden="true" />
                              <span>
                                {isVerified ? 'Say Again' : 'Say Aloud'}
                              </span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ marginTop: '8px' }}>
                    <strong
                      style={{
                        fontSize: '20px',
                        fontWeight: 800,
                        color: '#09111E',
                        fontFamily: 'var(--font-plus-jakarta-sans), sans-serif',
                      }}
                    >
                      {card.word}
                    </strong>
                    <span
                      className="mono"
                      style={{
                        fontSize: '14.5px',
                        fontWeight: 700,
                        color: '#0F766E',
                        marginLeft: '8px',
                      }}
                    >
                      {card.ipa}
                    </span>
                  </div>

                  {urduSupport ? <UrduGloss text={card.urdu} /> : null}

                  {isThisRecording ? (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '7px',
                        marginTop: '10px',
                      }}
                    >
                      <div
                        className="retry-pulse-bar"
                        role="status"
                        aria-live="polite"
                      >
                        <span
                          className="live-dot"
                          style={{ marginTop: 0 }}
                          aria-hidden="true"
                        />
                        <span>
                          Recording — say &ldquo;{card.word}&rdquo; clearly, then
                          click Stop &amp; Check.
                        </span>
                      </div>
                      <div
                        className="studio-meter-track"
                        style={{ height: '18px' }}
                        role="meter"
                        aria-label={`Microphone input level for ${card.word}`}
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

                  {cardNotice && !isThisRecording ? (
                    <div
                      role={cardNotice.tone === 'error' ? 'alert' : 'status'}
                      style={{
                        marginTop: '10px',
                        padding: '8px 11px',
                        borderRadius: '9px',
                        fontSize: '12.5px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap',
                        ...(cardNotice.tone === 'success'
                          ? {
                              background: 'var(--emerald-50)',
                              border: '1px solid var(--emerald-100)',
                              color: 'var(--emerald-700)',
                            }
                          : cardNotice.tone === 'warn'
                            ? {
                                background: 'var(--amber-50)',
                                border: '1px solid var(--amber-200)',
                                color: 'var(--amber-700)',
                              }
                            : {
                                background: 'var(--crimson-50)',
                                border: '1px solid var(--crimson-200)',
                                color: 'var(--crimson-700)',
                              }),
                      }}
                    >
                      <span>{cardNotice.message}</span>
                      {canRetryUpload ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleRetryUpload(card)}
                        >
                          <RefreshCw size={13} aria-hidden="true" />
                          <span>Retry Upload</span>
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  <p
                    style={{
                      fontSize: '15.5px',
                      lineHeight: 1.55,
                      color: '#1E293B',
                      marginTop: '10px',
                    }}
                  >
                    &ldquo;{card.ex}&rdquo;
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '10px',
                    borderTop: '1px solid var(--border-subtle)',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setDeckIndex(cardIdx);
                      setIsFlipped(false);
                      handleViewModeChange('deck');
                    }}
                  >
                    <Layers size={13} aria-hidden="true" />
                    <span>Focus in Deck</span>
                  </button>
                  <button
                    type="button"
                    className={`btn ${isMastered ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                    onClick={() => void handleTogglePracticed(card)}
                  >
                    {isMastered ? (
                      <>
                        <Check size={14} aria-hidden="true" />
                        <span>Practiced</span>
                      </>
                    ) : (
                      'Mark Practiced'
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
