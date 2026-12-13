'use client';

import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Award, Lock } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import {
  getLessonStatus,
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

const STAGE_FILTERS: StageFilter[] = [
  'All',
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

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

  const visibleUnits = useMemo(() => {
    if (stageFilter === 'All') return units;
    return units.filter((u) => u.stage === stageFilter);
  }, [stageFilter, units]);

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

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '18px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800 }}>Learning Path</h1>
          <p
            style={{
              fontSize: '14px',
              color: 'var(--ink-500)',
              marginTop: '3px',
            }}
          >
            One continuous English progression from Foundation to Advanced —
            switch between Visual Path and Structured Study anytime.
          </p>
        </div>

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
            Visual Path
          </button>
          <button
            type="button"
            className={`segmented-btn ${viewMode === 'structured' ? 'active' : ''}`}
            aria-pressed={viewMode === 'structured'}
            onClick={() => handleViewModeChange('structured')}
          >
            Structured Study
          </button>
        </div>
      </div>

      {/* Stage Filter Chips synced with ?stage= */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}
      >
        <span
          style={{
            fontSize: '12.5px',
            color: 'var(--ink-500)',
            fontWeight: 600,
          }}
        >
          Filter by Stage:
        </span>
        {STAGE_FILTERS.map((stage) => (
          <button
            key={stage}
            type="button"
            className={`state-chip-btn ${stageFilter === stage ? 'active' : ''}`}
            aria-pressed={stageFilter === stage}
            onClick={() => handleStageFilterChange(stage)}
          >
            {stage === 'All' ? 'All Stages' : stage}
            {stage === currentStage ? ' · Current' : ''}
          </button>
        ))}
      </div>

      {viewMode === 'roadmap' ? (
        <div className="roadmap-track">
          {visibleUnits.map((unit) => {
            const status = unitStatuses[unit.id] ?? 'unlocked';
            const isLocked = status === 'locked';
            const isActive = status === 'active';
            const isDone = status === 'completed';
            const progressPct = getUnitProgressPct(unit, progressByLessonId);

            return (
              <Fragment key={unit.id}>
                <div className={`roadmap-node ${status}`}>
                  <div className={`roadmap-dot ${status}`} aria-hidden="true">
                    {isDone ? '✓' : isLocked ? '•' : unit.orderIndex}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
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
                        style={{
                          fontSize: '12.5px',
                          color: 'var(--ink-500)',
                          fontWeight: 500,
                        }}
                      >
                        {unit.focusSkills} · {unit.speakingTargetMin} min
                        speaking
                      </span>
                    </div>

                    <h2 style={{ fontSize: '16.5px', fontWeight: 700 }}>
                      {unit.title}
                    </h2>
                    <p
                      style={{
                        fontSize: '13.5px',
                        color: 'var(--ink-500)',
                        marginTop: '3px',
                      }}
                    >
                      {unit.summary}
                    </p>

                    {isLocked ? (
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--amber-700)',
                          marginTop: '6px',
                          fontWeight: 500,
                        }}
                      >
                        Complete Intermediate units and pass Milestone
                        Checkpoint 2 to unlock.
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          marginTop: '10px',
                          maxWidth: '340px',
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
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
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
                      <Link
                        href={`/units/${unit.id}`}
                        className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                      >
                        {isActive
                          ? 'Continue Unit →'
                          : isDone
                            ? 'Review Unit'
                            : 'Open Unit'}
                      </Link>
                    )}
                  </div>
                </div>

                {/* Milestone Checkpoint 1 after Unit 3 */}
                {stageFilter === 'All' && unit.id === 'u3' ? (
                  <div
                    className={`checkpoint-banner ${checkpoint1Passed ? 'passed' : ''}`}
                    style={{ margin: '6px 0' }}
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
                          Milestone Checkpoint 1 ·{' '}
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
                          ? 'Developing Stage Complete — Unlocked Intermediate Units'
                          : 'Finish Units 1–3 to complete Developing Stage and advance smoothly.'}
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

                {/* Milestone Checkpoint 2 after Unit 6 */}
                {stageFilter === 'All' && unit.id === 'u6' ? (
                  <div
                    className={`checkpoint-banner ${checkpoint2Passed ? 'passed' : ''}`}
                    style={{ margin: '6px 0' }}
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
                          Milestone Checkpoint 2 ·{' '}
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
                          ? 'Intermediate Stage Complete — Advanced Units Unlocked'
                          : 'Finish Units 4–6 to unlock Analytical Reading & Debate units.'}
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
        /* Structured Study Syllabus View */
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
                        background: 'var(--surface-muted)',
                        borderStyle: 'dashed',
                        borderColor: 'var(--border)',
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
                      gap: '12px',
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
                      <Link
                        href={`/units/${unit.id}`}
                        className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                      >
                        Open Unit
                      </Link>
                    )}
                  </div>
                </div>

                {isLocked ? (
                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--amber-700)',
                      marginTop: '12px',
                      fontWeight: 500,
                    }}
                  >
                    Complete Intermediate units and pass Milestone Checkpoint 2
                    to unlock this unit’s objectives and lessons.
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
    </>
  );
}
