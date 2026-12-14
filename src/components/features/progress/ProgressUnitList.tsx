'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ProficiencyStage, ProgressUnitSummary } from '@/types/domain';

type PassportStageFilter = 'All' | ProficiencyStage;

const PASSPORT_STAGES: PassportStageFilter[] = [
  'All',
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

interface ProgressUnitListProps {
  unitSummaries: ProgressUnitSummary[];
}

export function ProgressUnitList({ unitSummaries }: ProgressUnitListProps) {
  const [stageFilter, setStageFilter] = useState<PassportStageFilter>('All');

  const visibleUnits = useMemo(() => {
    if (stageFilter === 'All') return unitSummaries;
    return unitSummaries.filter((u) => u.stage === stageFilter);
  }, [stageFilter, unitSummaries]);

  const miniR = 17;
  const miniCirc = 2 * Math.PI * miniR;

  return (
    <section className="mualim-card">
      <div
        className="card-header"
        style={{ flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}
      >
        <div>
          <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
            20-Unit Mastery Passport
          </div>
          <h2 className="card-title">Per-Unit Completion Summary</h2>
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
          const offset = miniCirc - (pct / 100) * miniCirc;

          return (
            <article
              key={unit.id}
              className={`passport-unit-card ${effectiveStatus}`}
            >
              <div className="passport-unit-top">
                <svg
                  width="44"
                  height="44"
                  viewBox="0 0 42 42"
                  aria-hidden="true"
                  style={{ flexShrink: 0 }}
                >
                  <circle
                    cx="21"
                    cy="21"
                    r={miniR}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="4"
                  />
                  <circle
                    cx="21"
                    cy="21"
                    r={miniR}
                    fill="none"
                    stroke={isDone ? '#149868' : '#0F766E'}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={miniCirc.toFixed(1)}
                    strokeDashoffset={offset.toFixed(1)}
                    transform="rotate(-90 21 21)"
                  />
                  <text
                    x="21"
                    y="25"
                    textAnchor="middle"
                    fontFamily="var(--font-ibm-plex-mono), monospace"
                    fontSize="10.5"
                    fontWeight="800"
                    fill="#09111E"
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
                      marginBottom: '4px',
                    }}
                  >
                    <span
                      className={`badge ${
                        isDone
                          ? 'badge-emerald'
                          : isActive
                            ? 'badge-teal'
                            : 'badge-neutral'
                      }`}
                    >
                      Unit {unit.orderIndex} · {unit.stage}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: '15.5px',
                      fontWeight: 800,
                      color: 'var(--ink-900)',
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
                  className={`progress-fill ${isDone ? 'emerald' : ''}`}
                  style={{ width: `${pct}%` }}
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
