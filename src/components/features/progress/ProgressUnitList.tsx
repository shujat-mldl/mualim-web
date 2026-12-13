'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import type { ProgressUnitSummary } from '@/types/domain';

interface ProgressUnitListProps {
  unitSummaries: ProgressUnitSummary[];
}

export function ProgressUnitList({ unitSummaries }: ProgressUnitListProps) {
  const [lockedTitle, setLockedTitle] = useState<string | null>(null);

  return (
    <>
      <section className="mualim-card">
        <div className="card-header">
          <h2 className="card-title">Per-Unit Completion Summary</h2>
          <Link
            href="/learning-path"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--teal-700)' }}
          >
            Open Learning Path →
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {unitSummaries.map((unit) => {
            const isLocked = unit.status === 'locked';
            return (
              <div
                key={unit.id}
                className="list-item-row"
                style={{ marginBottom: 0 }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <strong style={{ fontSize: '13.5px' }}>
                      Unit {unit.orderIndex}: {unit.title}
                    </strong>
                    <span
                      className={`badge ${
                        unit.progressPct === 100
                          ? 'badge-emerald'
                          : unit.status === 'active'
                            ? 'badge-teal'
                            : 'badge-neutral'
                      }`}
                    >
                      {unit.stage}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      marginTop: '6px',
                      maxWidth: '340px',
                    }}
                  >
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-label={`Unit ${unit.orderIndex}: ${unit.title} completion`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.min(100, Math.max(0, unit.progressPct))}
                      style={{ flex: 1 }}
                    >
                      <div
                        className={`progress-fill ${unit.progressPct === 100 ? 'emerald' : ''}`}
                        style={{ width: `${unit.progressPct}%` }}
                      />
                    </div>
                    <span
                      className="mono"
                      style={{ fontSize: '12px', fontWeight: 700 }}
                    >
                      {unit.progressPct}%
                    </span>
                  </div>
                </div>

                <div style={{ flexShrink: 0 }}>
                  {isLocked ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setLockedTitle(unit.title)}
                    >
                      <Lock size={14} aria-hidden="true" />
                      <span>Locked</span>
                    </button>
                  ) : (
                    <Link
                      href={`/units/${unit.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      {unit.progressPct === 100 ? 'Review' : 'Open Unit'}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <Modal
        open={Boolean(lockedTitle)}
        title="How to Unlock This Unit"
        onClose={() => setLockedTitle(null)}
      >
        <p>
          <strong>{lockedTitle}</strong> unlocks automatically once you complete
          all lessons in the preceding unit along your Learning Path.
        </p>
      </Modal>
    </>
  );
}
