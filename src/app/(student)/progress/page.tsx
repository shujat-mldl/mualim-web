import Link from 'next/link';
import {
  Award,
  BookOpen,
  Check,
  Compass,
  Map,
  Mic,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { ProgressUnitList } from '@/components/features/progress/ProgressUnitList';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { loadProgressViewModel } from '@/lib/dashboard/loader';
import { getProgressTone } from '@/lib/ui/progress-tone';

function getPentagonPoint(
  index: number,
  total: number,
  radius: number,
  cx: number,
  cy: number
): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / Math.max(1, total);
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

function getShortCompetencyLabel(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes('speak')) return 'Speaking';
  if (lower.includes('pronunc')) return 'Pronunc.';
  if (lower.includes('vocab')) return 'Vocab';
  if (lower.includes('writ') || lower.includes('gram')) return 'Writing';
  if (lower.includes('listen') || lower.includes('comp')) return 'Listening';
  return name.split(' ')[0] ?? name;
}

export default async function ProgressPage() {
  const data = await loadProgressViewModel();
  const { student } = data;
  const speakingScore =
    data.competencies.find((c) => c.name === 'Speaking & Communication')
      ?.score ?? 0;

  const overallPct = Math.min(100, Math.max(0, data.overallProgressPct));
  const overallTone = getProgressTone(overallPct);
  const ringR = 36;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (overallTone.ringEffectivePct / 100) * ringCirc;

  // 5 Deterministic Fluency Milestone Badges
  const milestoneBadges = [
    {
      id: 'xp-climber',
      title: 'Fluency XP Climber',
      earned: student.fluencyXp >= 100,
      detail:
        student.fluencyXp >= 100
          ? `${student.fluencyXp.toLocaleString()} Fluency XP earned`
          : `${student.fluencyXp} / 100 Fluency XP`,
      icon: Zap,
    },
    {
      id: 'active-speaker',
      title: 'Confident Speaker',
      earned: speakingScore >= 50,
      detail:
        speakingScore >= 50
          ? `Speaking mastery at ${speakingScore}%`
          : `${speakingScore}% / 50% speaking mastery`,
      icon: Mic,
    },
    {
      id: 'vocab-builder',
      title: 'Vocabulary Builder',
      earned: data.practicedVocabCount >= 10,
      detail:
        data.practicedVocabCount >= 10
          ? `${data.practicedVocabCount} words practiced aloud`
          : `${data.practicedVocabCount} / 10 words practiced`,
      icon: BookOpen,
    },
    {
      id: 'checkpoint-1',
      title: 'Checkpoint 1 Gate',
      earned: data.checkpoint1Passed,
      detail: data.checkpoint1Passed
        ? 'Foundation & Developing milestone passed'
        : 'Complete Foundation & Developing units',
      icon: Award,
    },
    {
      id: 'unit-mastery',
      title: 'Unit Mastery',
      earned: data.completedUnitsCount >= 1,
      detail:
        data.completedUnitsCount >= 1
          ? `${data.completedUnitsCount} of ${data.totalUnitsCount} units mastered`
          : `0 / ${data.totalUnitsCount} units completed`,
      icon: Trophy,
    },
  ];
  const earnedBadgesCount = milestoneBadges.filter((b) => b.earned).length;

  // 5-Competency Pentagon Geometry (viewBox 0 0 260 220)
  const pentCx = 130;
  const pentCy = 114;
  const pentMaxR = 62;
  const pentDims = data.competencies.slice(0, 5);
  const pentRings = [0.33, 0.66, 1.0];
  const pentDataPoints = pentDims.map((item, idx) => {
    const pct = Math.min(100, Math.max(12, item.score));
    return getPentagonPoint(
      idx,
      pentDims.length,
      (pct / 100) * pentMaxR,
      pentCx,
      pentCy
    );
  });
  const pentPolygonPoints = pentDataPoints
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');
  const pentAriaSummary = pentDims
    .map((item) => `${item.name} ${item.score}%`)
    .join(', ');

  return (
    <div className="passport-shell">
      {/* Deep-Forest/Teal SpeakUp Mastery Passport Hero */}
      <section className="passport-hero" data-tour="progress-summary">
        <div className="passport-hero-main">
          <div className="passport-hero-identity">
            <SpeakUpCoachAvatar
              size={78}
              variant={overallPct >= 50 ? 'celebrating' : 'natural'}
            />

            <svg
              width="90"
              height="90"
              viewBox="0 0 90 90"
              role="img"
              aria-label={`Overall learning path mastery: ${overallPct}%`}
              style={{ flexShrink: 0 }}
            >
              <circle
                cx="45"
                cy="45"
                r={ringR}
                fill="none"
                stroke="rgba(255, 255, 255, 0.2)"
                strokeWidth="7.5"
              />
              <circle
                cx="45"
                cy="45"
                r={ringR}
                fill="none"
                stroke={overallTone.ringStrokeHex}
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeDasharray={ringCirc.toFixed(1)}
                strokeDashoffset={ringOffset.toFixed(1)}
                transform="rotate(-90 45 45)"
              />
              <text
                x="45"
                y="45"
                textAnchor="middle"
                fontFamily="var(--font-plus-jakarta-sans), sans-serif"
                fontSize="20"
                fontWeight="800"
                fill="#FFFFFF"
              >
                {overallPct}%
              </text>
              <text
                x="45"
                y="60"
                textAnchor="middle"
                fontFamily="var(--font-ibm-plex-mono), monospace"
                fontSize="9.5"
                fontWeight="600"
                fill="#A7F3D0"
              >
                PATH
              </text>
            </svg>

            <div>
              <span
                className="badge"
                style={{
                  background: 'rgba(11, 18, 32, 0.5)',
                  border: '1px solid rgba(52, 211, 153, 0.35)',
                  color: '#6EE7B7',
                  marginBottom: '6px',
                }}
              >
                SpeakUp Mastery Passport · {student.currentStage} Stage
              </span>
              <h1
                style={{
                  fontSize: '24px',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  letterSpacing: '-0.02em',
                }}
              >
                My Progress
              </h1>
              <p
                style={{
                  fontSize: '13.5px',
                  color: '#CBD5E1',
                  marginTop: '3px',
                }}
              >
                {student.cohortLabel} · {student.schoolName} ·{' '}
                <strong style={{ color: '#A7F3D0' }}>
                  {earnedBadgesCount} / {milestoneBadges.length} milestones earned
                </strong>
              </p>

              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  flexWrap: 'wrap',
                  marginTop: '10px',
                }}
              >
                <span className="badge badge-teal">
                  <Sparkles size={14} aria-hidden="true" />
                  <span className="mono">{student.fluencyXp.toLocaleString()} Fluency XP</span>
                </span>
                <span className="badge badge-emerald">
                  <Trophy size={14} aria-hidden="true" />
                  <span className="mono">All {data.totalUnitsCount} Units Open</span>
                </span>
              </div>
            </div>
          </div>

          <div className="passport-hero-actions">
            <Link href="/dashboard" className="btn btn-outline-white btn-sm">
              <Compass size={14} aria-hidden="true" />
              <span>{"← Today's Studio"}</span>
            </Link>
            <Link href="/learning-path" className="btn btn-outline-white btn-sm">
              <Map size={14} aria-hidden="true" />
              <span>{data.totalUnitsCount}-Unit World Map</span>
            </Link>
            <Link href="/speaking-studio" className="btn btn-white btn-sm">
              <Mic size={14} aria-hidden="true" />
              <span>AI Speaking Studio</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Top Proficiency Readiness KPI Strip */}
      <div className="grid-12">
        <div className="mualim-card col-3">
          <div className="micro-tile-header">
            <span className="status-dot emerald" aria-hidden="true" />
            <span className="kpi-eyebrow">Stage Readiness</span>
          </div>
          <div
            className="kpi-value"
            style={{
              color: 'var(--teal-700)',
              marginTop: '8px',
            }}
          >
            {student.currentStage}
          </div>
          <div
            className="mono"
            style={{
              fontSize: '12px',
              color: 'var(--ink-500)',
              marginTop: '6px',
            }}
          >
            {data.overallProgressPct}% overall path complete
          </div>
        </div>

        <div className="mualim-card col-3">
          <div className="micro-tile-header">
            <span
              className={`status-dot ${student.fluencyXp > 0 ? 'emerald' : 'amber'}`}
              aria-hidden="true"
            />
            <span className="kpi-eyebrow">Fluency XP Earned</span>
          </div>
          <div
            className="kpi-value"
            style={{ color: 'var(--amber-700)', marginTop: '8px' }}
          >
            {student.fluencyXp.toLocaleString()} XP
          </div>
          <div
            className="mono"
            style={{
              fontSize: '13px',
              color: 'var(--ink-500)',
              marginTop: '6px',
              fontWeight: 600,
            }}
          >
            All {data.totalUnitsCount} units unlocked
          </div>
        </div>

        <div className="mualim-card col-3">
          <div className="micro-tile-header">
            <span
              className={`status-dot ${data.completedUnitsCount > 0 ? 'emerald' : 'slate'}`}
              aria-hidden="true"
            />
            <span className="kpi-eyebrow">Units Completed</span>
          </div>
          <div className="kpi-value" style={{ marginTop: '8px' }}>
            {data.completedUnitsCount} / {data.totalUnitsCount}
          </div>
          <div
            style={{
              fontSize: '12px',
              color: 'var(--ink-500)',
              marginTop: '6px',
            }}
          >
            {data.checkpoint1Passed
              ? 'Checkpoint 1 passed'
              : 'Working toward Checkpoint 1'}
          </div>
        </div>

        <div className="mualim-card col-3">
          <div className="micro-tile-header">
            <span
              className={`status-dot ${data.practicedVocabCount > 0 ? 'amber' : 'slate'}`}
              aria-hidden="true"
            />
            <span className="kpi-eyebrow">Vocabulary Practiced</span>
          </div>
          <div className="kpi-value" style={{ marginTop: '8px' }}>
            {data.practicedVocabCount} / {data.totalUnlockedVocabCount}
          </div>
          <div
            style={{
              fontSize: '12px',
              color: 'var(--ink-500)',
              marginTop: '6px',
            }}
          >
            Across all {data.totalUnitsCount} open units
          </div>
        </div>
      </div>

      {/* Earned Fluency Milestones Showcase Strip */}
      <section className="mualim-card" aria-label="Earned Fluency Milestones">
        <div className="card-header">
          <div>
            <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
              Passport Stamps
            </div>
            <h2
              className="card-title"
              style={{ fontSize: '21px', fontWeight: 800, color: '#064E3B' }}
            >
              Earned Fluency Milestones
            </h2>
          </div>
          <span className="badge badge-emerald mono">
            {earnedBadgesCount} / {milestoneBadges.length} unlocked
          </span>
        </div>

        <div className="milestone-badge-grid">
          {milestoneBadges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.id}
                className={`milestone-badge-tile ${
                  badge.earned ? 'earned' : 'upcoming'
                }`}
              >
                <div className="milestone-badge-icon" aria-hidden="true">
                  <Icon size={18} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="milestone-badge-title">
                    <span>{badge.title}</span>
                    {badge.earned ? (
                      <span className="badge badge-emerald" style={{ fontSize: '10px', padding: '1px 6px' }}>
                        <Check size={10} aria-hidden="true" />
                        <span>Earned</span>
                      </span>
                    ) : null}
                  </div>
                  <div className="milestone-badge-detail">{badge.detail}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Middle Row: 5-Competency Pentagon + Bars */}
      <section className="mualim-card" data-tour="progress-competencies">
        <div className="card-header">
          <div>
            <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
              Live Mastery
            </div>
            <h2
              className="card-title"
              style={{ fontSize: '21px', fontWeight: 800, color: '#064E3B' }}
            >
              Five English Competencies
            </h2>
          </div>
          <span className="badge badge-teal">Pentagon Profile</span>
        </div>

        <div className="grid-12" style={{ alignItems: 'center' }}>
          {pentDims.length >= 3 ? (
            <div className="fluency-radar-wrap col-5">
              <svg
                width="260"
                height="220"
                viewBox="0 0 260 220"
                role="img"
                aria-label={`Five English competencies pentagon chart: ${pentAriaSummary}`}
                className="fluency-radar-svg"
              >
                {pentRings.map((ratio) => {
                  const ringPts = pentDims
                    .map((_, idx) => {
                      const pt = getPentagonPoint(
                        idx,
                        pentDims.length,
                        pentMaxR * ratio,
                        pentCx,
                        pentCy
                      );
                      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      key={ratio}
                      points={ringPts}
                      fill={
                        ratio === 1.0 ? 'rgba(15, 118, 110, 0.03)' : 'none'
                      }
                      stroke={ratio === 1.0 ? '#94A3B8' : '#CBD5E1'}
                      strokeWidth={ratio === 1.0 ? '1.2' : '1'}
                      strokeDasharray={ratio === 1.0 ? undefined : '3 3'}
                    />
                  );
                })}

                {pentDims.map((item, idx) => {
                  const outer = getPentagonPoint(
                    idx,
                    pentDims.length,
                    pentMaxR,
                    pentCx,
                    pentCy
                  );
                  return (
                    <line
                      key={`spoke-${item.name}`}
                      x1={pentCx}
                      y1={pentCy}
                      x2={outer.x.toFixed(1)}
                      y2={outer.y.toFixed(1)}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                  );
                })}

                <polygon
                  points={pentPolygonPoints}
                  fill="rgba(20, 152, 104, 0.22)"
                  stroke="#0F766E"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />

                {pentDataPoints.map((pt, idx) => (
                  <circle
                    key={`vertex-${pentDims[idx]?.name ?? idx}`}
                    cx={pt.x.toFixed(1)}
                    cy={pt.y.toFixed(1)}
                    r="3.8"
                    fill="#04483C"
                    stroke="#FFFFFF"
                    strokeWidth="1.4"
                  />
                ))}

                {pentDims.map((item, idx) => {
                  const labelPt = getPentagonPoint(
                    idx,
                    pentDims.length,
                    pentMaxR + 18,
                    pentCx,
                    pentCy
                  );
                  const dx = labelPt.x - pentCx;
                  const anchor =
                    Math.abs(dx) < 8 ? 'middle' : dx > 0 ? 'start' : 'end';
                  const dy = labelPt.y < pentCy - pentMaxR * 0.7 ? -2 : 4;
                  return (
                    <text
                      key={`label-${item.name}`}
                      x={labelPt.x.toFixed(1)}
                      y={(labelPt.y + dy).toFixed(1)}
                      textAnchor={anchor}
                      fontFamily="var(--font-plus-jakarta-sans), sans-serif"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="#1E293B"
                    >
                      {getShortCompetencyLabel(item.name)}
                    </text>
                  );
                })}
              </svg>
            </div>
          ) : null}

          <div className="col-7">
            {data.competencies.map((item) => {
              const compTone = getProgressTone(item.score);
              const dotTone =
                item.score >= 75
                  ? 'emerald'
                  : item.score > 0
                    ? 'amber'
                    : 'slate';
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
                      <span
                        className={`status-dot ${dotTone}`}
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                    </span>
                    <span
                      className="mono"
                      style={{
                        fontSize: '14.5px',
                        fontWeight: 800,
                        color: compTone.textHex,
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
                    aria-valuenow={compTone.clampedPct}
                  >
                    <div
                      className={compTone.fillClass}
                      style={{
                        width: compTone.barWidthCss,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stage-Filterable Unit Passport Grid */}
      <ProgressUnitList unitSummaries={data.unitSummaries} />
    </div>
  );
}
