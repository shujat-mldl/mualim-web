'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import type { StageStepItem } from '@/types/domain';

interface StageProgressBarProps {
  stages: StageStepItem[];
}

export function StageProgressBar({ stages }: StageProgressBarProps) {
  return (
    <nav className="path-strip" aria-label="Proficiency Stage Progress">
      {stages.map((item, index) => {
        const effectiveStatus =
          item.status === 'locked' ? 'unlocked' : item.status;
        const statusLabel =
          effectiveStatus === 'completed'
            ? 'Completed'
            : effectiveStatus === 'active'
              ? 'Current'
              : 'Open';
        const marker =
          effectiveStatus === 'completed'
            ? '✓'
            : effectiveStatus === 'active'
              ? '★'
              : '●';

        return (
          <Fragment key={item.stage}>
            {index > 0 ? (
              <span className="path-strip-arrow" aria-hidden="true">
                →
              </span>
            ) : null}

            <Link
              href={item.href}
              className={`path-strip-item ${effectiveStatus}`}
              aria-current={effectiveStatus === 'active' ? 'step' : undefined}
            >
              <span aria-hidden="true">{marker}</span>
              <span>{item.label}</span>
              <span className="sr-only"> ({statusLabel})</span>
            </Link>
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
  );
}
