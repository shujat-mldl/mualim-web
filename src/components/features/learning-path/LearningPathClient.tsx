'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Award, Compass, Lock, Map, ListTree } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import {
  getLessonStatus,
  getOverallPathProgressPct,
  getUnitProgressPct,
} from '@/lib/curriculum/progress-logic';
import type {
  CurriculumUnitMetadata,
  LessonProgressRecord,
  ProficiencyStage,
  UnitUnlockStatus,
} from '@/types/domain';

type StageFilter = 'All' | ProficiencyStage;
type ViewMode = 'roadmap' | 'structured';

const CANONICAL_STAGES: ProficiencyStage[] = [
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

const STAGE_FILTERS: StageFilter[] = ['All', ...CANONICAL_STAGES];

const STAGE_WORLD_META: Record<
  ProficiencyStage,
  { subtitle: string; themeClass: string }
> = {
  Foundation: {
    subtitle: 'Everyday greetings, routines, and clear spoken sentence patterns',
    themeClass: 'stage-world-foundation',
  },
  Developing: {
    subtitle: 'Stories, describing events, and confident school discussions',
    themeClass: 'stage-world-developing',
  },
  Intermediate: {
    subtitle: 'Explaining processes, viewpoints, and structured group presentations',
    themeClass: 'stage-world-intermediate',
  },
  Advanced: {
    subtitle: 'Persuasive debate, analytical discussion, and fluent delivery',
    themeClass: 'stage-world-advanced',
  },
};

interface LearningPathClientProps {
  units: CurriculumUnitMetadata[];
  progressByLessonId: Record<string, LessonProgressRecord>;
  unitStatuses: Record<string, UnitUnlockStatus>;
  currentStage: ProficiencyStage;
  activeUnitId: string;
  initialStageFilter: StageFilter;
  initialViewMode?: ViewMode;
}

export function LearningPathClient({
  units,
  progressByLessonId,
  unitStatuses,
  currentStage,
  activeUnitId,
  initialStageFilter,
  initialViewMode = 'roadmap',
}: LearningPathClientProps) {
  const router = useRouter();
  const [stageFilter, setStageFilter] =
    useState<StageFilter>(initialStageFilter);
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [lockedUnitTitle, setLockedUnitTitle] = useState<string | null>(null);

  // Sync stage filter & display mode on Browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const rawStage = params.get('stage');
      const nextStage: StageFilter = CANONICAL_STAGES.includes(
        rawStage as ProficiencyStage
      )
        ? (rawStage as ProficiencyStage)
        : 'All';
      const nextView: ViewMode =
        params.get('view') === 'structured' ? 'structured' : 'roadmap';
      setStageFilter(nextStage);
      setViewMode(nextView);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const visibleUnits = useMemo(() => {
    if (stageFilter === 'All') return units;
    return units.filter((u) => u.stage === stageFilter);
  }, [stageFilter, units]);

  const overallPct = useMemo(
    () => getOverallPathProgressPct(units, progressByLessonId),
    [progressByLessonId, units]
  );

  const completedUnitsCount = useMemo(
    () =>
      units.filter((u) => getUnitProgressPct(u, progressByLessonId) >= 100)
        .length,
    [progressByLessonId, units]
  );

  const stageGroups = useMemo(() => {
    return CANONICAL_STAGES.map((stage) => ({
      stage,
      units: visibleUnits.filter((u) => u.stage === stage),
    })).filter((group) => group.units.length > 0);
  }, [visibleUnits]);

  const checkpoint1Passed = useMemo(() => {
    const foundationalAndDeveloping = units.filter(
      (u) => u.stage === 'Foundation' || u.stage === 'Developing'
    );
    return (
      foundationalAndDeveloping.length > 0 &&
      foundationalAndDeveloping.every(
        (u) => getUnitProgressPct(u, progressByLessonId) >= 100
      )
    );
  }, [units, progressByLessonId]);

  const checkpoint2Passed = useMemo(() => {
    const intermediateUnits = units.filter((u) => u.stage === 'Intermediate');
    return (
      intermediateUnits.length > 0 &&
      intermediateUnits.every(
        (u) => getUnitProgressPct(u, progressByLessonId) >= 100
      )
    );
  }, [units, progressByLessonId]);

  function syncPathUrl(nextStage: StageFilter, nextView: ViewMode) {
    const params = new URLSearchParams();
    if (nextStage !== 'All') {
      params.set('stage', nextStage);
    }
    if (nextView === 'structured') {
      params.set('view', 'structured');
    }
    const query = params.toString();
    router.replace(query ? `/learning-path?${query}` : '/learning-path', {
      scroll: false,
    });
  }

  function handleStageFilterChange(nextStage: StageFilter) {
    setStageFilter(nextStage);
    syncPathUrl(nextStage, viewMode);
  }

  function handleViewModeChange(nextView: ViewMode) {
    setViewMode(nextView);
    syncPathUrl(stageFilter, nextView);
  }

  const miniRingR = 18;
  const miniRingCirc = 2 * Math.PI * miniRingR;

  return (
    <div className="world-map-shell">
      {/* Connected 4-Stage World Map Hero Card */}
      <section className="world-map-hero">
        <div className="world-map-hero-top">
          <Link
            href={`/dashboard?unit=${encodeURIComponent(activeUnitId)}`}
            className="lesson-node-link"
          >
            <Compass size={14} aria-hidden="true" />
            <span>{"← Today's Studio"}</span>
          </Link>

          <div
            className="segmented"
            role="group"
            aria-label="Learning Path Display Mode"
          >
            <button
              type="button"
              className={`segmented-btn ${viewMode === 'roadmap' ? 'active' : ''}`}
              aria-pressed={viewMode === 'roadmap'}
              onClick={() => handleViewModeChange('roadmap')}
            >
              <Map size={13} aria-hidden="true" />
              <span>Quest World Map</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${viewMode === 'structured' ? 'active' : ''}`}
              aria-pressed={viewMode === 'structured'}
              onClick={() => handleViewModeChange('structured')}
            >
              <ListTree size={13} aria-hidden="true" />
              <span>Structured Index</span>
            </button>
          </div>
        </div>

        <div className="world-map-hero-main">
          <div className="world-map-identity">
            <SpeakUpCoachAvatar size={72} variant="natural" />
            <div>
              <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#FFFFFF' }}>
                20-Unit Quest World Map
              </h1>
              <p
                style={{
                  fontSize: '13.5px',
                  color: '#CBD5E1',
                  marginTop: '4px',
                }}
              >
                One continuous English progression from Foundation to Advanced —
                jump into any unlocked unit or focus it in Today&apos;s Studio.
              </p>
            </div>
          </div>

          <div className="world-map-overall-box">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '6px',
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#A7F3D0',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Overall Path Mastery
              </span>
              <span
                className="mono"
                style={{ fontSize: '13px', fontWeight: 800, color: '#FFFFFF' }}
              >
                {overallPct}% · {completedUnitsCount}/{units.length} units
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="Overall 20-unit learning path mastery"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={overallPct}
              style={{ background: 'rgba(255, 255, 255, 0.16)' }}
            >
              <div
                className="progress-fill emerald"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Stage Filter Pill Bar synced with ?stage= */}
        <div
          className="world-map-stage-filters"
          role="group"
          aria-label="Filter by Proficiency Stage"
        >
          {STAGE_FILTERS.map((stage) => (
            <button
              key={stage}
              type="button"
              className={`world-stage-pill ${stageFilter === stage ? 'active' : ''}`}
              aria-pressed={stageFilter === stage}
              onClick={() => handleStageFilterChange(stage)}
            >
              {stage === 'All' ? 'All Stages' : stage}
              {stage === currentStage ? ' · Current' : ''}
            </button>
          ))}
        </div>
      </section>

      {viewMode === 'roadmap' ? (
        <div className="world-map-regions">
          {stageGroups.map((group) => {
            const meta = STAGE_WORLD_META[group.stage];
            const stageMasteredCount = group.units.filter(
              (u) => getUnitProgressPct(u, progressByLessonId) >= 100
            ).length;

            return (
              <Fragment key={group.stage}>
                <section
                  className={`world-map-stage-group ${meta.themeClass}`}
                  aria-label={`${group.stage} Stage units`}
                >
                  <div className="world-stage-banner">
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <h2
                          style={{
                            fontSize: '18px',
                            fontWeight: 800,
                            color: 'var(--ink-900)',
                          }}
                        >
                          {group.stage} Stage
                        </h2>
                        {group.stage === currentStage ? (
                          <span className="badge badge-teal">Current Stage</span>
                        ) : null}
                      </div>
                      <p
                        style={{
                          fontSize: '13px',
                          color: 'var(--ink-600)',
                          marginTop: '2px',
                        }}
                      >
                        {meta.subtitle}
                      </p>
                    </div>

                    <span className="badge badge-neutral mono">
                      {stageMasteredCount} / {group.units.length} mastered
                    </span>
                  </div>

                  {/* 2-Column Winding Quest Grid */}
                  <div className="quest-winding-grid">
                    {group.units.map((unit) => {
                      const status = unitStatuses[unit.id] ?? 'unlocked';
                      const isLocked = status === 'locked';
                      const isActive = status === 'active';
                      const isDone = status === 'completed';
                      const progressPct = getUnitProgressPct(
                        unit,
                        progressByLessonId
                      );
                      const ringOffset =
                        miniRingCirc - (progressPct / 100) * miniRingCirc;

                      return (
                        <article
                          key={unit.id}
                          className={`roadmap-node quest-unit-node ${status}`}
                        >
                          <div className="quest-node-top">
                            {/* Circular SVG Unit Mastery Ring */}
                            <svg
                              width="46"
                              height="46"
                              viewBox="0 0 46 46"
                              aria-hidden="true"
                              style={{ flexShrink: 0 }}
                            >
                              <circle
                                cx="23"
                                cy="23"
                                r={miniRingR}
                                fill="none"
                                stroke={isLocked ? '#CBD5E1' : '#E2E8F0'}
                                strokeWidth="4.5"
                              />
                              {!isLocked ? (
                                <circle
                                  cx="23"
                                  cy="23"
                                  r={miniRingR}
                                  fill="none"
                                  stroke={isDone ? '#149868' : '#0F766E'}
                                  strokeWidth="4.5"
                                  strokeLinecap="round"
                                  strokeDasharray={miniRingCirc.toFixed(1)}
                                  strokeDashoffset={ringOffset.toFixed(1)}
                                  transform="rotate(-90 23 23)"
                                />
                              ) : null}
                              <text
                                x="23"
                                y="27"
                                textAnchor="middle"
                                fontFamily="var(--font-ibm-plex-mono), monospace"
                                fontSize="11"
                                fontWeight="700"
                                fill={isLocked ? '#475569' : '#0F172A'}
                              >
                                {isDone ? '✓' : `U${unit.orderIndex}`}
                              </text>
                            </svg>

                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className="quest-node-badges">
                                <span
                                  className={`badge ${
                                    isActive
                                      ? 'badge-teal'
                                      : isDone
                                        ? 'badge-emerald'
                                        : 'badge-neutral'
                                  }`}
                                >
                                  Unit {unit.orderIndex} · {unit.stage}
                                </span>
                                <span
                                  className={`badge ${
                                    isActive
                                      ? 'badge-amber'
                                      : isDone
                                        ? 'badge-emerald'
                                        : 'badge-neutral'
                                  }`}
                                >
                                  {isDone
                                    ? 'Completed'
                                    : isActive
                                      ? 'Current Quest'
                                      : isLocked
                                        ? 'Locked'
                                        : 'Open'}
                                </span>
                              </div>

                              <h2
                                style={{
                                  fontSize: '16px',
                                  fontWeight: 800,
                                  color: 'var(--ink-900)',
                                  marginTop: '6px',
                                }}
                              >
                                {unit.title}
                              </h2>
                            </div>
                          </div>

                          <p
                            style={{
                              fontSize: '13px',
                              color: 'var(--ink-600)',
                              margin: 0,
                              lineHeight: 1.48,
                            }}
                          >
                            {unit.summary}
                          </p>

                          <div
                            style={{
                              fontSize: '12px',
                              color: 'var(--ink-500)',
                              fontWeight: 500,
                            }}
                          >
                            {unit.focusSkills} · {unit.speakingTargetMin} min
                            speaking
                          </div>

                          {/* 5 Connected Lesson Mini-Orbs (L1..L5) */}
                          <div
                            className="quest-lesson-orbs"
                            aria-label={`Lessons in Unit ${unit.orderIndex}`}
                          >
                            {unit.lessons.map((lesson, idx) => {
                              const completedSteps =
                                progressByLessonId[lesson.id]?.completedSteps ??
                                [];
                              const lessonStatus = isLocked
                                ? 'upcoming'
                                : getLessonStatus(lesson, completedSteps);
                              return (
                                <span
                                  key={lesson.id}
                                  className={`quest-lesson-orb ${lessonStatus} ${
                                    isLocked ? 'locked' : ''
                                  }`}
                                  title={`Lesson ${idx + 1}: ${lesson.title}`}
                                >
                                  {lessonStatus === 'completed'
                                    ? '✓'
                                    : `L${idx + 1}`}
                                </span>
                              );
                            })}
                          </div>

                          {isLocked ? (
                            <div
                              style={{
                                fontSize: '12px',
                                color: '#475569',
                                background: '#F8FAFC',
                                border: '1px solid #CBD5E1',
                                borderRadius: '9px',
                                padding: '8px 10px',
                                fontWeight: 500,
                              }}
                            >
                              Complete earlier units to unlock this{' '}
                              {unit.stage} quest.
                            </div>
                          ) : (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                              }}
                            >
                              <div
                                className="progress-track"
                                role="progressbar"
                                aria-label={`Unit ${unit.orderIndex}: ${unit.title} completion`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={progressPct}
                                style={{ flex: 1 }}
                              >
                                <div
                                  className={`progress-fill ${isDone ? 'emerald' : ''}`}
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                              <span
                                className="mono"
                                style={{
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  color: 'var(--ink-700)',
                                }}
                              >
                                {progressPct}%
                              </span>
                            </div>
                          )}

                          <div className="quest-node-actions">
                            {isLocked ? (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setLockedUnitTitle(unit.title)}
                              >
                                <Lock size={14} aria-hidden="true" />
                                <span>Locked</span>
                              </button>
                            ) : (
                              <>
                                <Link
                                  href={`/units/${unit.id}`}
                                  className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                                >
                                  {isActive
                                    ? 'Continue Unit →'
                                    : 'Open Unit Quest →'}
                                </Link>
                                <Link
                                  href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
                                  className="btn btn-ghost btn-sm"
                                  style={{ color: 'var(--teal-700)' }}
                                >
                                  Focus Today ↗
                                </Link>
                              </>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>

                {/* Stage Checkpoint 1 after Developing Stage */}
                {stageFilter === 'All' && group.stage === 'Developing' ? (
                  <div
                    className={`checkpoint-banner ${checkpoint1Passed ? 'passed' : ''}`}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        className={`badge ${checkpoint1Passed ? 'badge-emerald' : 'badge-teal'}`}
                      >
                        <Award size={14} aria-hidden="true" />
                        <span>
                          Stage Checkpoint 1 ·{' '}
                          {checkpoint1Passed ? 'Passed' : 'Upcoming'}
                        </span>
                      </span>
                      <span
                        style={{
                          fontSize: '13px',
                          color: checkpoint1Passed
                            ? 'var(--emerald-700)'
                            : 'var(--ink-700)',
                          fontWeight: 500,
                        }}
                      >
                        {checkpoint1Passed
                          ? 'Foundation & Developing Stages Complete — Unlocked Intermediate Quests'
                          : 'Complete Foundation & Developing units to cross Stage Checkpoint 1 smoothly.'}
                      </span>
                    </div>
                    <Link
                      href={
                        checkpoint1Passed
                          ? '/feedback/latest'
                          : `/units/${activeUnitId}`
                      }
                      className="btn btn-secondary btn-sm"
                    >
                      {checkpoint1Passed ? 'View Summary' : 'Go to Active Unit'}
                    </Link>
                  </div>
                ) : null}

                {/* Stage Checkpoint 2 after Intermediate Stage */}
                {stageFilter === 'All' && group.stage === 'Intermediate' ? (
                  <div
                    className={`checkpoint-banner ${checkpoint2Passed ? 'passed' : ''}`}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        className={`badge ${checkpoint2Passed ? 'badge-emerald' : 'badge-neutral'}`}
                      >
                        {checkpoint2Passed ? (
                          <Award size={14} aria-hidden="true" />
                        ) : (
                          <Lock size={14} aria-hidden="true" />
                        )}
                        <span>
                          Stage Checkpoint 2 ·{' '}
                          {checkpoint2Passed
                            ? 'Passed'
                            : 'Unlocks Advanced Stage'}
                        </span>
                      </span>
                      <span
                        style={{
                          fontSize: '13px',
                          color: checkpoint2Passed
                            ? 'var(--emerald-700)'
                            : 'var(--ink-700)',
                        }}
                      >
                        {checkpoint2Passed
                          ? 'Intermediate Stage Complete — Advanced Quests Unlocked'
                          : 'Finish Intermediate units to unlock Analytical Reading & Debate quests.'}
                      </span>
                    </div>
                    <Link
                      href={`/units/${activeUnitId}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Go to Active Unit
                    </Link>
                  </div>
                ) : null}
              </Fragment>
            );
          })}
        </div>
      ) : (
        /* Structured Index Syllabus View */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {visibleUnits.map((unit) => {
            const status = unitStatuses[unit.id] ?? 'unlocked';
            const isLocked = status === 'locked';
            const isActive = status === 'active';
            const isDone = status === 'completed';
            const progressPct = getUnitProgressPct(unit, progressByLessonId);

            return (
              <article
                key={unit.id}
                className="mualim-card"
                style={{
                  padding: '20px',
                  ...(isLocked
                    ? {
                        background: '#F8FAFC',
                        borderStyle: 'dashed',
                        borderColor: '#CBD5E1',
                      }
                    : {}),
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '16px',
                    flexWrap: 'wrap',
                    paddingBottom: '14px',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                        marginBottom: '5px',
                      }}
                    >
                      <span
                        className={`badge ${
                          isActive
                            ? 'badge-teal'
                            : isDone
                              ? 'badge-emerald'
                              : 'badge-neutral'
                        }`}
                      >
                        Unit {unit.orderIndex} · {unit.stage}
                      </span>
                      <span
                        style={{ fontSize: '12.5px', color: 'var(--ink-500)' }}
                      >
                        {unit.focusSkills} · {unit.speakingTargetMin} min
                        speaking
                      </span>
                    </div>
                    <h2 style={{ fontSize: '17px', fontWeight: 800 }}>
                      {unit.title}
                    </h2>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ width: '110px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '11.5px',
                          marginBottom: '4px',
                        }}
                      >
                        <span style={{ color: 'var(--ink-500)' }}>
                          Progress
                        </span>
                        <strong className="mono">{progressPct}%</strong>
                      </div>
                      <div
                        className="progress-track"
                        role="progressbar"
                        aria-label={`Unit ${unit.orderIndex}: ${unit.title} completion`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={progressPct}
                      >
                        <div
                          className={`progress-fill ${progressPct === 100 ? 'emerald' : ''}`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    {isLocked ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setLockedUnitTitle(unit.title)}
                      >
                        <Lock size={14} aria-hidden="true" />
                        <span>Locked</span>
                      </button>
                    ) : (
                      <>
                        <Link
                          href={`/units/${unit.id}`}
                          className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                        >
                          {isActive ? 'Continue Unit →' : 'Open Unit'}
                        </Link>
                        <Link
                          href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
                          className="btn btn-ghost btn-sm"
                          style={{ color: 'var(--teal-700)' }}
                        >
                          Focus Today ↗
                        </Link>
                      </>
                    )}
                  </div>
                </div>

                {isLocked ? (
                  <p
                    style={{
                      fontSize: '13px',
                      color: '#475569',
                      marginTop: '12px',
                      fontWeight: 500,
                    }}
                  >
                    Complete preceding units and pass the Stage Checkpoint to
                    unlock this unit’s objectives and lessons.
                  </p>
                ) : (
                  <div
                    className="grid-12"
                    style={{ marginTop: '14px', gap: '18px' }}
                  >
                    <div className="col-5">
                      <div
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          color: 'var(--teal-700)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          marginBottom: '8px',
                        }}
                      >
                        Learning Objectives
                      </div>
                      <ul
                        style={{
                          margin: 0,
                          paddingLeft: '18px',
                          fontSize: '13px',
                          color: 'var(--ink-700)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        {unit.objectives.map((objective) => (
                          <li key={objective}>{objective}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="col-7">
                      <div
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          color: 'var(--ink-500)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          marginBottom: '8px',
                        }}
                      >
                        Lessons ({unit.lessons.length})
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        {unit.lessons.map((lesson, idx) => {
                          const completedSteps =
                            progressByLessonId[lesson.id]?.completedSteps ?? [];
                          const lessonStatus = getLessonStatus(
                            lesson,
                            completedSteps
                          );
                          return (
                            <div
                              key={lesson.id}
                              className="list-item-row"
                              style={{
                                marginBottom: 0,
                                padding: '9px 12px',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  minWidth: 0,
                                }}
                              >
                                <span
                                  style={{
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    color:
                                      lessonStatus === 'completed'
                                        ? 'var(--emerald-700)'
                                        : lessonStatus === 'active'
                                          ? 'var(--teal-700)'
                                          : 'var(--ink-400)',
                                  }}
                                >
                                  {lessonStatus === 'completed'
                                    ? '✓'
                                    : lessonStatus === 'active'
                                      ? '●'
                                      : `${idx + 1}.`}
                                </span>
                                <div style={{ minWidth: 0 }}>
                                  <div
                                    style={{
                                      fontWeight: 600,
                                      fontSize: '13px',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {lesson.title}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: '11.5px',
                                      color: 'var(--ink-500)',
                                    }}
                                  >
                                    {lesson.speakingMin} min speaking ·{' '}
                                    {lesson.totalMin} min total
                                  </div>
                                </div>
                              </div>

                              <Link
                                href={`/lessons/${lesson.id}`}
                                className="btn btn-secondary btn-sm"
                              >
                                {lessonStatus === 'completed'
                                  ? '✓ Review'
                                  : lessonStatus === 'active'
                                    ? '● Continue'
                                    : 'Start'}
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(lockedUnitTitle)}
        title="How to Unlock This Unit"
        onClose={() => setLockedUnitTitle(null)}
      >
        <p>
          <strong>{lockedUnitTitle}</strong> unlocks automatically once you
          complete all lessons in the preceding unit along your Learning Path.
        </p>
      </Modal>
    </div>
  );
}
