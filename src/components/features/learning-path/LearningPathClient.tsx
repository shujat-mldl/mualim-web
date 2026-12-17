'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  BookOpen,
  Compass,
  GraduationCap,
  Layers,
  ListTree,
  Map,
  Mic,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import {
  getLessonStatus,
  getOverallPathProgressPct,
  getUnitProgressPct,
} from '@/lib/curriculum/progress-logic';
import { getProgressTone } from '@/lib/ui/progress-tone';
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
  { subtitle: string; themeClass: string; headingColor: string }
> = {
  Foundation: {
    subtitle: 'Everyday greetings, routines, and clear spoken sentence patterns',
    themeClass: 'stage-world-foundation',
    headingColor: '#065F46',
  },
  Developing: {
    subtitle: 'Stories, describing events, and confident school discussions',
    themeClass: 'stage-world-developing',
    headingColor: '#115E59',
  },
  Intermediate: {
    subtitle: 'Explaining processes, viewpoints, and structured group presentations',
    themeClass: 'stage-world-intermediate',
    headingColor: '#9A3412',
  },
  Advanced: {
    subtitle: 'Persuasive debate, analytical discussion, and fluent delivery',
    themeClass: 'stage-world-advanced',
    headingColor: '#831843',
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
  const heroRingR = 21;
  const heroRingCirc = 2 * Math.PI * heroRingR;
  const overallTone = getProgressTone(overallPct);
  const heroRingOffset =
    heroRingCirc - (overallTone.ringEffectivePct / 100) * heroRingCirc;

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
            data-tour="world-view-toggle"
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
            <SpeakUpCoachAvatar size={74} variant="natural" />
            <div
              className="world-map-identity-copy"
              style={{ minWidth: 0, flex: 1 }}
            >
              <span className="hero-eyebrow-pill">
                OPEN-ACCESS FLUENCY MAP · 4 STAGES
              </span>
              <h1 className="world-map-hero-title">
                {units.length}-Unit Quest World Map
              </h1>
              <p className="world-map-hero-subtitle">
                All {units.length} units across Foundation, Developing,
                Intermediate, and Advanced are open — master these quests to
                build fluent command and proceed to the IELTS Band 7.5+ Studio
                (or explore IELTS anytime!).
              </p>
            </div>
          </div>

          <div className="world-map-overall-box">
            <div className="world-map-overall-top">
              <svg
                width="52"
                height="52"
                viewBox="0 0 52 52"
                aria-hidden="true"
                style={{ flexShrink: 0 }}
              >
                <circle
                  cx="26"
                  cy="26"
                  r={heroRingR}
                  fill="none"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="5"
                />
                <circle
                  cx="26"
                  cy="26"
                  r={heroRingR}
                  fill="none"
                  stroke={overallTone.ringStrokeHex}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={heroRingCirc}
                  strokeDashoffset={heroRingOffset}
                  transform="rotate(-90 26 26)"
                />
                <text
                  x="26"
                  y="30"
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="800"
                  fill="#FFFFFF"
                  className="mono"
                >
                  {overallPct}%
                </text>
              </svg>

              <div style={{ minWidth: 0, flex: 1 }}>
                <span className="world-map-overall-kicker">
                  Overall Path Mastery
                </span>
                <div className="world-map-overall-stat mono">
                  {completedUnitsCount}/{units.length} units mastered
                </div>
              </div>
            </div>

            <div
              className="progress-track"
              role="progressbar"
              aria-label={`Overall ${units.length}-unit learning path mastery`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={overallPct}
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                borderColor: 'rgba(255, 255, 255, 0.28)',
              }}
            >
              <div
                className={overallTone.fillClass}
                style={{ width: overallTone.barWidthCss }}
              />
            </div>
          </div>
        </div>

        {/* Next Milestone IELTS Progression Strip */}
        <div className="world-map-ielts-bridge-strip">
          <div className="world-map-ielts-bridge-copy">
            <Sparkles size={15} aria-hidden="true" />
            <span>
              <strong>Next Milestone After Unit 24:</strong> Full IELTS Academic
              &amp; General Training Prep (40 Lessons · AI Examiners · 165m
              Mocks)
            </span>
          </div>
          <Link href="/ielts" className="world-ielts-hero-pill">
            <GraduationCap size={14} aria-hidden="true" />
            <span>Explore IELTS Studio (Band 7.5+) →</span>
          </Link>
        </div>

        {/* Stage Filter Pill Bar synced with ?stage= */}
        <div
          className="world-map-stage-filters"
          data-tour="world-stage-filters"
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
                          gap: '12px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <h2
                          style={{
                            fontSize: '24px',
                            fontWeight: 800,
                            color: meta.headingColor,
                            letterSpacing: '-0.02em',
                          }}
                        >
                          {group.stage} Stage
                        </h2>
                        {group.stage === currentStage ? (
                          <span className="badge badge-current-stage">
                            Current Stage
                          </span>
                        ) : null}
                      </div>
                      <p
                        style={{
                          fontSize: '15.5px',
                          color: '#334155',
                          fontWeight: 500,
                          marginTop: '4px',
                        }}
                      >
                        {meta.subtitle}
                      </p>
                    </div>

                    <span
                      className="badge badge-neutral mono"
                      style={{
                        fontSize: '14px',
                        fontWeight: 800,
                        padding: '6px 14px',
                        color: '#0F172A',
                        borderWidth: '1.5px',
                      }}
                    >
                      {stageMasteredCount} of {group.units.length} Units Completed
                    </span>
                  </div>

                  {/* 2-Column Winding Quest Grid */}
                  <div className="quest-winding-grid">
                    {group.units.map((unit) => {
                      const rawStatus = unitStatuses[unit.id] ?? 'unlocked';
                      const status =
                        rawStatus === 'locked' ? 'unlocked' : rawStatus;
                      const isActive = status === 'active';
                      const isDone = status === 'completed';
                      const progressPct = getUnitProgressPct(
                        unit,
                        progressByLessonId
                      );
                      const unitTone = getProgressTone(progressPct);
                      const ringOffset =
                        miniRingCirc -
                        (unitTone.ringEffectivePct / 100) * miniRingCirc;

                      return (
                        <article
                          key={unit.id}
                          className={`roadmap-node quest-unit-node ${status}`}
                          data-tour={
                            isActive ? 'world-active-quest' : undefined
                          }
                        >
                          <div className="quest-node-top">
                            {/* Circular SVG Unit Mastery Ring */}
                            <svg
                              width="54"
                              height="54"
                              viewBox="0 0 46 46"
                              aria-hidden="true"
                              style={{ flexShrink: 0 }}
                            >
                              <circle
                                cx="23"
                                cy="23"
                                r={miniRingR}
                                fill="none"
                                stroke={unitTone.ringTrackHex}
                                strokeWidth="5"
                              />
                              <circle
                                cx="23"
                                cy="23"
                                r={miniRingR}
                                fill="none"
                                stroke={unitTone.ringStrokeHex}
                                strokeWidth="5"
                                strokeLinecap="round"
                                strokeDasharray={miniRingCirc.toFixed(1)}
                                strokeDashoffset={ringOffset.toFixed(1)}
                                transform="rotate(-90 23 23)"
                              />
                              <text
                                x="23"
                                y="27"
                                textAnchor="middle"
                                fontFamily="var(--font-ibm-plex-mono), monospace"
                                fontSize="11.5"
                                fontWeight="800"
                                fill={unitTone.textHex}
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
                                      ? 'badge-current-quest'
                                      : isDone
                                        ? 'badge-emerald'
                                        : 'badge-teal'
                                  }`}
                                >
                                  {isDone
                                    ? 'Completed ★'
                                    : isActive
                                      ? 'Current Quest'
                                      : 'Open Quest'}
                                </span>
                              </div>

                              <h2
                                style={{
                                  fontSize: '21px',
                                  fontWeight: 800,
                                  color: '#09111E',
                                  marginTop: '7px',
                                  lineHeight: 1.24,
                                }}
                              >
                                {unit.title}
                              </h2>
                            </div>
                          </div>

                          <p
                            style={{
                              fontSize: '15.5px',
                              color: '#1E293B',
                              margin: 0,
                              lineHeight: 1.54,
                            }}
                          >
                            {unit.summary}
                          </p>

                          <div
                            style={{
                              fontSize: '14px',
                              color: '#334155',
                              fontWeight: 600,
                            }}
                          >
                            {unit.focusSkills} · {unit.speakingTargetMin} min
                            speaking
                          </div>

                          {/* 5 Connected Lesson Orbs (Lessons 1..5) */}
                          <div
                            className="quest-lesson-orbs"
                            aria-label={`Lessons in Unit ${unit.orderIndex}`}
                          >
                            {unit.lessons.map((lesson, idx) => {
                              const completedSteps =
                                progressByLessonId[lesson.id]?.completedSteps ??
                                [];
                              const lessonStatus = getLessonStatus(
                                lesson,
                                completedSteps
                              );
                              const orbTitle =
                                lessonStatus === 'completed'
                                  ? `Lesson ${idx + 1} Completed: ${lesson.title}`
                                  : lessonStatus === 'active'
                                    ? `Lesson ${idx + 1} In Progress: ${lesson.title}`
                                    : `Lesson ${idx + 1}: ${lesson.title}`;
                              return (
                                <span
                                  key={lesson.id}
                                  className={`quest-lesson-orb ${lessonStatus}`}
                                  title={orbTitle}
                                >
                                  {`L${idx + 1}`}
                                </span>
                              );
                            })}
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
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
                                className={unitTone.fillClass}
                                style={{ width: unitTone.barWidthCss }}
                              />
                            </div>
                            <span
                              className="mono"
                              style={{
                                fontSize: '14.5px',
                                fontWeight: 800,
                                color: unitTone.textHex,
                                minWidth: '40px',
                                textAlign: 'right',
                              }}
                            >
                              {progressPct}%
                            </span>
                          </div>

                          <div className="quest-node-actions">
                            <Link
                              href={`/units/${unit.id}`}
                              className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                            >
                              {isActive
                                ? 'Continue Unit →'
                                : isDone
                                  ? 'Review Unit ★'
                                  : 'Play Unit Quest →'}
                            </Link>
                            <Link
                              href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
                              className="btn btn-ghost btn-sm"
                              style={{ color: 'var(--teal-700)' }}
                            >
                              Focus Today ↗
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>

                {/* Stage Checkpoint 1 Mastery Trophy Milestone */}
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
                        className={`badge ${checkpoint1Passed ? 'badge-emerald' : 'badge-amber'}`}
                      >
                        <Trophy size={14} aria-hidden="true" />
                        <span>
                          Stage Checkpoint 1 Trophy ·{' '}
                          {checkpoint1Passed ? 'Earned ★' : 'Milestone'}
                        </span>
                      </span>
                      <span
                        style={{
                          fontSize: '15px',
                          color: checkpoint1Passed
                            ? 'var(--emerald-700)'
                            : 'var(--ink-900)',
                          fontWeight: 600,
                        }}
                      >
                        {checkpoint1Passed
                          ? 'Foundation & Developing Stages Mastered — Stage Checkpoint 1 Trophy Earned!'
                          : 'Master all Foundation & Developing units to earn the Stage Checkpoint 1 Trophy!'}
                      </span>
                    </div>
                    <Link
                      href={
                        checkpoint1Passed
                          ? '/progress'
                          : `/units/${activeUnitId}`
                      }
                      className="btn btn-secondary btn-sm"
                    >
                      {checkpoint1Passed ? 'View Trophy Passport' : 'Go to Active Unit'}
                    </Link>
                  </div>
                ) : null}

                {/* Stage Checkpoint 2 Mastery Trophy Milestone */}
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
                        className={`badge ${checkpoint2Passed ? 'badge-emerald' : 'badge-amber'}`}
                      >
                        <Award size={14} aria-hidden="true" />
                        <span>
                          Stage Checkpoint 2 Trophy ·{' '}
                          {checkpoint2Passed ? 'Earned ★' : 'Milestone'}
                        </span>
                      </span>
                      <span
                        style={{
                          fontSize: '15px',
                          color: checkpoint2Passed
                            ? 'var(--emerald-700)'
                            : 'var(--ink-900)',
                          fontWeight: 600,
                        }}
                      >
                        {checkpoint2Passed
                          ? 'Intermediate Stage Mastered — Stage Checkpoint 2 Trophy Earned!'
                          : 'Master all Intermediate units to earn the Stage Checkpoint 2 Trophy!'}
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
            const rawStatus = unitStatuses[unit.id] ?? 'unlocked';
            const status = rawStatus === 'locked' ? 'unlocked' : rawStatus;
            const isActive = status === 'active';
            const isDone = status === 'completed';
            const progressPct = getUnitProgressPct(unit, progressByLessonId);
            const unitTone = getProgressTone(progressPct);

            return (
              <article
                key={unit.id}
                className="mualim-card"
                style={{ padding: '22px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '16px',
                    flexWrap: 'wrap',
                    paddingBottom: '14px',
                    borderBottom: '2px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                        marginBottom: '6px',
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
                        style={{
                          fontSize: '13.5px',
                          color: 'var(--ink-500)',
                          fontWeight: 600,
                        }}
                      >
                        {unit.focusSkills} · {unit.speakingTargetMin} min
                        speaking
                      </span>
                    </div>
                    <h2 style={{ fontSize: '19px', fontWeight: 800 }}>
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
                    <div style={{ width: '136px' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '13px',
                          marginBottom: '5px',
                        }}
                      >
                        <span style={{ color: 'var(--ink-500)', fontWeight: 600 }}>
                          Progress
                        </span>
                        <strong
                          className="mono"
                          style={{ color: unitTone.textHex }}
                        >
                          {progressPct}%
                        </strong>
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
                          className={unitTone.fillClass}
                          style={{ width: unitTone.barWidthCss }}
                        />
                      </div>
                    </div>

                    <Link
                      href={`/units/${unit.id}`}
                      className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                    >
                      {isActive
                        ? 'Continue Unit →'
                        : isDone
                          ? 'Review Unit ★'
                          : 'Play Unit Quest →'}
                    </Link>
                    <Link
                      href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--teal-700)' }}
                    >
                      Focus Today ↗
                    </Link>
                  </div>
                </div>

                <div
                  className="grid-12"
                  style={{ marginTop: '14px', gap: '18px' }}
                >
                  <div className="col-5">
                    <div
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 800,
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
                        fontSize: '14.5px',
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
                        fontSize: '12.5px',
                        fontWeight: 800,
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
                              padding: '10px 14px',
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
                                  fontSize: '13px',
                                  fontWeight: 800,
                                  color:
                                    lessonStatus === 'completed'
                                      ? 'var(--emerald-700)'
                                      : lessonStatus === 'active'
                                        ? 'var(--teal-700)'
                                        : 'var(--ink-500)',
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
                                    fontWeight: 700,
                                    fontSize: '14.5px',
                                    color: 'var(--ink-900)',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {lesson.title}
                                </div>
                                <div
                                  style={{
                                    fontSize: '12.5px',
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
                                  : 'Start →'}
                            </Link>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Post-Unit-24 IELTS Preparation Studio Grand Finale Showcase (Open Access) */}
      <section
        className="mualim-card ielts-pathway-launch-card"
        aria-label="Post-Unit-24 IELTS Preparation Studio"
      >
        <div className="ielts-finale-top-row">
          <div className="ielts-pathway-launch-badges">
            <span className="ielts-finale-ribbon-badge">
              <Trophy size={14} aria-hidden="true" />
              <span>
                POST-UNIT-24 CAPSTONE DESTINATION · 100% OPEN ACCESS
              </span>
            </span>
            <span className="ielts-finale-progress-pill mono">
              {completedUnitsCount} / {units.length} Core Units Mastered
            </span>
            <span className="ielts-finale-track-pill">
              <GraduationCap size={14} aria-hidden="true" />
              <span>Academic &amp; General Training</span>
            </span>
          </div>
        </div>

        <div className="ielts-finale-hero-copy">
          <h2 className="ielts-pathway-launch-title">
            Proceed to Global Exam Mastery: IELTS Band 6.0 → 7.5+ Preparation
            Studio
          </h2>
          <p className="ielts-pathway-launch-note">
            Completing Units 1–24 powers effortless Band 7.5+ execution — yet
            all 8 IELTS modules (M1–M8) are 100% open today, complete with
            1-Click Spiral Foundation Bridges straight back to any core unit
            whenever you want a targeted grammar or speaking refresher.
          </p>
        </div>

        <div className="ielts-finale-feature-grid">
          <div className="ielts-finale-feature-tile">
            <span className="ielts-finale-feature-icon" aria-hidden="true">
              <BookOpen size={18} />
            </span>
            <div className="ielts-finale-feature-body">
              <strong className="ielts-finale-feature-heading">
                40 5-Stage Interactive Lessons (M1–M6)
              </strong>
              <p>
                Verbatim Reading proof-spans, dual-chart SVG Writing,
                single-play Orpheus Listening &amp; 3-Part Speaking.
              </p>
            </div>
          </div>

          <div className="ielts-finale-feature-tile">
            <span className="ielts-finale-feature-icon" aria-hidden="true">
              <Mic size={18} />
            </span>
            <div className="ielts-finale-feature-body">
              <strong className="ielts-finale-feature-heading">
                AI Writing &amp; Live 3-Part Speaking Examiners
              </strong>
              <p>
                Official 4-criterion Band scoring (TA/TR · CC · LR · GRA · FC ·
                P) with anti-cliché coaching.
              </p>
            </div>
          </div>

          <div className="ielts-finale-feature-tile">
            <span className="ielts-finale-feature-icon" aria-hidden="true">
              <Layers size={18} />
            </span>
            <div className="ielts-finale-feature-body">
              <strong className="ielts-finale-feature-heading">
                12 Global Idea &amp; Band-7.5+ Collocation Vaults (M7)
              </strong>
              <p>
                72 upgraded academic collocations, 48 balanced thesis debates
                &amp; Nastaliq Urdu support.
              </p>
            </div>
          </div>

          <div className="ielts-finale-feature-tile">
            <span className="ielts-finale-feature-icon" aria-hidden="true">
              <Trophy size={18} />
            </span>
            <div className="ielts-finale-feature-body">
              <strong className="ielts-finale-feature-heading">
                Full 165m Mock Exams &amp; Spaced Recall Vault (M8)
              </strong>
              <p>
                Official .25/.75 9-Band Test Report Form, 4 One-Skill Retakes
                &amp; 1d→3d→7d→14d memory ladder.
              </p>
            </div>
          </div>
        </div>

        <div className="ielts-finale-cta-row">
          <Link
            href="/ielts"
            className="btn btn-primary ielts-finale-primary-cta"
          >
            <GraduationCap size={17} aria-hidden="true" />
            <span>Launch IELTS Band 7.5+ Studio →</span>
          </Link>
          <Link
            href="/ielts/simulations/ielts-m8-s1"
            className="btn btn-secondary ielts-finale-secondary-cta"
          >
            <Trophy size={16} aria-hidden="true" />
            <span>Open Spaced Recall &amp; Mock Arena →</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
