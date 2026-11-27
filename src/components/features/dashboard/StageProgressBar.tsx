'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import type { StageStepItem } from '@/types/domain';

interface StageProgressBarProps {
  stages: StageStepItem[];
}

export function StageProgressBar({ stages }: StageProgressBarProps) {
  const [lockedModalOpen, setLockedModalOpen] = useState(false);

  return (
    <>
      <div className="path-strip" aria-label="Proficiency Stage Progress">
        {stages.map((item, index) => (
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
                onClick={() => setLockedModalOpen(true)}
              >
                <Lock size={13} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            ) : (
              <Link
                href={item.href}
                className={`path-strip-item ${item.status}`}
              >
                <span aria-hidden="true">
                  {item.status === 'completed' ? '✓' : '●'}
                </span>
                <span>{item.label}</span>
              </Link>
            )}
          </Fragment>
        ))}

        <Link
          href="/learning-path"
          className="btn btn-ghost btn-sm"
          style={{ marginLeft: 'auto', color: 'var(--teal-700)' }}
        >
          View Full Path →
        </Link>
      </div>

      <Modal
        open={lockedModalOpen}
        title="How to Unlock Advanced Stage"
        onClose={() => setLockedModalOpen(false)}
      >
        <p>
          <strong>Advanced Stage</strong> unlocks automatically once you finish
          the Intermediate units and pass{' '}
          <strong>Milestone Checkpoint 2</strong> (a short spoken summary and
          quick review).
        </p>
      </Modal>
    </>
  );
}
