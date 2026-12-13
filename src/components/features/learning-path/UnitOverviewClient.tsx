'use client';

import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  useTransition,
} from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Dumbbell,
  Layers,
  Loader2,
  Lock,
  Mic,
  Play,
  Search,
  Square,
  Volume2,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { evaluateUnitVocabMastery } from '@/lib/curriculum/mastery-rules';
import {
  getLessonStatus,
  normalizeCompletedSteps,
} from '@/lib/curriculum/progress-logic';
import {
  dispatchUrduSupportUpdate,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { updateUrduSupportAction } from '@/lib/progress/actions';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import type {
  CurriculumUnitMetadata,
  LessonProgressRecord,
  ProficiencyStage,
  UnitUnlockStatus,
} from '@/types/domain';

export interface UnitStripItem {
  id: string;
  orderIndex: number;
  title: string;
  stage: ProficiencyStage;
  status: UnitUnlockStatus;
}

interface UnitOverviewClientProps {
  unit: CurriculumUnitMetadata;
  allUnits: UnitStripItem[];
  progressByLessonId: Record<string, LessonProgressRecord>;
  unitProgressPct: number;
  unitVocabMasteredCount: number;
  initialUrduSupport: boolean;
}

const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

function getLessonTypeLabel(
  lessonType: 'standard' | 'roleplay' | 'checkpoint'
): string {
  if (lessonType === 'checkpoint') return 'Checkpoint';
  if (lessonType === 'roleplay') return 'Roleplay';
  return 'Standard';
}

export function UnitOverviewClient({
  unit,
  allUnits,
  progressByLessonId,
  unitProgressPct,
  unitVocabMasteredCount,
  initialUrduSupport,
}: UnitOverviewClientProps) {
  const vocabMastery = evaluateUnitVocabMastery({
    totalUnitVocab: unit.vocab.length,
    verifiedOrPracticedCount: unitVocabMasteredCount,
  });
  const { showToast } = useToast();
  const [urduSupport, setUrduSupport] = useState(initialUrduSupport);
  const [vocabFilter, setVocabFilter] = useState('');
  const [showAllVocab, setShowAllVocab] = useState(false);
  const [, startTransition] = useTransition();

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  const recommendedLesson =
    unit.lessons.find(
      (lesson) =>
        getLessonStatus(
          lesson,
          progressByLessonId[lesson.id]?.completedSteps ?? []
        ) === 'active'
    ) ??
    unit.lessons.find(
      (lesson) =>
        getLessonStatus(
          lesson,
          progressByLessonId[lesson.id]?.completedSteps ?? []
        ) === 'upcoming'
    ) ??
    unit.lessons[0];

  function handleToggleUrdu() {
    const next = !urduSupport;
    setUrduSupport(next);
    dispatchUrduSupportUpdate(next);
    startTransition(async () => {
      await updateUrduSupportAction({ enabled: next });
    });
  }

  function handleSpeakWord(word: string) {
    if (ttsSnapshot.activeText === word && ttsSnapshot.phase !== 'idle') {
      stopSpeechPlayback();
      return;
    }
    const spoken = speakEnglishText(word);
    if (!spoken) {
      showToast(
        `Audio playback is unavailable in this browser — practice saying "${word}" aloud.`,
        'warn'
      );
    }
  }

  const studioTopicParam = encodeURIComponent(unit.title);
  const checkpointTopicParam = encodeURIComponent(
    `Unit ${unit.orderIndex} Speaking Checkpoint: ${unit.title}`
  );
  const stageUnits = [...allUnits]
    .filter((item) => item.stage === unit.stage)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const filteredVocab = useMemo(() => {
    const q = vocabFilter.trim().toLowerCase();
    const list = q
      ? unit.vocab.filter(
          (item) =>
            item.word.toLowerCase().includes(q) ||
            item.ex.toLowerCase().includes(q) ||
            item.urdu.includes(q)
        )
      : unit.vocab;
    return showAllVocab || q ? list : list.slice(0, 6);
  }, [showAllVocab, unit.vocab, vocabFilter]);

  const clampedPct = Math.min(100, Math.max(0, unitProgressPct));
  const heroRingRadius = 34;
  const heroRingCirc = 2 * Math.PI * heroRingRadius;
  const heroRingOffset = heroRingCirc * (1 - clampedPct / 100);

  return (
    <>
      {/* Stage-scoped Learning Path Unit Strip */}
      <nav
        aria-label={`${unit.stage} Stage Units`}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          padding: '10px 14px',
          marginBottom: '16px',
          borderRadius: '14px',
          background: 'var(--surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-xs)',
        }}
      >
        <Link
          href="/learning-path"
          className="btn btn-ghost btn-sm"
          style={{
            color: 'var(--teal-700)',
            padding: '4px 9px',
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>All Units ({allUnits.length})</span>
        </Link>

        <span
          aria-hidden="true"
          style={{
            width: '1px',
            height: '20px',
            background: 'var(--border-subtle)',
            flexShrink: 0,
          }}
        />

        <span
          className="badge badge-teal"
          style={{
            fontSize: '11.5px',
            flexShrink: 0,
          }}
        >
          {unit.stage} Stage
        </span>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexWrap: 'wrap',
            flex: 1,
          }}
        >
          {stageUnits.map((item) => {
            const isCurrent = item.id === unit.id;
            const isCompleted = item.status === 'completed';
            const isActivePathUnit = item.status === 'active';
            const isLocked = item.status === 'locked';
            const pillTitle = `Unit ${item.orderIndex}: ${item.title} (${item.stage})`;

            if (isLocked && !isCurrent) {
              return (
                <button
                  key={item.id}
                  type="button"
                  title={`${pillTitle} — Locked`}
                  onClick={() =>
                    showToast(
                      `Complete Unit ${Math.max(1, item.orderIndex - 1)} to unlock Unit ${item.orderIndex}: ${item.title}`,
                      'warn'
                    )
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    minHeight: '36px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 600,
                    background: 'var(--surface-muted)',
                    border: '1px dashed var(--border)',
                    color: 'var(--ink-500)',
                    cursor: 'pointer',
                  }}
                >
                  <Lock size={11} aria-hidden="true" />
                  <span>Unit {item.orderIndex}</span>
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={`/units/${item.id}`}
                title={pillTitle}
                aria-current={isCurrent ? 'page' : undefined}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  minHeight: '36px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: isCurrent || isActivePathUnit ? 700 : 600,
                  textDecoration: 'none',
                  transition: 'all 0.15s ease',
                  background: isCurrent
                    ? 'var(--teal-600)'
                    : isCompleted
                      ? 'var(--emerald-50)'
                      : 'var(--teal-50)',
                  border: `1px solid ${
                    isCurrent
                      ? 'var(--teal-600)'
                      : isCompleted
                        ? 'var(--emerald-100)'
                        : 'var(--teal-100)'
                  }`,
                  color: isCurrent
                    ? '#FFFFFF'
                    : isCompleted
                      ? 'var(--emerald-700)'
                      : 'var(--teal-700)',
                }}
              >
                {isCompleted ? <Check size={12} aria-hidden="true" /> : null}
                <span>Unit {item.orderIndex}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Connected Unit Quest Hero Banner */}
      <section className="mualim-card unit-quest-hero">
        <div className="unit-quest-hero-main">
          <div className="unit-quest-hero-identity">
            <SpeakUpCoachAvatar
              size={68}
              variant={unitProgressPct >= 100 ? 'celebrating' : 'natural'}
              isSpeaking={ttsSnapshot.phase !== 'idle'}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  flexWrap: 'wrap',
                  marginBottom: '6px',
                }}
              >
                <span className="badge badge-teal">
                  Unit {unit.orderIndex} · {unit.stage} Stage
                </span>
                <span className="badge badge-neutral">{unit.focusSkills}</span>
              </div>
              <h1 style={{ fontSize: '24px', fontWeight: 800 }}>
                {unit.title}
              </h1>
              <p
                style={{
                  fontSize: '14.5px',
                  color: 'var(--ink-700)',
                  marginTop: '6px',
                }}
              >
                {unit.summary}
              </p>
              <p
                style={{
                  fontSize: '13px',
                  color: 'var(--teal-700)',
                  marginTop: '6px',
                }}
              >
                <strong>Why it matters:</strong> {unit.whyItMatters}
              </p>
            </div>
          </div>

          <div className="unit-quest-ring-panel">
            <svg
              width="84"
              height="84"
              viewBox="0 0 84 84"
              role="img"
              aria-label={`Unit ${unit.orderIndex} progress ${clampedPct}%`}
            >
              <circle
                cx="42"
                cy="42"
                r={heroRingRadius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="7"
              />
              <circle
                cx="42"
                cy="42"
                r={heroRingRadius}
                fill="none"
                stroke={clampedPct >= 100 ? '#047857' : '#0F766E'}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={heroRingCirc.toFixed(1)}
                strokeDashoffset={heroRingOffset.toFixed(1)}
                transform="rotate(-90 42 42)"
              />
              <text
                x="42"
                y="46"
                textAnchor="middle"
                fontFamily="var(--font-plus-jakarta-sans), sans-serif"
                fontSize="16"
                fontWeight="800"
                fill="#0F172A"
              >
                {clampedPct}%
              </text>
            </svg>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--teal-700)' }}>
              Unit Mastery
            </div>
          </div>
        </div>

        <div className="unit-quest-hero-actions">
          {recommendedLesson ? (
            <Link
              href={`/lessons/${recommendedLesson.id}`}
              className="btn btn-primary"
            >
              <Play size={16} aria-hidden="true" />
              <span>Resume Next Lesson</span>
            </Link>
          ) : null}

          <Link
            href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
            className="btn btn-outline-teal"
          >
            <Compass size={15} aria-hidden="true" />
            <span>Explore on Spider-Web Campus</span>
          </Link>

          <Link
            href={`/speaking-studio?topic=${studioTopicParam}`}
            className="btn btn-secondary"
          >
            <Mic size={15} aria-hidden="true" />
            <span>Unit Speaking Studio</span>
          </Link>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={handleToggleUrdu}
            aria-pressed={urduSupport}
          >
            Urdu Support: <strong>{urduSupport ? 'ON' : 'OFF'}</strong>
          </button>
        </div>

        <div className="unit-quest-progress-strip">
          <div style={{ flex: 1, minWidth: '200px' }}>
            <div
              className="progress-track"
              role="progressbar"
              aria-label={`Unit ${unit.orderIndex} progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={clampedPct}
            >
              <div
                className={`progress-fill ${clampedPct === 100 ? 'emerald' : ''}`}
                style={{ width: `${clampedPct}%` }}
              />
            </div>
          </div>
          <div
            className="meta-inline"
            style={{
              fontSize: '12.5px',
              color: 'var(--teal-700)',
              fontWeight: 600,
            }}
          >
            <Mic size={14} aria-hidden="true" />
            <span>{unit.speakingTargetMin} min active speaking target</span>
          </div>
        </div>
      </section>

      <div className="grid-12">
        {/* Connected 5-Node Lesson Quest Path */}
        <section className="mualim-card col-7">
          <div className="card-header">
            <div>
              <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
                Connected Quest Path
              </div>
              <h2 className="card-title">
                5-Node Unit {unit.orderIndex} Lesson Arc
              </h2>
              <div className="card-subtitle">
                Complete each node in sequence to master the unit speaking
                checkpoint
              </div>
            </div>
          </div>

          {unit.lessons.length === 0 ? (
            <p style={{ fontSize: '13.5px', color: 'var(--ink-500)' }}>
              Lessons for this Advanced stage unit unlock after Milestone
              Checkpoint 2.
            </p>
          ) : (
            <div className="unit-quest-track">
              {unit.lessons.map((lesson, idx) => {
                const completedSteps = normalizeCompletedSteps(
                  progressByLessonId[lesson.id]?.completedSteps ?? []
                );
                const status = getLessonStatus(lesson, completedSteps);
                const stepRatio = completedSteps.length / 5;
                const nodeRingR = 16;
                const nodeRingCirc = 2 * Math.PI * nodeRingR;
                const nodeRingOff = nodeRingCirc * (1 - stepRatio);

                return (
                  <article
                    key={lesson.id}
                    className={`unit-quest-node is-${status}`}
                  >
                    <div className="unit-quest-node-orb-col">
                      <svg
                        width="42"
                        height="42"
                        viewBox="0 0 42 42"
                        aria-hidden="true"
                      >
                        <circle
                          cx="21"
                          cy="21"
                          r={nodeRingR}
                          fill={
                            status === 'completed'
                              ? '#ECFDF5'
                              : status === 'active'
                                ? '#F0FDFA'
                                : '#F8FAFC'
                          }
                          stroke="#E2E8F0"
                          strokeWidth="3.5"
                        />
                        <circle
                          cx="21"
                          cy="21"
                          r={nodeRingR}
                          fill="none"
                          stroke={
                            status === 'completed'
                              ? '#047857'
                              : status === 'active'
                                ? '#0F766E'
                                : '#94A3B8'
                          }
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeDasharray={nodeRingCirc.toFixed(1)}
                          strokeDashoffset={nodeRingOff.toFixed(1)}
                          transform="rotate(-90 21 21)"
                        />
                        <text
                          x="21"
                          y="25"
                          textAnchor="middle"
                          fontFamily="var(--font-ibm-plex-mono), monospace"
                          fontSize="11"
                          fontWeight="800"
                          fill={
                            status === 'completed'
                              ? '#065F46'
                              : status === 'active'
                                ? '#04483C'
                                : '#334155'
                          }
                        >
                          {status === 'completed' ? '✓' : `L${idx + 1}`}
                        </text>
                      </svg>
                    </div>

                    <div className="unit-quest-node-body">
                      <div className="unit-quest-node-badges">
                        <span
                          className={`badge ${
                            lesson.lessonType === 'checkpoint'
                              ? 'badge-amber'
                              : lesson.lessonType === 'roleplay'
                                ? 'badge-teal'
                                : 'badge-neutral'
                          }`}
                        >
                          {getLessonTypeLabel(lesson.lessonType)}
                        </span>
                        <span className="badge badge-neutral mono">
                          {completedSteps.length}/5 steps
                        </span>
                      </div>
                      <div className="unit-quest-node-title">
                        {lesson.title}
                      </div>
                      <div className="unit-quest-node-meta">
                        {lesson.speakingMin} min speaking · {lesson.totalMin}{' '}
                        min total
                      </div>
                    </div>

                    <Link
                      href={`/lessons/${lesson.id}`}
                      className={`btn ${
                        status === 'active' ? 'btn-primary' : 'btn-secondary'
                      } btn-sm`}
                    >
                      <span>
                        {status === 'completed'
                          ? 'Review'
                          : status === 'active'
                            ? 'Continue'
                            : 'Step Inside'}
                      </span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}

          <div className="checkpoint-banner" style={{ marginTop: '18px' }}>
            <div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: '14px',
                  color: 'var(--teal-700)',
                }}
              >
                Unit {unit.orderIndex} Speaking Checkpoint
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--ink-700)' }}>
                A short 2-minute spoken summary to confirm you are ready for the
                next unit.
              </div>
            </div>
            <Link
              href={`/speaking-studio?topic=${checkpointTopicParam}`}
              className="btn btn-primary btn-sm"
            >
              Try Checkpoint
            </Link>
          </div>
        </section>

        {/* Right Column: Objectives + Interactive Vocabulary Preview Deck + Skill Gym */}
        <div
          className="col-5"
          style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
        >
          <section className="mualim-card">
            <h2 className="card-title" style={{ marginBottom: '10px' }}>
              What You Will Be Able to Do
            </h2>
            <ul
              style={{
                margin: 0,
                paddingLeft: '18px',
                color: 'var(--ink-700)',
                fontSize: '13.5px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              {unit.objectives.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ul>
          </section>

          <section className="mualim-card">
            <div
              className="card-header"
              style={{ marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <h2 className="card-title">
                  Vocabulary Preview ({unit.vocab.length})
                </h2>
                {unit.vocab.length > 0 ? (
                  <span
                    className={`badge mono ${
                      vocabMastery.passed ? 'badge-emerald' : 'badge-neutral'
                    }`}
                  >
                    {vocabMastery.passed
                      ? `✓ ${vocabMastery.masteredPct}% Mastered`
                      : `${unitVocabMasteredCount}/${unit.vocab.length} · Goal 75%`}
                  </span>
                ) : null}
              </div>
            </div>

            {unit.vocab.length > 0 ? (
              <div className="unit-vocab-search-row">
                <Search size={14} aria-hidden="true" />
                <input
                  type="search"
                  value={vocabFilter}
                  onChange={(event) => setVocabFilter(event.target.value)}
                  placeholder="Filter unit words…"
                  aria-label="Filter unit vocabulary words"
                  className="unit-vocab-search-input"
                />
              </div>
            ) : null}

            {unit.vocab.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--ink-500)' }}>
                Vocabulary cards will appear once this unit unlocks.
              </p>
            ) : (
              <div className="unit-vocab-preview-grid">
                {filteredVocab.map((item) => {
                  const isWordLoading =
                    ttsSnapshot.phase === 'loading' &&
                    ttsSnapshot.activeText === item.word;
                  const isWordPlaying =
                    ttsSnapshot.phase === 'playing' &&
                    ttsSnapshot.activeText === item.word;
                  const isWordActive = isWordLoading || isWordPlaying;

                  return (
                    <div key={item.word} className="unit-vocab-preview-card">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: '14.5px' }}>
                            {item.word}
                          </strong>
                          <span
                            className="mono"
                            style={{
                              fontSize: '12px',
                              color: 'var(--ink-500)',
                              marginLeft: '6px',
                            }}
                          >
                            {item.ipa}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={`btn ${
                            isWordActive ? 'btn-outline-teal' : 'btn-ghost'
                          } btn-sm`}
                          style={{
                            padding: '4px 10px',
                            minWidth: '36px',
                            minHeight: '36px',
                          }}
                          aria-label={
                            isWordPlaying
                              ? `Stop playing ${item.word}`
                              : isWordLoading
                                ? `Loading audio for ${item.word}`
                                : `Listen to ${item.word}`
                          }
                          aria-pressed={isWordActive}
                          onClick={() => handleSpeakWord(item.word)}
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
                        </button>
                      </div>

                      {urduSupport ? <UrduGloss text={item.urdu} /> : null}

                      <div
                        style={{
                          fontSize: '12.5px',
                          color: 'var(--ink-700)',
                          marginTop: '6px',
                        }}
                      >
                        &ldquo;{item.ex}&rdquo;
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {unit.vocab.length > 6 && !vocabFilter.trim() ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{
                  marginTop: '10px',
                  width: '100%',
                  color: 'var(--teal-700)',
                }}
                onClick={() => setShowAllVocab((prev) => !prev)}
              >
                {showAllVocab
                  ? 'Show Compact Preview'
                  : `Show All ${unit.vocab.length} Words`}
              </button>
            ) : null}

            <div className="unit-practice-launch-row">
              <Link
                href={`/practice/vocabulary?unit=${encodeURIComponent(unit.id)}`}
                className="btn btn-primary btn-sm"
                style={{ flex: '1 1 160px' }}
              >
                <Layers size={14} aria-hidden="true" />
                <span>Open Full Vocab Studio</span>
              </Link>
              <Link
                href={`/practice/writing-grammar?unit=${encodeURIComponent(unit.id)}`}
                className="btn btn-outline-teal btn-sm"
                style={{ flex: '1 1 160px' }}
              >
                <Dumbbell size={14} aria-hidden="true" />
                <span>Enter Unit Skill Gym</span>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
