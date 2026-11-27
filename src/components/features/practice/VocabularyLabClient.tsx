'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Mic, Volume2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  toggleVocabProgressAction,
  updateUrduSupportAction,
} from '@/lib/progress/actions';
import { speakEnglishText } from '@/lib/speech/tts';
import type {
  CurriculumUnit,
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
  unlockedUnits: CurriculumUnit[];
  initialFilterUnitId: string;
  initialVocabProgress: VocabProgressItem[];
  initialUrduSupport: boolean;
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
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [sayAloudWordKey, setSayAloudWordKey] = useState<string | null>(null);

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
    if (filterUnitId === 'all') return allCards;
    return allCards.filter((card) => card.unitId === filterUnitId);
  }, [allCards, filterUnitId]);

  const practicedCount = useMemo(
    () =>
      allCards.filter((card) => practicedMap[vocabKey(card.unitId, card.word)])
        .length,
    [allCards, practicedMap]
  );

  function handleFilterChange(nextUnit: string) {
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

  function handleHearWord(card: EnrichedVocabCard) {
    const spoken = speakEnglishText(card.word);
    if (!spoken) {
      showToast(
        `Audio playback is unavailable in this browser — practice saying "${card.word}" (${card.ipa}).`,
        'warn'
      );
    }
  }

  async function handleSayAloud(card: EnrichedVocabCard) {
    const key = vocabKey(card.unitId, card.word);
    setSayAloudWordKey(key);

    await new Promise((resolve) => window.setTimeout(resolve, 1100));

    const alreadyVerified = Boolean(pronunciationMap[key]);
    const res = await toggleVocabProgressAction({
      unitId: card.unitId,
      word: card.word,
      practiced: true,
      pronunciationVerified: true,
    });

    setSayAloudWordKey(null);

    if (!res.ok) {
      showToast(res.error ?? 'Could not save pronunciation check.', 'warn');
      return;
    }

    setPracticedMap((prev) => ({ ...prev, [key]: true }));
    setPronunciationMap((prev) => ({ ...prev, [key]: true }));

    showToast(
      alreadyVerified
        ? `✓ Clear pronunciation on "${card.word}"`
        : `✓ Clear pronunciation on "${card.word}" (+5 Fluency XP)`,
      'success'
    );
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
            Listen to pronunciation, say key words aloud, and mark words as
            practiced across your unlocked units.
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

      <div className="vocab-grid">
        {visibleCards.map((card) => {
          const key = vocabKey(card.unitId, card.word);
          const isMastered = Boolean(practicedMap[key]);
          const isListening = sayAloudWordKey === key;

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
                  <span className="badge badge-neutral">
                    Unit {card.unitNumber} · {card.stage}
                  </span>

                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '4px 8px' }}
                      aria-label={`Hear ${card.word}`}
                      onClick={() => handleHearWord(card)}
                    >
                      <Volume2 size={15} aria-hidden="true" />
                      <span>Hear</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 8px' }}
                      disabled={Boolean(sayAloudWordKey)}
                      onClick={() => void handleSayAloud(card)}
                    >
                      <Mic size={14} aria-hidden="true" />
                      <span>{isListening ? 'Listening…' : 'Say Aloud'}</span>
                    </button>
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

                {isListening ? (
                  <div
                    className="retry-pulse-bar"
                    role="status"
                    aria-live="polite"
                    style={{ marginTop: '8px' }}
                  >
                    <span
                      className="live-dot"
                      style={{ marginTop: 0 }}
                      aria-hidden="true"
                    />
                    <span>Say &ldquo;{card.word}&rdquo; clearly aloud…</span>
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
    </>
  );
}
