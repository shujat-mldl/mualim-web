'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  ChevronDown,
  Compass,
  GraduationCap,
  Layers,
  Mic,
  Trophy,
} from 'lucide-react';
import { PlacementInviteBanner } from '@/components/features/placement/PlacementInviteBanner';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import {
  subscribeFluencyXpUpdate,
  subscribeUrduSupportUpdate,
} from '@/lib/events/student-events';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type {
  ProficiencyStage,
  TodayLessonSnap,
  TodayStudioViewModel,
  TodayUnitSnapshot,
} from '@/types/domain';

const subscribeHydration = () => () => {};

function getClientHydratedSnapshot(): boolean {
  return true;
}

function getServerHydratedSnapshot(): boolean {
  return false;
}

const CANONICAL_STAGES: ProficiencyStage[] = [
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

function getLessonTypeLabel(
  lessonType: TodayLessonSnap['lessonType']
): string | null {
  if (lessonType === 'checkpoint') return 'Unit Checkpoint';
  if (lessonType === 'roleplay') return 'Roleplay';
  return null;
}

function pickFocusLesson(snapshot: TodayUnitSnapshot): TodayLessonSnap | null {
  return (
    snapshot.lessons.find((lesson) => lesson.status === 'active') ??
    snapshot.lessons.find((lesson) => lesson.status !== 'completed') ??
    snapshot.lessons[0] ??
    null
  );
}

interface TodayStudioClientProps {
  data: TodayStudioViewModel;
}

export function TodayStudioClient({ data }: TodayStudioClientProps) {
  const router = useRouter();
  const { student } = data;

  const [selectedUnitOverride, setSelectedUnitOverride] = useState<{
    baseUnitId: string;
    value: string;
  } | null>(null);
  const selectedUnitId =
    selectedUnitOverride &&
    selectedUnitOverride.baseUnitId === data.selectedUnitId
      ? selectedUnitOverride.value
      : data.selectedUnitId;
  const [, setUrduSupport] = useState(student.urduSupport);
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(null);
  const [xpOverride, setXpOverride] = useState<{
    baseXp: number;
    value: number;
  } | null>(null);

  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    getClientHydratedSnapshot,
    getServerHydratedSnapshot
  );

  const displayedFluencyXp =
    xpOverride && xpOverride.baseXp === student.fluencyXp
      ? xpOverride.value
      : student.fluencyXp;

  // Sync live Urdu support toggle from Topbar
  useEffect(() => {
    return subscribeUrduSupportUpdate((enabled) => {
      setUrduSupport(enabled);
    });
  }, []);

  // Sync live Fluency XP updates
  useEffect(() => {
    return subscribeFluencyXpUpdate((detail) => {
      setXpOverride((prev) => {
        const current =
          prev && prev.baseXp === student.fluencyXp
            ? prev.value
            : student.fluencyXp;
        const nextValue =
          typeof detail.newTotalXp === 'number'
            ? Math.max(0, detail.newTotalXp)
            : typeof detail.delta === 'number'
              ? Math.max(0, current + detail.delta)
              : current;
        return { baseXp: student.fluencyXp, value: nextValue };
      });
    });
  }, [student.fluencyXp]);

  const selectedSnapshot = useMemo(() => {
    return (
      data.unitSnapshots.find((snap) => snap.unit.id === selectedUnitId) ??
      data.unitSnapshots[0]
    );
  }, [data.unitSnapshots, selectedUnitId]);

  const snapshotsByStage = useMemo(() => {
    return CANONICAL_STAGES.map((stage) => ({
      stage,
      items: data.unitSnapshots.filter((snap) => snap.unit.stage === stage),
    })).filter((group) => group.items.length > 0);
  }, [data.unitSnapshots]);

  const handleSelectUnit = useCallback(
    (nextUnitId: string) => {
      setSelectedUnitOverride({
        baseUnitId: data.selectedUnitId,
        value: nextUnitId,
      });
      router.replace(`/dashboard?unit=${encodeURIComponent(nextUnitId)}`, {
        scroll: false,
      });
    },
    [data.selectedUnitId, router]
  );

  if (!selectedSnapshot) {
    return (
      <section className="mualim-card">
        <p style={{ color: 'var(--ink-700)' }}>
          Your study plan is loading. Visit All Units to begin.
        </p>
      </section>
    );
  }

  const focusLesson = pickFocusLesson(selectedSnapshot);
  const completedStepsCount = focusLesson
    ? Math.min(5, Math.max(0, focusLesson.completedStepsCount))
    : 0;
  const unitMasteryTone = getProgressTone(selectedSnapshot.unit.progressPct);
  const isRecommendedMatch =
    focusLesson !== null && focusLesson.id === data.recommendedLesson.lessonId;
  const missionSummary = isRecommendedMatch
    ? data.recommendedLesson.summary
    : selectedSnapshot.unit.summary;

  const showAllLessons = expandedUnitId === selectedSnapshot.unit.id;
  const focusIdx = focusLesson
    ? Math.max(
        0,
        selectedSnapshot.lessons.findIndex((l) => l.id === focusLesson.id)
      )
    : 0;
  const collapsedLessonIds = new Set<string>();
  if (selectedSnapshot.lessons.length <= 3) {
    for (const l of selectedSnapshot.lessons) collapsedLessonIds.add(l.id);
  } else if (focusIdx <= 2) {
    for (const l of selectedSnapshot.lessons.slice(0, 3)) {
      collapsedLessonIds.add(l.id);
    }
  } else {
    const first = selectedSnapshot.lessons[0];
    const current = selectedSnapshot.lessons[focusIdx];
    const neighbor =
      selectedSnapshot.lessons[focusIdx + 1] ??
      selectedSnapshot.lessons[focusIdx - 1];
    if (first) collapsedLessonIds.add(first.id);
    if (current) collapsedLessonIds.add(current.id);
    if (neighbor) collapsedLessonIds.add(neighbor.id);
  }

  return (
    <div className="today-studio-shell">
      {/* Top Welcome & Mastery Bar */}
      <header className="today-welcome-bar">
        <div className="today-welcome-identity">
          <div className="today-welcome-eyebrow">
            <Link
              href={`/learning-path?stage=${encodeURIComponent(selectedSnapshot.unit.stage)}`}
              className="badge badge-stage-prominent today-stage-badge-link"
              title={`Explore ${selectedSnapshot.unit.stage} Stage in All Units`}
            >
              <Compass size={13} aria-hidden="true" />
              <span>{selectedSnapshot.unit.stage} Stage</span>
            </Link>
            <span className="today-welcome-cohort-chip">
              {student.cohortLabel}
            </span>
            <span className="today-welcome-dot" aria-hidden="true">
              ·
            </span>
            <span className="today-welcome-school">{student.schoolName}</span>
          </div>
          <h1 className="today-welcome-title">
            Assalam-o-Alaikum, {student.firstName}
          </h1>
        </div>

        <div className="today-welcome-controls">
          <Link
            href="/progress"
            className="badge today-stat-pill"
            title={`${data.overallProgressPct}% overall path mastery · ${displayedFluencyXp.toLocaleString('en-US')} Fluency XP — Open Mastery Passport`}
          >
            <span className="today-stat-trophy-wrap" aria-hidden="true">
              <Trophy size={16} />
            </span>
            <span className="today-stat-copy">
              <span className="today-stat-value mono">
                {data.overallProgressPct}% Mastery
              </span>
              <span className="today-stat-meta">
                <span className="today-stat-xp mono">
                  {displayedFluencyXp.toLocaleString('en-US')} XP
                </span>
                <span className="today-stat-meter" aria-hidden="true">
                  <span
                    className="today-stat-meter-fill"
                    style={{
                      width: `${Math.min(100, Math.max(8, data.overallProgressPct))}%`,
                    }}
                  />
                </span>
              </span>
            </span>
          </Link>
        </div>
      </header>

      {/* Optional 3-Minute Spoken Placement Invite Banner */}
      <PlacementInviteBanner
        initialVisible={Boolean(data.showPlacementInvite)}
        compact={Boolean(student.hasZeroProgress)}
      />

      {/* BAND 1 — Compact Horizontal Guided Lesson Banner */}
      <div className="today-band-1">
        <div className="today-unified-command-card">
          <section
            className="today-mission-hero"
            data-tour="today-mission-hero"
            aria-label="Today’s Guided Mission"
          >
            <div className="today-mission-identity-row">
              <div className="today-mission-coach">
                <SpeakUpCoachAvatar
                  size={56}
                  variant={
                    selectedSnapshot.unit.progressPct >= 100
                      ? 'celebrating'
                      : 'natural'
                  }
                  isSpeaking={false}
                />
                <span className="today-coach-caption">SpeakUp Coach</span>
              </div>

              <div className="today-mission-copy">
                <div className="today-mission-eyebrows">
                  {focusLesson ? (
                    <span className="today-hero-pill">
                      <span>
                        UP NEXT · UNIT {selectedSnapshot.unit.orderIndex} ·
                        LESSON {focusLesson.orderIndex} OF{' '}
                        {selectedSnapshot.lessons.length}
                      </span>
                    </span>
                  ) : null}

                  {focusLesson ? (
                    <span className="today-hero-pill is-mint mono">
                      <Mic size={13} aria-hidden="true" />
                      <span>{focusLesson.speakingMin} min speaking</span>
                    </span>
                  ) : null}

                  {focusLesson && completedStepsCount > 0 ? (
                    <span className="today-hero-pill is-mint mono">
                      {completedStepsCount}/5 steps done
                    </span>
                  ) : null}
                </div>

                <h2 className="today-mission-title">
                  {focusLesson ? focusLesson.title : selectedSnapshot.unit.title}
                </h2>

                <p className="today-mission-summary">{missionSummary}</p>
              </div>
            </div>

            {focusLesson ? (
              <div className="today-mission-actions">
                <Link
                  href={`/lessons/${focusLesson.id}`}
                  className="btn btn-primary today-hero-start-btn"
                >
                  <span>
                    {completedStepsCount > 0
                      ? 'Continue Lesson →'
                      : 'Start Lesson →'}
                  </span>
                </Link>
              </div>
            ) : null}
          </section>

          {/* Integrated Hero-Footer Quick Practice & Studio Strip */}
          <nav
            className="today-quick-launch-bar"
            aria-label="Quick practice shortcuts"
          >
            <Link
              href={`/speaking-studio?unit=${encodeURIComponent(selectedSnapshot.unit.id)}`}
              className="today-quick-chip"
            >
              <Mic size={14} aria-hidden="true" />
              <span>2-Min AI Voice Chat</span>
            </Link>
            <Link
              href={`/practice/vocabulary?unit=${encodeURIComponent(selectedSnapshot.unit.id)}`}
              className="today-quick-chip"
            >
              <Layers size={14} aria-hidden="true" />
              <span>Unit Vocabulary Deck</span>
            </Link>
            <Link href="/ielts" className="today-quick-chip">
              <GraduationCap size={14} aria-hidden="true" />
              <span>IELTS Band 7.5+ Studio</span>
            </Link>
          </nav>
        </div>
      </div>

      {/* BAND 2 — Full-Width Guided Lesson Unit Spine (100% Open Access) */}
      <div className="today-band-2">
        <section
          className="mualim-card today-lesson-spine-card"
          data-tour="today-lesson-spine"
        >
          <div className="today-card-head today-spine-head">
            <div style={{ minWidth: 0 }}>
              <div className="today-spine-eyebrow-row">
                <span className="badge badge-neutral mono">
                  {selectedSnapshot.unit.lessonsCompleted}/
                  {selectedSnapshot.unit.totalLessons} Lessons Mastered
                </span>
              </div>
              <h2 className="card-title" style={{ marginTop: '6px' }}>
                Unit {selectedSnapshot.unit.orderIndex}:{' '}
                {selectedSnapshot.unit.title}
              </h2>
            </div>

            <label
              className="today-unit-selector-wrap"
              data-tour="today-unit-selector"
            >
              <span className="today-unit-selector-tag" aria-hidden="true">
                <Compass size={16} />
                <span>UNIT</span>
              </span>
              <span className="sr-only">Select study unit</span>
              <select
                aria-label="Select study unit"
                className="today-unit-select"
                disabled={!isHydrated}
                value={selectedSnapshot.unit.id}
                onChange={(event) => handleSelectUnit(event.target.value)}
              >
                {snapshotsByStage.map((group) => (
                  <optgroup key={group.stage} label={`${group.stage} Stage`}>
                    {group.items.map((snap) => {
                      const suffix =
                        snap.unit.status === 'completed'
                          ? ' ✓'
                          : snap.unit.id === student.activeUnitId
                            ? ' ★ Current'
                            : '';
                      return (
                        <option key={snap.unit.id} value={snap.unit.id}>
                          Unit {snap.unit.orderIndex}: {snap.unit.title}
                          {suffix}
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
              </select>
              <span className="select-chevron-badge" aria-hidden="true">
                <ChevronDown size={19} strokeWidth={2.6} />
              </span>
            </label>
          </div>

          <div className="today-spine-list">
            {selectedSnapshot.lessons.map((lesson) => {
              const isCompleted = lesson.status === 'completed';
              const isNext =
                focusLesson !== null &&
                lesson.id === focusLesson.id &&
                !isCompleted;
              const rowState = isCompleted
                ? 'is-completed'
                : isNext
                  ? 'is-next'
                  : 'is-upcoming';

              const stepsDone = Math.min(
                5,
                Math.max(0, lesson.completedStepsCount)
              );
              const lessonTypeLabel = getLessonTypeLabel(lesson.lessonType);
              const isCollapsedExtra =
                !showAllLessons && !collapsedLessonIds.has(lesson.id);

              return (
                <article
                  key={lesson.id}
                  className={`today-spine-row ${rowState}${
                    isCollapsedExtra ? ' is-today-collapsed-extra' : ''
                  }`}
                >
                  <div className="today-spine-rail" aria-hidden="true">
                    <span className={`today-spine-orb ${rowState}`}>
                      {isCompleted ? (
                        <Check size={16} />
                      ) : (
                        `L${lesson.orderIndex}`
                      )}
                    </span>
                  </div>

                  <div className="today-spine-body">
                    <div className="today-spine-meta-top">
                      {isNext ? (
                        <span className="badge badge-teal">Up Next</span>
                      ) : null}
                      {lessonTypeLabel ? (
                        <span
                          className={`badge ${
                            lesson.lessonType === 'checkpoint'
                              ? 'badge-amber'
                              : 'badge-teal'
                          }`}
                        >
                          {lessonTypeLabel}
                        </span>
                      ) : null}
                      <span className="today-spine-time">
                        {lesson.speakingMin}m speaking · {lesson.totalMin}m total
                      </span>
                    </div>

                    <div className="today-spine-title">{lesson.title}</div>

                    <div className="today-spine-dots-row">
                      <div
                        className="today-step-dots"
                        aria-label={`${stepsDone} of 5 lesson steps completed`}
                      >
                        {[0, 1, 2, 3, 4].map((dotIdx) => (
                          <span
                            key={dotIdx}
                            className={`today-step-dot ${
                              dotIdx < stepsDone ? 'is-filled' : ''
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="today-step-count mono">
                        {stepsDone}/5 steps
                      </span>
                    </div>
                  </div>

                  <div className="today-spine-action">
                    <Link
                      href={`/lessons/${lesson.id}`}
                      className={`btn ${
                        isNext ? 'btn-outline-teal' : 'btn-secondary'
                      } btn-sm`}
                    >
                      {isCompleted
                        ? 'Review'
                        : isNext
                          ? stepsDone > 0
                            ? 'Continue'
                            : 'Open Steps'
                          : 'Start →'}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {selectedSnapshot.lessons.length > 3 ? (
            <button
              type="button"
              className="today-spine-expand-btn print-hide"
              aria-expanded={showAllLessons}
              onClick={() =>
                setExpandedUnitId((prev) =>
                  prev === selectedSnapshot.unit.id
                    ? null
                    : selectedSnapshot.unit.id
                )
              }
            >
              {showAllLessons
                ? 'Show Focused 3-Lesson View ▲'
                : `Show All ${selectedSnapshot.lessons.length} Lessons in Unit ${selectedSnapshot.unit.orderIndex} ▾`}
            </button>
          ) : null}

          {/* Bottom Unit Mastery Summary Footer */}
          <div className="today-spine-footer">
            <div className="today-spine-mastery-wrap">
              <div className="today-spine-mastery-head">
                <span className="today-spine-mastery-label">Unit Mastery</span>
                <span
                  className="today-spine-mastery-pct mono"
                  style={{ color: unitMasteryTone.textHex }}
                >
                  {selectedSnapshot.unit.progressPct}%
                </span>
              </div>
              <div
                className="progress-track today-spine-mastery-track"
                role="progressbar"
                aria-label={`Unit ${selectedSnapshot.unit.orderIndex} mastery`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={unitMasteryTone.clampedPct}
              >
                <div
                  className={unitMasteryTone.fillClass}
                  style={{ width: unitMasteryTone.barWidthCss }}
                />
              </div>
            </div>

            <Link
              href={`/units/${selectedSnapshot.unit.id}`}
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--teal-700)', flexShrink: 0 }}
            >
              Unit Classroom →
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
