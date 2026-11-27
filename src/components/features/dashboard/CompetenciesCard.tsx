import Link from 'next/link';
import type { CompetencyMetric } from '@/types/domain';

interface CompetenciesCardProps {
  competencies: CompetencyMetric[];
}

export function CompetenciesCard({ competencies }: CompetenciesCardProps) {
  return (
    <section className="mualim-card col-6">
      <div className="card-header">
        <h3 className="card-title">Five English Competencies</h3>
        <Link
          href="/progress"
          className="btn btn-ghost btn-sm"
          style={{ color: 'var(--teal-700)' }}
        >
          My Progress →
        </Link>
      </div>

      {competencies.map((item) => (
        <div key={item.name} className="skill-row">
          <div className="skill-row-top">
            <span style={{ fontWeight: 600, color: 'var(--ink-900)' }}>
              {item.name}
            </span>
            <span
              className="mono"
              style={{
                fontSize: '12.5px',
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
      ))}
    </section>
  );
}
