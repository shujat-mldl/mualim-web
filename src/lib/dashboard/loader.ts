import { cache } from 'react';
import {
  deriveStudentStage,
  deriveUnitStatuses,
  getLessonStatus,
  getOverallPathProgressPct,
  getUnitProgressPct,
  normalizeCompletedSteps,
} from '@/lib/curriculum/progress-logic';
import { getAllUnitsMetadata } from '@/lib/curriculum/queries';
import {
  buildDynamicAssignments,
  buildDynamicStages,
  buildRetriesSummary,
  computeCompetencies,
  computePktWeeklySpeaking,
  pickRecommendedLesson,
  type UnretriedCoachingCardSummary,
} from '@/lib/dashboard/metrics';
import { getDevPreviewPlacementState } from '@/lib/placement/evaluator';
import {
  getStudentLessonProgressMap,
  getStudentVocabProgress,
} from '@/lib/progress/queries';
import { getTodayDatePkt } from '@/lib/progress/streak';
import {
  createSupabaseServerClient,
  getAuthenticatedUser,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import {
  getInitials,
  toDisplayStage,
  type CompetencyMetric,
  type ConstellationDashboardViewModel,
  type ConstellationLessonSnap,
  type ConstellationUnitSnapshot,
  type ConstellationVocabSnap,
  type CurriculumUnitMetadata,
  type DashboardViewModel,
  type LessonProgressRecord,
  type ProficiencyStage,
  type ProgressViewModel,
  type StudentShellProfile,
  type UnitUnlockStatus,
  type VocabProgressItem,
  type WeeklySpeakingPoint,
} from '@/types/domain';

function isMissingColumnError(
  error: { code?: string; message?: string } | null,
  columnNames: readonly string[]
): boolean {
  if (!error) return false;
  if (error.code === '42703') return true;
  const lower = (error.message ?? '').toLowerCase();
  return columnNames.some((col) => lower.includes(col.toLowerCase()));
}

function toPlacedStageLabel(
  raw: string | null | undefined
): ProficiencyStage | null {
  if (
    raw === 'foundation' ||
    raw === 'developing' ||
    raw === 'intermediate'
  ) {
    return toDisplayStage(raw);
  }
  return null;
}

function hasAnyLessonProgress(
  progressByLessonId: Readonly<Record<string, LessonProgressRecord | undefined>>
): boolean {
  return Object.values(progressByLessonId).some(
    (record) =>
      record !== undefined &&
      normalizeCompletedSteps(record.completedSteps).length > 0
  );
}

const DEFAULT_WARM_UP_TOPICS = [
  'Describing Your Favorite Place in Lahore',
  'Explaining a School Science Experiment',
  'Sharing Your View in a Class Discussion',
];

function buildDevPreviewProfile(
  activeUnitId: string,
  stage: ProficiencyStage,
  placedStage: ProficiencyStage | null,
  placementCompleted: boolean,
  fluencyXp: number
): StudentShellProfile {
  const fullName = 'Student Learner';
  return {
    id: 'preview-student',
    role: 'student',
    fullName,
    firstName: 'Learner',
    initials: getInitials(fullName),
    cohortLabel: 'Cohort A',
    schoolName: 'Model Secondary School, Lahore',
    schoolCode: 'LHR-094',
    currentStage: stage,
    placedStage,
    placementCompleted,
    fluencyXp,
    streakDays: 0,
    dailySpeakingGoalMin: 30,
    speakingTodayMin: 0,
    writingTodayMin: 0,
    listeningTodayMin: 0,
    activeUnitId,
    sharedLabTimeoutSec: 600,
    urduSupport: true,
  };
}

interface AggregatedStudentContext {
  student: StudentShellProfile;
  units: CurriculumUnitMetadata[];
  activeUnit: CurriculumUnitMetadata | undefined;
  progressByLessonId: Record<string, LessonProgressRecord>;
  unitStatuses: Record<string, UnitUnlockStatus>;
  vocabProgress: VocabProgressItem[];
  weeklySpeaking: WeeklySpeakingPoint[];
  competencies: CompetencyMetric[];
  pendingRetriesCount: number;
  retriesSummary: string;
  latestFeedbackSessionId: string;
  showPlacementInvite: boolean;
}

const loadAggregatedStudentContext = cache(
  async (): Promise<AggregatedStudentContext> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Supabase configuration is required in production.');
      }

      const [units, progressByLessonId, vocabProgress] = await Promise.all([
        getAllUnitsMetadata(),
        getStudentLessonProgressMap(),
        getStudentVocabProgress(),
      ]);

      const devPlacement = getDevPreviewPlacementState();
      const placedStageLabel = toPlacedStageLabel(devPlacement.placedStageDb);
      const unitStatuses = deriveUnitStatuses(
        units,
        progressByLessonId,
        placedStageLabel
      );
      const derivedStage = deriveStudentStage(units, unitStatuses);
      const activeUnit =
        units.find((u) => unitStatuses[u.id] === 'active') ?? units[0];
      const activeUnitId = activeUnit?.id ?? 'u1';

      const previewStudent = buildDevPreviewProfile(
        activeUnitId,
        derivedStage,
        placedStageLabel,
        devPlacement.completed,
        devPlacement.xpBonusAwarded
      );
      const weekly = computePktWeeklySpeaking([]);
      const competencies = computeCompetencies({
        units,
        unitStatuses,
        progressByLessonId,
        vocabProgress,
        completedSpeakingScores: [],
        totalVerifiedSpeakingSec: 0,
        verifiedSpeakingTurnsCount: 0,
        evaluatedWritingCount: 0,
      });
      const retries = buildRetriesSummary([], null);
      const showPlacementInvite =
        !devPlacement.completed &&
        previewStudent.role !== 'teacher' &&
        previewStudent.role !== 'coordinator';

      return {
        student: previewStudent,
        units,
        activeUnit,
        progressByLessonId,
        unitStatuses,
        vocabProgress,
        weeklySpeaking: weekly.weeklySpeaking,
        competencies,
        pendingRetriesCount: retries.pendingRetriesCount,
        retriesSummary: retries.retriesSummary,
        latestFeedbackSessionId: retries.targetSessionId,
        showPlacementInvite,
      };
    }

    const [units, user, supabase] = await Promise.all([
      getAllUnitsMetadata(),
      getAuthenticatedUser(),
      createSupabaseServerClient(),
    ]);

    if (!user) {
      throw new Error('Authentication required to load student workspace.');
    }

    const [
      progressByLessonId,
      vocabProgress,
      profileRes,
      sessionsRes,
      writingSubsRes,
      studentTurnsCountRes,
      unretriedCardsRes,
    ] = await Promise.all([
      getStudentLessonProgressMap(),
      getStudentVocabProgress(),
      (async () => {
        const withPlacement = await supabase
          .from('profiles')
          .select(
            'id, school_id, role, full_name, cohort_label, current_stage, placed_stage, placement_completed_at, fluency_xp, streak_days, daily_speaking_goal_min, urdu_support, schools(code, name, shared_lab_timeout_sec)'
          )
          .eq('id', user.id)
          .maybeSingle();

        if (
          !withPlacement.error ||
          !isMissingColumnError(withPlacement.error, [
            'placed_stage',
            'placement_completed_at',
            'role',
          ])
        ) {
          return withPlacement;
        }

        const withRole = await supabase
          .from('profiles')
          .select(
            'id, school_id, role, full_name, cohort_label, current_stage, fluency_xp, streak_days, daily_speaking_goal_min, urdu_support, schools(code, name, shared_lab_timeout_sec)'
          )
          .eq('id', user.id)
          .maybeSingle();

        if (
          withRole.error &&
          isMissingColumnError(withRole.error, ['role'])
        ) {
          return supabase
            .from('profiles')
            .select(
              'id, school_id, full_name, cohort_label, current_stage, fluency_xp, streak_days, daily_speaking_goal_min, urdu_support, schools(code, name, shared_lab_timeout_sec)'
            )
            .eq('id', user.id)
            .maybeSingle();
        }
        return withRole;
      })(),
      supabase
        .from('speaking_sessions')
        .select('id, active_speaking_sec, overall_score, started_at, status')
        .eq('user_id', user.id)
        .order('started_at', { ascending: false }),
      supabase
        .from('writing_submissions')
        .select('id, updated_at, feedback_json')
        .eq('user_id', user.id),
      supabase
        .from('speaking_turns')
        .select('id', { count: 'exact', head: true })
        .eq('speaker', 'student'),
      supabase
        .from('coaching_cards')
        .select('id, session_id, focus_area, title')
        .eq('retried', false),
    ]);

    const profile = profileRes.data;
    if (!profile) {
      throw new Error('Student profile record not found.');
    }

    const rawPlacedStage =
      'placed_stage' in profile && typeof profile.placed_stage === 'string'
        ? profile.placed_stage
        : null;
    const placementCompleted = Boolean(
      'placement_completed_at' in profile && profile.placement_completed_at
    );
    const placedStageLabel = toPlacedStageLabel(rawPlacedStage);

    const unitStatuses = deriveUnitStatuses(
      units,
      progressByLessonId,
      placedStageLabel
    );
    const derivedStage = deriveStudentStage(units, unitStatuses);
    const activeUnit =
      units.find((u) => unitStatuses[u.id] === 'active') ?? units[0];
    const activeUnitId = activeUnit?.id ?? 'u1';

    const sessions = sessionsRes.data ?? [];
    const completedSessions = sessions.filter((s) => s.status === 'completed');
    const completedSessionIds = completedSessions.map((s) => s.id);
    const completedSessionRank = new Map<string, number>(
      completedSessionIds.map((id, idx) => [id, idx])
    );

    const rawSchool = profile.schools;
    const school = Array.isArray(rawSchool)
      ? (rawSchool[0] ?? null)
      : rawSchool;
    const now = new Date();
    const weeklyMetrics = computePktWeeklySpeaking(
      sessions.map((s) => ({
        startedAt: s.started_at,
        activeSpeakingSec: s.active_speaking_sec ?? 0,
      })),
      now
    );

    const writingSubs = writingSubsRes.data ?? [];
    let writingTodayCount = 0;
    let evaluatedWritingCount = 0;

    for (const sub of writingSubs) {
      const updated = new Date(sub.updated_at);
      if (
        !Number.isNaN(updated.getTime()) &&
        getTodayDatePkt(updated) === weeklyMetrics.todayDatePkt
      ) {
        writingTodayCount += 1;
      }

      const fb = sub.feedback_json;
      if (
        fb &&
        typeof fb === 'object' &&
        !Array.isArray(fb) &&
        Object.keys(fb).length > 0
      ) {
        evaluatedWritingCount += 1;
      }
    }

    const speakingTodayMin = weeklyMetrics.todaySpeakingMin;
    const writingTodayMin = Math.min(25, writingTodayCount * 5);
    const listeningTodayMin =
      speakingTodayMin > 0 ? Math.max(1, Math.round(speakingTodayMin * 0.2)) : 0;

    const completedSpeakingScores = completedSessions
      .map((s) => s.overall_score)
      .filter((score): score is number => typeof score === 'number');
    const totalVerifiedSpeakingSec = sessions.reduce(
      (sum, s) => sum + Math.max(0, s.active_speaking_sec ?? 0),
      0
    );
    const verifiedSpeakingTurnsCount = studentTurnsCountRes.count ?? 0;

    const competencies = computeCompetencies({
      units,
      unitStatuses,
      progressByLessonId,
      vocabProgress,
      completedSpeakingScores,
      totalVerifiedSpeakingSec,
      verifiedSpeakingTurnsCount,
      evaluatedWritingCount,
    });

    const unretriedCards: UnretriedCoachingCardSummary[] = (
      unretriedCardsRes.data ?? []
    )
      .filter((card) => completedSessionRank.has(card.session_id))
      .map((card) => ({
        id: card.id,
        sessionId: card.session_id,
        focusArea: card.focus_area,
        title: card.title,
      }))
      .sort(
        (a, b) =>
          (completedSessionRank.get(a.sessionId) ?? Number.MAX_SAFE_INTEGER) -
          (completedSessionRank.get(b.sessionId) ?? Number.MAX_SAFE_INTEGER)
      );

    const latestCompletedSessionId = completedSessions[0]?.id ?? null;
    const retries = buildRetriesSummary(unretriedCards, latestCompletedSessionId);

    const firstName =
      profile.full_name.trim().split(/\s+/)[0] ?? profile.full_name;

    const resolvedRole =
      'role' in profile &&
      (profile.role === 'teacher' || profile.role === 'coordinator')
        ? profile.role
        : 'student';

    const student: StudentShellProfile = {
      id: profile.id,
      role: resolvedRole,
      fullName: profile.full_name,
      firstName,
      initials: getInitials(profile.full_name),
      cohortLabel: profile.cohort_label,
      schoolName: school?.name ?? 'Partner School',
      schoolCode: school?.code ?? '',
      currentStage: derivedStage,
      placedStage: placedStageLabel,
      placementCompleted,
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

    const showPlacementInvite =
      !placementCompleted &&
      resolvedRole !== 'teacher' &&
      resolvedRole !== 'coordinator' &&
      !hasAnyLessonProgress(progressByLessonId);

    return {
      student,
      units,
      activeUnit,
      progressByLessonId,
      unitStatuses,
      vocabProgress,
      weeklySpeaking: weeklyMetrics.weeklySpeaking,
      competencies,
      pendingRetriesCount: retries.pendingRetriesCount,
      retriesSummary: retries.retriesSummary,
      latestFeedbackSessionId: retries.targetSessionId,
      showPlacementInvite,
    };
  }
);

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
  const assignments = buildDynamicAssignments(ctx.activeUnit);

  return {
    student: ctx.student,
    recommendedLesson,
    stages,
    assignments,
    retriesSummary: ctx.retriesSummary,
    pendingRetriesCount: ctx.pendingRetriesCount,
    latestFeedbackSessionId: ctx.latestFeedbackSessionId,
    warmUpTopics: DEFAULT_WARM_UP_TOPICS,
    competencies: ctx.competencies,
    weeklySpeaking: ctx.weeklySpeaking,
    showPlacementInvite: ctx.showPlacementInvite,
  };
}

export async function loadConstellationDashboardViewModel(
  requestedUnitId?: string
): Promise<ConstellationDashboardViewModel> {
  const ctx = await loadAggregatedStudentContext();
  const recommendedLesson = pickRecommendedLesson(
    ctx.units,
    ctx.progressByLessonId,
    ctx.unitStatuses
  );
  const stages = buildDynamicStages(ctx.units, ctx.unitStatuses);
  const assignments = buildDynamicAssignments(ctx.activeUnit);

  const vocabProgressLookup = new Map<string, VocabProgressItem>();
  for (const item of ctx.vocabProgress) {
    vocabProgressLookup.set(
      `${item.unitId}::${item.word.toLowerCase()}`,
      item
    );
  }

  const sortedUnits = [...ctx.units].sort(
    (a, b) => a.orderIndex - b.orderIndex
  );

  const unitSnapshots: ConstellationUnitSnapshot[] = sortedUnits.map((unit) => {
    const sortedLessons = [...unit.lessons].sort(
      (a, b) => a.orderIndex - b.orderIndex
    );

    const lessons: ConstellationLessonSnap[] = sortedLessons.map((lesson) => {
      const completedSteps = normalizeCompletedSteps(
        ctx.progressByLessonId[lesson.id]?.completedSteps ?? []
      );
      return {
        id: lesson.id,
        unitId: lesson.unitId,
        orderIndex: lesson.orderIndex,
        title: lesson.title,
        lessonType: lesson.lessonType,
        totalMin: lesson.totalMin,
        speakingMin: lesson.speakingMin,
        completedStepsCount: completedSteps.length,
        status: getLessonStatus(lesson, completedSteps),
      };
    });

    const lessonsCompleted = lessons.filter(
      (l) => l.status === 'completed'
    ).length;

    const vocab: ConstellationVocabSnap[] = unit.vocab.map((entry) => {
      const record = vocabProgressLookup.get(
        `${unit.id}::${entry.word.toLowerCase()}`
      );
      const pronunciationVerified = Boolean(record?.pronunciationVerified);
      const practiced = Boolean(record?.practiced || pronunciationVerified);
      return {
        word: entry.word,
        ipa: entry.ipa,
        urdu: entry.urdu,
        ex: entry.ex,
        practiced,
        pronunciationVerified,
      };
    });

    const practicedVocabCount = vocab.filter((v) => v.practiced).length;

    return {
      unit: {
        id: unit.id,
        orderIndex: unit.orderIndex,
        stage: unit.stage,
        title: unit.title,
        summary: unit.summary,
        focusSkills: unit.focusSkills,
        speakingTargetMin: unit.speakingTargetMin,
        status: ctx.unitStatuses[unit.id] ?? 'locked',
        progressPct: getUnitProgressPct(unit, ctx.progressByLessonId),
        lessonsCompleted,
        totalLessons: lessons.length,
        practicedVocabCount,
        totalVocabCount: vocab.length,
      },
      lessons,
      vocab,
    };
  });

  const requestedExists =
    typeof requestedUnitId === 'string' &&
    unitSnapshots.some((snap) => snap.unit.id === requestedUnitId);

  const selectedUnitId = requestedExists
    ? requestedUnitId
    : unitSnapshots.some((snap) => snap.unit.id === ctx.student.activeUnitId)
      ? ctx.student.activeUnitId
      : (unitSnapshots[0]?.unit.id ?? 'u1');

  const overallProgressPct = getOverallPathProgressPct(
    ctx.units,
    ctx.progressByLessonId
  );

  return {
    student: ctx.student,
    recommendedLesson,
    stages,
    assignments,
    retriesSummary: ctx.retriesSummary,
    pendingRetriesCount: ctx.pendingRetriesCount,
    latestFeedbackSessionId: ctx.latestFeedbackSessionId,
    warmUpTopics: DEFAULT_WARM_UP_TOPICS,
    competencies: ctx.competencies,
    weeklySpeaking: ctx.weeklySpeaking,
    showPlacementInvite: ctx.showPlacementInvite,
    selectedUnitId,
    unitSnapshots,
    overallProgressPct,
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
    status: ctx.unitStatuses[unit.id] ?? 'locked',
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
  const unlockedUnitIds = new Set(unlockedUnits.map((u) => u.id));
  const totalUnlockedVocabCount = unlockedUnits.reduce(
    (sum, u) => sum + u.vocab.length,
    0
  );
  const masteredVocabKeys = new Set<string>();
  for (const item of ctx.vocabProgress) {
    if (
      unlockedUnitIds.has(item.unitId) &&
      (item.practiced || item.pronunciationVerified)
    ) {
      masteredVocabKeys.add(`${item.unitId}::${item.word.toLowerCase()}`);
    }
  }
  const practicedVocabCount = masteredVocabKeys.size;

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
