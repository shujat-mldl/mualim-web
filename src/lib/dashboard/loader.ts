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
  computeHasZeroLearningProgress,
  pickRecommendedLesson,
  secondsToDisplayMinutes,
  type UnretriedCoachingCardSummary,
} from '@/lib/dashboard/metrics';

export { computeHasZeroLearningProgress };
import { getDevPreviewCareerStore } from '@/lib/career/queries';
import { getDevPreviewIeltsStore } from '@/lib/ielts/queries';
import { getDevPreviewOetStore } from '@/lib/oet/queries';
import { getDevPreviewOlevelStore } from '@/lib/olevel/queries';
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
  type CrossVerticalPassportSummary,
  type CurriculumUnitMetadata,
  type DashboardViewModel,
  type LessonProgressRecord,
  type ProficiencyStage,
  type ProgressViewModel,
  type StudentShellProfile,
  type TodayLessonSnap,
  type TodayStudioViewModel,
  type TodayUnitSnapshot,
  type TodayVocabSnap,
  type UnitUnlockStatus,
  type VocabProgressItem,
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
  'Describing Your Favorite Place in Your City',
  'Explaining a School Science Experiment',
  'Sharing Your View in a Class Discussion',
];

function buildDevPreviewProfile(
  activeUnitId: string,
  stage: ProficiencyStage,
  placedStage: ProficiencyStage | null,
  placementCompleted: boolean,
  fluencyXp: number,
  hasZeroProgress: boolean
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
    speakingTodayMin: 0,
    activeUnitId,
    sharedLabTimeoutSec: 600,
    urduSupport: false,
    hasZeroProgress,
  };
}

interface AggregatedStudentContext {
  student: StudentShellProfile;
  units: CurriculumUnitMetadata[];
  activeUnit: CurriculumUnitMetadata | undefined;
  progressByLessonId: Record<string, LessonProgressRecord>;
  unitStatuses: Record<string, UnitUnlockStatus>;
  vocabProgress: VocabProgressItem[];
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

      const devPracticedVocabCount = vocabProgress.filter(
        (v) => v.practiced || v.pronunciationVerified
      ).length;
      const devHasZeroProgress = computeHasZeroLearningProgress({
        role: 'student',
        hasLessonProgress: hasAnyLessonProgress(progressByLessonId),
        practicedVocabCount: devPracticedVocabCount,
        completedSpeakingSessionsCount: 0,
        totalVerifiedSpeakingSec: 0,
        verifiedSpeakingTurnsCount: 0,
        evaluatedWritingCount: 0,
      });

      const previewStudent = buildDevPreviewProfile(
        activeUnitId,
        derivedStage,
        placedStageLabel,
        devPlacement.completed,
        devPlacement.xpBonusAwarded,
        devHasZeroProgress
      );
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
        previewStudent.role !== 'coordinator' &&
        previewStudent.role !== 'mualim_staff' &&
        previewStudent.role !== 'super_admin';

      return {
        student: previewStudent,
        units,
        activeUnit,
        progressByLessonId,
        unitStatuses,
        vocabProgress,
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
    const todayDatePkt = getTodayDatePkt(now);
    const todaySpeakingSec = sessions.reduce((sum, s) => {
      const started = new Date(s.started_at);
      if (Number.isNaN(started.getTime())) return sum;
      if (getTodayDatePkt(started) !== todayDatePkt) return sum;
      return sum + Math.max(0, s.active_speaking_sec ?? 0);
    }, 0);
    const speakingTodayMin = secondsToDisplayMinutes(todaySpeakingSec);

    const writingSubs = writingSubsRes.data ?? [];
    let evaluatedWritingCount = 0;

    for (const sub of writingSubs) {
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

    const resolvedRole: NonNullable<StudentShellProfile['role']> =
      'role' in profile &&
      (profile.role === 'teacher' ||
        profile.role === 'coordinator' ||
        profile.role === 'mualim_staff' ||
        profile.role === 'super_admin')
        ? profile.role
        : 'student';

    const practicedVocabCount = vocabProgress.filter(
      (v) => v.practiced || v.pronunciationVerified
    ).length;
    const hasZeroProgress = computeHasZeroLearningProgress({
      role: resolvedRole,
      hasLessonProgress: hasAnyLessonProgress(progressByLessonId),
      practicedVocabCount,
      completedSpeakingSessionsCount: completedSessions.length,
      totalVerifiedSpeakingSec,
      verifiedSpeakingTurnsCount,
      evaluatedWritingCount,
    });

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
      speakingTodayMin,
      activeUnitId,
      sharedLabTimeoutSec: school?.shared_lab_timeout_sec ?? 600,
      urduSupport: profile.urdu_support ?? false,
      hasZeroProgress,
    };

    const showPlacementInvite =
      !placementCompleted &&
      resolvedRole !== 'teacher' &&
      resolvedRole !== 'coordinator' &&
      resolvedRole !== 'mualim_staff' &&
      resolvedRole !== 'super_admin' &&
      !hasAnyLessonProgress(progressByLessonId);

    return {
      student,
      units,
      activeUnit,
      progressByLessonId,
      unitStatuses,
      vocabProgress,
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
    showPlacementInvite: ctx.showPlacementInvite,
  };
}

export async function loadTodayStudioViewModel(
  requestedUnitId?: string
): Promise<TodayStudioViewModel> {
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

  const unitSnapshots: TodayUnitSnapshot[] = sortedUnits.map((unit) => {
    const sortedLessons = [...unit.lessons].sort(
      (a, b) => a.orderIndex - b.orderIndex
    );

    const lessons: TodayLessonSnap[] = sortedLessons.map((lesson) => {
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

    const vocab: TodayVocabSnap[] = unit.vocab.map((entry) => {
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
        status: ctx.unitStatuses[unit.id] ?? 'unlocked',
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
    showPlacementInvite: ctx.showPlacementInvite,
    selectedUnitId,
    unitSnapshots,
    overallProgressPct,
  };
}

const IELTS_TOTAL_LESSONS = 40;
const OET_TOTAL_LESSONS = 44;
const CAREER_TOTAL_LESSONS = 40;
const OLEVEL_TOTAL_LESSONS = 40;

function extractOetMinSubtestScore(paperScoresJson: unknown): number | null {
  if (
    !paperScoresJson ||
    typeof paperScoresJson !== 'object' ||
    Array.isArray(paperScoresJson)
  ) {
    return null;
  }
  const scores = Object.values(paperScoresJson as Record<string, unknown>).filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
  );
  if (scores.length === 0) return null;
  return Math.min(...scores);
}

function extractCareerOverallBars(dimensionScoresJson: unknown): number | null {
  if (
    !dimensionScoresJson ||
    typeof dimensionScoresJson !== 'object' ||
    Array.isArray(dimensionScoresJson)
  ) {
    return null;
  }
  const rec = dimensionScoresJson as Record<string, unknown>;
  if (typeof rec.overallBars === 'number' && Number.isFinite(rec.overallBars)) {
    return Math.round(rec.overallBars * 100) / 100;
  }
  const dims = [
    rec.ownership_agency,
    rec.structure_concision,
    rec.tradeoff_rigor,
    rec.impact_quantification,
    rec.executive_pragmatics,
  ].filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (dims.length === 0) return null;
  const mean = dims.reduce((sum, n) => sum + n, 0) / dims.length;
  return Math.round(mean * 100) / 100;
}

function isRecallItemDueNow(
  mastered: boolean,
  nextDueAt: string | null | undefined,
  nowMs: number
): boolean {
  if (mastered) return false;
  if (!nextDueAt) return true;
  const dueMs = Date.parse(nextDueAt);
  return !Number.isFinite(dueMs) || dueMs <= nowMs;
}

async function loadCrossVerticalPassportSummary(
  userId: string
): Promise<CrossVerticalPassportSummary> {
  const nowMs = Date.now();

  if (!isSupabaseServerConfigured()) {
    const ieltsStore = getDevPreviewIeltsStore();
    const oetStore = getDevPreviewOetStore();
    const careerStore = getDevPreviewCareerStore();
    const olevelStore = getDevPreviewOlevelStore();

    const ieltsLessonsMastered = Object.values(
      ieltsStore.progressByLessonId
    ).filter((p) => p.completedStages.length >= 5).length;
    const ieltsMocks = ieltsStore.mockAttempts.filter(
      (a) => a.status === 'completed'
    );
    const ieltsDue = Object.values(ieltsStore.recallItemsByKey).filter((it) =>
      isRecallItemDueNow(it.mastered, it.nextDueAt, nowMs)
    ).length;

    const oetLessonsMastered = Object.values(
      oetStore.progressByLessonId
    ).filter((p) => p.completedStages.length >= 5).length;
    const oetLatestMin = oetStore.mockAttempts[0]
      ? extractOetMinSubtestScore(oetStore.mockAttempts[0].paperScores)
      : null;
    const oetPasses = oetStore.mockAttempts.filter(
      (a) => a.regulatorPassed
    ).length;
    const oetDue = Object.values(oetStore.recallItemsByKey).filter((it) =>
      isRecallItemDueNow(it.mastered, it.nextDueAt, nowMs)
    ).length;

    const careerLessonsMastered = Object.values(
      careerStore.progressByLessonId
    ).filter((p) => p.completedStages.length >= 5).length;
    const careerLatestBars = careerStore.mockAttempts[0]?.overallBars ?? null;
    const careerPasses = careerStore.mockAttempts.filter(
      (a) => a.hirePassed
    ).length;
    const careerDue = Object.values(careerStore.recallItemsByKey).filter((it) =>
      isRecallItemDueNow(it.mastered, it.nextDueAt, nowMs)
    ).length;

    const olevelLessonsMastered = Object.values(
      olevelStore.progressByLessonId
    ).filter((p) => p.completedStages.length >= 5).length;
    const olevelLatestGrade =
      olevelStore.mockAttempts[0]?.predictedGrade ?? null;
    const olevelPasses = olevelStore.mockAttempts.filter(
      (a) => a.passedTarget
    ).length;
    const olevelDue = Object.values(olevelStore.recallItemsByKey).filter((it) =>
      isRecallItemDueNow(it.mastered, it.nextDueAt, nowMs)
    ).length;

    return {
      ielts: {
        lessonsMastered: ieltsLessonsMastered,
        totalLessons: IELTS_TOTAL_LESSONS,
        latestOverallBand: ieltsMocks[0]?.overallBand ?? null,
        mocksCompleted: ieltsMocks.length,
        dueRecallCount: ieltsDue,
      },
      oet: {
        lessonsMastered: oetLessonsMastered,
        totalLessons: OET_TOTAL_LESSONS,
        latestOverallSubtestMin: oetLatestMin,
        regulatorPassesCount: oetPasses,
        mocksCompleted: oetStore.mockAttempts.length,
        dueRecallCount: oetDue,
      },
      career: {
        lessonsMastered: careerLessonsMastered,
        totalLessons: CAREER_TOTAL_LESSONS,
        latestOverallBars: careerLatestBars,
        hirePassesCount: careerPasses,
        mocksCompleted: careerStore.mockAttempts.length,
        dueRecallCount: careerDue,
      },
      olevel: {
        lessonsMastered: olevelLessonsMastered,
        totalLessons: OLEVEL_TOTAL_LESSONS,
        latestPredictedGrade: olevelLatestGrade,
        targetPassesCount: olevelPasses,
        mocksCompleted: olevelStore.mockAttempts.length,
        dueRecallCount: olevelDue,
      },
      totalDueErrorGenomes: ieltsDue + oetDue + careerDue + olevelDue,
    };
  }

  const supabase = await createSupabaseServerClient();

  const [
    ieltsLpRes,
    ieltsMocksRes,
    ieltsRecallRes,
    oetLpRes,
    oetMocksRes,
    oetRecallRes,
    careerLpRes,
    careerMocksRes,
    careerRecallRes,
    olevelLpRes,
    olevelMocksRes,
    olevelRecallRes,
  ] = await Promise.all([
    supabase
      .from('ielts_lesson_progress')
      .select('completed_stages')
      .eq('user_id', userId),
    supabase
      .from('ielts_mock_attempts')
      .select('overall_band, status, completed_at')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false }),
    supabase
      .from('ielts_recall_items')
      .select('mastered, next_due_at')
      .eq('user_id', userId),
    supabase
      .from('oet_lesson_progress')
      .select('completed_stages')
      .eq('user_id', userId),
    supabase
      .from('oet_mock_attempts')
      .select('paper_scores_json, regulator_passed, status, completed_at')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false }),
    supabase
      .from('oet_recall_items')
      .select('mastered, next_due_at')
      .eq('user_id', userId),
    supabase
      .from('career_lesson_progress')
      .select('completed_stages')
      .eq('user_id', userId),
    supabase
      .from('career_mock_attempts')
      .select('dimension_scores_json, hire_passed, status, completed_at')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('completed_at', { ascending: false }),
    supabase
      .from('career_recall_items')
      .select('mastered, next_due_at')
      .eq('user_id', userId),
    supabase
      .from('olevel_lesson_progress')
      .select('completed_stages')
      .eq('user_id', userId),
    supabase
      .from('olevel_mock_attempts')
      .select('predicted_grade, passed_target')
      .eq('user_id', userId),
    supabase
      .from('olevel_recall_items')
      .select('mastered, next_due_at')
      .eq('user_id', userId),
  ]);

  const ieltsLp = ieltsLpRes.error ? [] : (ieltsLpRes.data ?? []);
  const ieltsMocks = ieltsMocksRes.error ? [] : (ieltsMocksRes.data ?? []);
  const ieltsRecalls = ieltsRecallRes.error ? [] : (ieltsRecallRes.data ?? []);

  const oetLp = oetLpRes.error ? [] : (oetLpRes.data ?? []);
  const oetMocks = oetMocksRes.error ? [] : (oetMocksRes.data ?? []);
  const oetRecalls = oetRecallRes.error ? [] : (oetRecallRes.data ?? []);

  const careerLp = careerLpRes.error ? [] : (careerLpRes.data ?? []);
  const careerMocks = careerMocksRes.error ? [] : (careerMocksRes.data ?? []);
  const careerRecalls = careerRecallRes.error ? [] : (careerRecallRes.data ?? []);

  const olevelLp = olevelLpRes.error ? [] : (olevelLpRes.data ?? []);
  const olevelMocks = olevelMocksRes.error ? [] : (olevelMocksRes.data ?? []);
  const latestOlevelMock = olevelMocks[olevelMocks.length - 1];
  const olevelRecalls = olevelRecallRes.error ? [] : (olevelRecallRes.data ?? []);

  const ieltsDue = ieltsRecalls.filter((r) =>
    isRecallItemDueNow(Boolean(r.mastered), r.next_due_at, nowMs)
  ).length;
  const oetDue = oetRecalls.filter((r) =>
    isRecallItemDueNow(Boolean(r.mastered), r.next_due_at, nowMs)
  ).length;
  const careerDue = careerRecalls.filter((r) =>
    isRecallItemDueNow(Boolean(r.mastered), r.next_due_at, nowMs)
  ).length;
  const olevelDue = olevelRecalls.filter((r) =>
    isRecallItemDueNow(Boolean(r.mastered), r.next_due_at, nowMs)
  ).length;

  return {
    ielts: {
      lessonsMastered: ieltsLp.filter(
        (row) => (row.completed_stages ?? []).length >= 5
      ).length,
      totalLessons: IELTS_TOTAL_LESSONS,
      latestOverallBand:
        typeof ieltsMocks[0]?.overall_band === 'number'
          ? ieltsMocks[0].overall_band
          : null,
      mocksCompleted: ieltsMocks.length,
      dueRecallCount: ieltsDue,
    },
    oet: {
      lessonsMastered: oetLp.filter(
        (row) => (row.completed_stages ?? []).length >= 5
      ).length,
      totalLessons: OET_TOTAL_LESSONS,
      latestOverallSubtestMin: oetMocks[0]
        ? extractOetMinSubtestScore(oetMocks[0].paper_scores_json)
        : null,
      regulatorPassesCount: oetMocks.filter((m) => m.regulator_passed === true)
        .length,
      mocksCompleted: oetMocks.length,
      dueRecallCount: oetDue,
    },
    career: {
      lessonsMastered: careerLp.filter(
        (row) => (row.completed_stages ?? []).length >= 5
      ).length,
      totalLessons: CAREER_TOTAL_LESSONS,
      latestOverallBars: careerMocks[0]
        ? extractCareerOverallBars(careerMocks[0].dimension_scores_json)
        : null,
      hirePassesCount: careerMocks.filter((m) => m.hire_passed === true).length,
      mocksCompleted: careerMocks.length,
      dueRecallCount: careerDue,
    },
    olevel: {
      lessonsMastered: olevelLp.filter(
        (row) => (row.completed_stages ?? []).length >= 5
      ).length,
      totalLessons: OLEVEL_TOTAL_LESSONS,
      latestPredictedGrade:
        typeof latestOlevelMock?.predicted_grade === 'string' &&
        latestOlevelMock.predicted_grade.trim().length > 0
          ? latestOlevelMock.predicted_grade
          : null,
      targetPassesCount: olevelMocks.filter((m) => m.passed_target === true)
        .length,
      mocksCompleted: olevelMocks.length,
      dueRecallCount: olevelDue,
    },
    totalDueErrorGenomes: ieltsDue + oetDue + careerDue + olevelDue,
  };
}

export async function loadProgressViewModel(): Promise<ProgressViewModel> {
  const ctx = await loadAggregatedStudentContext();
  const crossVertical = await loadCrossVerticalPassportSummary(ctx.student.id);

  const masteredVocabKeys = new Set<string>();
  for (const item of ctx.vocabProgress) {
    if (item.practiced || item.pronunciationVerified) {
      masteredVocabKeys.add(`${item.unitId}::${item.word.toLowerCase()}`);
    }
  }

  const unitSummaries = ctx.units.map((unit) => {
    const lessonsCompleted = unit.lessons.filter(
      (lesson) =>
        normalizeCompletedSteps(
          ctx.progressByLessonId[lesson.id]?.completedSteps ?? []
        ).length >= 5
    ).length;
    const practicedVocabCount = unit.vocab.filter((vocabItem) =>
      masteredVocabKeys.has(`${unit.id}::${vocabItem.word.toLowerCase()}`)
    ).length;

    return {
      id: unit.id,
      orderIndex: unit.orderIndex,
      stage: unit.stage,
      title: unit.title,
      progressPct: getUnitProgressPct(unit, ctx.progressByLessonId),
      status: ctx.unitStatuses[unit.id] ?? 'unlocked',
      lessonsCompleted,
      totalLessons: unit.lessons.length,
      practicedVocabCount,
      totalVocabCount: unit.vocab.length,
    };
  });

  const completedUnitsCount = unitSummaries.filter(
    (u) => u.progressPct >= 100
  ).length;
  const checkpoint1Passed = unitSummaries
    .filter((u) => u.stage === 'Foundation' || u.stage === 'Developing')
    .every((u) => u.progressPct >= 100);

  const totalUnlockedVocabCount = ctx.units.reduce(
    (sum, u) => sum + u.vocab.length,
    0
  );
  const practicedVocabCount = masteredVocabKeys.size;

  return {
    student: ctx.student,
    overallProgressPct: getOverallPathProgressPct(
      ctx.units,
      ctx.progressByLessonId
    ),
    completedUnitsCount,
    totalUnitsCount: ctx.units.length,
    checkpoint1Passed,
    practicedVocabCount,
    totalUnlockedVocabCount,
    competencies: ctx.competencies,
    unitSummaries,
    crossVertical,
  };
}
