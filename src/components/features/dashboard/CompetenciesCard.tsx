import Link from 'next/link';
import { BookOpen, Headphones, Layers, Mic, PenLine } from 'lucide-react';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type { CompetencyMetric } from '@/types/domain';

interface CompetenciesCardProps {
  competencies: CompetencyMetric[];
}

function getCompetencyIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('speak') || lower.includes('pronunc')) return Mic;
  if (lower.includes('writ') || lower.includes('gram')) return PenLine;
  if (lower.includes('listen') || lower.includes('comp')) return Headphones;
  if (lower.includes('vocab')) return Layers;
  return BookOpen;
}

function getCompetencyTier(score: number): {
  label: string;
  toneClass: string;
} {
  if (score >= 75) return { label: 'Strong', toneClass: 'is-strong' };
  if (score >= 35) return { label: 'Developing', toneClass: 'is-developing' };
  if (score >= 1) return { label: 'Building', toneClass: 'is-building' };
  return { label: 'Ready', toneClass: 'is-ready' };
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

      <div className="competency-skill-list">
        {competencies.map((item) => {
          const clampedScore = Math.min(100, Math.max(0, item.score));
          const tone = getProgressTone(clampedScore);
          const SkillIcon = getCompetencyIcon(item.name);
          const tier = getCompetencyTier(clampedScore);

          return (
            <div key={item.name} className="skill-row competency-skill-card">
              <div className="skill-row-top">
                <span className="competency-skill-title-wrap">
                  <span
                    className={`competency-skill-icon ${tier.toneClass}`}
                    aria-hidden="true"
                  >
                    <SkillIcon size={16} />
                  </span>
                  <span className="competency-skill-name">{item.name}</span>
                  <span className={`competency-tier-pill ${tier.toneClass}`}>
                    {tier.label}
                  </span>
                </span>
                <span
                  className="mono competency-skill-pct"
                  style={{ color: tone.textHex }}
                >
                  {item.score}%
                </span>
              </div>
              <div
                className="progress-track competency-progress-track"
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
      </div>
    </section>
  );
}
