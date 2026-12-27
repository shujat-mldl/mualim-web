import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  Compass,
  GraduationCap,
  Headphones,
  Layers,
  Mic,
  PenLine,
  Sparkles,
  Stethoscope,
  Trophy,
  Zap,
} from 'lucide-react';
import { StudentPlanPassportCard } from '@/components/features/commercial/StudentPlanPassportCard';
import { ProgressUnitList } from '@/components/features/progress/ProgressUnitList';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { loadStudentEntitlementPassport } from '@/lib/commercial/queries';
import { loadProgressViewModel } from '@/lib/dashboard/loader';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type { ProficiencyStage } from '@/types/domain';

const VALID_PROGRESS_STAGES: readonly ProficiencyStage[] = [
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

interface ProgressSearchParams {
  stage?: string | string[];
}

interface ProgressPageProps {
  searchParams?: Promise<ProgressSearchParams>;
}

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

export default async function ProgressPage({
  searchParams,
}: ProgressPageProps) {
  const [params, data, entitlementPassport] = await Promise.all([
    searchParams ?? Promise.resolve<ProgressSearchParams>({}),
    loadProgressViewModel(),
    loadStudentEntitlementPassport(),
  ]);
  const rawStage = Array.isArray(params.stage) ? params.stage[0] : params.stage;
  const parsedStage: 'All' | ProficiencyStage =
    rawStage &&
    (VALID_PROGRESS_STAGES as readonly string[]).includes(rawStage)
      ? (rawStage as ProficiencyStage)
      : 'All';
  const { student } = data;
  const speakingScore =
    data.competencies.find((c) => c.name === 'Speaking & Communication')
      ?.score ?? 0;

  const overallPct = Math.min(100, Math.max(0, data.overallProgressPct));
  const overallTone = getProgressTone(overallPct);
  const ringR = 36;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (overallTone.ringEffectivePct / 100) * ringCirc;

  const xpGoalPct = Math.min(100, Math.round((student.fluencyXp / 500) * 100));
  const unitsPct =
    data.totalUnitsCount > 0
      ? Math.min(
          100,
          Math.round((data.completedUnitsCount / data.totalUnitsCount) * 100)
        )
      : 0;
  const vocabPct =
    data.totalUnlockedVocabCount > 0
      ? Math.min(
          100,
          Math.round(
            (data.practicedVocabCount / data.totalUnlockedVocabCount) * 100
          )
        )
      : 0;

  // 5 Deterministic Fluency Milestone Badges
  const milestoneBadges = [
    {
      id: 'xp-climber',
      title: 'Fluency XP Climber',
      earned: student.fluencyXp >= 100,
      progressPct: Math.min(100, Math.round((student.fluencyXp / 100) * 100)),
      detail:
        student.fluencyXp >= 100
          ? `${student.fluencyXp.toLocaleString('en-US')} Fluency XP earned`
          : `${student.fluencyXp} / 100 Fluency XP`,
      icon: Zap,
    },
    {
      id: 'active-speaker',
      title: 'Confident Speaker',
      earned: speakingScore >= 50,
      progressPct: Math.min(100, Math.round((speakingScore / 50) * 100)),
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
      progressPct: Math.min(
        100,
        Math.round((data.practicedVocabCount / 10) * 100)
      ),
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
      progressPct: data.checkpoint1Passed ? 100 : Math.min(95, overallPct),
      detail: data.checkpoint1Passed
        ? 'Foundation & Developing milestone passed'
        : 'Complete Foundation & Developing units',
      icon: Award,
    },
    {
      id: 'unit-mastery',
      title: 'Unit Mastery',
      earned: data.completedUnitsCount >= 1,
      progressPct: unitsPct,
      detail:
        data.completedUnitsCount >= 1
          ? `${data.completedUnitsCount} of ${data.totalUnitsCount} units mastered`
          : `0 / ${data.totalUnitsCount} units completed`,
      icon: Trophy,
    },
  ];
  const earnedBadgesCount = milestoneBadges.filter((b) => b.earned).length;

  // 5-Competency Pentagon Geometry (crisp 1:1 viewBox 0 0 374 190)
  const pentCx = 187;
  const pentCy = 104;
  const pentMaxR = 80;
  const pentDims = data.competencies.slice(0, 5);
  const pentRings = [0.25, 0.5, 0.75, 1.0];
  const pentDataPoints = pentDims.map((item, idx) => {
    const pct = Math.min(100, Math.max(16, item.score));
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

  const avgCompetencyPct =
    pentDims.length > 0
      ? Math.round(
          pentDims.reduce((sum, item) => sum + item.score, 0) / pentDims.length
        )
      : 0;
  const topCompetency =
    pentDims.length > 0
      ? [...pentDims].sort((a, b) => b.score - a.score)[0]
      : null;
  const topCompetencyLabel =
    topCompetency && topCompetency.score > 0
      ? `${getShortCompetencyLabel(topCompetency.name)} (${topCompetency.score}%)`
      : 'Start Lesson 1';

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

            <div style={{ minWidth: 0, flex: 1 }}>
              <span className="hero-eyebrow-pill badge-stage-prominent">
                SpeakUp Mastery Passport · {student.currentStage} Stage
              </span>
              <h1
                style={{
                  fontSize: '25px',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.2,
                  margin: 0,
                }}
              >
                My Progress
              </h1>
              <p
                style={{
                  fontSize: '14px',
                  color: '#ECFDF5',
                  marginTop: '4px',
                }}
              >
                {student.cohortLabel} · {student.schoolName} ·{' '}
                <strong style={{ color: '#FDE68A' }}>
                  {earnedBadgesCount} / {milestoneBadges.length} milestones
                  earned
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
                <span className="passport-hero-chip">
                  <Sparkles size={14} aria-hidden="true" />
                  <span className="mono">
                    {student.fluencyXp.toLocaleString('en-US')} Fluency XP
                  </span>
                </span>
                <span className="passport-hero-chip is-mint">
                  <Trophy size={14} aria-hidden="true" />
                  <span className="mono">
                    All {data.totalUnitsCount} Units Open
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="passport-hero-actions">
            <Link href="/dashboard" className="btn btn-outline-white btn-sm">
              <Compass size={14} aria-hidden="true" />
              <span>{"← Today's Studio"}</span>
            </Link>
            {!student.placementCompleted &&
            student.role !== 'teacher' &&
            student.role !== 'coordinator' ? (
              <Link href="/placement" className="btn btn-outline-white btn-sm">
                <Sparkles size={14} aria-hidden="true" />
                <span>3-Min Placement Check (+30 XP)</span>
              </Link>
            ) : null}
            <Link href="/speaking-studio" className="btn btn-white btn-sm">
              <Mic size={14} aria-hidden="true" />
              <span>AI Speaking Studio</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Top Proficiency Readiness KPI Strip */}
      <div className="passport-kpi-grid">
        <div className="mualim-card passport-kpi-card is-emerald">
          <div className="passport-kpi-top">
            <span className="passport-kpi-icon is-emerald" aria-hidden="true">
              <Compass size={18} />
            </span>
            <span className="kpi-eyebrow">Stage Readiness</span>
          </div>
          <div className="kpi-value" style={{ color: '#064E3B' }}>
            {student.currentStage}
          </div>
          <div className="passport-kpi-footer">
            <div className="passport-kpi-mini-track" aria-hidden="true">
              <div
                className="passport-kpi-mini-fill is-emerald"
                style={{ width: `${Math.max(4, overallPct)}%` }}
              />
            </div>
            <span className="mono passport-kpi-caption">
              {data.overallProgressPct}% overall path complete
            </span>
          </div>
        </div>

        <div className="mualim-card passport-kpi-card is-gold">
          <div className="passport-kpi-top">
            <span className="passport-kpi-icon is-gold" aria-hidden="true">
              <Sparkles size={18} />
            </span>
            <span className="kpi-eyebrow">Fluency XP Earned</span>
          </div>
          <div className="kpi-value" style={{ color: '#92400E' }}>
            {student.fluencyXp.toLocaleString('en-US')} XP
          </div>
          <div className="passport-kpi-footer">
            <div className="passport-kpi-mini-track" aria-hidden="true">
              <div
                className="passport-kpi-mini-fill is-gold"
                style={{ width: `${Math.max(4, xpGoalPct)}%` }}
              />
            </div>
            <span className="mono passport-kpi-caption">
              All {data.totalUnitsCount} units unlocked
            </span>
          </div>
        </div>

        <div className="mualim-card passport-kpi-card is-teal">
          <div className="passport-kpi-top">
            <span className="passport-kpi-icon is-teal" aria-hidden="true">
              <Trophy size={18} />
            </span>
            <span className="kpi-eyebrow">Units Completed</span>
          </div>
          <div className="kpi-value" style={{ color: '#0F766E' }}>
            {data.completedUnitsCount} / {data.totalUnitsCount}
          </div>
          <div className="passport-kpi-footer">
            <div className="passport-kpi-mini-track" aria-hidden="true">
              <div
                className="passport-kpi-mini-fill is-teal"
                style={{ width: `${Math.max(4, unitsPct)}%` }}
              />
            </div>
            <span className="passport-kpi-caption">
              {data.checkpoint1Passed
                ? 'Checkpoint 1 passed'
                : 'Working toward Checkpoint 1'}
            </span>
          </div>
        </div>

        <div className="mualim-card passport-kpi-card is-emerald">
          <div className="passport-kpi-top">
            <span className="passport-kpi-icon is-emerald" aria-hidden="true">
              <BookOpen size={18} />
            </span>
            <span className="kpi-eyebrow">Vocabulary Practiced</span>
          </div>
          <div className="kpi-value" style={{ color: '#064E3B' }}>
            {data.practicedVocabCount} / {data.totalUnlockedVocabCount}
          </div>
          <div className="passport-kpi-footer">
            <div className="passport-kpi-mini-track" aria-hidden="true">
              <div
                className="passport-kpi-mini-fill is-emerald"
                style={{ width: `${Math.max(4, vocabPct)}%` }}
              />
            </div>
            <span className="passport-kpi-caption">
              Across all {data.totalUnitsCount} open units
            </span>
          </div>
        </div>
      </div>

      {/* Earned Fluency Milestones Showcase Strip */}
      <section
        className="mualim-card milestones-showcase-card"
        aria-label="Earned Fluency Milestones"
      >
        <div className="card-header">
          <h2
            className="card-title milestones-showcase-heading"
            style={{ fontSize: '23px', fontWeight: 800, color: '#064E3B' }}
          >
            Earned Fluency Milestones
          </h2>
          <span className="badge badge-emerald mono milestones-unlocked-badge">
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
                  <Icon size={22} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="milestone-badge-title">
                    <span>{badge.title}</span>
                    {badge.earned ? (
                      <span
                        className="badge badge-emerald"
                        style={{ fontSize: '12px', padding: '1px 6px' }}
                      >
                        <Check size={10} aria-hidden="true" />
                        <span>Earned</span>
                      </span>
                    ) : null}
                  </div>
                  <div className="milestone-badge-detail">{badge.detail}</div>
                  {!badge.earned ? (
                    <div className="milestone-micro-track" aria-hidden="true">
                      <div
                        className="milestone-micro-fill"
                        style={{ width: `${Math.max(4, badge.progressPct)}%` }}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Middle Row: 5-Competency Pentagon + Compact Skill Cards */}
      <section
        className="mualim-card competencies-compact-card"
        data-tour="progress-competencies"
      >
        <div className="card-header">
          <h2
            className="card-title"
            style={{ fontSize: '18.5px', fontWeight: 800, color: '#064E3B' }}
          >
            Five English Competencies
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="badge badge-emerald mono">
              Avg {avgCompetencyPct}%
            </span>
            <Link href="/feedback/latest" className="btn btn-secondary btn-sm">
              <Mic size={14} aria-hidden="true" />
              <span>Latest Speaking Radar &amp; Retries →</span>
            </Link>
          </div>
        </div>

        <div className="grid-12" style={{ alignItems: 'center' }}>
          {pentDims.length >= 3 ? (
            <div className="fluency-radar-wrap col-5">
              <svg
                width="374"
                height="190"
                viewBox="0 0 374 190"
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
                        ratio === 1.0 ? 'rgba(15, 118, 110, 0.05)' : 'none'
                      }
                      stroke={ratio === 1.0 ? '#64748B' : '#CBD5E1'}
                      strokeWidth={ratio === 1.0 ? '1.6' : '1.1'}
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
                      stroke="#CBD5E1"
                      strokeWidth="1.1"
                    />
                  );
                })}

                <circle cx={pentCx} cy={pentCy} r="2.2" fill="#94A3B8" />

                <polygon
                  points={pentPolygonPoints}
                  fill="rgba(20, 152, 104, 0.24)"
                  stroke="#0F766E"
                  strokeWidth="2.6"
                  strokeLinejoin="round"
                />

                {pentDataPoints.map((pt, idx) => (
                  <g key={`vertex-${pentDims[idx]?.name ?? idx}`}>
                    <circle
                      cx={pt.x.toFixed(1)}
                      cy={pt.y.toFixed(1)}
                      r="7.5"
                      fill="rgba(16, 185, 129, 0.22)"
                    />
                    <circle
                      cx={pt.x.toFixed(1)}
                      cy={pt.y.toFixed(1)}
                      r="4.6"
                      fill="#04483C"
                      stroke="#FFFFFF"
                      strokeWidth="1.8"
                    />
                  </g>
                ))}

                {pentDims.map((item, idx) => {
                  const outerVertex = getPentagonPoint(
                    idx,
                    pentDims.length,
                    pentMaxR,
                    pentCx,
                    pentCy
                  );
                  if (idx === 0) {
                    return (
                      <text
                        key={`label-${item.name}`}
                        x={pentCx}
                        y={14}
                        textAnchor="middle"
                        fontFamily="var(--font-plus-jakarta-sans), sans-serif"
                      >
                        <tspan fontSize="12.5" fontWeight="800" fill="#09111E">
                          {getShortCompetencyLabel(item.name)}{' '}
                        </tspan>
                        <tspan
                          fontSize="12"
                          fontWeight="800"
                          fill="#0F766E"
                          className="mono"
                        >
                          {item.score}%
                        </tspan>
                      </text>
                    );
                  }
                  if (idx === 2 || idx === 3) {
                    const bottomX =
                      idx === 2
                        ? (outerVertex.x + 6).toFixed(1)
                        : (outerVertex.x - 6).toFixed(1);
                    return (
                      <text
                        key={`label-${item.name}`}
                        x={bottomX}
                        y={184}
                        textAnchor={idx === 2 ? 'start' : 'end'}
                        fontFamily="var(--font-plus-jakarta-sans), sans-serif"
                      >
                        <tspan fontSize="12.5" fontWeight="800" fill="#09111E">
                          {getShortCompetencyLabel(item.name)}{' '}
                        </tspan>
                        <tspan
                          fontSize="12"
                          fontWeight="800"
                          fill="#0F766E"
                          className="mono"
                        >
                          {item.score}%
                        </tspan>
                      </text>
                    );
                  }
                  const sideX =
                    idx === 1
                      ? (outerVertex.x + 11).toFixed(1)
                      : (outerVertex.x - 11).toFixed(1);
                  const sideY = (outerVertex.y - 3).toFixed(1);
                  return (
                    <text
                      key={`label-${item.name}`}
                      x={sideX}
                      y={sideY}
                      textAnchor={idx === 1 ? 'start' : 'end'}
                      fontFamily="var(--font-plus-jakarta-sans), sans-serif"
                    >
                      <tspan fontSize="12.5" fontWeight="800" fill="#09111E">
                        {getShortCompetencyLabel(item.name)}
                      </tspan>
                      <tspan
                        x={sideX}
                        dy="15"
                        fontSize="12"
                        fontWeight="800"
                        fill="#0F766E"
                        className="mono"
                      >
                        {item.score}%
                      </tspan>
                    </text>
                  );
                })}
              </svg>

              <div className="fluency-radar-legend">
                <span className="fluency-radar-pill">
                  <span className="fluency-radar-pill-label">Profile Avg</span>
                  <strong className="mono">{avgCompetencyPct}%</strong>
                </span>
                <span className="fluency-radar-pill is-highlight">
                  <span className="fluency-radar-pill-label">Top Skill</span>
                  <strong>{topCompetencyLabel}</strong>
                </span>
              </div>
            </div>
          ) : null}

          <div className="col-7 competency-skill-list">
            {data.competencies.map((item) => {
              const compTone = getProgressTone(item.score);
              const SkillIcon = getCompetencyIcon(item.name);
              const tier = getCompetencyTier(item.score);
              return (
                <div key={item.name} className="skill-row competency-skill-card">
                  <div className="skill-row-top">
                    <span className="competency-skill-title-wrap">
                      <span
                        className={`competency-skill-icon ${tier.toneClass}`}
                        aria-hidden="true"
                      >
                        <SkillIcon size={14} />
                      </span>
                      <span className="competency-skill-name">{item.name}</span>
                      <span
                        className={`competency-tier-pill ${tier.toneClass}`}
                      >
                        {tier.label}
                      </span>
                    </span>
                    <span
                      className="mono competency-skill-pct"
                      style={{ color: compTone.textHex }}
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

      {/* In-App Access Plan Passport & Checksummed Voucher Activation (Wave COM-2) */}
      <StudentPlanPassportCard initialPassport={entitlementPassport} />

      {/* Cross-Vertical Exam & Career Mastery Dossier (Wave DEPTH-4, Gap T3) */}
      {data.crossVertical ? (
        <section
          className="mualim-card cross-vertical-dossier-section"
          aria-label="Cross-Vertical Exam and Career Mastery Dossier"
        >
          <div className="card-header">
            <div>
              <h2
                className="card-title"
                style={{ fontSize: '20px', fontWeight: 800, color: '#064E3B' }}
              >
                Cross-Vertical Exam &amp; Career Mastery Dossier
              </h2>
              <p className="cross-vertical-dossier-subtitle">
                Unified readiness snapshot across IELTS Band 7.5+, OET 2.0
                Healthcare, Career &amp; Interviews, and O-Level &amp; Board
                studios.
              </p>
            </div>
            <span
              className={`badge mono ${
                data.crossVertical.totalDueErrorGenomes > 0
                  ? 'badge-amber'
                  : 'badge-emerald'
              }`}
            >
              {data.crossVertical.totalDueErrorGenomes > 0
                ? `${data.crossVertical.totalDueErrorGenomes} Due Error-Genomes`
                : 'All Spaced Vaults Clear'}
            </span>
          </div>

          <div className="cross-vertical-dossier-grid">
            {/* IELTS Band 7.5+ Card */}
            <article className="cross-vertical-dossier-card">
              <div className="cross-vertical-dossier-head">
                <span className="cross-vertical-dossier-icon">
                  <GraduationCap size={17} aria-hidden="true" />
                </span>
                <div className="cross-vertical-dossier-title-col">
                  <div className="cross-vertical-dossier-name">
                    IELTS Band 7.5+ Studio
                  </div>
                  <span className="cross-vertical-dossier-meta mono">
                    {data.crossVertical.ielts.lessonsMastered} /{' '}
                    {data.crossVertical.ielts.totalLessons} lessons mastered
                  </span>
                </div>
              </div>
              <div className="cross-vertical-dossier-kpi-row">
                <div>
                  <span className="cross-vertical-dossier-kpi-label">
                    Latest Mock Band
                  </span>
                  <div className="cross-vertical-dossier-kpi-val mono">
                    {data.crossVertical.ielts.latestOverallBand !== null
                      ? `Band ${data.crossVertical.ielts.latestOverallBand.toFixed(1)}`
                      : 'No Mock Yet'}
                  </div>
                </div>
                <div>
                  <span className="cross-vertical-dossier-kpi-label">
                    Mocks Logged
                  </span>
                  <div className="cross-vertical-dossier-kpi-val mono">
                    {data.crossVertical.ielts.mocksCompleted}
                  </div>
                </div>
              </div>
              <div className="cross-vertical-dossier-actions">
                <Link href="/ielts" className="btn btn-secondary btn-sm">
                  <span>Open IELTS Studio</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
                {data.crossVertical.ielts.dueRecallCount > 0 ? (
                  <Link
                    href="/ielts/simulations/ielts-m8-s1"
                    className="btn btn-primary btn-sm"
                  >
                    <span>
                      Review {data.crossVertical.ielts.dueRecallCount} Due
                    </span>
                  </Link>
                ) : null}
              </div>
            </article>

            {/* OET 2.0 Healthcare Card */}
            <article className="cross-vertical-dossier-card">
              <div className="cross-vertical-dossier-head">
                <span className="cross-vertical-dossier-icon">
                  <Stethoscope size={17} aria-hidden="true" />
                </span>
                <div className="cross-vertical-dossier-title-col">
                  <div className="cross-vertical-dossier-name">
                    OET 2.0 Clinical Studio
                  </div>
                  <span className="cross-vertical-dossier-meta mono">
                    {data.crossVertical.oet.lessonsMastered} /{' '}
                    {data.crossVertical.oet.totalLessons} lessons mastered
                  </span>
                </div>
              </div>
              <div className="cross-vertical-dossier-kpi-row">
                <div>
                  <span className="cross-vertical-dossier-kpi-label">
                    Latest Min Sub-Test
                  </span>
                  <div className="cross-vertical-dossier-kpi-val mono">
                    {data.crossVertical.oet.latestOverallSubtestMin !== null
                      ? `${data.crossVertical.oet.latestOverallSubtestMin} / 500`
                      : 'No Mock Yet'}
                  </div>
                </div>
                <div>
                  <span className="cross-vertical-dossier-kpi-label">
                    Regulator Passes
                  </span>
                  <div className="cross-vertical-dossier-kpi-val mono">
                    {data.crossVertical.oet.regulatorPassesCount} /{' '}
                    {data.crossVertical.oet.mocksCompleted}
                  </div>
                </div>
              </div>
              <div className="cross-vertical-dossier-actions">
                <Link href="/oet" className="btn btn-secondary btn-sm">
                  <span>Open OET Studio</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
                {data.crossVertical.oet.dueRecallCount > 0 ? (
                  <Link
                    href="/oet/simulations/o8-m1"
                    className="btn btn-primary btn-sm"
                  >
                    <span>
                      Review {data.crossVertical.oet.dueRecallCount} Due
                    </span>
                  </Link>
                ) : null}
              </div>
            </article>

            {/* Career & Interviews Card */}
            <article className="cross-vertical-dossier-card">
              <div className="cross-vertical-dossier-head">
                <span className="cross-vertical-dossier-icon">
                  <Briefcase size={17} aria-hidden="true" />
                </span>
                <div className="cross-vertical-dossier-title-col">
                  <div className="cross-vertical-dossier-name">
                    Career &amp; Interviews Studio
                  </div>
                  <span className="cross-vertical-dossier-meta mono">
                    {data.crossVertical.career.lessonsMastered} /{' '}
                    {data.crossVertical.career.totalLessons} lessons mastered
                  </span>
                </div>
              </div>
              <div className="cross-vertical-dossier-kpi-row">
                <div>
                  <span className="cross-vertical-dossier-kpi-label">
                    Latest Hiring BARS
                  </span>
                  <div className="cross-vertical-dossier-kpi-val mono">
                    {data.crossVertical.career.latestOverallBars !== null
                      ? `${data.crossVertical.career.latestOverallBars.toFixed(2)} / 5.0`
                      : 'No Loop Yet'}
                  </div>
                </div>
                <div>
                  <span className="cross-vertical-dossier-kpi-label">
                    Hire-Bar Passes
                  </span>
                  <div className="cross-vertical-dossier-kpi-val mono">
                    {data.crossVertical.career.hirePassesCount} /{' '}
                    {data.crossVertical.career.mocksCompleted}
                  </div>
                </div>
              </div>
              <div className="cross-vertical-dossier-actions">
                <Link href="/career" className="btn btn-secondary btn-sm">
                  <span>Open Career Studio</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
                {data.crossVertical.career.dueRecallCount > 0 ? (
                  <Link
                    href="/career/simulations/c8-m1"
                    className="btn btn-primary btn-sm"
                  >
                    <span>
                      Review {data.crossVertical.career.dueRecallCount} Due
                    </span>
                  </Link>
                ) : null}
              </div>
            </article>

            {/* O-Level & Pakistani Board Card */}
            <article className="cross-vertical-dossier-card">
              <div className="cross-vertical-dossier-head">
                <span className="cross-vertical-dossier-icon">
                  <BookOpen size={17} aria-hidden="true" />
                </span>
                <div className="cross-vertical-dossier-title-col">
                  <div className="cross-vertical-dossier-name">
                    O-Level &amp; Board Studio
                  </div>
                  <span className="cross-vertical-dossier-meta mono">
                    {data.crossVertical.olevel.lessonsMastered} /{' '}
                    {data.crossVertical.olevel.totalLessons} lessons mastered
                  </span>
                </div>
              </div>
              <div className="cross-vertical-dossier-kpi-row">
                <div>
                  <span className="cross-vertical-dossier-kpi-label">
                    Latest Predicted Grade
                  </span>
                  <div className="cross-vertical-dossier-kpi-val mono">
                    {data.crossVertical.olevel.latestPredictedGrade ??
                      'No Paper Yet'}
                  </div>
                </div>
                <div>
                  <span className="cross-vertical-dossier-kpi-label">
                    Target Grade Passes
                  </span>
                  <div className="cross-vertical-dossier-kpi-val mono">
                    {data.crossVertical.olevel.targetPassesCount} /{' '}
                    {data.crossVertical.olevel.mocksCompleted}
                  </div>
                </div>
              </div>
              <div className="cross-vertical-dossier-actions">
                <Link href="/olevel" className="btn btn-secondary btn-sm">
                  <span>Open O-Level Studio</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
                {data.crossVertical.olevel.dueRecallCount > 0 ? (
                  <Link
                    href="/olevel/simulations/ob8-m1"
                    className="btn btn-primary btn-sm"
                  >
                    <span>
                      Review {data.crossVertical.olevel.dueRecallCount} Due
                    </span>
                  </Link>
                ) : null}
              </div>
            </article>
          </div>
        </section>
      ) : null}

      {/* Stage-Filterable Unit Passport Grid */}
      <ProgressUnitList
        unitSummaries={data.unitSummaries}
        initialStageFilter={parsedStage}
      />
    </div>
  );
}
