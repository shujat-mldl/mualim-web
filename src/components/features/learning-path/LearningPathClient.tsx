'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  GraduationCap,
  Layers,
  ListTree,
  Map,
  Mic,
  Sparkles,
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
              <span>Learning Path Map</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${viewMode === 'structured' ? 'active' : ''}`}
              aria-pressed={viewMode === 'structured'}
              onClick={() => handleViewModeChange('structured')}
            >
              <ListTree size={13} aria-hidden="true" />
              <span>Units &amp; Lessons List</span>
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
                {units.length}-Unit Learning Path Map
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

        {/* Current Focus, Placement Rescue & IELTS Bridge Strip */}
        <div className="world-map-ielts-bridge-strip">
          <div className="world-map-ielts-bridge-copy">
            <Sparkles size={15} aria-hidden="true" />
            <span>
              {activeUnitMeta ? (
                <>
                  <strong>Current Focus:</strong> Unit{' '}
                  {activeUnitMeta.orderIndex} · {activeUnitMeta.title} (
                  {currentStage} Stage)
                </>
              ) : (
                <>
                  <strong>Current Focus:</strong> {currentStage} Stage
                </>
              )}
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <Link href={currentUnitHref} className="world-ielts-hero-pill">
              <span>Jump to Current Unit →</span>
            </Link>
            {!placementCompleted && !isStaff ? (
              <Link href="/placement" className="world-ielts-hero-pill">
                <span>3-Min Placement Check</span>
              </Link>
            ) : null}
            <Link href="/ielts" className="world-ielts-hero-pill">
              <GraduationCap size={14} aria-hidden="true" />
              <span>IELTS Band 7.5+ →</span>
            </Link>
          </div>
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
        <div className="world-map-roadmap-wrap">
          <div className="accordion-utility-bar">
            <div className="accordion-utility-copy is-two-line">
              <strong className="accordion-utility-line-primary">
                {stageFilter === 'All'
                  ? `This learning path contains 4 progressive stages, and each stage contains 6 guided units (${units.length} units total).`
                  : `Viewing ${stageFilter} Stage (${visibleUnits.length} guided units) — part of 4 progressive stages with 6 units in each stage.`}
              </strong>
              <span className="accordion-utility-line-secondary">
                {stageFilter === 'All'
                  ? 'Your active stage opens automatically below — click any stage card or tap Expand All Stages anytime.'
                  : 'Click the stage card below to collapse or explore its 6 guided units.'}
              </span>
            </div>
            <button
              type="button"
              className="accordion-expand-all-btn"
              onClick={handleToggleAllStages}
            >
              <span>
                {allVisibleStagesExpanded
                  ? 'Collapse All Stages'
                  : 'Expand All Stages'}
              </span>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className={`accordion-chevron-icon ${allVisibleStagesExpanded ? 'is-rotated' : ''}`}
              />
            </button>
          </div>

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
                <Fragment key={group.stage}>
                  <section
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
                              width="48"
                              height="48"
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
                                fontSize="11"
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

                              <span className="stage-command-preview-strip">
                                {group.units.map((u) => {
                                  const rawSt =
                                    unitStatuses[u.id] ?? 'unlocked';
                                  const st =
                                    rawSt === 'locked' ? 'unlocked' : rawSt;
                                  return (
                                    <span
                                      key={u.id}
                                      className={`stage-mini-orb mono ${st}`}
                                    >
                                      {st === 'completed'
                                        ? '✓'
                                        : `U${u.orderIndex}`}
                                    </span>
                                  );
                                })}
                                <span className="stage-preview-meta mono">
                                  {totalSpeakingMin}m speaking
                                </span>
                              </span>
                            </span>
                          </span>

                          <span className="stage-command-right">
                            <span className="badge badge-neutral mono stage-completed-pill">
                              {stageMasteredCount} of {group.units.length}{' '}
                              Units Completed
                            </span>
                            <span className="stage-chevron-medallion">
                              <span>
                                {isStageExpanded
                                  ? 'Hide Units'
                                  : 'Explore All Units'}
                              </span>
                              <ChevronDown
                                size={18}
                                aria-hidden="true"
                                className={`accordion-chevron-icon ${isStageExpanded ? 'is-rotated' : ''}`}
                              />
                            </span>
                          </span>
                        </button>
                      </h2>
                      {stageActiveUnit ? (
                        <div className="stage-banner-quick-action">
                          <Link
                            href={`/units/${stageActiveUnit.id}`}
                            className="btn btn-secondary btn-sm stage-go-active-btn"
                            title={`Unit ${stageActiveUnit.orderIndex}: ${stageActiveUnit.title}`}
                          >
                            {stageMasteredCount === group.units.length
                              ? `Review Unit ${stageActiveUnit.orderIndex} ★`
                              : 'Go to Active Unit →'}
                          </Link>
                        </div>
                      ) : null}
                    </div>

                    {/* 2-Column Winding Quest Grid (Rendered Only When Expanded) */}
                    {isStageExpanded ? (
                      <div
                        id={`stage-units-${group.stage}`}
                        className="stage-accordion-panel"
                      >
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
                      </div>
                    ) : null}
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
                    {checkpoint1Passed ? (
                      <Link
                        href="/progress"
                        className="btn btn-secondary btn-sm"
                      >
                        View Trophy Passport
                      </Link>
                    ) : null}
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
                    {checkpoint2Passed ? (
                      <Link
                        href="/progress"
                        className="btn btn-secondary btn-sm"
                      >
                        View Trophy Passport
                      </Link>
                    ) : null}
                  </div>
                ) : null}
              </Fragment>
            );
          })}
          </div>
        </div>
      ) : (
        /* Units & Lessons List View (SpeakUp Daylight Game Studio Theme) */
        <div className="structured-index-shell">
          {stageGroups.map((group) => {
            const meta = STAGE_WORLD_META[group.stage];
            const stageIdx = CANONICAL_STAGES.indexOf(group.stage);
            const firstOrder = group.units[0]?.orderIndex ?? 1;
            const lastOrder =
              group.units[group.units.length - 1]?.orderIndex ?? firstOrder;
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
                  <div className="structured-stage-ribbon-left">
                    <svg
                      width="48"
                      height="48"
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
                        fontSize="11"
                        fontWeight="800"
                        fill={stageTone.textHex}
                      >
                        {stagePct}%
                      </text>
                    </svg>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="stage-command-eyebrow-row">
                        <span className="stage-command-eyebrow mono">
                          STAGE {stageIdx + 1} · UNITS {firstOrder}–{lastOrder}
                        </span>
                        {group.stage === currentStage ? (
                          <span className="badge badge-current-stage">
                            Current Stage
                          </span>
                        ) : null}
                      </div>
                      <h2
                        className="structured-stage-heading"
                        style={{ color: meta.headingColor }}
                      >
                        {group.stage} Stage
                      </h2>
                      <p className="structured-stage-subtitle">
                        {meta.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="structured-stage-ribbon-right">
                    <span className="badge badge-neutral mono">
                      {stageMasteredCount} of {group.units.length} Units
                      Completed
                    </span>
                    {stageActiveUnit ? (
                      <Link
                        href={`/units/${stageActiveUnit.id}`}
                        className="btn btn-secondary btn-sm stage-go-active-btn"
                      >
                        {stageMasteredCount === group.units.length
                          ? `Review Unit ${stageActiveUnit.orderIndex} ★`
                          : 'Go to Active Unit →'}
                      </Link>
                    ) : null}
                  </div>
                </div>

                <div className="structured-units-stack">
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
                    const completedLessonsInUnit = unit.lessons.filter(
                      (lesson) =>
                        getLessonStatus(
                          lesson,
                          progressByLessonId[lesson.id]?.completedSteps ?? []
                        ) === 'completed'
                    ).length;

                    return (
                      <article
                        key={unit.id}
                        className={`mualim-card structured-unit-card ${meta.themeClass} is-${status}`}
                      >
                        <div className="structured-unit-header">
                          <div className="structured-unit-identity">
                            <svg
                              width="52"
                              height="52"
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
                                <span className="structured-focus-chip">
                                  <Mic size={13} aria-hidden="true" />
                                  <span>
                                    {unit.focusSkills} · {unit.speakingTargetMin}
                                    m speaking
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
                                <span>Unit Mastery</span>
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
                              className="btn btn-secondary btn-sm"
                            >
                              Focus Today ↗
                            </Link>
                          </div>
                        </div>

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
                                {completedLessonsInUnit}/{unit.lessons.length}{' '}
                                Mastered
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
                                            {[0, 1, 2, 3, 4].map((dotIdx) => (
                                              <span
                                                key={dotIdx}
                                                className={`today-step-dot ${dotIdx < stepsDone ? 'is-filled' : ''}`}
                                                aria-hidden="true"
                                              />
                                            ))}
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
                      </article>
                    );
                  })}
                </div>
              </section>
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
