import { Flame, Sparkles } from 'lucide-react';
import { AssignmentsRetriesCard } from '@/components/features/dashboard/AssignmentsRetriesCard';
import { CompetenciesCard } from '@/components/features/dashboard/CompetenciesCard';
import { HeroLessonCard } from '@/components/features/dashboard/HeroLessonCard';
import { SpeakingGoalRing } from '@/components/features/dashboard/SpeakingGoalRing';
import { SpeakingWarmUpCard } from '@/components/features/dashboard/SpeakingWarmUpCard';
import { StageProgressBar } from '@/components/features/dashboard/StageProgressBar';
import { WeeklySpeakingChart } from '@/components/features/dashboard/WeeklySpeakingChart';
import { PlacementInviteBanner } from '@/components/features/placement/PlacementInviteBanner';
import { loadDashboardViewModel } from '@/lib/dashboard/loader';
import { getSpeakingRatioPct } from '@/types/domain';

export default async function DashboardPage() {
  const data = await loadDashboardViewModel();
  const { student } = data;
  const ratioPct = getSpeakingRatioPct(
    student.speakingTodayMin,
    student.writingTodayMin,
    student.listeningTodayMin
  );

  return (
    <>
      {/* Clean Greeting Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '13px',
              color: 'var(--ink-500)',
              fontWeight: 500,
              marginBottom: '3px',
            }}
          >
            {student.currentStage} Stage · {student.cohortLabel} ·{' '}
            {student.schoolName}
          </div>
          <h1 style={{ fontSize: '25px', fontWeight: 800 }}>
            Assalam-o-Alaikum, {student.firstName}
          </h1>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <span className="badge badge-amber">
            <Flame size={14} aria-hidden="true" />
            <span className="mono">{student.streakDays}-Day Streak</span>
          </span>
          <span className="badge badge-teal">
            <Sparkles size={14} aria-hidden="true" />
            <span className="mono">{student.fluencyXp} XP</span>
          </span>
        </div>
      </div>

      {/* Optional First-Login 3-Minute Spoken Placement Invite */}
      <PlacementInviteBanner
        initialVisible={Boolean(data.showPlacementInvite)}
      />

      {/* BAND 1: Single Primary Action Hero + Crisp Daily Speaking Goal */}
      <div className="grid-12" style={{ marginBottom: '22px' }}>
        <HeroLessonCard lesson={data.recommendedLesson} />
        <SpeakingGoalRing
          speakingTodayMin={student.speakingTodayMin}
          speakingTargetMin={student.dailySpeakingGoalMin}
          activeSpeakingRatioPct={ratioPct}
        />
      </div>

      {/* BAND 2: 4-Stage Proficiency Bar + Assignments & 5-Min Speaking Warm-Up */}
      <StageProgressBar stages={data.stages} />

      <div className="grid-12" style={{ marginBottom: '22px' }}>
        <AssignmentsRetriesCard
          assignments={data.assignments}
          retriesSummary={data.retriesSummary}
          pendingRetriesCount={data.pendingRetriesCount}
          latestFeedbackSessionId={data.latestFeedbackSessionId}
        />
        <SpeakingWarmUpCard topics={data.warmUpTopics} />
      </div>

      {/* BAND 3: Five English Competencies + Single-Series Weekly Active Speaking */}
      <div className="grid-12">
        <CompetenciesCard competencies={data.competencies} />
        <WeeklySpeakingChart
          data={data.weeklySpeaking}
          goalMinutes={student.dailySpeakingGoalMin}
        />
      </div>
    </>
  );
}
