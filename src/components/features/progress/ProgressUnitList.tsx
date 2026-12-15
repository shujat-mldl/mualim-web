'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type { ProficiencyStage, ProgressUnitSummary } from '@/types/domain';

type PassportStageFilter = 'All' | ProficiencyStage;

const PASSPORT_STAGES: PassportStageFilter[] = [
  'All',
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

const STAGE_JEWEL_STYLES: Record<
  ProficiencyStage,
  { heading: string; badgeBg: string; badgeBorder: string }
> = {
  Foundation: {
    heading: '#065F46',
    badgeBg: '#ECFDF5',
    badgeBorder: '#6EE7B7',
  },
  Developing: {
    heading: '#115E59',
    badgeBg: '#F0FDFA',
    badgeBorder: '#5EEAD4',
  },
  Intermediate: {
    heading: '#9A3412',
    badgeBg: '#FFF7ED',
    badgeBorder: '#FDBA74',
  },
  Advanced: {
    heading: '#831843',
    badgeBg: '#FDF2F8',
    badgeBorder: '#F9A8D4',
  },
};

interface ProgressUnitListProps {
  unitSummaries: ProgressUnitSummary[];
}

export function ProgressUnitList({ unitSummaries }: ProgressUnitListProps) {
  const [stageFilter, setStageFilter] = useState<PassportStageFilter>('All');

  const visibleUnits = useMemo(() => {
    if (stageFilter === 'All') return unitSummaries;
    return unitSummaries.filter((u) => u.stage === stageFilter);
  }, [stageFilter, unitSummaries]);

  const miniR = 19;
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

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <div
            className="feedback-deck-filter-row"
            role="group"
            aria-label="Filter passport units by stage"
          >
            {PASSPORT_STAGES.map((stage) => (
              <button
                key={stage}
                type="button"
                className={`studio-pill-btn ${stageFilter === stage ? 'active' : ''}`}
                aria-pressed={stageFilter === stage}
                onClick={() => setStageFilter(stage)}
              >
                {stage === 'All' ? 'All Stages' : stage}
              </button>
            ))}
          </div>

          <Link
            href="/learning-path"
            className="btn btn-secondary btn-sm"
            style={{ color: 'var(--teal-700)' }}
          >
            Open World Map →
          </Link>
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

          return (
            <article
              key={unit.id}
              className={`passport-unit-card ${effectiveStatus}`}
            >
              <div className="passport-unit-top">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                  style={{ flexShrink: 0 }}
                >
                  <circle
                    cx="24"
                    cy="24"
                    r={miniR}
                    fill={unitTone.pillBgHex}
                    stroke={unitTone.ringTrackHex}
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r={miniR}
                    fill="none"
                    stroke={unitTone.ringStrokeHex}
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={miniCirc.toFixed(1)}
                    strokeDashoffset={offset.toFixed(1)}
                    transform="rotate(-90 24 24)"
                  />
                  <text
                    x="24"
                    y="28"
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
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      flexWrap: 'wrap',
                      marginBottom: '5px',
                    }}
                  >
                    <span
                      className="badge"
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 800,
                        background: stageStyle.badgeBg,
                        border: `1.5px solid ${stageStyle.badgeBorder}`,
                        color: stageStyle.heading,
                      }}
                    >
                      Unit {unit.orderIndex} · {unit.stage}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '16px',
                      fontWeight: 800,
                      color: stageStyle.heading,
                      lineHeight: 1.32,
                    }}
                  >
                    {unit.title}
                  </div>
                </div>
              </div>

              <div
                className="progress-track"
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

              <div className="passport-unit-actions">
                <Link
                  href={`/units/${unit.id}`}
                  className={`btn ${isActive ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                >
                  {isDone ? 'Review Unit ★' : 'Open Unit →'}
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
  );
}
