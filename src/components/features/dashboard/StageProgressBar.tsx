'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import type { ProficiencyStage, StageStepItem } from '@/types/domain';

interface StageProgressBarProps {
  stages: StageStepItem[];
}

export function StageProgressBar({ stages }: StageProgressBarProps) {
  const [lockedStage, setLockedStage] = useState<ProficiencyStage | null>(null);

  return (
    <>
      <nav className="path-strip" aria-label="Proficiency Stage Progress">
        {stages.map((item, index) => {
          const statusLabel =
            item.status === 'completed'
              ? 'Completed'
              : item.status === 'active'
                ? 'Current'
                : item.status === 'locked'
                  ? 'Locked'
                  : 'Unlocked';

          return (
            <Fragment key={item.stage}>
              {index > 0 ? (
                <span className="path-strip-arrow" aria-hidden="true">
                  →
                </span>
              ) : null}

              {item.status === 'locked' ? (
                <button
                  type="button"
                  className="path-strip-item locked"
                  onClick={() => setLockedStage(item.stage)}
                >
                  <Lock size={13} aria-hidden="true" />
                  <span>{item.label}</span>
                  <span className="sr-only"> ({statusLabel})</span>
                </button>
              ) : (
                <Link
                  href={item.href}
                  className={`path-strip-item ${item.status}`}
                  aria-current={item.status === 'active' ? 'step' : undefined}
                >
                  <span aria-hidden="true">
                    {item.status === 'completed' ? '✓' : '●'}
                  </span>
                  <span>{item.label}</span>
                  <span className="sr-only"> ({statusLabel})</span>
                </Link>
              )}
            </Fragment>
          );
        })}

        <Link
          href="/learning-path"
          className="btn btn-ghost btn-sm"
          style={{ marginLeft: 'auto', color: 'var(--teal-700)' }}
        >
          View Full Path →
        </Link>
      </nav>

      <Modal
        open={Boolean(lockedStage)}
        title={lockedStage ? `How to Unlock ${lockedStage} Stage` : 'Stage Locked'}
        onClose={() => setLockedStage(null)}
      >
        <p>
          <strong>{lockedStage} Stage</strong> unlocks automatically once you
          complete the preceding units in order along your Learning Path.
        </p>
      </Modal>
    </>
  );
}
