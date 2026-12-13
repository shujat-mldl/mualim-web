import { Flame, Sparkles } from 'lucide-react';
import { WeeklySpeakingChart } from '@/components/features/dashboard/WeeklySpeakingChart';
import { ProgressUnitList } from '@/components/features/progress/ProgressUnitList';
import { loadProgressViewModel } from '@/lib/dashboard/loader';
import { getSpeakingRatioPct } from '@/types/domain';

export default async function ProgressPage() {
  const data = await loadProgressViewModel();
  const { student } = data;
  const ratioPct = getSpeakingRatioPct(
    student.speakingTodayMin,
    student.writingTodayMin,
    student.listeningTodayMin
  );

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800 }}>My Progress</h1>
          <p
            style={{
              fontSize: '14px',
              color: 'var(--ink-500)',
              marginTop: '3px',
            }}
          >
            {student.currentStage} Stage · {student.cohortLabel} ·{' '}
            {student.schoolName}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <span className="badge badge-amber">
            <Flame size={14} aria-hidden="true" />
            <span className="mono">{student.streakDays}-Day Streak</span>
          </span>
          <span className="badge badge-teal">
            <Sparkles size={14} aria-hidden="true" />
            <span className="mono">{student.fluencyXp} Fluency XP</span>
          </span>
        </div>
      </div>

      {/* Top Proficiency Readiness Summary */}
      <div className="grid-12" style={{ marginBottom: '22px' }}>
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
              className={`status-dot ${ratioPct >= 50 ? 'emerald' : data.weeklySpeakingTotalMin > 0 ? 'amber' : 'slate'}`}
              aria-hidden="true"
            />
            <span className="kpi-eyebrow">Speaking This Week</span>
          </div>
          <div className="kpi-value" style={{ marginTop: '8px' }}>
            {data.weeklySpeakingTotalMin} min
          </div>
          <div
            className="mono"
            style={{
              fontSize: '12px',
              color: ratioPct >= 50 ? 'var(--emerald-700)' : 'var(--ink-500)',
              marginTop: '6px',
              fontWeight: 600,
            }}
          >
            {ratioPct}% active speaking today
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
            Across unlocked units
          </div>
        </div>
      </div>

      {/* Middle Row: Five Competencies + Weekly Active Speaking */}
      <div className="grid-12" style={{ marginBottom: '22px' }}>
        <section className="mualim-card col-6">
          <div className="card-header">
            <div>
              <div className="kpi-eyebrow" style={{ marginBottom: '3px' }}>
                Live Mastery
              </div>
              <h2 className="card-title">Five English Competencies</h2>
            </div>
            <span className="badge badge-neutral">Live Mastery</span>
          </div>

          {data.competencies.map((item) => {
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
                    <span
                      className={`status-dot ${dotTone}`}
                      aria-hidden="true"
                    />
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
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label={`${item.name} mastery`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, Math.max(0, item.score))}
                >
                  <div
                    className={`progress-fill ${item.tone === 'amber' ? 'amber' : ''}`}
                    style={{
                      width: `${Math.min(100, Math.max(0, item.score))}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </section>

        <WeeklySpeakingChart
          data={data.weeklySpeaking}
          goalMinutes={student.dailySpeakingGoalMin}
          rightMeta={`Today: ${student.speakingTodayMin}m speaking · ${student.writingTodayMin}m writing · ${student.listeningTodayMin}m listening`}
        />
      </div>

      {/* Per-Unit Completion Summary */}
      <ProgressUnitList unitSummaries={data.unitSummaries} />
    </>
  );
}
