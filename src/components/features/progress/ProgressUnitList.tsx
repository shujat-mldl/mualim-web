'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, Layers } from 'lucide-react';
import { PrintReportButton } from '@/components/ui/PrintReportButton';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type { ProficiencyStage, ProgressUnitSummary } from '@/types/domain';

type PassportStageFilter = 'All' | ProficiencyStage;

const STAGE_JEWEL_STYLES: Record<
  ProficiencyStage,
  { heading: string; badgeBg: string; badgeBorder: string; stageClass: string }
> = {
  Foundation: {
    heading: '#065F46',
    badgeBg: '#ECFDF5',
    badgeBorder: '#6EE7B7',
    stageClass: 'is-stage-foundation',
  },
  Developing: {
    heading: '#115E59',
    badgeBg: '#F0FDFA',
    badgeBorder: '#5EEAD4',
    stageClass: 'is-stage-developing',
  },
  Intermediate: {
    heading: '#9A3412',
    badgeBg: '#FFF7ED',
    badgeBorder: '#FDBA74',
    stageClass: 'is-stage-intermediate',
  },
  Advanced: {
    heading: '#831843',
    badgeBg: '#FDF2F8',
    badgeBorder: '#F9A8D4',
    stageClass: 'is-stage-advanced',
  },
};

interface ProgressUnitListProps {
  unitSummaries: ProgressUnitSummary[];
  initialStageFilter?: PassportStageFilter;
}

export function ProgressUnitList({
  unitSummaries,
  initialStageFilter = 'All',
}: ProgressUnitListProps) {
  const router = useRouter();
  const [stageFilter, setStageFilter] =
    useState<PassportStageFilter>(initialStageFilter);
  const [showAllPassportUnits, setShowAllPassportUnits] =
    useState<boolean>(false);

  const handleStageFilterChange = (nextStage: PassportStageFilter) => {
    setStageFilter(nextStage);
    setShowAllPassportUnits(false);
    router.replace(
      nextStage === 'All'
        ? '/progress'
        : `/progress?stage=${encodeURIComponent(nextStage)}`,
      { scroll: false }
    );
  };

  const visibleUnits = useMemo(() => {
    if (stageFilter === 'All') return unitSummaries;
    return unitSummaries.filter((u) => u.stage === stageFilter);
  }, [stageFilter, unitSummaries]);

  const miniR = 21;
  const miniCirc = 2 * Math.PI * miniR;

  return (
    <section className="mualim-card" data-tour="progress-units">
      <div
        className="card-header"
        style={{ flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}
      >
        <div>
          <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
            {unitSummaries.length}-Unit Mastery Passport
          </div>
          <h2
            className="card-title"
            style={{ fontSize: '21px', fontWeight: 800, color: '#064E3B' }}
          >
            Per-Unit Completion Summary
          </h2>
        </div>

        <div className="passport-header-controls">
          <label className="game-unit-select-wrap passport-stage-select-wrap">
            <span className="game-unit-selector-tag" aria-hidden="true">
              <Layers size={14} />
              <span>STAGE</span>
            </span>
            <select
              aria-label="Filter passport units by stage"
              className="game-unit-select passport-stage-select"
              value={stageFilter}
              onChange={(event) =>
                handleStageFilterChange(
                  event.target.value as PassportStageFilter
                )
              }
            >
              <option value="All">
                All Stages ({unitSummaries.length} Units)
              </option>
              <option value="Foundation">Foundation Stage</option>
              <option value="Developing">Developing Stage</option>
              <option value="Intermediate">Intermediate Stage</option>
              <option value="Advanced">Advanced Stage</option>
            </select>
            <span className="select-chevron-badge" aria-hidden="true">
              <ChevronDown size={17} strokeWidth={2.5} />
            </span>
          </label>
          <PrintReportButton
            label="Print / Save PDF"
            ariaLabel="Print or save 24-unit mastery passport as PDF"
          />
        </div>
      </div>

      <div className="passport-unit-grid">
        {visibleUnits.map((unit) => {
          const effectiveStatus =
            unit.status === 'locked' ? 'unlocked' : unit.status;
          const isDone = unit.progressPct >= 100;
          const isActive = effectiveStatus === 'active';
          const pct = Math.min(100, Math.max(0, unit.progressPct));
          const unitTone = getProgressTone(pct);
          const stageStyle = STAGE_JEWEL_STYLES[unit.stage];
          const offset = miniCirc - (unitTone.ringEffectivePct / 100) * miniCirc;
          const lessonsCompleted = unit.lessonsCompleted ?? 0;
          const totalLessons = unit.totalLessons ?? 7;
          const practicedVocabCount = unit.practicedVocabCount ?? 0;
          const totalVocabCount = unit.totalVocabCount ?? 15;
          const statusLabel = isDone
            ? 'Completed ★'
            : isActive
              ? 'Current'
              : pct > 0
                ? 'In Progress'
                : 'Open';
          const statusBadgeClass = isDone
            ? 'badge-emerald'
            : isActive
              ? 'badge-current-quest'
              : pct > 0
                ? 'badge-teal'
                : 'badge-neutral';
          const ctaLabel = isDone
            ? 'Review Unit ★'
            : isActive || pct > 0
              ? 'Continue Unit →'
              : 'Open Unit →';

          const isCollapsedOverflowCard =
            stageFilter === 'All' && !showAllPassportUnits && unit.orderIndex > 8;

          return (
            <article
              key={unit.id}
              className={`passport-unit-card ${effectiveStatus} ${stageStyle.stageClass}${
                isCollapsedOverflowCard ? ' is-passport-collapsed-extra' : ''
              }`}
            >
              <div className="passport-unit-top">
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
                    r={miniR}
                    fill={unitTone.pillBgHex}
                    stroke={unitTone.ringTrackHex}
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="26"
                    cy="26"
                    r={miniR}
                    fill="none"
                    stroke={unitTone.ringStrokeHex}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={miniCirc.toFixed(1)}
                    strokeDashoffset={offset.toFixed(1)}
                    transform="rotate(-90 26 26)"
                  />
                  <text
                    x="26"
                    y="30"
                    textAnchor="middle"
                    fontFamily="var(--font-ibm-plex-mono), monospace"
                    fontSize="12"
                    fontWeight="800"
                    fill={unitTone.textHex}
                  >
                    {isDone ? '✓' : `${pct}%`}
                  </text>
                </svg>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="passport-unit-badge-row">
                    <span
                      className="badge passport-unit-stage-pill"
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 800,
                        background: stageStyle.badgeBg,
                        border: `1.5px solid ${stageStyle.badgeBorder}`,
                        color: stageStyle.heading,
                      }}
                    >
                      Unit {unit.orderIndex} · {unit.stage}
                    </span>
                    <span
                      className={`badge ${statusBadgeClass} passport-unit-status-pill`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                  <div
                    className="passport-unit-title"
                    style={{ color: stageStyle.heading }}
                  >
                    {unit.title}
                  </div>
                </div>
              </div>

              <div className="passport-unit-progress-block">
                <div className="passport-unit-telemetry">
                  <div className="passport-telemetry-pills">
                    <span className="passport-telemetry-pill mono">
                      {lessonsCompleted}/{totalLessons} lessons
                    </span>
                    <span className="passport-telemetry-pill mono">
                      {practicedVocabCount}/{totalVocabCount} words
                    </span>
                  </div>
                  <span
                    className="passport-telemetry-pct mono"
                    style={{ color: unitTone.textHex }}
                  >
                    {pct}%
                  </span>
                </div>

                <div
                  className="progress-track passport-unit-track"
                  role="progressbar"
                  aria-label={`Unit ${unit.orderIndex}: ${unit.title} completion`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                >
                  <div
                    className={unitTone.fillClass}
                    style={{ width: unitTone.barWidthCss }}
                  />
                </div>
              </div>

              <div className="passport-unit-actions">
                <Link
                  href={`/units/${unit.id}`}
                  className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                >
                  {ctaLabel}
                </Link>
                <Link
                  href={`/dashboard?unit=${encodeURIComponent(unit.id)}`}
                  className="btn btn-ghost btn-sm passport-focus-btn"
                >
                  Focus Today ↗
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {stageFilter === 'All' && visibleUnits.length > 8 ? (
        <div className="passport-expand-footer print-hide">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-expanded={showAllPassportUnits}
            onClick={() => setShowAllPassportUnits((prev) => !prev)}
          >
            <span>
              {showAllPassportUnits
                ? 'Show Compact 8-Unit View'
                : `Show All ${visibleUnits.length} Units (${visibleUnits.length - 8} more)`}
            </span>
          </button>
        </div>
      ) : null}
    </section>
  );
}
