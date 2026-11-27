import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import {
  getInitials,
  toDisplayStage,
  type DashboardViewModel,
  type StudentShellProfile,
} from '@/types/domain';

const DEFAULT_WARM_UP_TOPICS = [
  'Describing Your Favorite Place in Lahore',
  'Explaining a School Science Experiment',
  'Sharing Your View in a Class Discussion',
];

function buildPreviewProfile(): StudentShellProfile {
  const fullName = 'Student Learner';
  return {
    id: 'preview-student',
    fullName,
    firstName: 'Learner',
    initials: getInitials(fullName),
    cohortLabel: 'Cohort A',
    schoolName: 'Model Secondary School, Lahore',
    schoolCode: 'LHR-094',
    currentStage: 'Intermediate',
    fluencyXp: 420,
    streakDays: 5,
    dailySpeakingGoalMin: 30,
    speakingTodayMin: 18,
    writingTodayMin: 11,
    listeningTodayMin: 3,
    activeUnitId: 'u4',
    sharedLabTimeoutSec: 600,
  };
}

export async function loadStudentShellProfile(): Promise<StudentShellProfile> {
  if (!isSupabaseServerConfigured()) {
    return buildPreviewProfile();
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return buildPreviewProfile();
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select(
        'id, school_id, full_name, cohort_label, current_stage, fluency_xp, streak_days, daily_speaking_goal_min'
      )
      .eq('id', user.id)
      .maybeSingle();

    if (!profile) {
      return buildPreviewProfile();
    }

    const { data: school } = await supabase
      .from('schools')
      .select('code, name, shared_lab_timeout_sec')
      .eq('id', profile.school_id)
      .maybeSingle();

    // Compute today's active speaking minutes from verified speaking_sessions
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const { data: todaySessions } = await supabase
      .from('speaking_sessions')
      .select('active_speaking_sec')
      .eq('user_id', user.id)
      .gte('started_at', startOfToday.toISOString());

    const activeSpeakingSecToday = (todaySessions ?? []).reduce(
      (sum, row) => sum + (row.active_speaking_sec ?? 0),
      0
    );
    const speakingTodayMin = Math.round(activeSpeakingSecToday / 60);

    const firstName =
      profile.full_name.trim().split(/\s+/)[0] ?? profile.full_name;

    return {
      id: profile.id,
      fullName: profile.full_name,
      firstName,
      initials: getInitials(profile.full_name),
      cohortLabel: profile.cohort_label,
      schoolName: school?.name ?? 'Partner School',
      schoolCode: school?.code ?? '',
      currentStage: toDisplayStage(profile.current_stage),
      fluencyXp: profile.fluency_xp,
      streakDays: profile.streak_days,
      dailySpeakingGoalMin: profile.daily_speaking_goal_min,
      speakingTodayMin,
      writingTodayMin: 11,
      listeningTodayMin: 3,
      activeUnitId: 'u4',
      sharedLabTimeoutSec: school?.shared_lab_timeout_sec ?? 600,
    };
  } catch {
    return buildPreviewProfile();
  }
}

export async function loadDashboardViewModel(): Promise<DashboardViewModel> {
  const student = await loadStudentShellProfile();

  return {
    student,
    recommendedLesson: {
      unitId: 'u4',
      unitNumber: 4,
      lessonId: 'u4-l2',
      title: 'Telling a Story About a Place You Visited',
      summary:
        'Describe a visit to a memorable place like Lahore Fort using past-tense verbs, vivid details, and clear word stress.',
      speakingMin: 9,
      totalMin: 14,
      stepsDone: 2,
      totalSteps: 5,
    },
    stages: [
      {
        stage: 'Foundation',
        status: 'completed',
        label: 'Foundation',
        href: '/learning-path?stage=Foundation',
      },
      {
        stage: 'Developing',
        status: 'completed',
        label: 'Developing',
        href: '/learning-path?stage=Developing',
      },
      {
        stage: 'Intermediate',
        status: 'active',
        label: 'Intermediate (Unit 4 · Active)',
        href: '/units/u4',
      },
      {
        stage: 'Advanced',
        status: 'locked',
        label: 'Advanced (Locked)',
        href: '/learning-path?stage=Advanced',
      },
    ],
    assignments: [
      {
        id: 'assign-science-fair',
        title: 'Role-Play: Science Fair Exhibition',
        meta: 'Due Thursday · 10 min speaking',
        ctaLabel: 'Start',
        href: '/speaking-studio?topic=Science+Fair+Exhibition+Role-Play',
      },
      {
        id: 'assign-formal-email',
        title: 'Formal Email to Principal',
        meta: 'Due Saturday · 80–120 words',
        ctaLabel: 'Write',
        href: '/practice/writing-grammar?unit=u5&tab=writing',
      },
    ],
    retriesSummary: 'Past-tense verbs & articles',
    latestFeedbackSessionId: 'latest',
    warmUpTopics: DEFAULT_WARM_UP_TOPICS,
    competencies: [
      { name: 'Speaking & Communication', score: 74, tone: 'teal' },
      { name: 'Writing & Grammar', score: 67, tone: 'teal' },
      { name: 'Listening & Comprehension', score: 81, tone: 'teal' },
      { name: 'Vocabulary Development', score: 72, tone: 'amber' },
      { name: 'Reading & Understanding', score: 76, tone: 'teal' },
    ],
    weeklySpeaking: [
      { day: 'Mon', minutes: 24 },
      { day: 'Tue', minutes: 32 },
      { day: 'Wed', minutes: 28 },
      { day: 'Thu', minutes: 35 },
      { day: 'Fri', minutes: 23 },
      { day: 'Sat', minutes: student.speakingTodayMin, isToday: true },
      { day: 'Sun', minutes: 0 },
    ],
  };
}
