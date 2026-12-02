import Link from 'next/link';
import type { CompetencyMetric } from '@/types/domain';

interface CompetenciesCardProps {
  competencies: CompetencyMetric[];
}

export function CompetenciesCard({ competencies }: CompetenciesCardProps) {
  return (
    <section className="mualim-card col-6">
      <div className="card-header">
        <div>
          <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
            Live Mastery
          </div>
          <h3 className="card-title">Five English Competencies</h3>
        </div>
        <Link
          href="/progress"
          className="btn btn-ghost btn-sm"
          style={{ color: 'var(--teal-700)' }}
        >
          My Progress →
        </Link>
      </div>

      {competencies.map((item) => {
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
                  fontWeight: 600,
                  color: 'var(--ink-900)',
                }}
              >
                <span className={`status-dot ${dotTone}`} aria-hidden="true" />
                <span>{item.name}</span>
              </span>
              <span
                className="mono"
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  color:
                    item.score >= 75 ? 'var(--teal-700)' : 'var(--ink-700)',
                }}
              >
                {item.score}%
              </span>
            </div>
            <div className="progress-track">
              <div
                className={`progress-fill ${item.tone === 'amber' ? 'amber' : ''}`}
                style={{ width: `${Math.min(100, Math.max(0, item.score))}%` }}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}
