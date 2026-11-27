import {
  deriveStudentStage,
  deriveUnitStatuses,
  getLessonStatus,
  getOverallPathProgressPct,
  getUnitProgressPct,
  normalizeCompletedSteps,
} from '@/lib/curriculum/progress-logic';
import { getAllUnitsWithLessons } from '@/lib/curriculum/queries';
import {
  getStudentLessonProgressMap,
  getStudentVocabProgress,
} from '@/lib/progress/queries';
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import {
  getInitials,
  toDisplayStage,
  type CompetencyMetric,
  type CurriculumUnit,
  type DashboardViewModel,
  type LessonProgressRecord,
  type ProficiencyStage,
  type ProgressViewModel,
  type StageStepItem,
  type StudentShellProfile,
  type UnitUnlockStatus,
  type VocabProgressItem,
  type WeeklySpeakingPoint,
} from '@/types/domain';

const DEFAULT_WARM_UP_TOPICS = [
  'Describing Your Favorite Place in Lahore',
  'Explaining a School Science Experiment',
  'Sharing Your View in a Class Discussion',
];

const WEEK_DAYS: Array<WeeklySpeakingPoint['day']> = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
];

function getWeekdayLabel(date: Date): WeeklySpeakingPoint['day'] {
  const dayIdx = date.getDay(); // 0=Sun..6=Sat
  const map: Record<number, WeeklySpeakingPoint['day']> = {
    0: 'Sun',
    1: 'Mon',
    2: 'Tue',
    3: 'Wed',
    4: 'Thu',
    5: 'Fri',
    6: 'Sat',
  };
  return map[dayIdx] ?? 'Mon';
}

function buildDevPreviewProfile(
  activeUnitId: string,
  stage: ProficiencyStage
): StudentShellProfile {
  const fullName = 'Student Learner';
  return {
    id: 'preview-student',
    fullName,
    firstName: 'Learner',
    initials: getInitials(fullName),
    cohortLabel: 'Cohort A',
    schoolName: 'Model Secondary School, Lahore',
    schoolCode: 'LHR-094',
    currentStage: stage,
    fluencyXp: 420,
    streakDays: 5,
    dailySpeakingGoalMin: 30,
    speakingTodayMin: 18,
    writingTodayMin: 11,
    listeningTodayMin: 3,
    activeUnitId,
    sharedLabTimeoutSec: 600,
    urduSupport: true,
  };
}

function buildDynamicStages(
  units: readonly CurriculumUnit[],
  unitStatuses: Readonly<Record<string, UnitUnlockStatus>>
): StageStepItem[] {
  const stageOrder: ProficiencyStage[] = [
    'Foundation',
    'Developing',
    'Intermediate',
    'Advanced',
  ];

  return stageOrder.map((stage) => {
    const stageUnits = units.filter((u) => u.stage === stage);
    const activeUnit = stageUnits.find((u) => unitStatuses[u.id] === 'active');
    const allComplete =
      stageUnits.length > 0 &&
      stageUnits.every((u) => unitStatuses[u.id] === 'completed');
    const allLocked =
      stageUnits.length > 0 &&
      stageUnits.every((u) => unitStatuses[u.id] === 'locked');

    if (activeUnit) {
      return {
        stage,
        status: 'active',
        label: `${stage} (Unit ${activeUnit.orderIndex} · Active)`,
        href: `/units/${activeUnit.id}`,
      };
    }

    if (allComplete) {
      return {
        stage,
        status: 'completed',
        label: stage,
        href: `/learning-path?stage=${stage}`,
      };
    }

    if (allLocked) {
      return {
        stage,
        status: 'locked',
        label: `${stage} (Locked)`,
        href: `/learning-path?stage=${stage}`,
      };
    }

    const firstStageUnit = stageUnits[0];
    return {
      stage,
      status: 'active',
      label: firstStageUnit
        ? `${stage} (Unit ${firstStageUnit.orderIndex})`
        : stage,
      href: firstStageUnit
        ? `/units/${firstStageUnit.id}`
        : `/learning-path?stage=${stage}`,
    };
  });
}

function pickRecommendedLesson(
  units: readonly CurriculumUnit[],
  progressByLessonId: Readonly<Record<string, LessonProgressRecord>>,
  unitStatuses: Readonly<Record<string, UnitUnlockStatus>>
) {
  const candidateUnit =
    units.find((u) => unitStatuses[u.id] === 'active' && u.lessons.length > 0) ??
    units.find(
      (u) => unitStatuses[u.id] !== 'locked' && u.lessons.length > 0
    ) ??
    units[0]!;

  const candidateLesson =
    candidateUnit.lessons.find(
      (l) =>
        getLessonStatus(l, progressByLessonId[l.id]?.completedSteps ?? []) ===
        'active'
    ) ??
    candidateUnit.lessons.find(
      (l) =>
        getLessonStatus(l, progressByLessonId[l.id]?.completedSteps ?? []) ===
        'upcoming'
    ) ??
    candidateUnit.lessons[0];

  const stepsDone = candidateLesson
    ? normalizeCompletedSteps(
        progressByLessonId[candidateLesson.id]?.completedSteps ?? []
      ).length
    : 0;

  return {
    unitId: candidateUnit.id,
    unitNumber: candidateUnit.orderIndex,
    lessonId: candidateLesson?.id ?? `${candidateUnit.id}-l1`,
    title: candidateLesson?.title ?? candidateUnit.title,
    summary: candidateUnit.summary,
    speakingMin: candidateLesson?.speakingMin ?? 9,
    totalMin: candidateLesson?.totalMin ?? 14,
    stepsDone,
    totalSteps: 5,
  };
}

function computeCompetencies(
  units: readonly CurriculumUnit[],
  unitStatuses: Readonly<Record<string, UnitUnlockStatus>>,
  progressByLessonId: Readonly<Record<string, LessonProgressRecord>>,
  vocabProgress: readonly VocabProgressItem[],
  avgSpeakingScore: number | null
): CompetencyMetric[] {
  const overallPath = getOverallPathProgressPct(units, progressByLessonId);
  const progressRecords = Object.values(progressByLessonId);

  const grammarCheckedRecords = progressRecords.filter(
    (p) => p.grammarChecked && p.grammarScore !== null
  );
  const avgGrammarPct =
    grammarCheckedRecords.length > 0
      ? Math.round(
          (grammarCheckedRecords.reduce(
            (sum, p) => sum + (p.grammarScore ?? 0) / 3,
            0
          ) /
            grammarCheckedRecords.length) *
            100
        )
      : null;

  const writingDoneCount = progressRecords.filter(
    (p) => p.writingEvaluated
  ).length;
  const writingGrammarScore =
    avgGrammarPct !== null
      ? Math.min(99, Math.max(45, Math.round(avgGrammarPct * 0.7 + Math.min(30, writingDoneCount * 8))))
      : Math.min(95, Math.max(55, overallPath + 18));

  const unlockedVocabTotal = units
    .filter((u) => unitStatuses[u.id] !== 'locked')
    .reduce((sum, u) => sum + u.vocab.length, 0);
  const practicedVocabCount = vocabProgress.filter((v) => v.practiced).length;
  const vocabScore =
    unlockedVocabTotal > 0 && practicedVocabCount > 0
      ? Math.min(
          98,
          Math.max(52, Math.round(50 + (practicedVocabCount / unlockedVocabTotal) * 48))
        )
      : 72;

  const speakingScore =
    avgSpeakingScore !== null
      ? Math.min(99, Math.max(40, Math.round(avgSpeakingScore)))
      : Math.min(95, Math.max(60, overallPath + 24));

  const listeningScore = Math.min(98, Math.max(64, speakingScore + 5));
  const readingScore = Math.min(98, Math.max(62, Math.round((overallPath + 78) / 2)));

  return [
    { name: 'Speaking & Communication', score: speakingScore, tone: 'teal' },
    { name: 'Writing & Grammar', score: writingGrammarScore, tone: 'teal' },
    { name: 'Listening & Comprehension', score: listeningScore, tone: 'teal' },
    { name: 'Vocabulary Development', score: vocabScore, tone: 'amber' },
    { name: 'Reading & Understanding', score: readingScore, tone: 'teal' },
  ];
}

function buildDevPreviewWeeklySpeaking(
  todayMinutes: number
): WeeklySpeakingPoint[] {
  return [
    { day: 'Mon', minutes: 24 },
    { day: 'Tue', minutes: 32 },
    { day: 'Wed', minutes: 28 },
    { day: 'Thu', minutes: 35 },
    { day: 'Fri', minutes: 23 },
    { day: 'Sat', minutes: todayMinutes, isToday: true },
    { day: 'Sun', minutes: 0 },
  ];
}

interface AggregatedStudentContext {
  student: StudentShellProfile;
  units: CurriculumUnit[];
  progressByLessonId: Record<string, LessonProgressRecord>;
  unitStatuses: Record<string, UnitUnlockStatus>;
  vocabProgress: VocabProgressItem[];
  weeklySpeaking: WeeklySpeakingPoint[];
  competencies: CompetencyMetric[];
  latestFeedbackSessionId: string;
}

async function loadAggregatedStudentContext(): Promise<AggregatedStudentContext> {
  const [units, progressByLessonId, vocabProgress] = await Promise.all([
    getAllUnitsWithLessons(),
    getStudentLessonProgressMap(),
    getStudentVocabProgress(),
  ]);

  const unitStatuses = deriveUnitStatuses(units, progressByLessonId);
  const derivedStage = deriveStudentStage(units, unitStatuses);
  const activeUnit =
    units.find((u) => unitStatuses[u.id] === 'active') ?? units[0];
  const activeUnitId = activeUnit?.id ?? 'u4';

  if (!isSupabaseServerConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Supabase configuration is required in production.');
    }

    const previewStudent = buildDevPreviewProfile(activeUnitId, derivedStage);
    return {
      student: previewStudent,
      units,
      progressByLessonId,
      unitStatuses,
      vocabProgress,
      weeklySpeaking: buildDevPreviewWeeklySpeaking(
        previewStudent.speakingTodayMin
      ),
      competencies: [
        { name: 'Speaking & Communication', score: 74, tone: 'teal' },
        { name: 'Writing & Grammar', score: 67, tone: 'teal' },
        { name: 'Listening & Comprehension', score: 81, tone: 'teal' },
        { name: 'Vocabulary Development', score: 72, tone: 'amber' },
        { name: 'Reading & Understanding', score: 76, tone: 'teal' },
      ],
      latestFeedbackSessionId: 'latest',
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Authentication required to load student workspace.');
  }

  const startOfWeek = new Date();
  startOfWeek.setDate(startOfWeek.getDate() - 6);
  startOfWeek.setHours(0, 0, 0, 0);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [profileRes, sessionsRes, writingTodayRes] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'id, school_id, full_name, cohort_label, current_stage, fluency_xp, streak_days, daily_speaking_goal_min, urdu_support'
      )
      .eq('id', user.id)
      .maybeSingle(),
    supabase
      .from('speaking_sessions')
      .select('id, active_speaking_sec, overall_score, started_at, status')
      .eq('user_id', user.id)
      .gte('started_at', startOfWeek.toISOString())
      .order('started_at', { ascending: false }),
    supabase
      .from('writing_submissions')
      .select('id')
      .eq('user_id', user.id)
      .gte('updated_at', startOfToday.toISOString()),
  ]);

  const profile = profileRes.data;
  if (!profile) {
    throw new Error('Student profile record not found.');
  }

  const { data: school } = await supabase
    .from('schools')
    .select('code, name, shared_lab_timeout_sec')
    .eq('id', profile.school_id)
    .maybeSingle();

  const sessions = sessionsRes.data ?? [];
  const todayLabel = getWeekdayLabel(new Date());
  const secByDay: Record<WeeklySpeakingPoint['day'], number> = {
    Mon: 0,
    Tue: 0,
    Wed: 0,
    Thu: 0,
    Fri: 0,
    Sat: 0,
    Sun: 0,
  };

  let todaySpeakingSec = 0;
  let scoreSum = 0;
  let scoreCount = 0;

  for (const session of sessions) {
    const started = new Date(session.started_at);
    const dayLabel = getWeekdayLabel(started);
    secByDay[dayLabel] = (secByDay[dayLabel] ?? 0) + (session.active_speaking_sec ?? 0);

    if (started >= startOfToday) {
      todaySpeakingSec += session.active_speaking_sec ?? 0;
    }

    if (typeof session.overall_score === 'number') {
      scoreSum += session.overall_score;
      scoreCount += 1;
    }
  }

  const speakingTodayMin = Math.round(todaySpeakingSec / 60);
  const writingTodayMin = Math.min(25, (writingTodayRes.data?.length ?? 0) * 5);
  const listeningTodayMin = speakingTodayMin > 0 ? Math.max(2, Math.round(speakingTodayMin * 0.2)) : 0;

  const weeklySpeaking: WeeklySpeakingPoint[] = WEEK_DAYS.map((day) => ({
    day,
    minutes: Math.round((secByDay[day] ?? 0) / 60),
    isToday: day === todayLabel,
  }));

  const firstName =
    profile.full_name.trim().split(/\s+/)[0] ?? profile.full_name;
  const stageDisplay =
    Object.keys(progressByLessonId).length > 0
      ? derivedStage
      : toDisplayStage(profile.current_stage);

  const student: StudentShellProfile = {
    id: profile.id,
    fullName: profile.full_name,
    firstName,
    initials: getInitials(profile.full_name),
    cohortLabel: profile.cohort_label,
    schoolName: school?.name ?? 'Partner School',
    schoolCode: school?.code ?? '',
    currentStage: stageDisplay,
    fluencyXp: profile.fluency_xp,
    streakDays: profile.streak_days,
    dailySpeakingGoalMin: profile.daily_speaking_goal_min,
    speakingTodayMin,
    writingTodayMin,
    listeningTodayMin,
    activeUnitId,
    sharedLabTimeoutSec: school?.shared_lab_timeout_sec ?? 600,
    urduSupport: profile.urdu_support,
  };

  const avgSpeakingScore = scoreCount > 0 ? scoreSum / scoreCount : null;
  const competencies = computeCompetencies(
    units,
    unitStatuses,
    progressByLessonId,
    vocabProgress,
    avgSpeakingScore
  );

  const latestCompletedSession = sessions.find(
    (s) => s.status === 'completed'
  );

  return {
    student,
    units,
    progressByLessonId,
    unitStatuses,
    vocabProgress,
    weeklySpeaking,
    competencies,
    latestFeedbackSessionId: latestCompletedSession?.id ?? 'latest',
  };
}

export async function loadStudentShellProfile(): Promise<StudentShellProfile> {
  const context = await loadAggregatedStudentContext();
  return context.student;
}

export async function loadDashboardViewModel(): Promise<DashboardViewModel> {
  const ctx = await loadAggregatedStudentContext();
  const recommendedLesson = pickRecommendedLesson(
    ctx.units,
    ctx.progressByLessonId,
    ctx.unitStatuses
  );
  const stages = buildDynamicStages(ctx.units, ctx.unitStatuses);

  return {
    student: ctx.student,
    recommendedLesson,
    stages,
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
    latestFeedbackSessionId: ctx.latestFeedbackSessionId,
    warmUpTopics: DEFAULT_WARM_UP_TOPICS,
    competencies: ctx.competencies,
    weeklySpeaking: ctx.weeklySpeaking,
  };
}

export async function loadProgressViewModel(): Promise<ProgressViewModel> {
  const ctx = await loadAggregatedStudentContext();

  const unitSummaries = ctx.units.map((unit) => ({
    id: unit.id,
    orderIndex: unit.orderIndex,
    stage: unit.stage,
    title: unit.title,
    progressPct: getUnitProgressPct(unit, ctx.progressByLessonId),
    status: ctx.unitStatuses[unit.id] ?? 'unlocked',
  }));

  const completedUnitsCount = unitSummaries.filter(
    (u) => u.progressPct >= 100
  ).length;
  const checkpoint1Passed = unitSummaries
    .filter((u) => u.stage === 'Foundation' || u.stage === 'Developing')
    .every((u) => u.progressPct >= 100);

  const unlockedUnits = ctx.units.filter(
    (u) => ctx.unitStatuses[u.id] !== 'locked'
  );
  const totalUnlockedVocabCount = unlockedUnits.reduce(
    (sum, u) => sum + u.vocab.length,
    0
  );
  const practicedVocabCount = ctx.vocabProgress.filter(
    (v) => v.practiced
  ).length;

  const weeklySpeakingTotalMin = ctx.weeklySpeaking.reduce(
    (sum, item) => sum + item.minutes,
    0
  );

  return {
    student: ctx.student,
    overallProgressPct: getOverallPathProgressPct(
      ctx.units,
      ctx.progressByLessonId
    ),
    weeklySpeakingTotalMin,
    completedUnitsCount,
    totalUnitsCount: ctx.units.length,
    checkpoint1Passed,
    practicedVocabCount,
    totalUnlockedVocabCount,
    competencies: ctx.competencies,
    weeklySpeaking: ctx.weeklySpeaking,
    unitSummaries,
  };
}
