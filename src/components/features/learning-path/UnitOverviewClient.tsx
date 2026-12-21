'use client';

import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dumbbell,
  Headphones,
  Layers,
  Loader2,
  Mic,
  PenLine,
  Play,
  Search,
  Square,
  Users,
  Volume2,
} from 'lucide-react';
import { InlineListenRepeatRow } from '@/components/features/speaking/InlineListenRepeatRow';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { useToast } from '@/components/ui/Toast';
import { UrduGloss } from '@/components/ui/UrduGloss';
import { evaluateUnitVocabMastery } from '@/lib/curriculum/mastery-rules';
import {
  getLessonStatus,
  normalizeCompletedSteps,
} from '@/lib/curriculum/progress-logic';
import {
  dispatchFluencyXpUpdate,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { toggleVocabProgressAction } from '@/lib/progress/actions';
import { deriveSyllableStressChallenge } from '@/lib/speech/pronunciation-workout';
import { getProgressTone } from '@/lib/ui/progress-tone';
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

const STAGE_HEADING_STYLES: Record<
  ProficiencyStage,
  { heading: string; bar: string }
> = {
  Foundation: { heading: '#065F46', bar: '#10B981' },
  Developing: { heading: '#115E59', bar: '#0D9488' },
  Intermediate: { heading: '#9A3412', bar: '#EA580C' },
  Advanced: { heading: '#831843', bar: '#BE185D' },
};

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
  const unitTone = getProgressTone(clampedPct);
  const stagePalette = STAGE_HEADING_STYLES[unit.stage];
  const completedLessonsCount = unit.lessons.filter(
    (lesson) =>
      getLessonStatus(
        lesson,
        progressByLessonId[lesson.id]?.completedSteps ?? []
      ) === 'completed'
  ).length;
  const heroRingRadius = 34;
  const heroRingCirc = 2 * Math.PI * heroRingRadius;
  const heroRingOffset =
    heroRingCirc * (1 - unitTone.ringEffectivePct / 100);

  return (
    <>
      {/* Stage-scoped Learning Path Unit Strip */}
      <nav
        aria-label={`${unit.stage} Stage Units`}
        data-tour="unit-stage-strip"
        data-today-href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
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
          className="badge badge-current-stage badge-stage-prominent"
          style={{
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
            const pillTitle = `Unit ${item.orderIndex}: ${item.title} (${item.stage})`;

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
                  minHeight: '38px',
                  padding: '5px 12px',
                  borderRadius: '999px',
                  fontSize: '13px',
                  fontWeight: isCurrent || isActivePathUnit ? 800 : 700,
                  textDecoration: 'none',
                  transition: 'all 0.15s ease',
                  background: isCurrent
                    ? 'var(--teal-600)'
                    : isCompleted
                      ? 'var(--emerald-50)'
                      : 'var(--teal-50)',
                  border: `2px solid ${
                    isCurrent
                      ? 'var(--teal-700)'
                      : isCompleted
                        ? 'var(--emerald-600)'
                        : 'var(--teal-100)'
                  }`,
                  color: isCurrent
                    ? '#FFFFFF'
                    : isCompleted
                      ? 'var(--emerald-700)'
                      : 'var(--teal-700)',
                }}
              >
                {isCompleted ? <Check size={13} aria-hidden="true" /> : null}
                <span>Unit {item.orderIndex}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Connected Unit Quest Hero Banner */}
      <section className="mualim-card unit-quest-hero" data-tour="unit-hero">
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
                  marginBottom: '8px',
                }}
              >
                <span className="badge badge-current-stage badge-stage-prominent">
                  Unit {unit.orderIndex} · {unit.stage} Stage
                </span>
                <span className="badge badge-neutral" style={{ fontSize: '13.5px' }}>
                  {unit.focusSkills}
                </span>
              </div>
              <h1
                style={{
                  fontSize: '26px',
                  fontWeight: 800,
                  color: stagePalette.heading,
                  paddingLeft: '12px',
                  borderLeft: `4px solid ${stagePalette.bar}`,
                  lineHeight: 1.24,
                }}
              >
                {unit.title}
              </h1>
              <p
                style={{
                  fontSize: '15.5px',
                  color: '#1E293B',
                  lineHeight: 1.58,
                  marginTop: '8px',
                }}
              >
                {unit.summary}
              </p>
              <p
                style={{
                  fontSize: '14.5px',
                  color: 'var(--teal-700)',
                  lineHeight: 1.55,
                  marginTop: '6px',
                }}
              >
                <strong>Why it matters:</strong> {unit.whyItMatters}
              </p>
            </div>
          </div>

          <div className="unit-quest-ring-panel">
            <svg
              width="90"
              height="90"
              viewBox="0 0 90 90"
              role="img"
              aria-label={`Unit ${unit.orderIndex} progress ${clampedPct}%`}
            >
              <circle
                cx="45"
                cy="45"
                r={heroRingRadius}
                fill="none"
                stroke={unitTone.ringTrackHex}
                strokeWidth="7.5"
              />
              <circle
                cx="45"
                cy="45"
                r={heroRingRadius}
                fill="none"
                stroke={unitTone.ringStrokeHex}
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeDasharray={heroRingCirc.toFixed(1)}
                strokeDashoffset={heroRingOffset.toFixed(1)}
                transform="rotate(-90 45 45)"
              />
              <text
                x="45"
                y="50"
                textAnchor="middle"
                fontFamily="var(--font-plus-jakarta-sans), sans-serif"
                fontSize="17"
                fontWeight="800"
                fill={unitTone.textHex}
              >
                {clampedPct}%
              </text>
            </svg>
            <div
              style={{
                fontSize: '13px',
                fontWeight: 800,
                color: unitTone.textHex,
              }}
            >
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
            href={`/speaking-studio?mode=partner&topic=${studioTopicParam}`}
            className="btn btn-outline-teal"
          >
            <Users size={15} aria-hidden="true" />
            <span>2-Up Classmate Partner</span>
          </Link>

          <Link
            href={`/speaking-studio?topic=${studioTopicParam}`}
            className="btn btn-secondary"
          >
            <Mic size={15} aria-hidden="true" />
            <span>Unit Speaking Studio</span>
          </Link>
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
                className={unitTone.fillClass}
                style={{ width: unitTone.barWidthCss }}
              />
            </div>
          </div>
          <div
            className="meta-inline"
            style={{
              fontSize: '14px',
              color: 'var(--teal-700)',
              fontWeight: 700,
            }}
          >
            <Mic size={14} aria-hidden="true" />
            <span>{unit.speakingTargetMin} min active speaking target</span>
          </div>
        </div>
      </section>

      <div className="grid-12">
        {/* Connected Lesson Quest Path */}
        <section className="mualim-card col-7" data-tour="unit-lessons-list">
          <div className="card-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
                Connected Quest Path
              </div>
              <h2
                className="card-title"
                style={{
                  color: stagePalette.heading,
                  fontSize: '21px',
                  fontWeight: 800,
                }}
              >
                {unit.lessons.length}-Node Unit {unit.orderIndex} Lesson Arc
              </h2>
              <div className="card-subtitle">
                Complete each node in sequence to master the unit speaking
                checkpoint
              </div>
            </div>
            <span
              className="badge"
              style={{
                fontSize: '13.5px',
                fontWeight: 800,
                padding: '5px 12px',
                background: unitTone.pillBgHex,
                border: `1.5px solid ${unitTone.pillBorderHex}`,
                color: unitTone.textHex,
              }}
            >
              {completedLessonsCount} of {unit.lessons.length} Lessons Completed
            </span>
          </div>

          {unit.lessons.length === 0 ? (
            <p style={{ fontSize: '15px', color: 'var(--ink-500)' }}>
              Lessons for this unit are being prepared.
            </p>
          ) : (
            <div className="unit-quest-track">
              {unit.lessons.map((lesson, idx) => {
                const completedSteps = normalizeCompletedSteps(
                  progressByLessonId[lesson.id]?.completedSteps ?? []
                );
                const status = getLessonStatus(lesson, completedSteps);
                const lessonPct = Math.round((completedSteps.length / 5) * 100);
                const lessonTone = getProgressTone(lessonPct);
                const nodeRingR = 20;
                const nodeRingCirc = 2 * Math.PI * nodeRingR;
                const nodeRingOff =
                  nodeRingCirc * (1 - lessonTone.ringEffectivePct / 100);

                return (
                  <article
                    key={lesson.id}
                    className={`unit-quest-node is-${status}`}
                  >
                    <div className="unit-quest-node-orb-col">
                      <svg
                        width="52"
                        height="52"
                        viewBox="0 0 52 52"
                        aria-hidden="true"
                      >
                        <circle
                          cx="26"
                          cy="26"
                          r={nodeRingR}
                          fill={lessonTone.pillBgHex}
                          stroke={lessonTone.ringTrackHex}
                          strokeWidth="4.5"
                        />
                        <circle
                          cx="26"
                          cy="26"
                          r={nodeRingR}
                          fill="none"
                          stroke={lessonTone.ringStrokeHex}
                          strokeWidth="4.5"
                          strokeLinecap="round"
                          strokeDasharray={nodeRingCirc.toFixed(1)}
                          strokeDashoffset={nodeRingOff.toFixed(1)}
                          transform="rotate(-90 26 26)"
                        />
                        <text
                          x="26"
                          y="31"
                          textAnchor="middle"
                          fontFamily="var(--font-ibm-plex-mono), monospace"
                          fontSize="14"
                          fontWeight="800"
                          fill={lessonTone.textHex}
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
                        <span
                          className="badge"
                          style={{
                            fontSize: '13px',
                            fontWeight: 800,
                            background: lessonTone.pillBgHex,
                            border: `1.5px solid ${lessonTone.pillBorderHex}`,
                            color: lessonTone.textHex,
                          }}
                        >
                          {completedSteps.length} of 5 Steps Completed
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

          <div
            className="checkpoint-banner"
            data-tour="unit-checkpoint-banner"
            style={{ marginTop: '18px' }}
          >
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
          data-tour="unit-objectives-vocab"
          style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
        >
          <section className="mualim-card">
            <h2
              className="card-title"
              style={{
                marginBottom: '12px',
                color: stagePalette.heading,
                fontSize: '20px',
                fontWeight: 800,
              }}
            >
              What You Will Be Able to Do
            </h2>
            <ul
              style={{
                margin: 0,
                paddingLeft: '20px',
                color: '#1E293B',
                fontSize: '15.5px',
                lineHeight: 1.58,
                display: 'flex',
                flexDirection: 'column',
                gap: '9px',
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
                <h2
                  className="card-title"
                  style={{
                    color: stagePalette.heading,
                    fontSize: '20px',
                    fontWeight: 800,
                  }}
                >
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
              <p style={{ fontSize: '14px', color: 'var(--ink-500)' }}>
                Vocabulary cards for this unit will appear here.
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
                  const stress = deriveSyllableStressChallenge({
                    ...item,
                    unitId: unit.id,
                    unitNumber: unit.orderIndex,
                    unitTitle: unit.title,
                    stage: unit.stage,
                  });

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
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <strong style={{ fontSize: '16px', color: '#09111E' }}>
                            {item.word}
                          </strong>
                          <span
                            className="mono"
                            style={{
                              fontSize: '13.5px',
                              color: '#475569',
                            }}
                          >
                            {item.ipa}
                          </span>
                          {stress ? (
                            <span
                              className="badge badge-teal mono"
                              style={{ fontSize: '12px' }}
                            >
                              {stress.stressPatternLabel}
                            </span>
                          ) : null}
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
                          fontSize: '14.5px',
                          color: '#1E293B',
                          lineHeight: 1.52,
                          marginTop: '7px',
                        }}
                      >
                        &ldquo;{item.ex}&rdquo;
                      </div>

                      <div style={{ marginTop: '8px' }}>
                        <InlineListenRepeatRow
                          key={`unit-vocab-${unit.id}-${item.word}`}
                          targetText={item.ex}
                          mode="sentence"
                          requiredPhrase={item.word}
                          compact
                          showSlowButton={false}
                          contextLabel={`Unit Vocabulary · ${item.word}`}
                          pronunciationHints={[
                            {
                              word: item.word,
                              ipa: item.ipa,
                              ...(stress
                                ? { stress: stress.stressPatternLabel }
                                : {}),
                            },
                          ]}
                          listenLabel="Hear Sentence"
                          repeatLabel="Repeat Sentence"
                          xpBadgeText="+5 XP"
                          onVerified={async () => {
                            const res = await toggleVocabProgressAction({
                              unitId: unit.id,
                              word: item.word,
                              practiced: true,
                              pronunciationVerified: true,
                            });
                            if (res.ok && res.xpAwarded > 0) {
                              dispatchFluencyXpUpdate({
                                delta: res.xpAwarded,
                                ...(res.newTotalXp !== undefined
                                  ? { newTotalXp: res.newTotalXp }
                                  : {}),
                              });
                            }
                          }}
                        />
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

            <div
              className="unit-practice-launch-row"
              data-tour="unit-practice-shortcuts"
            >
              <Link
                href={`/practice/vocabulary?unit=${encodeURIComponent(unit.id)}`}
                className="btn btn-primary btn-sm"
                style={{ flex: '1 1 160px' }}
              >
                <Layers size={14} aria-hidden="true" />
                <span>Vocabulary Flashcards</span>
              </Link>
              <Link
                href={`/practice/vocabulary?unit=${encodeURIComponent(unit.id)}&view=workout`}
                className="btn btn-outline-teal btn-sm"
                style={{ flex: '1 1 160px' }}
              >
                <Volume2 size={14} aria-hidden="true" />
                <span>Sound &amp; Stress Gym</span>
              </Link>
              <Link
                href={`/practice/writing-grammar?unit=${encodeURIComponent(unit.id)}`}
                className="btn btn-outline-teal btn-sm"
                style={{ flex: '1 1 160px' }}
              >
                <Dumbbell size={14} aria-hidden="true" />
                <span>Grammar Pattern Gym</span>
              </Link>
              <Link
                href={`/practice/writing-grammar?unit=${encodeURIComponent(unit.id)}#writing`}
                className="btn btn-secondary btn-sm"
                style={{ flex: '1 1 160px' }}
              >
                <PenLine size={14} aria-hidden="true" />
                <span>Guided Writing Studio</span>
              </Link>
              <Link
                href={`/practice/listening?unit=${encodeURIComponent(unit.id)}`}
                className="btn btn-secondary btn-sm"
                style={{ flex: '1 1 160px' }}
              >
                <Headphones size={14} aria-hidden="true" />
                <span>Listening Quests</span>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
