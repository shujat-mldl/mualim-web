import Link from 'next/link';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type { CompetencyMetric } from '@/types/domain';

interface CompetenciesCardProps {
  competencies: CompetencyMetric[];
}

export function CompetenciesCard({ competencies }: CompetenciesCardProps) {
  const allZero =
    competencies.length > 0 && competencies.every((c) => c.score === 0);

  return (
    <section className="mualim-card col-6">
      <div className="card-header">
        <div>
          <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
            Live Mastery
          </div>
          <h2
            className="card-title"
            style={{ fontSize: '20px', fontWeight: 800, color: '#064E3B' }}
          >
            Five English Competencies
          </h2>
        </div>
        <Link
          href="/progress"
          className="btn btn-ghost btn-sm"
          style={{ color: 'var(--teal-700)' }}
        >
          My Progress →
        </Link>
      </div>

      {allZero ? (
        <p
          style={{
            fontSize: '12.5px',
            color: 'var(--ink-500)',
            marginBottom: '12px',
          }}
        >
          Scores populate automatically as you complete lesson steps and
          Speaking Studio turns.
        </p>
      ) : null}

      {competencies.map((item) => {
        const clampedScore = Math.min(100, Math.max(0, item.score));
        const tone = getProgressTone(clampedScore);
        const dotTone =
          item.score >= 75 ? 'emerald' : item.score > 0 ? 'amber' : 'slate';

        return (
          <div key={item.name} className="skill-row">
            <div className="skill-row-top">
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '15px',
                  fontWeight: 700,
                  color: '#09111E',
                }}
              >
                <span className={`status-dot ${dotTone}`} aria-hidden="true" />
                <span>{item.name}</span>
              </span>
              <span
                className="mono"
                style={{
                  fontSize: '14.5px',
                  fontWeight: 800,
                  color: tone.textHex,
                }}
              >
                {item.score}%
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label={`${item.name} mastery`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={clampedScore}
            >
              <div
                className={tone.fillClass}
                style={{ width: tone.barWidthCss }}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}
