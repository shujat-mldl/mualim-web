'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  Loader2,
  Mic,
  RefreshCw,
  Search,
  Square,
  Volume2,
  X,
} from 'lucide-react';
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
  subscribeLabSignOut,
} from '@/lib/events/student-events';
import {
  toggleVocabProgressAction,
  updateUrduSupportAction,
} from '@/lib/progress/actions';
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

interface EnrichedVocabCard extends VocabItem {
  unitId: string;
  unitNumber: number;
  unitTitle: string;
  stage: ProficiencyStage;
}

interface VocabularyLabClientProps {
  unlockedUnits: CurriculumUnitMetadata[];
  initialFilterUnitId: string;
  initialVocabProgress: VocabProgressItem[];
  initialUrduSupport: boolean;
}

interface CardFeedbackNotice {
  tone: 'success' | 'warn' | 'error';
  message: string;
}

type CardMicPhase = 'idle' | 'recording' | 'processing';
type VocabStatusFilter = 'all' | 'needs_practice' | 'verified';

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

export function VocabularyLabClient({
  unlockedUnits,
  initialFilterUnitId,
  initialVocabProgress,
  initialUrduSupport,
}: VocabularyLabClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [, startTransition] = useTransition();

  const [filterUnitId, setFilterUnitId] = useState(initialFilterUnitId);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<VocabStatusFilter>('all');
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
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

  const practicedCount = useMemo(
    () =>
      allCards.filter((card) => practicedMap[vocabKey(card.unitId, card.word)])
        .length,
    [allCards, practicedMap]
  );

  function handleCancelRecording() {
    stoppingRef.current = false;
    recorderRef.current?.cancel();
    recorderRef.current?.clearLastBlob();
    setMeterBars(EMPTY_BARS);
    setActiveCardKey(null);
    setRetryableCardKey(null);
    setMicPhase('idle');
  }

  function handleFilterChange(nextUnit: string) {
    if (micPhase === 'recording') {
      handleCancelRecording();
    }
    setFilterUnitId(nextUnit);
    const params = new URLSearchParams();
    if (nextUnit !== 'all') {
      params.set('unit', nextUnit);
    }
    const query = params.toString();
    router.replace(
      query ? `/practice/vocabulary?${query}` : '/practice/vocabulary',
      { scroll: false }
    );
  }

  function handleToggleUrdu() {
    const next = !urduSupport;
    setUrduSupport(next);
    startTransition(async () => {
      await updateUrduSupportAction({ enabled: next });
    });
  }

  function handleListenWord(card: EnrichedVocabCard) {
    if (
      ttsSnapshot.phase !== 'idle' &&
      ttsSnapshot.activeText === card.word.trim()
    ) {
      stopSpeechPlayback();
      return;
    }
    const spoken = speakEnglishText(card.word);
    if (!spoken) {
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

        // Server responded cleanly; discard cached audio blob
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
              message: `We heard "${transcript}" — click Listen once and try saying "${card.word}" clearly.`,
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

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '18px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800 }}>
            Vocabulary Practice
          </h1>
          <p
            style={{
              fontSize: '14px',
              color: 'var(--ink-500)',
              marginTop: '3px',
            }}
          >
            Listen to pronunciation, say key words aloud into your microphone,
            and verify clear pronunciation across your unlocked units.
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <span className="badge badge-emerald">
            <Check size={14} aria-hidden="true" />
            <span>
              {practicedCount} / {allCards.length} words practiced
            </span>
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-pressed={urduSupport}
            onClick={handleToggleUrdu}
          >
            Urdu Support: <strong>{urduSupport ? 'ON' : 'OFF'}</strong>
          </button>
        </div>
      </div>

      {/* Unit Filter Chips */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          marginBottom: '18px',
        }}
      >
        <span
          style={{
            fontSize: '12.5px',
            color: 'var(--ink-500)',
            fontWeight: 600,
          }}
        >
          Filter by Unit:
        </span>
        <button
          type="button"
          className={`state-chip-btn ${filterUnitId === 'all' ? 'active' : ''}`}
          aria-pressed={filterUnitId === 'all'}
          onClick={() => handleFilterChange('all')}
        >
          All Unlocked ({allCards.length})
        </button>
        {unlockedUnits.map((unit) => (
          <button
            key={unit.id}
            type="button"
            className={`state-chip-btn ${filterUnitId === unit.id ? 'active' : ''}`}
            aria-pressed={filterUnitId === unit.id}
            onClick={() => handleFilterChange(unit.id)}
          >
            Unit {unit.orderIndex}
          </button>
        ))}
      </div>

      {/* Search & Practice Status Filter Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '18px',
        }}
      >
        <div
          style={{
            position: 'relative',
            flex: '1 1 260px',
            maxWidth: '380px',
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
            className="form-input"
            aria-label="Search vocabulary words"
            placeholder="Search word or example..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            style={{ paddingLeft: '36px' }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <div
            className="segmented"
            role="group"
            aria-label="Vocabulary Practice Status"
          >
            <button
              type="button"
              className={`segmented-btn ${statusFilter === 'all' ? 'active' : ''}`}
              aria-pressed={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
            >
              All
            </button>
            <button
              type="button"
              className={`segmented-btn ${statusFilter === 'needs_practice' ? 'active' : ''}`}
              aria-pressed={statusFilter === 'needs_practice'}
              onClick={() => setStatusFilter('needs_practice')}
            >
              Needs Practice
            </button>
            <button
              type="button"
              className={`segmented-btn ${statusFilter === 'verified' ? 'active' : ''}`}
              aria-pressed={statusFilter === 'verified'}
              onClick={() => setStatusFilter('verified')}
            >
              Verified
            </button>
          </div>

          {searchQuery.trim() !== '' || statusFilter !== 'all' ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
            >
              Clear Search
            </button>
          ) : null}
        </div>
      </div>

      {visibleCards.length === 0 ? (
        <section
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
            }}
          >
            Clear Search
          </button>
        </section>
      ) : (
      <div className="vocab-grid">
        {visibleCards.map((card) => {
          const key = vocabKey(card.unitId, card.word);
          const isMastered = Boolean(practicedMap[key]);
          const isVerified = Boolean(pronunciationMap[key]);
          const isWordLoading =
            ttsSnapshot.phase === 'loading' &&
            ttsSnapshot.activeText === card.word.trim();
          const isWordPlaying =
            ttsSnapshot.phase === 'playing' &&
            ttsSnapshot.activeText === card.word.trim();
          const isWordTtsActive = isWordLoading || isWordPlaying;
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
                      onClick={() => handleListenWord(card)}
                    >
                      {isWordLoading ? (
                        <Loader2
                          size={15}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : isWordPlaying ? (
                        <Square size={13} aria-hidden="true" />
                      ) : (
                        <Volume2 size={15} aria-hidden="true" />
                      )}
                      <span>
                        {isWordLoading
                          ? 'Loading…'
                          : isWordPlaying
                            ? 'Playing'
                            : 'Listen'}
                      </span>
                    </button>

                    {isThisRecording ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 8px' }}
                          onClick={handleCancelRecording}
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
                      fontSize: '18px',
                      fontFamily: 'var(--font-plus-jakarta-sans), sans-serif',
                    }}
                  >
                    {card.word}
                  </strong>
                  <span
                    className="mono"
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--ink-500)',
                      marginLeft: '8px',
                    }}
                  >
                    {card.ipa}
                  </span>
                </div>

                {urduSupport ? <UrduGloss text={card.urdu} /> : null}

                {/* Active Cobalt Recording Banner + Compact Live AnalyserNode Meter */}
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

                {/* Inline Whisper Verification Feedback / Wi-Fi Retry Notice */}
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
                    fontSize: '13.5px',
                    color: 'var(--ink-700)',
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
                  gap: '10px',
                }}
              >
                <span style={{ fontSize: '12px', color: 'var(--ink-500)' }}>
                  {card.unitTitle}
                </span>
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
    </>
  );
}
