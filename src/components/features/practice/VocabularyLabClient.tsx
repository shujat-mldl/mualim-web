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
  AudioLines,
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
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { PracticeLabProgressiveGuide } from '@/components/features/onboarding/PracticeLabProgressiveGuide';
import { PracticeSubNav } from '@/components/features/practice/PracticeSubNav';
import { InlineListenRepeatRow } from '@/components/features/speaking/InlineListenRepeatRow';
import { SpokenFeedbackModal } from '@/components/features/speaking/SpokenFeedbackModal';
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
  dispatchActiveMediaPing,
  dispatchFluencyXpUpdate,
  dispatchOpenContextualGuide,
  subscribeLabSignOut,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { toggleVocabProgressAction } from '@/lib/progress/actions';
import { getProgressTone } from '@/lib/ui/progress-tone';
import {
  deriveSyllableStressChallenge,
  MINIMAL_PAIR_FAMILIES,
  PAKISTANI_MINIMAL_PAIR_DRILLS,
  verifyMinimalPairTranscript,
  type MinimalPairDrill,
  type MinimalPairFamilyId,
  type SyllableStressChallenge,
} from '@/lib/speech/pronunciation-workout';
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

const VOCAB_GRID_PAGE_SIZE = 50;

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
  initialViewMode?: 'deck' | 'grid' | 'workout';
}

interface CardFeedbackNotice {
  tone: 'success' | 'warn' | 'error';
  message: string;
}

type CardMicPhase = 'idle' | 'recording' | 'processing';
type VocabStatusFilter = 'all' | 'needs_practice' | 'verified';
type VocabViewMode = 'deck' | 'grid' | 'workout';
type WorkoutSubTab = 'pairs' | 'stress';
type AudioTarget = 'word-slow' | 'word-natural' | 'sentence';

interface ComparingVoiceState {
  key: string;
  coachText: string;
  studentUrl: string;
  phase: 'waiting_tts_start' | 'waiting_tts_end' | 'playing_student';
}

interface ActiveFeedbackModalState {
  targetText: string;
  mode: SpokenEvaluationMode;
  requiredPhrase?: string;
  pronunciationHints?: readonly SpokenPronunciationHint[];
  contextLabel: string;
  evaluation: SpokenAttemptEvaluation;
  studentAudioUrl: string | null;
  onMastered: (payload: {
    transcript: string;
    evaluation: SpokenAttemptEvaluation;
    studentAudioUrl: string | null;
  }) => void | Promise<void>;
}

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

function isDamerauLevenshteinAtMostOne(a: string, b: string): boolean {
  if (a === b) return true;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 1) return false;

  if (lenA === lenB) {
    let diff1 = -1;
    let diff2 = -1;
    for (let i = 0; i < lenA; i += 1) {
      if (a[i] !== b[i]) {
        if (diff1 === -1) {
          diff1 = i;
        } else if (diff2 === -1) {
          diff2 = i;
        } else {
          return false;
        }
      }
    }
    if (diff2 === -1) return true;
    return (
      diff2 === diff1 + 1 &&
      a[diff1] === b[diff2] &&
      a[diff2] === b[diff1]
    );
  }

  const shorter = lenA < lenB ? a : b;
  const longer = lenA < lenB ? b : a;
  let i = 0;
  let j = 0;
  let skipped = false;
  while (i < shorter.length && j < longer.length) {
    if (shorter[i] === longer[j]) {
      i += 1;
      j += 1;
    } else {
      if (skipped) return false;
      skipped = true;
      j += 1;
    }
  }
  return true;
}

export function isWithinOneEditDistance(a: string, b: string): boolean {
  const normA = a.toLowerCase();
  const normB = b.toLowerCase();
  if (isDamerauLevenshteinAtMostOne(normA, normB)) return true;
  const phoneticA = normA.replace(/qu/g, 'k');
  const phoneticB = normB.replace(/qu/g, 'k');
  if (phoneticA !== normA || phoneticB !== normB) {
    return isDamerauLevenshteinAtMostOne(phoneticA, phoneticB);
  }
  return false;
}

export function VocabularyLabClient({
  studentId = 'student',
  hasZeroProgress = false,
  unlockedUnits,
  initialFilterUnitId,
  initialVocabProgress,
  initialUrduSupport,
  initialSearchQuery = '',
  initialViewMode = 'grid',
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
  const [gridPage, setGridPage] = useState(1);
  const gridSectionTopRef = useRef<HTMLDivElement | null>(null);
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
  const [activeFeedbackModal, setActiveFeedbackModal] =
    useState<ActiveFeedbackModalState | null>(null);
  const lastCheckModeRef = useRef<SpokenEvaluationMode>('sentence');

  // Sound & Stress Gym state
  const [workoutTab, setWorkoutTab] = useState<WorkoutSubTab>('pairs');
  const [pairFamilyFilter, setPairFamilyFilter] = useState<
    'all' | MinimalPairFamilyId
  >('all');
  const [pairIndex, setPairIndex] = useState(0);
  const [mysteryRoundByPair, setMysteryRoundByPair] = useState<
    Record<string, number>
  >({});
  const [mysteryChoiceByPair, setMysteryChoiceByPair] = useState<
    Record<string, 'A' | 'B' | null>
  >({});
  const [mysteryPlayedByPair, setMysteryPlayedByPair] = useState<
    Record<string, boolean>
  >({});
  const [pairNotices, setPairNotices] = useState<
    Record<string, CardFeedbackNotice>
  >({});
  const [pairMatchedMap, setPairMatchedMap] = useState<Record<string, boolean>>(
    {}
  );
  const [stressIndex, setStressIndex] = useState(0);
  const [stressSelectionByKey, setStressSelectionByKey] = useState<
    Record<string, number | null>
  >({});

  // Zero-storage in-memory student voice self-comparison state
  const [recordedVoiceUrls, setRecordedVoiceUrls] = useState<
    Record<string, string>
  >({});
  const recordedVoiceUrlsRef = useRef<Record<string, string>>({});
  const createdVoiceUrlsRef = useRef<Set<string>>(new Set());
  const [playingStudentKey, setPlayingStudentKey] = useState<string | null>(
    null
  );
  const [comparingState, setComparingState] =
    useState<ComparingVoiceState | null>(null);
  const studentAudioRef = useRef<HTMLAudioElement | null>(null);
  const compareTimerRef = useRef<number | null>(null);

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
      const rawView = params.get('view');
      const nextView: VocabViewMode =
        rawView === 'deck'
          ? 'deck'
          : rawView === 'workout'
            ? 'workout'
            : 'grid';

      setFilterUnitId(nextUnit);
      setSearchQuery(nextQuery);
      setViewMode(nextView);
      setDeckIndex(0);
      setGridPage(1);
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

  const stopStudentVoicePlayback = useCallback(() => {
    if (compareTimerRef.current !== null) {
      window.clearTimeout(compareTimerRef.current);
      compareTimerRef.current = null;
    }
    if (studentAudioRef.current) {
      const audio = studentAudioRef.current;
      studentAudioRef.current = null;
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore audio reset errors.
      }
    }
    setPlayingStudentKey(null);
    setComparingState(null);
  }, []);

  const revokeAllRecordedVoiceUrls = useCallback(() => {
    stopStudentVoicePlayback();
    if (
      typeof URL !== 'undefined' &&
      typeof URL.revokeObjectURL === 'function'
    ) {
      for (const url of createdVoiceUrlsRef.current) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore already-revoked object URLs.
        }
      }
    }
    createdVoiceUrlsRef.current.clear();
    recordedVoiceUrlsRef.current = {};
    setRecordedVoiceUrls({});
  }, [stopStudentVoicePlayback]);

  const storeRecordedVoiceUrl = useCallback((key: string, blob: Blob) => {
    if (
      blob.size <= 0 ||
      typeof URL === 'undefined' ||
      typeof URL.createObjectURL !== 'function'
    ) {
      return;
    }

    const previousUrl = recordedVoiceUrlsRef.current[key];
    if (previousUrl) {
      if (typeof URL.revokeObjectURL === 'function') {
        try {
          URL.revokeObjectURL(previousUrl);
        } catch {
          // Ignore already-revoked object URLs.
        }
      }
      createdVoiceUrlsRef.current.delete(previousUrl);
    }

    const nextUrl = URL.createObjectURL(blob);
    createdVoiceUrlsRef.current.add(nextUrl);
    recordedVoiceUrlsRef.current = {
      ...recordedVoiceUrlsRef.current,
      [key]: nextUrl,
    };
    setRecordedVoiceUrls((prev) => ({ ...prev, [key]: nextUrl }));
  }, []);

  const playStudentBlobUrl = useCallback(
    (key: string, blobUrl: string, onDone?: () => void) => {
      if (typeof Audio === 'undefined') {
        onDone?.();
        return;
      }

      if (studentAudioRef.current) {
        const existing = studentAudioRef.current;
        studentAudioRef.current = null;
        existing.onended = null;
        existing.onerror = null;
        try {
          existing.pause();
        } catch {
          // Ignore pause errors.
        }
      }

      const audio = new Audio(blobUrl);
      studentAudioRef.current = audio;
      setPlayingStudentKey(key);
      dispatchActiveMediaPing();

      const cleanup = () => {
        if (studentAudioRef.current === audio) {
          studentAudioRef.current = null;
        }
        setPlayingStudentKey((prev) => (prev === key ? null : prev));
        onDone?.();
      };

      audio.onended = cleanup;
      audio.onerror = cleanup;
      audio.play().catch(cleanup);
    },
    []
  );

  // Chain Coach TTS -> 220ms breath pause -> in-memory Student Voice playback
  useEffect(() => {
    if (!comparingState) return;

    if (comparingState.phase === 'waiting_tts_start') {
      if (ttsSnapshot.phase !== 'idle') {
        const frameId = window.requestAnimationFrame(() => {
          setComparingState((prev) =>
            prev && prev.key === comparingState.key
              ? { ...prev, phase: 'waiting_tts_end' }
              : prev
          );
        });
        return () => window.cancelAnimationFrame(frameId);
      }

      const fallbackId = window.setTimeout(() => {
        setComparingState((prev) => {
          if (!prev || prev.key !== comparingState.key) return prev;
          if (prev.phase !== 'waiting_tts_start') return prev;
          return { ...prev, phase: 'playing_student' };
        });
        playStudentBlobUrl(
          comparingState.key,
          comparingState.studentUrl,
          () => {
            setComparingState((prev) =>
              prev && prev.key === comparingState.key ? null : prev
            );
          }
        );
      }, 450);

      return () => window.clearTimeout(fallbackId);
    }

    if (
      comparingState.phase === 'waiting_tts_end' &&
      ttsSnapshot.phase === 'idle'
    ) {
      compareTimerRef.current = window.setTimeout(() => {
        compareTimerRef.current = null;
        setComparingState((prev) =>
          prev && prev.key === comparingState.key
            ? { ...prev, phase: 'playing_student' }
            : prev
        );
        playStudentBlobUrl(
          comparingState.key,
          comparingState.studentUrl,
          () => {
            setComparingState((prev) =>
              prev && prev.key === comparingState.key ? null : prev
            );
          }
        );
      }, 220);

      return () => {
        if (compareTimerRef.current !== null) {
          window.clearTimeout(compareTimerRef.current);
          compareTimerRef.current = null;
        }
      };
    }
  }, [comparingState, playStudentBlobUrl, ttsSnapshot.phase]);

  const releaseAllMedia = useCallback(() => {
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopSpeechPlayback();
    revokeAllRecordedVoiceUrls();
  }, [revokeAllRecordedVoiceUrls]);

  const cancelActiveRecording = useCallback(() => {
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    stopStudentVoicePlayback();
    setMeterBars(EMPTY_BARS);
    setActiveCardKey(null);
    setRetryableCardKey(null);
    setMicPhase('idle');
  }, [stopStudentVoicePlayback]);

  // Deterministic hardware cleanup on unmount and Shared Lab sign-out
  useEffect(() => {
    const unsubscribeSignOut = subscribeLabSignOut(() => {
      releaseAllMedia();
      setMeterBars(EMPTY_BARS);
      setActiveCardKey(null);
      setRetryableCardKey(null);
      setMicPhase('idle');
      setActiveFeedbackModal(null);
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
    const basePool = allCards.filter((card) => {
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
      return true;
    });

    const rawTrimmed = searchQuery.trim();
    const q = rawTrimmed.toLowerCase();
    if (!q) {
      return basePool;
    }

    // Pass 1: Exact substring + Nastaliq Urdu gloss match
    const exactMatches = basePool.filter(
      (card) =>
        card.word.toLowerCase().includes(q) ||
        card.ex.toLowerCase().includes(q) ||
        (Boolean(card.urdu) && card.urdu!.includes(rawTrimmed))
    );
    if (exactMatches.length > 0) {
      return exactMatches;
    }

    // Pass 2: 1-typo ESL spelling fallback for alphabetic queries (>= 4 chars)
    if (q.length >= 4 && /^[a-z]+$/.test(q)) {
      return basePool.filter((card) => {
        const w = card.word.toLowerCase();
        return (
          isWithinOneEditDistance(q, w) ||
          (w.length > q.length &&
            isWithinOneEditDistance(q, w.slice(0, q.length)))
        );
      });
    }

    return exactMatches;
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

  const totalGridPages = Math.max(
    1,
    Math.ceil(orderedCards.length / VOCAB_GRID_PAGE_SIZE)
  );
  const safeGridPage = Math.min(Math.max(1, gridPage), totalGridPages);
  const gridPageStartIdx = (safeGridPage - 1) * VOCAB_GRID_PAGE_SIZE;
  const paginatedGridCards = useMemo(
    () =>
      orderedCards.slice(
        gridPageStartIdx,
        gridPageStartIdx + VOCAB_GRID_PAGE_SIZE
      ),
    [gridPageStartIdx, orderedCards]
  );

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
      if (nextView === 'deck' || nextView === 'workout') {
        params.set('view', nextView);
      }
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
    setGridPage(1);
    setStressIndex(0);
    setIsFlipped(false);
    setShuffleOrder(null);
    syncUrl(nextUnit, viewMode, searchQuery);
  }

  function handleGridPageChange(nextPage: number) {
    const target = Math.min(Math.max(1, nextPage), totalGridPages);
    if (target === safeGridPage) return;
    if (micPhase === 'recording') {
      cancelActiveRecording();
    }
    stopSpeechPlayback();
    stopStudentVoicePlayback();
    setGridPage(target);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        gridSectionTopRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    }
  }

  function handleViewModeChange(nextMode: VocabViewMode) {
    if (micPhase === 'recording') {
      cancelActiveRecording();
    }
    stopSpeechPlayback();
    stopStudentVoicePlayback();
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
    stopStudentVoicePlayback();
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

  const finalizeVerifiedVocabCard = useCallback(
    async (card: EnrichedVocabCard, transcript: string) => {
      const key = vocabKey(card.unitId, card.word);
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
    },
    [showToast]
  );

  const transcribeAndVerifyCard = useCallback(
    async (
      card: EnrichedVocabCard,
      recording: RecordedAudioResult,
      checkMode: SpokenEvaluationMode = 'sentence'
    ) => {
      const key = vocabKey(card.unitId, card.word);
      lastCheckModeRef.current = checkMode;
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

        const targetText = checkMode === 'sentence' ? card.ex : card.word;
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
        const effectiveTranscript = verifiedDurationSec > 0 ? transcript : '';

        recorderRef.current?.clearLastBlob();
        setRetryableCardKey(null);

        const cardStress = deriveSyllableStressChallenge(card);
        const pronunciationHints: SpokenPronunciationHint[] = [
          {
            word: card.word,
            ipa: card.ipa,
            ...(cardStress ? { stress: cardStress.stressPatternLabel } : {}),
          },
        ];

        const evaluation = evaluateSpokenAttempt({
          targetText,
          transcript: effectiveTranscript,
          mode: checkMode,
          ...(checkMode === 'sentence' ? { requiredPhrase: card.word } : {}),
          pronunciationHints,
        });

        if (evaluation.isGood) {
          await finalizeVerifiedVocabCard(card, transcript);
          return;
        }

        setCardNotices((prev) => ({
          ...prev,
          [key]: {
            tone: evaluation.verdict === 'empty_speech' ? 'error' : 'warn',
            message: evaluation.coachingHeadline,
          },
        }));
        setActiveFeedbackModal({
          targetText,
          mode: checkMode,
          ...(checkMode === 'sentence' ? { requiredPhrase: card.word } : {}),
          pronunciationHints,
          contextLabel:
            checkMode === 'sentence'
              ? `Whole-Sentence Check · ${card.word}`
              : `Word Stress Check · ${card.word}`,
          evaluation,
          studentAudioUrl: recordedVoiceUrlsRef.current[key] ?? null,
          onMastered: async ({ transcript: retryTranscript }) => {
            await finalizeVerifiedVocabCard(card, retryTranscript);
          },
        });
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
    [finalizeVerifiedVocabCard]
  );

  function handlePlayStudentVoice(key: string, blobUrl: string) {
    if (playingStudentKey === key && !comparingState) {
      stopStudentVoicePlayback();
      return;
    }
    stopSpeechPlayback();
    stopStudentVoicePlayback();
    playStudentBlobUrl(key, blobUrl);
  }

  function handleCompareCoachAndStudent(
    key: string,
    coachText: string,
    blobUrl: string
  ) {
    if (comparingState?.key === key) {
      stopSpeechPlayback();
      stopStudentVoicePlayback();
      return;
    }
    stopStudentVoicePlayback();
    stopSpeechPlayback();

    const trimmed = coachText.trim();
    const spoken = speakEnglishText(trimmed, 0.92);
    if (!spoken) {
      playStudentBlobUrl(key, blobUrl);
      return;
    }

    setComparingState({
      key,
      coachText: trimmed,
      studentUrl: blobUrl,
      phase: 'waiting_tts_start',
    });
  }

  function handlePlayCoachSample(coachText: string, rate = 0.92) {
    stopStudentVoicePlayback();
    const trimmed = coachText.trim();
    if (ttsSnapshot.phase !== 'idle' && ttsSnapshot.activeText === trimmed) {
      stopSpeechPlayback();
      return;
    }
    const spoken = speakEnglishText(trimmed, rate);
    if (!spoken) {
      showToast(
        'Audio playback is unavailable in this browser — practice saying the line aloud slowly.',
        'warn'
      );
    }
  }

  const transcribeAndVerifyMinimalPair = useCallback(
    async (drill: MinimalPairDrill, recording: RecordedAudioResult) => {
      const pairKey = `pair::${drill.id}`;
      setActiveCardKey(pairKey);
      setMicPhase('processing');

      try {
        const extension = recording.mimeType.includes('mp4')
          ? 'm4a'
          : recording.mimeType.includes('ogg')
            ? 'ogg'
            : 'webm';
        const file = new File(
          [recording.blob],
          `minimal-pair-${drill.id}.${extension}`,
          { type: recording.mimeType || 'audio/webm' }
        );

        const formData = new FormData();
        formData.append('audio', file);
        formData.append(
          'clientDurationSec',
          String(Math.max(1, recording.durationSec))
        );
        formData.append('previewTargetText', drill.contrastSentence.trim());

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
          setPairNotices((prev) => ({
            ...prev,
            [drill.id]: {
              tone: 'error',
              message:
                transcribeData?.error ??
                'Upload failed on school Wi-Fi. Tap Play My Voice to listen or try recording again.',
            },
          }));
          return;
        }

        const transcript = (transcribeData?.transcript ?? '').trim();
        const verifiedDurationSec = transcribeData?.verifiedDurationSec ?? 0;
        const effectiveTranscript = verifiedDurationSec > 0 ? transcript : '';
        recorderRef.current?.clearLastBlob();

        const pairResult = verifyMinimalPairTranscript(
          drill,
          effectiveTranscript
        );
        const pairHints: SpokenPronunciationHint[] = [
          { word: drill.wordA, ipa: drill.ipaA, tip: drill.mouthTip },
          { word: drill.wordB, ipa: drill.ipaB, tip: drill.mouthTip },
        ];
        const sentenceEval = evaluateSpokenAttempt({
          targetText: drill.contrastSentence,
          transcript: effectiveTranscript,
          mode: 'sentence',
          pronunciationHints: pairHints,
        });

        if (pairResult.bothMatched && sentenceEval.isGood) {
          setPairMatchedMap((prev) => ({ ...prev, [drill.id]: true }));
          setPairNotices((prev) => ({
            ...prev,
            [drill.id]: {
              tone: 'success',
              message: `Crisp contrast verified! Heard both "${drill.wordA}" and "${drill.wordB}" in: "${transcript}"`,
            },
          }));
          showToast(
            `✓ Both "${drill.wordA}" and "${drill.wordB}" verified clearly!`,
            'success'
          );
          return;
        }

        const missingLabel =
          !pairResult.matchedA && !pairResult.matchedB
            ? `"${drill.wordA}" and "${drill.wordB}"`
            : !pairResult.matchedA
              ? `"${drill.wordA}"`
              : `"${drill.wordB}"`;

        const modalEval: SpokenAttemptEvaluation = sentenceEval.isGood
          ? {
              ...sentenceEval,
              isGood: false,
              verdict: 'pronunciation_slips',
              coachingHeadline: `Exaggerate ${missingLabel} clearly inside the full contrast sentence`,
              coachingSubtext: drill.mouthTip,
            }
          : sentenceEval;

        setPairNotices((prev) => ({
          ...prev,
          [drill.id]: {
            tone: modalEval.verdict === 'empty_speech' ? 'error' : 'warn',
            message: modalEval.coachingHeadline,
          },
        }));
        setActiveFeedbackModal({
          targetText: drill.contrastSentence,
          mode: 'sentence',
          pronunciationHints: pairHints,
          contextLabel: `Minimal-Pair Contrast · ${drill.wordA} vs. ${drill.wordB}`,
          evaluation: modalEval,
          studentAudioUrl: recordedVoiceUrlsRef.current[pairKey] ?? null,
          onMastered: ({ transcript: retryTranscript }) => {
            setPairMatchedMap((prev) => ({ ...prev, [drill.id]: true }));
            setPairNotices((prev) => ({
              ...prev,
              [drill.id]: {
                tone: 'success',
                message: `Crisp contrast verified! Heard both "${drill.wordA}" and "${drill.wordB}" in: "${retryTranscript}"`,
              },
            }));
            showToast(
              `✓ Both "${drill.wordA}" and "${drill.wordB}" verified clearly!`,
              'success'
            );
          },
        });
      } catch {
        setPairNotices((prev) => ({
          ...prev,
          [drill.id]: {
            tone: 'error',
            message:
              'School Wi-Fi dropped during verification. You can still replay your voice below or record again.',
          },
        }));
      } finally {
        setActiveCardKey(null);
        setMicPhase('idle');
      }
    },
    [showToast]
  );

  async function handleStartMinimalPairRecording(drill: MinimalPairDrill) {
    if (micPhase !== 'idle') return;
    stopSpeechPlayback();
    stopStudentVoicePlayback();

    const pairKey = `pair::${drill.id}`;
    const recorder = getRecorder();
    recorder.clearLastBlob();
    setMeterBars(EMPTY_BARS);
    setPairNotices((prev) => {
      const next = { ...prev };
      delete next[drill.id];
      return next;
    });

    try {
      await recorder.start({
        onLevels: (frame) => setMeterBars(frame.bars),
      });
      setActiveCardKey(pairKey);
      setMicPhase('recording');
    } catch (error) {
      recorder.cancel();
      setMeterBars(EMPTY_BARS);
      setActiveCardKey(null);
      setMicPhase('idle');
      setPairNotices((prev) => ({
        ...prev,
        [drill.id]: {
          tone: 'error',
          message: mapAudioError(error),
        },
      }));
    }
  }

  async function handleStopMinimalPairCheck(drill: MinimalPairDrill) {
    const recorder = recorderRef.current;
    if (stoppingRef.current || !recorder || !recorder.isRecording()) return;

    const pairKey = `pair::${drill.id}`;
    stoppingRef.current = true;
    setMeterBars(EMPTY_BARS);
    setMicPhase('processing');

    try {
      const recorded = await recorder.stop();
      storeRecordedVoiceUrl(pairKey, recorded.blob);
      await transcribeAndVerifyMinimalPair(drill, recorded);
    } catch (error) {
      recorder.cancel();
      setActiveCardKey(null);
      setMicPhase('idle');
      setPairNotices((prev) => ({
        ...prev,
        [drill.id]: {
          tone: 'error',
          message: mapAudioError(error),
        },
      }));
    } finally {
      stoppingRef.current = false;
    }
  }

  async function handleStartSayAloud(
    card: EnrichedVocabCard,
    checkMode: SpokenEvaluationMode = 'sentence'
  ) {
    if (micPhase !== 'idle') return;

    lastCheckModeRef.current = checkMode;
    if (checkMode === 'sentence' && recallMode && !isFlipped) {
      setIsFlipped(true);
    }

    stopSpeechPlayback();
    stopStudentVoicePlayback();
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

  async function handleStopAndCheck(
    card: EnrichedVocabCard,
    checkMode: SpokenEvaluationMode = 'sentence'
  ) {
    const recorder = recorderRef.current;
    if (stoppingRef.current || !recorder || !recorder.isRecording()) return;

    const key = vocabKey(card.unitId, card.word);
    stoppingRef.current = true;
    setMeterBars(EMPTY_BARS);
    setMicPhase('processing');

    try {
      const recorded = await recorder.stop();
      storeRecordedVoiceUrl(key, recorded.blob);
      await transcribeAndVerifyCard(card, recorded, checkMode);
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

    void transcribeAndVerifyCard(card, lastBlob, lastCheckModeRef.current);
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

  const filteredPairs = useMemo(
    () =>
      pairFamilyFilter === 'all'
        ? PAKISTANI_MINIMAL_PAIR_DRILLS
        : PAKISTANI_MINIMAL_PAIR_DRILLS.filter(
            (drill) => drill.familyId === pairFamilyFilter
          ),
    [pairFamilyFilter]
  );

  const safePairIndex =
    filteredPairs.length === 0
      ? 0
      : Math.min(Math.max(0, pairIndex), filteredPairs.length - 1);
  const currentPair = filteredPairs[safePairIndex] ?? null;

  const stressChallenges = useMemo<SyllableStressChallenge[]>(
    () =>
      visibleCards
        .map((card) => deriveSyllableStressChallenge(card))
        .filter((item): item is SyllableStressChallenge => item !== null),
    [visibleCards]
  );

  const safeStressIndex =
    stressChallenges.length === 0
      ? 0
      : Math.min(Math.max(0, stressIndex), stressChallenges.length - 1);
  const currentStressChallenge = stressChallenges[safeStressIndex] ?? null;

  const visibleCardByKey = useMemo(() => {
    const map = new Map<string, EnrichedVocabCard>();
    for (const card of visibleCards) {
      map.set(vocabKey(card.unitId, card.word), card);
    }
    return map;
  }, [visibleCards]);

  function renderSelfCompareBar(
    key: string,
    coachText: string,
    coachRate = 0.92,
    ariaLabel = 'Compare coach voice and your voice'
  ) {
    const blobUrl = recordedVoiceUrls[key];
    if (!blobUrl) return null;

    const trimmedCoach = coachText.trim();
    const isCoachPlaying =
      !comparingState &&
      ttsSnapshot.phase !== 'idle' &&
      ttsSnapshot.activeText === trimmedCoach;
    const isMyVoicePlaying =
      playingStudentKey === key && !comparingState;
    const isComparingThis = comparingState?.key === key;

    return (
      <div
        role="group"
        aria-label={ariaLabel}
        style={{
          marginTop: '10px',
          padding: '10px 12px',
          borderRadius: '11px',
          background: 'linear-gradient(180deg, #F0FDFA 0%, #F8FAFC 100%)',
          border: '1.5px solid #99F6E4',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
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
          {isComparingThis
            ? comparingState.phase === 'playing_student'
              ? 'Comparing · Playing Your Voice…'
              : 'Comparing · Playing Coach First…'
            : 'In-Memory Voice Self-Check'}
        </span>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${isCoachPlaying ? 'btn-outline-teal' : 'btn-secondary'}`}
            aria-pressed={isCoachPlaying}
            onClick={() => handlePlayCoachSample(coachText, coachRate)}
          >
            {isCoachPlaying ? (
              <Square size={12} aria-hidden="true" />
            ) : (
              <Volume2 size={13} aria-hidden="true" />
            )}
            <span>{isCoachPlaying ? 'Stop Coach' : 'Play Coach'}</span>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${isMyVoicePlaying ? 'btn-outline-teal' : 'btn-secondary'}`}
            aria-pressed={isMyVoicePlaying}
            onClick={() => handlePlayStudentVoice(key, blobUrl)}
          >
            {isMyVoicePlaying ? (
              <Square size={12} aria-hidden="true" />
            ) : (
              <Play size={13} aria-hidden="true" />
            )}
            <span>{isMyVoicePlaying ? 'Stop My Voice' : 'Play My Voice'}</span>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${isComparingThis ? 'btn-outline-teal' : 'btn-primary'}`}
            aria-pressed={isComparingThis}
            onClick={() =>
              handleCompareCoachAndStudent(key, coachText, blobUrl)
            }
          >
            {isComparingThis ? (
              <Square size={12} aria-hidden="true" />
            ) : (
              <AudioLines size={13} aria-hidden="true" />
            )}
            <span>
              {isComparingThis ? 'Stop Compare' : 'Compare (Coach → Me)'}
            </span>
          </button>
        </div>
      </div>
    );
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
        activeStudio={viewMode === 'workout' ? 'sound-stress' : 'vocabulary'}
        unitId={filterUnitId !== 'all' ? filterUnitId : undefined}
        todayHref={todayHref}
        onSelectVocabularyView={(mode) => handleViewModeChange(mode)}
      />

      {/* Vocabulary Flashcard Studio Hero */}
      <section className="vocab-studio-hero">
        <div className="vocab-hero-left">
          <div className="vocab-hero-identity">
            <SpeakUpCoachAvatar
              size={70}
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
            <div style={{ minWidth: 0, flex: 1 }}>
              <span className="hero-eyebrow-pill">
                SPOKEN LEXICON · {allCards.length} WORDS
              </span>
              <h1
                style={{
                  fontSize: '24px',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  lineHeight: 1.2,
                  margin: 0,
                }}
              >
                Vocabulary Flashcard Studio
              </h1>
              <p
                style={{
                  fontSize: '14.5px',
                  color: '#ECFDF5',
                  marginTop: '5px',
                  lineHeight: 1.48,
                }}
              >
                Scan words side-by-side in the grid, switch to Flashcard Deck to
                flip and recall, or drill pronunciation at 0.85x slow and 1.0x
                natural pace.
              </p>
            </div>
          </div>
        </div>

        <div className="vocab-hero-right">
          {/* Live Progress Ring */}
          <div className="vocab-progress-pill">
            <svg
              width="56"
              height="56"
              viewBox="0 0 58 58"
              role="img"
              aria-label={`Vocabulary practiced: ${practicedCount} of ${allCards.length} words (${progressPct}%)`}
              style={{ flexShrink: 0 }}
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
              <span
                style={{ fontSize: '12.5px', fontWeight: 600, color: '#A7F3D0' }}
              >
                {Math.max(0, allCards.length - practicedCount)} remaining ·
                practiced aloud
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
                className={`deck-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                aria-pressed={viewMode === 'grid'}
                onClick={() => handleViewModeChange('grid')}
              >
                <LayoutGrid size={17} aria-hidden="true" />
                <span>All Cards Grid</span>
              </button>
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
                className={`deck-view-btn ${viewMode === 'workout' ? 'active' : ''}`}
                aria-pressed={viewMode === 'workout'}
                onClick={() => handleViewModeChange('workout')}
              >
                <AudioLines size={17} aria-hidden="true" />
                <span>Sound &amp; Stress Gym</span>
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
              placeholder="Search word, Urdu, or example..."
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setDeckIndex(0);
                setGridPage(1);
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
                setGridPage(1);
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
                setGridPage(1);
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
                setGridPage(1);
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
                setGridPage(1);
                syncUrl('all', viewMode, '');
              }}
            >
              Clear Filters
            </button>
          ) : null}
        </div>
      </section>

      {viewMode === 'workout' ? (
        <section
          className="vocab-deck-stage"
          data-tour="vocab-stage"
          aria-label="Sound and stress pronunciation gym"
        >
          {/* Sound & Stress Gym Sub-Mode Switcher */}
          <div className="vocab-deck-topbar">
            <div
              className="vocab-deck-mode-group"
              role="group"
              aria-label="Pronunciation workout mode"
            >
              <button
                type="button"
                className={`studio-pill-btn ${workoutTab === 'pairs' ? 'active' : ''}`}
                aria-pressed={workoutTab === 'pairs'}
                onClick={() => {
                  if (micPhase === 'recording') cancelActiveRecording();
                  stopSpeechPlayback();
                  stopStudentVoicePlayback();
                  setWorkoutTab('pairs');
                }}
              >
                Minimal-Pair Ear &amp; Voice (12)
              </button>
              <button
                type="button"
                className={`studio-pill-btn ${workoutTab === 'stress' ? 'active' : ''}`}
                aria-pressed={workoutTab === 'stress'}
                onClick={() => {
                  if (micPhase === 'recording') cancelActiveRecording();
                  stopSpeechPlayback();
                  stopStudentVoicePlayback();
                  setWorkoutTab('stress');
                }}
              >
                Unit Syllable-Stress Tapper ({stressChallenges.length})
              </button>
            </div>

            {workoutTab === 'pairs' && currentPair ? (
              <div className="vocab-deck-meta-group">
                <span className="badge badge-neutral mono">
                  Pair {safePairIndex + 1} of {filteredPairs.length}
                </span>
                <span className="badge badge-emerald mono">
                  {Object.keys(pairMatchedMap).length} /{' '}
                  {PAKISTANI_MINIMAL_PAIR_DRILLS.length} Verified
                </span>
              </div>
            ) : workoutTab === 'stress' && currentStressChallenge ? (
              <div className="vocab-deck-meta-group">
                <span className="badge badge-neutral mono">
                  Word {safeStressIndex + 1} of {stressChallenges.length}
                </span>
              </div>
            ) : null}
          </div>

          {workoutTab === 'pairs' && currentPair ? (
            (() => {
              const drill = currentPair;
              const pairKey = `pair::${drill.id}`;
              const isThisPairRecording =
                activeCardKey === pairKey && micPhase === 'recording';
              const isThisPairProcessing =
                activeCardKey === pairKey && micPhase === 'processing';
              const isLockedByAnother =
                activeCardKey !== null && activeCardKey !== pairKey;
              const round = mysteryRoundByPair[drill.id] ?? 0;
              const mysteryTarget: 'A' | 'B' =
                (safePairIndex + round) % 2 === 0 ? 'A' : 'B';
              const mysteryWord =
                mysteryTarget === 'A' ? drill.wordA : drill.wordB;
              const mysteryChoice = mysteryChoiceByPair[drill.id] ?? null;
              const mysteryPlayed = Boolean(mysteryPlayedByPair[drill.id]);
              const mysteryCorrect =
                mysteryChoice !== null && mysteryChoice === mysteryTarget;
              const pairNotice = pairNotices[drill.id] ?? null;
              const isPairVerified = Boolean(pairMatchedMap[drill.id]);

              return (
                <article
                  className={`vocab-flashcard ${isPairVerified ? 'mastered' : ''} ${
                    isThisPairRecording ? 'is-recording' : ''
                  }`}
                >
                  {/* Sound Family Filter Strip */}
                  <div
                    style={{
                      display: 'flex',
                      gap: '6px',
                      flexWrap: 'wrap',
                      marginBottom: '12px',
                    }}
                    role="group"
                    aria-label="Filter minimal pairs by sound family"
                  >
                    <button
                      type="button"
                      className={`studio-pill-btn ${pairFamilyFilter === 'all' ? 'active' : ''}`}
                      aria-pressed={pairFamilyFilter === 'all'}
                      onClick={() => {
                        setPairFamilyFilter('all');
                        setPairIndex(0);
                      }}
                    >
                      All 12 Pairs
                    </button>
                    {MINIMAL_PAIR_FAMILIES.map((family) => (
                      <button
                        key={family.id}
                        type="button"
                        className={`studio-pill-btn ${pairFamilyFilter === family.id ? 'active' : ''}`}
                        aria-pressed={pairFamilyFilter === family.id}
                        onClick={() => {
                          setPairFamilyFilter(family.id);
                          setPairIndex(0);
                        }}
                      >
                        {family.label}
                      </button>
                    ))}
                  </div>

                  <div className="vocab-flashcard-head">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className="badge badge-teal">
                        {drill.familyLabel}
                      </span>
                      <span
                        style={{
                          fontSize: '14px',
                          fontWeight: 600,
                          color: '#334155',
                        }}
                      >
                        Ear &amp; Voice Contrast Drill
                      </span>
                    </div>
                    {isPairVerified ? (
                      <span className="badge badge-emerald">
                        <Check size={13} aria-hidden="true" />
                        <span>Contrast Verified</span>
                      </span>
                    ) : null}
                  </div>

                  {/* Side-by-Side Word A vs Word B Contrast Tiles */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '12px',
                      marginTop: '14px',
                    }}
                  >
                    {[
                      {
                        slot: 'A' as const,
                        word: drill.wordA,
                        ipa: drill.ipaA,
                        cue: drill.cueA,
                      },
                      {
                        slot: 'B' as const,
                        word: drill.wordB,
                        ipa: drill.ipaB,
                        cue: drill.cueB,
                      },
                    ].map((side) => {
                      const isSidePlaying =
                        !comparingState &&
                        ttsSnapshot.phase !== 'idle' &&
                        ttsSnapshot.activeText === side.word.trim();
                      return (
                        <div
                          key={side.slot}
                          style={{
                            padding: '14px 16px',
                            borderRadius: '14px',
                            background: '#F8FAFC',
                            border: '1.5px solid #CBD5E1',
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
                            }}
                          >
                            <span className="badge badge-neutral">
                              Sound {side.slot}
                            </span>
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                isSidePlaying
                                  ? 'btn-outline-teal'
                                  : 'btn-secondary'
                              }`}
                              aria-pressed={isSidePlaying}
                              onClick={() =>
                                handlePlayCoachSample(side.word, 0.9)
                              }
                            >
                              {isSidePlaying ? (
                                <Square size={12} aria-hidden="true" />
                              ) : (
                                <Volume2 size={14} aria-hidden="true" />
                              )}
                              <span>
                                {isSidePlaying
                                  ? 'Stop'
                                  : `Listen "${side.word}"`}
                              </span>
                            </button>
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'baseline',
                              gap: '10px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <strong
                              style={{
                                fontSize: '24px',
                                fontWeight: 800,
                                color: '#09111E',
                              }}
                            >
                              {side.word}
                            </strong>
                            <span
                              className="mono"
                              style={{
                                fontSize: '15px',
                                fontWeight: 700,
                                color: 'var(--teal-700)',
                              }}
                            >
                              {side.ipa}
                            </span>
                          </div>
                          <span style={{ fontSize: '13.5px', color: '#334155' }}>
                            {side.cue}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Articulation Tip + Nastaliq Urdu Coaching */}
                  <div
                    style={{
                      marginTop: '14px',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      background: '#FFFBEB',
                      border: '1.5px solid #FDE68A',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div
                      className="kpi-eyebrow"
                      style={{ color: 'var(--amber-700)' }}
                    >
                      Mouth-Position Coaching Tip
                    </div>
                    <p
                      style={{
                        fontSize: '14.5px',
                        color: '#1E293B',
                        lineHeight: 1.55,
                        margin: 0,
                      }}
                    >
                      {drill.mouthTip}
                    </p>
                    {urduSupport ? <UrduGloss text={drill.urduTip} /> : null}
                  </div>

                  {/* Step 1: Mystery Ear Check */}
                  <div
                    style={{
                      marginTop: '14px',
                      padding: '14px 16px',
                      borderRadius: '13px',
                      background: '#FFFFFF',
                      border: '1.5px solid #E2E8F0',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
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
                        <div className="kpi-eyebrow">
                          Step 1 · Mystery Ear Check
                        </div>
                        <p
                          style={{
                            fontSize: '14px',
                            color: '#334155',
                            marginTop: '3px',
                            marginBottom: 0,
                          }}
                        >
                          Tap Play Mystery Word, then select which sound you
                          heard.
                        </p>
                      </div>

                      <div
                        style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
                      >
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setMysteryPlayedByPair((prev) => ({
                              ...prev,
                              [drill.id]: true,
                            }));
                            handlePlayCoachSample(mysteryWord, 0.92);
                          }}
                        >
                          <Volume2 size={14} aria-hidden="true" />
                          <span>Play Mystery Word</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            const nextRound = round + 1;
                            const nextTarget: 'A' | 'B' =
                              (safePairIndex + nextRound) % 2 === 0 ? 'A' : 'B';
                            const nextWord =
                              nextTarget === 'A' ? drill.wordA : drill.wordB;
                            setMysteryRoundByPair((prev) => ({
                              ...prev,
                              [drill.id]: nextRound,
                            }));
                            setMysteryChoiceByPair((prev) => ({
                              ...prev,
                              [drill.id]: null,
                            }));
                            setMysteryPlayedByPair((prev) => ({
                              ...prev,
                              [drill.id]: true,
                            }));
                            handlePlayCoachSample(nextWord, 0.92);
                          }}
                        >
                          <Shuffle size={13} aria-hidden="true" />
                          <span>New Mystery Sound</span>
                        </button>
                      </div>
                    </div>

                    <div
                      style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
                      role="group"
                      aria-label={`Mystery word choice for ${drill.wordA} or ${drill.wordB}`}
                    >
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          mysteryChoice === 'A'
                            ? mysteryCorrect
                              ? 'btn-primary'
                              : 'btn-outline-teal'
                            : 'btn-secondary'
                        }`}
                        aria-pressed={mysteryChoice === 'A'}
                        onClick={() =>
                          setMysteryChoiceByPair((prev) => ({
                            ...prev,
                            [drill.id]: 'A',
                          }))
                        }
                      >
                        <span>I Heard &ldquo;{drill.wordA}&rdquo;</span>
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          mysteryChoice === 'B'
                            ? mysteryCorrect
                              ? 'btn-primary'
                              : 'btn-outline-teal'
                            : 'btn-secondary'
                        }`}
                        aria-pressed={mysteryChoice === 'B'}
                        onClick={() =>
                          setMysteryChoiceByPair((prev) => ({
                            ...prev,
                            [drill.id]: 'B',
                          }))
                        }
                      >
                        <span>I Heard &ldquo;{drill.wordB}&rdquo;</span>
                      </button>
                    </div>

                    {mysteryChoice !== null ? (
                      <div
                        role="status"
                        style={{
                          padding: '8px 12px',
                          borderRadius: '9px',
                          fontSize: '13.5px',
                          fontWeight: 600,
                          ...(mysteryCorrect
                            ? {
                                background: 'var(--emerald-50)',
                                border: '1px solid var(--emerald-100)',
                                color: 'var(--emerald-700)',
                              }
                            : {
                                background: 'var(--amber-50)',
                                border: '1px solid var(--amber-200)',
                                color: 'var(--amber-700)',
                              }),
                        }}
                      >
                        {mysteryCorrect
                          ? `Sharp ear! That was "${mysteryWord}" (${mysteryTarget === 'A' ? drill.ipaA : drill.ipaB}). Try New Mystery Sound or speak the contrast sentence below.`
                          : `Close — that sound was "${mysteryWord}". Tap Play Mystery Word again and listen for the ${drill.familyLabel} difference.`}
                      </div>
                    ) : !mysteryPlayed ? null : (
                      <div style={{ fontSize: '13px', color: '#475569' }}>
                        Pick whichever word you heard above!
                      </div>
                    )}
                  </div>

                  {/* Step 2: Spoken Contrast Check */}
                  <div
                    className={`vocab-mic-stage ${
                      isThisPairRecording ? 'is-recording' : ''
                    }`}
                  >
                    <div className="vocab-mic-stage-row">
                      <div>
                        <div className="kpi-eyebrow">
                          Step 2 · Spoken Contrast Check
                        </div>
                        <p
                          style={{
                            fontSize: '15.5px',
                            fontWeight: 700,
                            color: '#09111E',
                            lineHeight: 1.5,
                            marginTop: '4px',
                          }}
                        >
                          &ldquo;{drill.contrastSentence}&rdquo;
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
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={isThisPairRecording}
                          onClick={() =>
                            handlePlayCoachSample(drill.contrastSentence, 0.92)
                          }
                        >
                          <Volume2 size={14} aria-hidden="true" />
                          <span>Hear Contrast Sentence</span>
                        </button>

                        {isThisPairRecording ? (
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
                              onClick={() =>
                                void handleStopMinimalPairCheck(drill)
                              }
                            >
                              <Square size={13} aria-hidden="true" />
                              <span>Stop &amp; Check</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className={`btn btn-sm ${isPairVerified ? 'btn-secondary' : ''}`}
                            style={
                              !isPairVerified
                                ? {
                                    background: 'var(--emerald-600)',
                                    color: '#FFFFFF',
                                  }
                                : undefined
                            }
                            disabled={isLockedByAnother || isThisPairProcessing}
                            onClick={() =>
                              void handleStartMinimalPairRecording(drill)
                            }
                          >
                            {isThisPairProcessing ? (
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
                                  {isPairVerified
                                    ? 'Say Contrast Again'
                                    : 'Say Contrast Sentence Aloud'}
                                </span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {isThisPairRecording ? (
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
                            Recording — say both &ldquo;{drill.wordA}&rdquo; and
                            &ldquo;{drill.wordB}&rdquo; clearly, then click Stop
                            &amp; Check.
                          </span>
                        </div>
                        <div
                          className="studio-meter-track"
                          role="meter"
                          aria-label={`Microphone input level for ${drill.wordA} and ${drill.wordB}`}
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
                                style={{
                                  transform: `scaleY(${scaleY.toFixed(2)})`,
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    {pairNotice && !isThisPairRecording ? (
                      <div
                        role={pairNotice.tone === 'error' ? 'alert' : 'status'}
                        style={{
                          marginTop: '10px',
                          padding: '9px 12px',
                          borderRadius: '9px',
                          fontSize: '13px',
                          ...(pairNotice.tone === 'success'
                            ? {
                                background: 'var(--emerald-50)',
                                border: '1px solid var(--emerald-100)',
                                color: 'var(--emerald-700)',
                              }
                            : pairNotice.tone === 'warn'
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
                        {pairNotice.message}
                      </div>
                    ) : null}

                    {!isThisPairRecording && !isThisPairProcessing
                      ? renderSelfCompareBar(
                          pairKey,
                          drill.contrastSentence,
                          0.92,
                          `Compare coach and your voice for ${drill.wordA} and ${drill.wordB}`
                        )
                      : null}
                  </div>

                  {/* Pair Footer Navigation */}
                  <div className="vocab-flashcard-footer">
                    <span style={{ fontSize: '13px', color: '#475569' }}>
                      Tip: Hear Coach, then Play My Voice to spot subtle sound
                      differences.
                    </span>
                    <div
                      style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
                    >
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={filteredPairs.length <= 1}
                        onClick={() => {
                          if (micPhase === 'recording') cancelActiveRecording();
                          stopSpeechPlayback();
                          stopStudentVoicePlayback();
                          setPairIndex(
                            (safePairIndex - 1 + filteredPairs.length) %
                              filteredPairs.length
                          );
                        }}
                      >
                        <ChevronLeft size={15} aria-hidden="true" />
                        <span>Previous Pair</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={filteredPairs.length <= 1}
                        onClick={() => {
                          if (micPhase === 'recording') cancelActiveRecording();
                          stopSpeechPlayback();
                          stopStudentVoicePlayback();
                          setPairIndex(
                            (safePairIndex + 1) % filteredPairs.length
                          );
                        }}
                      >
                        <span>Next Pair</span>
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })()
          ) : currentStressChallenge ? (
            (() => {
              const challenge = currentStressChallenge;
              const matchingCard = visibleCardByKey.get(challenge.key) ?? null;
              const selectedIdx = stressSelectionByKey[challenge.key] ?? null;
              const isStressCorrect =
                selectedIdx !== null && selectedIdx === challenge.stressedIndex;
              const isVerified = Boolean(pronunciationMap[challenge.key]);
              const isThisStressRecording =
                activeCardKey === challenge.key && micPhase === 'recording';
              const isThisStressProcessing =
                activeCardKey === challenge.key && micPhase === 'processing';
              const isLockedByAnother =
                activeCardKey !== null && activeCardKey !== challenge.key;
              const cardNotice = cardNotices[challenge.key] ?? null;
              const canRetryUpload =
                retryableCardKey === challenge.key && micPhase === 'idle';

              return (
                <article
                  className={`vocab-flashcard ${isVerified ? 'mastered' : ''} ${
                    isThisStressRecording ? 'is-recording' : ''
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
                      <span className="badge badge-teal">
                        Unit {challenge.unitNumber} · {challenge.stage}
                      </span>
                      <span
                        style={{
                          fontSize: '14px',
                          fontWeight: 600,
                          color: '#334155',
                        }}
                      >
                        {challenge.unitTitle}
                      </span>
                    </div>
                    {isVerified ? (
                      <span className="badge badge-emerald">
                        <Check size={13} aria-hidden="true" />
                        <span>Spoken Verified</span>
                      </span>
                    ) : null}
                  </div>

                  <div className="vocab-flashcard-wordblock">
                    <h2 className="vocab-flashcard-word">{challenge.word}</h2>
                    <p
                      style={{
                        fontSize: '14.5px',
                        color: '#334155',
                        margin: 0,
                      }}
                    >
                      Listen once, then tap the syllable tile that carries the
                      strongest beat.
                    </p>

                    <div
                      className="vocab-audio-row"
                      role="group"
                      aria-label={`Stress audio playback for ${challenge.word}`}
                    >
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          handlePlayCoachSample(challenge.word, 0.85)
                        }
                      >
                        <Volume2 size={14} aria-hidden="true" />
                        <span>0.85x Slow</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          handlePlayCoachSample(challenge.word, 1.0)
                        }
                      >
                        <Volume2 size={14} aria-hidden="true" />
                        <span>1.0x Natural</span>
                      </button>
                    </div>

                    {/* Interactive Syllable-Stress Beat Tiles */}
                    <div
                      role="group"
                      aria-label={`Tap the stressed syllable in ${challenge.word}`}
                      style={{
                        display: 'flex',
                        gap: '10px',
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                        marginTop: '10px',
                      }}
                    >
                      {challenge.orthographicSyllables.map((syl, idx) => {
                        const isPicked = selectedIdx === idx;
                        const isRightChoice =
                          isPicked && idx === challenge.stressedIndex;
                        const isWrongChoice =
                          isPicked && idx !== challenge.stressedIndex;
                        return (
                          <button
                            key={`${challenge.key}-syl-${idx}`}
                            type="button"
                            aria-pressed={isPicked}
                            onClick={() =>
                              setStressSelectionByKey((prev) => ({
                                ...prev,
                                [challenge.key]: idx,
                              }))
                            }
                            style={{
                              minWidth: '72px',
                              minHeight: '48px',
                              padding: '10px 16px',
                              borderRadius: '12px',
                              fontSize: '17px',
                              fontWeight: 800,
                              cursor: 'pointer',
                              transition: 'all 140ms ease',
                              border: isRightChoice
                                ? '2px solid var(--emerald-600)'
                                : isWrongChoice
                                  ? '2px solid var(--amber-500)'
                                  : '2px solid #CBD5E1',
                              background: isRightChoice
                                ? 'var(--emerald-50)'
                                : isWrongChoice
                                  ? 'var(--amber-50)'
                                  : '#FFFFFF',
                              color: isRightChoice
                                ? 'var(--emerald-700)'
                                : isWrongChoice
                                  ? 'var(--amber-700)'
                                  : '#0F172A',
                            }}
                          >
                            {isRightChoice ? syl.toUpperCase() : syl}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {selectedIdx !== null ? (
                    <div
                      role="status"
                      style={{
                        marginTop: '14px',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        ...(isStressCorrect
                          ? {
                              background: 'var(--emerald-50)',
                              border: '1.5px solid var(--emerald-100)',
                              color: 'var(--emerald-700)',
                            }
                          : {
                              background: 'var(--amber-50)',
                              border: '1.5px solid var(--amber-200)',
                              color: 'var(--amber-700)',
                            }),
                      }}
                    >
                      {isStressCorrect ? (
                        <>
                          <strong
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '14.5px',
                            }}
                          >
                            <Sparkles size={14} aria-hidden="true" />
                            <span>
                              Spot on! Stress Pattern:{' '}
                              {challenge.stressPatternLabel}
                            </span>
                          </strong>
                          <span className="mono" style={{ fontSize: '13.5px' }}>
                            /{challenge.ipaSyllables.join(' · ')}/
                          </span>
                          {urduSupport ? (
                            <UrduGloss text={challenge.urdu} />
                          ) : null}
                        </>
                      ) : (
                        <span style={{ fontSize: '14px', fontWeight: 600 }}>
                          Not that beat — tap 0.85x Slow and listen for the
                          loudest, longest syllable in &ldquo;{challenge.word}
                          &rdquo;.
                        </span>
                      )}
                    </div>
                  ) : null}

                  {/* Say With Beat (+5 XP) Spoken Check */}
                  {matchingCard ? (
                    <div
                      className={`vocab-mic-stage ${
                        isThisStressRecording ? 'is-recording' : ''
                      }`}
                    >
                      <div className="vocab-mic-stage-row">
                        <div>
                          <div className="kpi-eyebrow">
                            Spoken Stress Verification
                          </div>
                          <p
                            style={{
                              fontSize: '14.5px',
                              color: '#1E293B',
                              marginTop: '4px',
                            }}
                          >
                            {isVerified
                              ? 'Stress & pronunciation verified! Say it again anytime to self-compare.'
                              : `Say "${challenge.word}" aloud with crisp syllable stress for +5 Fluency XP.`}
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
                          {isThisStressRecording ? (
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
                                onClick={() =>
                                  void handleStopAndCheck(
                                    matchingCard,
                                    'word_or_chunk'
                                  )
                                }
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
                              disabled={
                                isLockedByAnother || isThisStressProcessing
                              }
                              onClick={() =>
                                void handleStartSayAloud(
                                  matchingCard,
                                  'word_or_chunk'
                                )
                              }
                            >
                              {isThisStressProcessing ? (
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
                                      ? 'Say With Beat Again'
                                      : 'Say With Beat (+5 XP)'}
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {isThisStressRecording ? (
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
                              Recording — say &ldquo;{challenge.word}&rdquo;
                              with clear stress, then click Stop &amp; Check.
                            </span>
                          </div>
                          <div
                            className="studio-meter-track"
                            role="meter"
                            aria-label={`Microphone input level for ${challenge.word}`}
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
                                  style={{
                                    transform: `scaleY(${scaleY.toFixed(2)})`,
                                  }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      ) : null}

                      {cardNotice && !isThisStressRecording ? (
                        <div
                          role={
                            cardNotice.tone === 'error' ? 'alert' : 'status'
                          }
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
                              onClick={() => handleRetryUpload(matchingCard)}
                            >
                              <RefreshCw size={13} aria-hidden="true" />
                              <span>Retry Upload</span>
                            </button>
                          ) : null}
                        </div>
                      ) : null}

                      {!isThisStressRecording && !isThisStressProcessing
                        ? renderSelfCompareBar(
                            challenge.key,
                            challenge.word,
                            0.92,
                            `Compare coach and your voice for ${challenge.word}`
                          )
                        : null}
                    </div>
                  ) : null}

                  <div className="vocab-flashcard-footer">
                    <span style={{ fontSize: '13px', color: '#475569' }}>
                      Context: &ldquo;{challenge.ex}&rdquo;
                    </span>
                    <div
                      style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
                    >
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={stressChallenges.length <= 1}
                        onClick={() => {
                          if (micPhase === 'recording') cancelActiveRecording();
                          stopSpeechPlayback();
                          stopStudentVoicePlayback();
                          setStressIndex(
                            (safeStressIndex - 1 + stressChallenges.length) %
                              stressChallenges.length
                          );
                        }}
                      >
                        <ChevronLeft size={15} aria-hidden="true" />
                        <span>Previous Word</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={stressChallenges.length <= 1}
                        onClick={() => {
                          if (micPhase === 'recording') cancelActiveRecording();
                          stopSpeechPlayback();
                          stopStudentVoicePlayback();
                          setStressIndex(
                            (safeStressIndex + 1) % stressChallenges.length
                          );
                        }}
                      >
                        <span>Next Word</span>
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })()
          ) : (
            <div
              className="mualim-card"
              style={{ textAlign: 'center', padding: '28px 20px' }}
            >
              <p
                style={{
                  fontSize: '15px',
                  fontWeight: 700,
                  color: 'var(--ink-900)',
                  marginBottom: '6px',
                }}
              >
                No multi-syllable words match your current filter.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setFilterUnitId('all');
                  setStressIndex(0);
                  syncUrl('all', viewMode, '');
                }}
              >
                Clear Filters
              </button>
            </div>
          )}
        </section>
      ) : orderedCards.length === 0 ? (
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
          const cardStress = deriveSyllableStressChallenge(card);
          const cardPronHints: SpokenPronunciationHint[] = [
            {
              word: card.word,
              ipa: card.ipa,
              ...(cardStress ? { stress: cardStress.stressPatternLabel } : {}),
            },
          ];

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

                {/* Headword, Word-Stress Pattern & Dual-Speed Orpheus Audio Controls */}
                <div className="vocab-flashcard-wordblock">
                  <h2 className="vocab-flashcard-word">{card.word}</h2>
                  <span className="vocab-flashcard-ipa mono">{card.ipa}</span>

                  {cardStress ? (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                        padding: '6px 12px',
                        borderRadius: '999px',
                        background: 'var(--teal-50)',
                        border: '1.5px solid var(--teal-100)',
                        fontSize: '13.5px',
                        color: 'var(--teal-700)',
                      }}
                    >
                      <strong className="mono">
                        Word Stress: {cardStress.stressPatternLabel}
                      </strong>
                      <span style={{ color: '#334155', fontWeight: 600 }}>
                        Make the CAPS syllable slightly louder &amp; longer
                      </span>
                    </div>
                  ) : null}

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

                  <div style={{ marginTop: '8px' }}>
                    <InlineListenRepeatRow
                      key={`warmup-word-${key}`}
                      targetText={card.word}
                      mode="word_or_chunk"
                      compact
                      showSlowButton={false}
                      disabled={micPhase !== 'idle'}
                      contextLabel={`Word Stress Warm-Up · ${card.word}`}
                      pronunciationHints={cardPronHints}
                      listenLabel="Hear Word"
                      repeatLabel="Warm Up Word"
                      verifiedLabel="Word Clear"
                    />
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

                {/* Whole-Sentence Whisper Verification Stage (Cobalt strictly while recording) */}
                <div
                  className={`vocab-mic-stage ${
                    isThisRecording ? 'is-recording' : ''
                  }`}
                >
                  <div className="vocab-mic-stage-row">
                    <div>
                      <div className="kpi-eyebrow">
                        Whole-Sentence Pronunciation Check
                      </div>
                      <p
                        style={{
                          fontSize: '15px',
                          color: '#1E293B',
                          lineHeight: 1.55,
                          marginTop: '4px',
                        }}
                      >
                        {isVerified
                          ? 'Whole sentence verified! Repeat the sentence aloud again anytime.'
                          : `Repeat the whole example sentence aloud to verify "${card.word}" in context and earn +5 Fluency XP.`}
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
                            onClick={() =>
                              void handleStopAndCheck(card, 'sentence')
                            }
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
                          onClick={() =>
                            void handleStartSayAloud(card, 'sentence')
                          }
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
                                  ? 'Repeat Sentence Again'
                                  : 'Repeat Whole Sentence (+5 XP)'}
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
                          Recording — repeat the whole example sentence clearly,
                          then click Stop &amp; Check.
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

                  {!isThisRecording && !isThisProcessing
                    ? renderSelfCompareBar(
                        key,
                        card.ex,
                        0.92,
                        `Compare coach sentence and your voice for ${card.word}`
                      )
                    : null}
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
        <div ref={gridSectionTopRef} className="vocab-grid-stage-wrap">
          <div className="vocab-grid" data-tour="vocab-stage">
            {paginatedGridCards.map((card, pageOffsetIdx) => {
              const globalCardIdx = gridPageStartIdx + pageOffsetIdx;
              const key = vocabKey(card.unitId, card.word);
            const isMastered = Boolean(practicedMap[key]);
            const isVerified = Boolean(pronunciationMap[key]);
            const isWordTtsActive =
              ttsSnapshot.phase !== 'idle' &&
              activeAudio?.key === key &&
              activeAudio.target === 'word-natural';
            const isSentenceTtsActive =
              ttsSnapshot.phase !== 'idle' &&
              activeAudio?.key === key &&
              activeAudio.target === 'sentence';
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

                      <button
                        type="button"
                        className={`btn ${isSentenceTtsActive ? 'btn-outline-teal' : 'btn-ghost'} btn-sm`}
                        style={{ padding: '4px 8px' }}
                        aria-label={`Hear example sentence for ${card.word}`}
                        aria-pressed={isSentenceTtsActive}
                        onClick={() => handlePlayAudio(card, 'sentence')}
                      >
                        {isSentenceTtsActive ? (
                          <Square size={13} aria-hidden="true" />
                        ) : (
                          <Volume2 size={15} aria-hidden="true" />
                        )}
                        <span>
                          {isSentenceTtsActive ? 'Stop' : 'Hear Sentence'}
                        </span>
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
                            onClick={() =>
                              void handleStopAndCheck(card, 'sentence')
                            }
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
                          onClick={() =>
                            void handleStartSayAloud(card, 'sentence')
                          }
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
                                  ? 'Repeat Again'
                                  : 'Repeat Sentence'}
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
                          Recording — repeat the whole example sentence clearly,
                          then click Stop &amp; Check.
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

                  {!isThisRecording && !isThisProcessing
                    ? renderSelfCompareBar(
                        key,
                        card.ex,
                        0.92,
                        `Compare coach sentence and your voice for ${card.word}`
                      )
                    : null}

                  <p
                    style={{
                      fontSize: '15.5px',
                      lineHeight: 1.55,
                      color: '#1E293B',
                      marginTop: '10px',
                    }}
                  >
                    &ldquo;{renderHighlightedSentence(card.ex, card.word)}&rdquo;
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
                      setDeckIndex(globalCardIdx);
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

          {totalGridPages > 1 ? (
            <nav
              className="mualim-card vocab-pagination-bar"
              aria-label="Vocabulary grid pages"
            >
              <div className="vocab-pagination-meta">
                <span className="badge badge-teal mono">
                  Page {safeGridPage} / {totalGridPages}
                </span>
                <span className="vocab-pagination-range">
                  Showing {gridPageStartIdx + 1}–
                  {Math.min(
                    gridPageStartIdx + VOCAB_GRID_PAGE_SIZE,
                    orderedCards.length
                  )}{' '}
                  of {orderedCards.length} words
                </span>
              </div>

              <div className="vocab-pagination-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={safeGridPage <= 1}
                  onClick={() => handleGridPageChange(safeGridPage - 1)}
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                  <span>
                    {safeGridPage > 1
                      ? `Page ${safeGridPage - 1}/${totalGridPages}`
                      : 'Previous'}
                  </span>
                </button>

                <div
                  className="vocab-page-pills"
                  role="group"
                  aria-label="Jump to vocabulary page"
                >
                  {Array.from({ length: totalGridPages }, (_, i) => i + 1).map(
                    (pageNum) => {
                      const isCurrent = pageNum === safeGridPage;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          className={`vocab-page-pill mono ${isCurrent ? 'active' : ''}`}
                          aria-current={isCurrent ? 'page' : undefined}
                          aria-label={`Page ${pageNum} of ${totalGridPages}`}
                          onClick={() => handleGridPageChange(pageNum)}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={safeGridPage >= totalGridPages}
                  onClick={() => handleGridPageChange(safeGridPage + 1)}
                >
                  <span>
                    {safeGridPage < totalGridPages
                      ? `Go to Page ${safeGridPage + 1}/${totalGridPages}`
                      : `Page ${totalGridPages}/${totalGridPages}`}
                  </span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            </nav>
          ) : null}
        </div>
      )}

      <SpokenFeedbackModal
        open={Boolean(activeFeedbackModal)}
        onClose={() => setActiveFeedbackModal(null)}
        targetText={activeFeedbackModal?.targetText ?? ''}
        mode={activeFeedbackModal?.mode ?? 'sentence'}
        requiredPhrase={activeFeedbackModal?.requiredPhrase}
        pronunciationHints={activeFeedbackModal?.pronunciationHints}
        contextLabel={activeFeedbackModal?.contextLabel}
        initialEvaluation={activeFeedbackModal?.evaluation ?? null}
        initialStudentAudioUrl={activeFeedbackModal?.studentAudioUrl ?? null}
        onMastered={(payload) => activeFeedbackModal?.onMastered(payload)}
      />
    </div>
  );
}
