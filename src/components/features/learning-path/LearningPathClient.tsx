'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  ListTree,
  Mic,
  Target,
  Trophy,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import {
  getLessonStatus,
  getOverallPathProgressPct,
  getUnitProgressPct,
} from '@/lib/curriculum/progress-logic';
import { subscribeOpenContextualGuide } from '@/lib/events/student-events';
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

function getStructuredLessonBadge(
  lessonType: 'standard' | 'roleplay' | 'checkpoint'
): {
  label: string;
  badgeClass: string;
} {
  if (lessonType === 'checkpoint') {
    return { label: 'Unit Checkpoint', badgeClass: 'badge-amber' };
  }
  if (lessonType === 'roleplay') {
    return { label: 'Roleplay', badgeClass: 'badge-teal' };
  }
  return { label: 'Standard', badgeClass: 'badge-neutral' };
}

export function resolveStageActiveUnit(
  stageUnits: CurriculumUnitMetadata[],
  progressByLessonId: Record<string, LessonProgressRecord>
): CurriculumUnitMetadata | undefined {
  if (stageUnits.length === 0) return undefined;
  const ordered = [...stageUnits].sort((a, b) => a.orderIndex - b.orderIndex);
  const inProgress = ordered.find((unit) => {
    const pct = getUnitProgressPct(unit, progressByLessonId);
    return pct > 0 && pct < 100;
  });
  if (inProgress) return inProgress;
  const firstIncomplete = ordered.find(
    (unit) => getUnitProgressPct(unit, progressByLessonId) < 100
  );
  return firstIncomplete ?? ordered[0];
}

function getFocusedStageUnitIds(
  stageUnits: CurriculumUnitMetadata[],
  unitStatuses: Record<string, UnitUnlockStatus>,
  stageActiveUnit: CurriculumUnitMetadata | undefined
): Set<string> {
  if (stageUnits.length <= 2) {
    return new Set(stageUnits.map((u) => u.id));
  }
  const activeIdx = stageUnits.findIndex(
    (u) => (unitStatuses[u.id] ?? 'unlocked') === 'active'
  );
  const resolvedIdx =
    activeIdx >= 0
      ? activeIdx
      : stageActiveUnit
        ? Math.max(
            0,
            stageUnits.findIndex((u) => u.id === stageActiveUnit.id)
          )
        : 0;
  if (resolvedIdx <= 1) {
    return new Set(stageUnits.slice(0, 2).map((u) => u.id));
  }
  const focusUnit = stageUnits[resolvedIdx];
  const neighborUnit =
    stageUnits[resolvedIdx + 1] ?? stageUnits[resolvedIdx - 1];
  const ids = new Set<string>();
  if (focusUnit) ids.add(focusUnit.id);
  if (neighborUnit) ids.add(neighborUnit.id);
  return ids;
}

interface LearningPathClientProps {
  units: CurriculumUnitMetadata[];
  progressByLessonId: Record<string, LessonProgressRecord>;
  unitStatuses: Record<string, UnitUnlockStatus>;
  currentStage: ProficiencyStage;
  activeUnitId: string;
  initialStageFilter: StageFilter;
  initialViewMode?: ViewMode;
  placementCompleted?: boolean;
  isStaff?: boolean;
}

export function LearningPathClient({
  units,
  progressByLessonId,
  unitStatuses,
  currentStage,
  activeUnitId,
  initialStageFilter,
  initialViewMode = 'roadmap',
  placementCompleted = true,
  isStaff = false,
}: LearningPathClientProps) {
  const router = useRouter();
  const [stageFilter, setStageFilter] =
    useState<StageFilter>(initialStageFilter);
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const defaultExpandedStage: ProficiencyStage =
    initialStageFilter === 'All' ? currentStage : initialStageFilter;
  const [expandedStages, setExpandedStages] = useState<
    Record<ProficiencyStage, boolean>
  >(() => ({
    Foundation: defaultExpandedStage === 'Foundation',
    Developing: defaultExpandedStage === 'Developing',
    Intermediate: defaultExpandedStage === 'Intermediate',
    Advanced: defaultExpandedStage === 'Advanced',
  }));
  const [showAllUnitsByStage, setShowAllUnitsByStage] = useState<
    Record<ProficiencyStage, boolean>
  >({
    Foundation: false,
    Developing: false,
    Intermediate: false,
    Advanced: false,
  });
  const [expandedStructuredUnits, setExpandedStructuredUnits] = useState<
    Record<string, boolean>
  >(() => ({ [activeUnitId]: true }));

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
      if (nextStage !== 'All') {
        setExpandedStages((prev) => ({ ...prev, [nextStage]: true }));
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Auto-expand the active stage when the Spotlight Tour opens or ?onboarding=1 is present
  useEffect(() => {
    const expandCurrentForTour = () => {
      setExpandedStages((prev) =>
        prev[currentStage] ? prev : { ...prev, [currentStage]: true }
      );
    };

    let rafId: number | null = null;
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('onboarding') === '1'
    ) {
      rafId = window.requestAnimationFrame(expandCurrentForTour);
    }

    const unsubGuide = subscribeOpenContextualGuide((detail) => {
      if (!detail.routeKey || detail.routeKey === 'learning-path') {
        expandCurrentForTour();
      }
    });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      unsubGuide();
    };
  }, [currentStage]);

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
    const params = new URLSearchParams(
      typeof window !== 'undefined' ? window.location.search : ''
    );
    if (nextStage !== 'All') {
      params.set('stage', nextStage);
    } else {
      params.delete('stage');
    }
    if (nextView === 'structured') {
      params.set('view', 'structured');
    } else {
      params.delete('view');
    }
    const query = params.toString();
    router.replace(query ? `/learning-path?${query}` : '/learning-path', {
      scroll: false,
    });
  }

  function handleStageFilterChange(nextStage: StageFilter) {
    setStageFilter(nextStage);
    if (nextStage !== 'All') {
      setExpandedStages((prev) => ({ ...prev, [nextStage]: true }));
    } else {
      setExpandedStages({
        Foundation: currentStage === 'Foundation',
        Developing: currentStage === 'Developing',
        Intermediate: currentStage === 'Intermediate',
        Advanced: currentStage === 'Advanced',
      });
    }
    syncPathUrl(nextStage, viewMode);
  }

  function handleViewModeChange(nextView: ViewMode) {
    setViewMode(nextView);
    syncPathUrl(stageFilter, nextView);
  }

  function toggleStage(stage: ProficiencyStage) {
    setExpandedStages((prev) => ({
      ...prev,
      [stage]: !prev[stage],
    }));
  }

  function toggleShowAllStageUnits(stage: ProficiencyStage) {
    setShowAllUnitsByStage((prev) => ({
      ...prev,
      [stage]: !prev[stage],
    }));
  }

  function toggleStructuredUnit(unitId: string) {
    setExpandedStructuredUnits((prev) => ({
      ...prev,
      [unitId]: !prev[unitId],
    }));
  }

  const allVisibleStagesExpanded =
    stageGroups.length > 0 &&
    stageGroups.every((group) => expandedStages[group.stage]);

  function handleToggleAllStages() {
    const targetOpen = !allVisibleStagesExpanded;
    setExpandedStages((prev) => {
      const next = { ...prev };
      for (const group of stageGroups) {
        next[group.stage] = targetOpen;
      }
      return next;
    });
    setShowAllUnitsByStage({
      Foundation: targetOpen,
      Developing: targetOpen,
      Intermediate: targetOpen,
      Advanced: targetOpen,
    });
  }

  const miniRingR = 18;
  const miniRingCirc = 2 * Math.PI * miniRingR;
  const stageRingR = 19;
  const stageRingCirc = 2 * Math.PI * stageRingR;
  const heroRingR = 21;
  const heroRingCirc = 2 * Math.PI * heroRingR;
  const overallTone = getProgressTone(overallPct);
  const heroRingOffset =
    heroRingCirc - (overallTone.ringEffectivePct / 100) * heroRingCirc;
  const activeUnitMeta =
    units.find((u) => u.id === activeUnitId) ?? units[0];
  const currentUnitHref = `/units/${encodeURIComponent(
    activeUnitMeta?.id ?? activeUnitId
  )}`;

  return (
    <div className="world-map-shell">
      {/* P1: Sleek 2-Column Hero Command Bar + Inline Expand All */}
      <section className="world-map-hero">
        <div className="world-map-hero-main">
          <div className="world-map-identity">
            <SpeakUpCoachAvatar size={48} variant="natural" />
            <div
              className="world-map-identity-copy"
              style={{ minWidth: 0, flex: 1 }}
            >
              <h1 className="world-map-hero-title">
                All {units.length} Units
              </h1>
              <div className="world-map-focus-row">
                <span className="world-map-focus-label">
                  Current Focus:{' '}
                  <strong>
                    Unit {activeUnitMeta?.orderIndex ?? 1} ·{' '}
                    {activeUnitMeta?.title}
                  </strong>
                </span>
                <Link href={currentUnitHref} className="world-ielts-hero-pill">
                  <span>
                    Continue Unit {activeUnitMeta?.orderIndex ?? 1} →
                  </span>
                </Link>
                {!placementCompleted && !isStaff ? (
                  <Link href="/placement" className="world-ielts-hero-pill">
                    <span>3-Min Placement Check</span>
                  </Link>
                ) : null}
              </div>
            </div>
          </div>

          <div className="world-map-command-right">
            <div className="world-map-overall-box">
              <div className="world-map-overall-top">
                <svg
                  width="40"
                  height="40"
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
                    fontSize="12"
                    fontWeight="800"
                    fill="#FFFFFF"
                    className="mono"
                  >
                    {overallPct}%
                  </text>
                </svg>

                <div className="world-map-overall-stat mono">
                  {completedUnitsCount}/{units.length} Mastered ({overallPct}%)
                </div>
              </div>

              <div
                className="progress-track"
                role="progressbar"
                aria-label={`Overall ${units.length}-unit mastery`}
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

            <div
              className="segmented"
              role="group"
              aria-label="All Units Display Mode"
              data-tour="world-view-toggle"
            >
              <button
                type="button"
                className={`segmented-btn ${viewMode === 'roadmap' ? 'active' : ''}`}
                aria-pressed={viewMode === 'roadmap'}
                onClick={() => handleViewModeChange('roadmap')}
              >
                <span>Map</span>
              </button>
              <button
                type="button"
                className={`segmented-btn ${viewMode === 'structured' ? 'active' : ''}`}
                aria-pressed={viewMode === 'structured'}
                onClick={() => handleViewModeChange('structured')}
              >
                <ListTree size={13} aria-hidden="true" />
                <span>Syllabus</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Stage Filter Pills + Inline Expand/Collapse All */}
        <div className="world-map-filter-toolbar">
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

          <button
            type="button"
            className="accordion-expand-all-btn is-inline-hero"
            onClick={handleToggleAllStages}
          >
            <span>
              {allVisibleStagesExpanded ? 'Collapse All' : 'Expand All'}
            </span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`accordion-chevron-icon ${allVisibleStagesExpanded ? 'is-rotated' : ''}`}
            />
          </button>
        </div>
      </section>

      {viewMode === 'roadmap' ? (
        <div className="world-map-roadmap-wrap">
          <div className="world-map-regions">
            {stageGroups.map((group) => {
              const meta = STAGE_WORLD_META[group.stage];
              const isStageExpanded = Boolean(expandedStages[group.stage]);
              const stageIdx = CANONICAL_STAGES.indexOf(group.stage);
              const firstOrder = group.units[0]?.orderIndex ?? 1;
              const lastOrder =
                group.units[group.units.length - 1]?.orderIndex ?? firstOrder;
              const totalSpeakingMin = group.units.reduce(
                (sum, u) => sum + u.speakingTargetMin,
                0
              );
              const stageMasteredCount = group.units.filter(
                (u) => getUnitProgressPct(u, progressByLessonId) >= 100
              ).length;
              const stagePct =
                group.units.length > 0
                  ? Math.round(
                      group.units.reduce(
                        (sum, u) =>
                          sum + getUnitProgressPct(u, progressByLessonId),
                        0
                      ) / group.units.length
                    )
                  : 0;
              const stageTone = getProgressTone(stagePct);
              const stageRingOffset =
                stageRingCirc -
                (stageTone.ringEffectivePct / 100) * stageRingCirc;
              const stageActiveUnit = resolveStageActiveUnit(
                group.units,
                progressByLessonId
              );

              return (
                <section
                  key={group.stage}
                  className={`world-map-stage-group ${meta.themeClass} ${isStageExpanded ? 'is-expanded' : 'is-collapsed'}`}
                  aria-label={`${group.stage} Stage units`}
                >
                  <div className="world-stage-banner">
                    <h2 className="stage-accordion-heading">
                      <button
                        type="button"
                        className="stage-accordion-trigger"
                        aria-expanded={isStageExpanded}
                        aria-controls={`stage-units-${group.stage}`}
                        onClick={() => toggleStage(group.stage)}
                      >
                        <span className="stage-command-left">
                          <svg
                            width="52"
                            height="52"
                            viewBox="0 0 48 48"
                            aria-hidden="true"
                            className="stage-mastery-ring-svg"
                          >
                            <circle
                              cx="24"
                              cy="24"
                              r={stageRingR}
                              fill="none"
                              stroke={stageTone.ringTrackHex}
                              strokeWidth="4.5"
                            />
                            <circle
                              cx="24"
                              cy="24"
                              r={stageRingR}
                              fill="none"
                              stroke={stageTone.ringStrokeHex}
                              strokeWidth="4.5"
                              strokeLinecap="round"
                              strokeDasharray={stageRingCirc.toFixed(1)}
                              strokeDashoffset={stageRingOffset.toFixed(1)}
                              transform="rotate(-90 24 24)"
                            />
                            <text
                              x="24"
                              y="28"
                              textAnchor="middle"
                              fontFamily="var(--font-ibm-plex-mono), monospace"
                              fontSize="12"
                              fontWeight="800"
                              fill={stageTone.textHex}
                            >
                              {stagePct}%
                            </text>
                          </svg>

                          <span className="stage-command-copy">
                            <span className="stage-command-eyebrow-row">
                              <span className="stage-command-eyebrow mono">
                                STAGE {stageIdx + 1} · UNITS {firstOrder}–
                                {lastOrder}
                              </span>
                              {group.stage === currentStage ? (
                                <span className="badge badge-current-stage">
                                  Current Stage
                                </span>
                              ) : null}
                              {group.stage === 'Developing' ? (
                                <span
                                  className={`badge ${checkpoint1Passed ? 'badge-emerald' : 'badge-amber'} stage-checkpoint-chip`}
                                  title={
                                    checkpoint1Passed
                                      ? 'Foundation & Developing mastered — Checkpoint 1 Trophy earned!'
                                      : 'Master Stages 1 & 2 to earn Checkpoint 1 Trophy'
                                  }
                                >
                                  <Trophy size={12} aria-hidden="true" />
                                  <span>
                                    {checkpoint1Passed
                                      ? 'Checkpoint 1 Earned ★'
                                      : 'Checkpoint 1 Goal'}
                                  </span>
                                </span>
                              ) : null}
                              {group.stage === 'Intermediate' ? (
                                <span
                                  className={`badge ${checkpoint2Passed ? 'badge-emerald' : 'badge-amber'} stage-checkpoint-chip`}
                                  title={
                                    checkpoint2Passed
                                      ? 'Intermediate mastered — Checkpoint 2 Trophy earned!'
                                      : 'Master Stage 3 to earn Checkpoint 2 Trophy'
                                  }
                                >
                                  <Award size={12} aria-hidden="true" />
                                  <span>
                                    {checkpoint2Passed
                                      ? 'Checkpoint 2 Earned ★'
                                      : 'Checkpoint 2 Goal'}
                                  </span>
                                </span>
                              ) : null}
                            </span>

                            <span
                              className="stage-command-title"
                              style={{ color: meta.headingColor }}
                            >
                              {group.stage} Stage
                            </span>

                            <span className="stage-command-subtitle">
                              {meta.subtitle}
                            </span>
                          </span>
                        </span>

                        <span className="stage-command-right">
                          <span className="badge badge-neutral mono stage-completed-pill">
                            {stageMasteredCount}/{group.units.length} Units Completed ·{' '}
                            {totalSpeakingMin}m
                          </span>
                          <span className="stage-chevron-medallion">
                            <span>{isStageExpanded ? 'Hide' : 'Explore'}</span>
                            <ChevronDown
                              size={17}
                              aria-hidden="true"
                              className={`accordion-chevron-icon ${isStageExpanded ? 'is-rotated' : ''}`}
                            />
                          </span>
                        </span>
                      </button>
                    </h2>

                    {group.stage === currentStage &&
                    !isStageExpanded &&
                    stageActiveUnit ? (
                      <div className="stage-banner-quick-action">
                        <Link
                          href={`/units/${stageActiveUnit.id}`}
                          className="btn btn-secondary btn-sm stage-go-active-btn"
                          title={`Unit ${stageActiveUnit.orderIndex}: ${stageActiveUnit.title}`}
                        >
                          Continue U{stageActiveUnit.orderIndex} →
                        </Link>
                      </div>
                    ) : null}
                  </div>

                  {/* 2-Column Winding Quest Grid (Rendered Only When Expanded) */}
                  {isStageExpanded
                    ? (() => {
                        const showAllUnits = Boolean(
                          showAllUnitsByStage[group.stage]
                        );
                        const focusedUnitIds = getFocusedStageUnitIds(
                          group.units,
                          unitStatuses,
                          stageActiveUnit
                        );
                        return (
                          <div
                            id={`stage-units-${group.stage}`}
                            className="stage-accordion-panel"
                          >
                            <div className="quest-winding-grid">
                              {group.units.map((unit) => {
                                const rawStatus =
                                  unitStatuses[unit.id] ?? 'unlocked';
                                const status =
                                  rawStatus === 'locked'
                                    ? 'unlocked'
                                    : rawStatus;
                                const isActive = status === 'active';
                                const isDone = status === 'completed';
                                const progressPct = getUnitProgressPct(
                                  unit,
                                  progressByLessonId
                                );
                                const hasStarted =
                                  isActive || (progressPct > 0 && !isDone);
                                const unitTone = getProgressTone(progressPct);
                                const ringOffset =
                                  miniRingCirc -
                                  (unitTone.ringEffectivePct / 100) *
                                    miniRingCirc;
                                const completedLessonsInUnit =
                                  unit.lessons.filter(
                                    (lesson) =>
                                      getLessonStatus(
                                        lesson,
                                        progressByLessonId[lesson.id]
                                          ?.completedSteps ?? []
                                      ) === 'completed'
                                  ).length;
                                const isCollapsedExtra =
                                  !showAllUnits &&
                                  !focusedUnitIds.has(unit.id);

                                return (
                                  <article
                                    key={unit.id}
                                    className={`roadmap-node quest-unit-node ${status}${
                                      isCollapsedExtra
                                        ? ' is-stage-collapsed-extra'
                                        : ''
                                    }`}
                                    data-tour={
                                      isActive
                                        ? 'world-active-quest'
                                        : undefined
                                    }
                                  >
                              <div className="quest-node-top">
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
                                    fontSize="12"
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
                                      Unit {unit.orderIndex}
                                    </span>
                                    {isDone ? (
                                      <span className="badge badge-emerald">
                                        Mastered ✓
                                      </span>
                                    ) : isActive ? (
                                      <span className="badge badge-current-quest">
                                        Current
                                      </span>
                                    ) : null}
                                  </div>

                                  <h2 className="quest-node-title">
                                    {unit.title}
                                  </h2>
                                </div>

                                <Link
                                  href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
                                  className={`quest-pin-today-btn ${unit.id === activeUnitId ? 'is-pinned' : ''}`}
                                  title={
                                    unit.id === activeUnitId
                                      ? "Pinned on Today's Studio"
                                      : `Pin Unit ${unit.orderIndex} to Today's Studio`
                                  }
                                  aria-label={`Pin Unit ${unit.orderIndex} to Today`}
                                >
                                  <Compass size={15} aria-hidden="true" />
                                </Link>
                              </div>

                              <p className="quest-node-summary">
                                {unit.summary}
                              </p>

                              {/* Unified 7-Segment Clickable Lesson Progress Bar */}
                              <div className="quest-segmented-progress">
                                <div className="quest-segmented-meta">
                                  <span>
                                    {unit.focusSkills} ·{' '}
                                    {unit.speakingTargetMin}m speaking
                                  </span>
                                  <span
                                    className="mono quest-segmented-count"
                                    style={{ color: unitTone.textHex }}
                                  >
                                    {completedLessonsInUnit}/
                                    {unit.lessons.length} lessons
                                  </span>
                                </div>

                                <div
                                  className="sr-only"
                                  role="progressbar"
                                  aria-label={`Unit ${unit.orderIndex}: ${unit.title} completion`}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={progressPct}
                                />

                                <div
                                  className="quest-lesson-segments"
                                  role="group"
                                  aria-label={`Lessons in Unit ${unit.orderIndex}`}
                                  style={{
                                    gridTemplateColumns: `repeat(${unit.lessons.length}, minmax(0, 1fr))`,
                                  }}
                                >
                                  {unit.lessons.map((lesson, idx) => {
                                    const completedSteps =
                                      progressByLessonId[lesson.id]
                                        ?.completedSteps ?? [];
                                    const lessonStatus = getLessonStatus(
                                      lesson,
                                      completedSteps
                                    );
                                    return (
                                      <Link
                                        key={lesson.id}
                                        href={`/lessons/${lesson.id}`}
                                        className={`quest-lesson-segment is-${lessonStatus}`}
                                        title={`Lesson ${idx + 1}: ${lesson.title}`}
                                        aria-label={`Lesson ${idx + 1}: ${lesson.title} (${lessonStatus})`}
                                      >
                                        <span className="quest-lesson-segment-bar" />
                                      </Link>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="quest-node-actions">
                                <Link
                                  href={`/units/${unit.id}`}
                                  className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'} btn-sm quest-primary-cta`}
                                >
                                  {isDone
                                    ? 'Review Unit →'
                                    : hasStarted
                                      ? 'Continue Unit →'
                                      : 'Start Unit →'}
                                </Link>
                              </div>
                            </article>
                          );
                        })}
                            </div>

                            {group.units.length > 2 ? (
                              <button
                                type="button"
                                className="stage-units-expand-btn"
                                aria-expanded={showAllUnits}
                                onClick={() =>
                                  toggleShowAllStageUnits(group.stage)
                                }
                              >
                                {showAllUnits
                                  ? 'Show Focused 2-Unit View ▲'
                                  : `Show All ${group.units.length} Units in ${group.stage} Stage ▾`}
                              </button>
                            ) : null}

                            <div className="stage-mastery-footer">
                              <div className="stage-mastery-footer-main">
                                <div className="stage-mastery-footer-head">
                                  <span className="stage-mastery-footer-label">
                                    STAGE MASTERY
                                  </span>
                                  <span
                                    className="stage-mastery-footer-pct mono"
                                    style={{
                                      color:
                                        stagePct < 20
                                          ? '#065F46'
                                          : stageTone.textHex,
                                    }}
                                  >
                                    {stagePct}%
                                  </span>
                                </div>
                                <div
                                  className="progress-track stage-mastery-footer-track"
                                  role="progressbar"
                                  aria-label={`${group.stage} Stage mastery`}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={stageTone.clampedPct}
                                >
                                  <div
                                    className={
                                      stagePct < 20
                                        ? 'progress-fill-emerald'
                                        : stageTone.fillClass
                                    }
                                    style={{ width: stageTone.barWidthCss }}
                                  />
                                </div>
                              </div>
                              {stageActiveUnit ? (
                                <Link
                                  href={`/units/${stageActiveUnit.id}`}
                                  className="btn btn-ghost btn-sm stage-mastery-footer-link"
                                >
                                  Unit {stageActiveUnit.orderIndex} Classroom →
                                </Link>
                              ) : null}
                            </div>
                          </div>
                        );
                      })()
                    : null}
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        /* P6: Collapsible Syllabus View (?view=structured) */
        <div className="structured-index-shell">
          {stageGroups.map((group) => {
            const meta = STAGE_WORLD_META[group.stage];
            const isStageExpanded = Boolean(expandedStages[group.stage]);
            const stageIdx = CANONICAL_STAGES.indexOf(group.stage);
            const firstOrder = group.units[0]?.orderIndex ?? 1;
            const lastOrder =
              group.units[group.units.length - 1]?.orderIndex ?? firstOrder;
            const totalSpeakingMin = group.units.reduce(
              (sum, u) => sum + u.speakingTargetMin,
              0
            );
            const stageMasteredCount = group.units.filter(
              (u) => getUnitProgressPct(u, progressByLessonId) >= 100
            ).length;
            const stagePct =
              group.units.length > 0
                ? Math.round(
                    group.units.reduce(
                      (sum, u) =>
                        sum + getUnitProgressPct(u, progressByLessonId),
                      0
                    ) / group.units.length
                  )
                : 0;
            const stageTone = getProgressTone(stagePct);
            const stageRingOffset =
              stageRingCirc -
              (stageTone.ringEffectivePct / 100) * stageRingCirc;
            const stageActiveUnit = resolveStageActiveUnit(
              group.units,
              progressByLessonId
            );

            return (
              <section
                key={group.stage}
                className={`structured-stage-section ${meta.themeClass}`}
                aria-label={`${group.stage} Stage structured syllabus`}
              >
                <div className="structured-stage-ribbon">
                  <h2 className="stage-accordion-heading">
                    <button
                      type="button"
                      className="structured-stage-trigger"
                      aria-expanded={isStageExpanded}
                      aria-controls={`structured-stage-units-${group.stage}`}
                      onClick={() => toggleStage(group.stage)}
                    >
                      <span className="structured-stage-ribbon-left">
                        <svg
                          width="52"
                          height="52"
                          viewBox="0 0 48 48"
                          aria-hidden="true"
                          className="stage-mastery-ring-svg"
                        >
                          <circle
                            cx="24"
                            cy="24"
                            r={stageRingR}
                            fill="none"
                            stroke={stageTone.ringTrackHex}
                            strokeWidth="4.5"
                          />
                          <circle
                            cx="24"
                            cy="24"
                            r={stageRingR}
                            fill="none"
                            stroke={stageTone.ringStrokeHex}
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={stageRingCirc.toFixed(1)}
                            strokeDashoffset={stageRingOffset.toFixed(1)}
                            transform="rotate(-90 24 24)"
                          />
                          <text
                            x="24"
                            y="28"
                            textAnchor="middle"
                            fontFamily="var(--font-ibm-plex-mono), monospace"
                            fontSize="12"
                            fontWeight="800"
                            fill={stageTone.textHex}
                          >
                            {stagePct}%
                          </text>
                        </svg>

                        <span style={{ minWidth: 0, flex: 1 }}>
                          <span className="stage-command-eyebrow-row">
                            <span className="stage-command-eyebrow mono">
                              STAGE {stageIdx + 1} · UNITS {firstOrder}–
                              {lastOrder}
                            </span>
                            {group.stage === currentStage ? (
                              <span className="badge badge-current-stage">
                                Current Stage
                              </span>
                            ) : null}
                            {group.stage === 'Developing' ? (
                              <span
                                className={`badge ${checkpoint1Passed ? 'badge-emerald' : 'badge-amber'} stage-checkpoint-chip`}
                                title={
                                  checkpoint1Passed
                                    ? 'Foundation & Developing mastered — Checkpoint 1 Trophy earned!'
                                    : 'Master Stages 1 & 2 to earn Checkpoint 1 Trophy'
                                }
                              >
                                <Trophy size={12} aria-hidden="true" />
                                <span>
                                  {checkpoint1Passed
                                    ? 'Checkpoint 1 Earned ★'
                                    : 'Checkpoint 1 Goal'}
                                </span>
                              </span>
                            ) : null}
                            {group.stage === 'Intermediate' ? (
                              <span
                                className={`badge ${checkpoint2Passed ? 'badge-emerald' : 'badge-amber'} stage-checkpoint-chip`}
                                title={
                                  checkpoint2Passed
                                    ? 'Intermediate mastered — Checkpoint 2 Trophy earned!'
                                    : 'Master Stage 3 to earn Checkpoint 2 Trophy'
                                }
                              >
                                <Award size={12} aria-hidden="true" />
                                <span>
                                  {checkpoint2Passed
                                    ? 'Checkpoint 2 Earned ★'
                                    : 'Checkpoint 2 Goal'}
                                </span>
                              </span>
                            ) : null}
                          </span>
                          <span
                            className="stage-command-title"
                            style={{ color: meta.headingColor }}
                          >
                            {group.stage} Stage
                          </span>
                          <span className="stage-command-subtitle">
                            {meta.subtitle}
                          </span>
                        </span>
                      </span>

                      <span className="structured-stage-ribbon-right">
                        <span className="badge badge-neutral mono stage-completed-pill">
                          {stageMasteredCount}/{group.units.length} Units Completed ·{' '}
                          {totalSpeakingMin}m
                        </span>
                        <span className="stage-chevron-medallion">
                          <span>{isStageExpanded ? 'Hide' : 'Explore'}</span>
                          <ChevronDown
                            size={17}
                            aria-hidden="true"
                            className={`accordion-chevron-icon ${isStageExpanded ? 'is-rotated' : ''}`}
                          />
                        </span>
                      </span>
                    </button>
                  </h2>

                  {group.stage === currentStage &&
                  !isStageExpanded &&
                  stageActiveUnit ? (
                    <div className="stage-banner-quick-action">
                      <Link
                        href={`/units/${stageActiveUnit.id}`}
                        className="btn btn-secondary btn-sm stage-go-active-btn"
                        title={`Unit ${stageActiveUnit.orderIndex}: ${stageActiveUnit.title}`}
                      >
                        Continue U{stageActiveUnit.orderIndex} →
                      </Link>
                    </div>
                  ) : null}
                </div>

                {isStageExpanded
                  ? (() => {
                      const showAllUnits = Boolean(
                        showAllUnitsByStage[group.stage]
                      );
                      const focusedUnitIds = getFocusedStageUnitIds(
                        group.units,
                        unitStatuses,
                        stageActiveUnit
                      );
                      return (
                        <div
                          id={`structured-stage-units-${group.stage}`}
                          className="structured-units-stack"
                        >
                          {group.units.map((unit) => {
                            const rawStatus =
                              unitStatuses[unit.id] ?? 'unlocked';
                            const status =
                              rawStatus === 'locked' ? 'unlocked' : rawStatus;
                            const isActive = status === 'active';
                            const isDone = status === 'completed';
                            const progressPct = getUnitProgressPct(
                              unit,
                              progressByLessonId
                            );
                            const hasStarted =
                              isActive || (progressPct > 0 && !isDone);
                            const unitTone = getProgressTone(progressPct);
                            const ringOffset =
                              miniRingCirc -
                              (unitTone.ringEffectivePct / 100) * miniRingCirc;
                            const completedLessonsInUnit = unit.lessons.filter(
                              (lesson) =>
                                getLessonStatus(
                                  lesson,
                                  progressByLessonId[lesson.id]
                                    ?.completedSteps ?? []
                                ) === 'completed'
                            ).length;
                            const isUnitExpanded = Boolean(
                              expandedStructuredUnits[unit.id]
                            );
                            const isCollapsedExtra =
                              !showAllUnits && !focusedUnitIds.has(unit.id);

                            return (
                              <article
                                key={unit.id}
                                className={`mualim-card structured-unit-card ${meta.themeClass} is-${status}${
                                  isCollapsedExtra
                                    ? ' is-stage-collapsed-extra'
                                    : ''
                                }`}
                              >
                          <div className="structured-unit-header">
                            <div className="structured-unit-identity">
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
                                  fontSize="12"
                                  fontWeight="800"
                                  fill={unitTone.textHex}
                                >
                                  {isDone ? '✓' : `U${unit.orderIndex}`}
                                </text>
                              </svg>

                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div className="structured-unit-badges">
                                  <span
                                    className={`badge ${
                                      isActive
                                        ? 'badge-teal'
                                        : isDone
                                          ? 'badge-emerald'
                                          : 'badge-neutral'
                                    }`}
                                  >
                                    Unit {unit.orderIndex}
                                  </span>
                                  {isDone ? (
                                    <span className="badge badge-emerald">
                                      Mastered ✓
                                    </span>
                                  ) : isActive ? (
                                    <span className="badge badge-current-quest">
                                      Current
                                    </span>
                                  ) : null}
                                  <span className="structured-focus-chip">
                                    <Mic size={13} aria-hidden="true" />
                                    <span>
                                      {unit.focusSkills} ·{' '}
                                      {unit.speakingTargetMin}m speaking
                                    </span>
                                  </span>
                                </div>
                                <h2 className="structured-unit-title">
                                  {unit.title}
                                </h2>
                                <p className="structured-unit-summary">
                                  {unit.summary}
                                </p>
                              </div>
                            </div>

                            <div className="structured-unit-actions-bar">
                              <div className="structured-progress-box">
                                <div>
                                  <span>
                                    {completedLessonsInUnit}/
                                    {unit.lessons.length} lessons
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
                                {isDone
                                  ? 'Review Unit →'
                                  : hasStarted
                                    ? 'Continue Unit →'
                                    : 'Start Unit →'}
                              </Link>

                              <Link
                                href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
                                className={`quest-pin-today-btn ${unit.id === activeUnitId ? 'is-pinned' : ''}`}
                                title={
                                  unit.id === activeUnitId
                                    ? "Pinned on Today's Studio"
                                    : `Pin Unit ${unit.orderIndex} to Today's Studio`
                                }
                                aria-label={`Pin Unit ${unit.orderIndex} to Today`}
                              >
                                <Compass size={15} aria-hidden="true" />
                              </Link>

                              <button
                                type="button"
                                className="btn btn-ghost btn-sm structured-unit-toggle-btn"
                                aria-expanded={isUnitExpanded}
                                onClick={() => toggleStructuredUnit(unit.id)}
                              >
                                <span>
                                  {isUnitExpanded
                                    ? 'Hide Lessons'
                                    : `Lessons (${unit.lessons.length})`}
                                </span>
                                <ChevronDown
                                  size={15}
                                  aria-hidden="true"
                                  className={`accordion-chevron-icon ${isUnitExpanded ? 'is-rotated' : ''}`}
                                />
                              </button>
                            </div>
                          </div>

                          {isUnitExpanded ? (
                            <div className="structured-unit-grid">
                              <div className="structured-objectives-panel">
                                <div className="structured-panel-head">
                                  <span className="structured-panel-kicker">
                                    <Target size={14} aria-hidden="true" />
                                    <span>Learning Objectives</span>
                                  </span>
                                  <span className="badge badge-neutral mono">
                                    {unit.objectives.length} Goals
                                  </span>
                                </div>

                                <div className="structured-objective-list">
                                  {unit.objectives.map((objective, objIdx) => (
                                    <div
                                      key={objective}
                                      className="structured-objective-item"
                                    >
                                      <span className="structured-objective-num mono">
                                        {String(objIdx + 1).padStart(2, '0')}
                                      </span>
                                      <span className="structured-objective-text">
                                        {objective}
                                      </span>
                                    </div>
                                  ))}
                                </div>

                                <div className="structured-telemetry-strip">
                                  <span className="structured-telemetry-pill mono">
                                    {unit.lessons.length} Lessons
                                  </span>
                                  <span className="structured-telemetry-pill mono">
                                    {unit.vocab.length} Key Words
                                  </span>
                                  <span className="structured-telemetry-pill mono">
                                    {unit.speakingTargetMin}m Speaking
                                  </span>
                                </div>
                              </div>

                              <div className="structured-lessons-panel">
                                <div className="structured-panel-head">
                                  <span className="structured-panel-kicker">
                                    <BookOpen size={14} aria-hidden="true" />
                                    <span>Guided Lesson Spine</span>
                                  </span>
                                  <span className="badge badge-neutral mono">
                                    {completedLessonsInUnit}/
                                    {unit.lessons.length} Mastered
                                  </span>
                                </div>

                                <div className="structured-lessons-list">
                                  {unit.lessons.map((lesson, idx) => {
                                    const rawSteps =
                                      progressByLessonId[lesson.id]
                                        ?.completedSteps ?? [];
                                    const lessonStatus = getLessonStatus(
                                      lesson,
                                      rawSteps
                                    );
                                    const stepsDone =
                                      lessonStatus === 'completed'
                                        ? 5
                                        : Math.min(
                                            5,
                                            new Set(
                                              rawSteps.filter(
                                                (s) =>
                                                  Number.isInteger(s) &&
                                                  s >= 0 &&
                                                  s < 5
                                              )
                                            ).size
                                          );
                                    const typeBadge = getStructuredLessonBadge(
                                      lesson.lessonType
                                    );
                                    const rowTone =
                                      lessonStatus === 'completed'
                                        ? 'is-completed'
                                        : lessonStatus === 'active'
                                          ? 'is-active'
                                          : 'is-upcoming';

                                    return (
                                      <div
                                        key={lesson.id}
                                        className={`structured-lesson-row ${rowTone}`}
                                      >
                                        <span
                                          className={`structured-lesson-orb mono ${rowTone}`}
                                          aria-hidden="true"
                                        >
                                          {lessonStatus === 'completed' ? (
                                            <Check size={16} />
                                          ) : (
                                            `L${idx + 1}`
                                          )}
                                        </span>

                                        <div className="structured-lesson-body">
                                          <div className="structured-lesson-meta-top">
                                            <span
                                              className={`badge ${typeBadge.badgeClass}`}
                                            >
                                              {typeBadge.label}
                                            </span>
                                            <span className="structured-lesson-time">
                                              {lesson.speakingMin}m speaking ·{' '}
                                              {lesson.totalMin}m total
                                            </span>
                                            <span className="structured-lesson-steps-inline">
                                              <span
                                                className="today-step-dots"
                                                aria-label={`${stepsDone} of 5 lesson steps completed`}
                                              >
                                                {[0, 1, 2, 3, 4].map(
                                                  (dotIdx) => (
                                                    <span
                                                      key={dotIdx}
                                                      className={`today-step-dot ${dotIdx < stepsDone ? 'is-filled' : ''}`}
                                                      aria-hidden="true"
                                                    />
                                                  )
                                                )}
                                              </span>
                                              <span className="today-step-count mono">
                                                {stepsDone}/5
                                              </span>
                                            </span>
                                          </div>
                                          <div className="structured-lesson-title">
                                            {lesson.title}
                                          </div>
                                        </div>

                                        <Link
                                          href={`/lessons/${lesson.id}`}
                                          className={`btn ${lessonStatus === 'active' ? 'btn-primary' : 'btn-secondary'} btn-sm structured-lesson-cta`}
                                        >
                                          {lessonStatus === 'completed'
                                            ? 'Review'
                                            : lessonStatus === 'active'
                                              ? 'Continue →'
                                              : 'Start →'}
                                        </Link>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          ) : null}
                        </article>
                      );
                    })}

                          {group.units.length > 2 ? (
                            <button
                              type="button"
                              className="stage-units-expand-btn"
                              aria-expanded={showAllUnits}
                              onClick={() =>
                                toggleShowAllStageUnits(group.stage)
                              }
                            >
                              {showAllUnits
                                ? 'Show Focused 2-Unit View ▲'
                                : `Show All ${group.units.length} Units in ${group.stage} Stage ▾`}
                            </button>
                          ) : null}

                          <div className="stage-mastery-footer">
                            <div className="stage-mastery-footer-main">
                              <div className="stage-mastery-footer-head">
                                <span className="stage-mastery-footer-label">
                                  STAGE MASTERY
                                </span>
                                <span
                                  className="stage-mastery-footer-pct mono"
                                  style={{
                                    color:
                                      stagePct < 20
                                        ? '#065F46'
                                        : stageTone.textHex,
                                  }}
                                >
                                  {stagePct}%
                                </span>
                              </div>
                              <div
                                className="progress-track stage-mastery-footer-track"
                                role="progressbar"
                                aria-label={`${group.stage} Stage mastery`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={stageTone.clampedPct}
                              >
                                <div
                                  className={
                                    stagePct < 20
                                      ? 'progress-fill-emerald'
                                      : stageTone.fillClass
                                  }
                                  style={{ width: stageTone.barWidthCss }}
                                />
                              </div>
                            </div>
                            {stageActiveUnit ? (
                              <Link
                                href={`/units/${stageActiveUnit.id}`}
                                className="btn btn-ghost btn-sm stage-mastery-footer-link"
                              >
                                Unit {stageActiveUnit.orderIndex} Classroom →
                              </Link>
                            ) : null}
                          </div>
                        </div>
                      );
                    })()
                  : null}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
