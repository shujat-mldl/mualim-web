import {
  getLessonStatus,
  getOverallPathProgressPct,
  normalizeCompletedSteps,
} from '../curriculum/progress-logic.ts';
import type {
  CompetencyMetric,
  CurriculumLessonMetadata,
  CurriculumUnitMetadata,
  DashboardAssignment,
  LessonContent,
  LessonProgressRecord,
  ProficiencyStage,
  RecommendedLessonSummary,
  StageStepItem,
  UnitUnlockStatus,
  VocabProgressItem,
} from '../../types/domain.ts';

const DEFAULT_LESSON_GRAMMAR_QUESTION_COUNT = 5;

export type CompetencyLessonInput = CurriculumLessonMetadata & {
  content?: Pick<LessonContent, 'grammarQs'>;
};

export type CompetencyUnitInput = Omit<CurriculumUnitMetadata, 'lessons'> & {
  lessons: readonly CompetencyLessonInput[];
};

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

/**
 * Converts verified speaking seconds into display minutes so any real short
 * speaking practice (> 0 seconds) shows at least 1 minute immediately.
 */
export function secondsToDisplayMinutes(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 0;
  }
  return Math.max(1, Math.round(seconds / 60));
}

export interface ComputeCompetenciesInput {
  units: readonly CompetencyUnitInput[];
  unitStatuses: Readonly<Record<string, UnitUnlockStatus>>;
  progressByLessonId: Readonly<
    Record<string, LessonProgressRecord | undefined>
  >;
  vocabProgress: readonly VocabProgressItem[];
  completedSpeakingScores: readonly number[];
  totalVerifiedSpeakingSec: number;
  verifiedSpeakingTurnsCount: number;
  evaluatedWritingCount?: number;
}

/**
 * Computes all five English competencies strictly from live student records
 * with zero hardcoded baselines. A brand-new student with no activity receives
 * 0% across all five competencies.
 */
export function computeCompetencies(
  input: ComputeCompetenciesInput
): CompetencyMetric[] {
  const {
    units,
    unitStatuses,
    progressByLessonId,
    vocabProgress,
    completedSpeakingScores,
    totalVerifiedSpeakingSec,
    verifiedSpeakingTurnsCount,
    evaluatedWritingCount = 0,
  } = input;

  const progressRecords = Object.values(progressByLessonId).filter(
    (record): record is LessonProgressRecord => Boolean(record)
  );

  // 1. Speaking & Communication
  // Average overall_score across completed speaking sessions; before the first
  // completed session, scale gently from verified speaking time & Step 3 guided rehearsals.
  const guidedRehearsalsCount = progressRecords.filter(
    (p) =>
      p.guidedSpeakingDone || normalizeCompletedSteps(p.completedSteps).includes(2)
  ).length;

  let speakingScore = 0;
  if (completedSpeakingScores.length > 0) {
    const scoreAvg =
      completedSpeakingScores.reduce((sum, score) => sum + score, 0) /
      completedSpeakingScores.length;
    speakingScore = clampPct(scoreAvg);
  } else if (totalVerifiedSpeakingSec > 0 || guidedRehearsalsCount > 0) {
    const secPoints =
      totalVerifiedSpeakingSec > 0
        ? Math.max(5, (totalVerifiedSpeakingSec / 600) * 50)
        : 0;
    const rehearsalPoints = guidedRehearsalsCount * 15;
    speakingScore = Math.min(70, clampPct(secPoints + rehearsalPoints));
  }

  // 2. Writing & Grammar
  // Real grammar accuracy percentage using each lesson's actual grammarQs.length
  // (or metadata question count when lightweight metadata units are passed),
  // blended with evaluated writing submissions (lesson + extra practice).
  const grammarQuestionCountByLessonId = new Map<string, number>();
  for (const unit of units) {
    for (const lesson of unit.lessons) {
      const questionCount =
        lesson.content?.grammarQs.length ??
        lesson.grammarQuestionCount ??
        DEFAULT_LESSON_GRAMMAR_QUESTION_COUNT;
      grammarQuestionCountByLessonId.set(lesson.id, questionCount);
    }
  }

  let grammarPctSum = 0;
  let grammarCheckedCount = 0;
  for (const record of progressRecords) {
    if (!record.grammarChecked || record.grammarScore === null) continue;
    const questionCount =
      grammarQuestionCountByLessonId.get(record.lessonId) ?? 0;
    if (questionCount <= 0) continue;
    const accuracyRatio = Math.min(
      1,
      Math.max(0, record.grammarScore / questionCount)
    );
    grammarPctSum += accuracyRatio * 100;
    grammarCheckedCount += 1;
  }

  const avgGrammarPct =
    grammarCheckedCount > 0 ? grammarPctSum / grammarCheckedCount : null;
  const lessonWritingEvaluatedCount = progressRecords.filter(
    (p) => p.writingEvaluated
  ).length;
  const totalEvaluatedWriting = Math.max(
    lessonWritingEvaluatedCount,
    Math.max(0, evaluatedWritingCount)
  );

  let writingGrammarScore = 0;
  if (avgGrammarPct !== null && totalEvaluatedWriting > 0) {
    const writingBlend = Math.min(
      30,
      (totalEvaluatedWriting / Math.max(1, grammarCheckedCount)) * 30
    );
    writingGrammarScore = clampPct(avgGrammarPct * 0.7 + writingBlend);
  } else if (avgGrammarPct !== null) {
    writingGrammarScore = clampPct(avgGrammarPct * 0.7);
  } else if (totalEvaluatedWriting > 0) {
    writingGrammarScore = Math.min(60, totalEvaluatedWriting * 20);
  }

  // 3. Listening & Comprehension
  // Open-access curriculum: all units are unlocked, so every Step 2 dialogue
  // completed and every verified student speaking turn contributes directly.
  const openUnits = units.filter((u) => unitStatuses[u.id] !== 'locked');
  const openLessonsCount = Math.max(
    1,
    openUnits.reduce((sum, u) => sum + u.lessons.length, 0)
  );
  const step2CompletedCount = progressRecords.filter((p) =>
    normalizeCompletedSteps(p.completedSteps).includes(1)
  ).length;
  const safeTurnsCount = Math.max(0, verifiedSpeakingTurnsCount);

  let listeningScore = 0;
  if (step2CompletedCount > 0 || safeTurnsCount > 0) {
    const dialogueShare = Math.min(
      60,
      (step2CompletedCount / openLessonsCount) * 60
    );
    const turnsShare = Math.min(40, safeTurnsCount * 8);
    listeningScore = clampPct(dialogueShare + turnsShare);
  }

  // 4. Vocabulary Development
  // Exact ratio of practiced or pronunciation-verified words across all open units.
  const openUnitIds = new Set(openUnits.map((u) => u.id));
  const totalOpenVocabCount = openUnits.reduce(
    (sum, u) => sum + u.vocab.length,
    0
  );
  const masteredVocabKeys = new Set<string>();
  for (const item of vocabProgress) {
    if (
      openUnitIds.has(item.unitId) &&
      (item.practiced || item.pronunciationVerified)
    ) {
      masteredVocabKeys.add(`${item.unitId}::${item.word.toLowerCase()}`);
    }
  }
  const vocabScore =
    totalOpenVocabCount > 0 && masteredVocabKeys.size > 0
      ? clampPct((masteredVocabKeys.size / totalOpenVocabCount) * 100)
      : 0;

  // 5. Reading & Understanding
  // Directly derived from overall learning-path completion percentage.
  const readingScore = clampPct(
    getOverallPathProgressPct(units, progressByLessonId)
  );

  return [
    { name: 'Speaking & Communication', score: speakingScore, tone: 'teal' },
    { name: 'Writing & Grammar', score: writingGrammarScore, tone: 'teal' },
    { name: 'Listening & Comprehension', score: listeningScore, tone: 'teal' },
    { name: 'Vocabulary Development', score: vocabScore, tone: 'amber' },
    { name: 'Reading & Understanding', score: readingScore, tone: 'teal' },
  ];
}

export function buildDynamicStages(
  units: readonly CurriculumUnitMetadata[],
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

    return {
      stage,
      status: 'unlocked',
      label: `${stage} (Unlocked)`,
      href: `/learning-path?stage=${stage}`,
    };
  });
}

export function pickRecommendedLesson(
  units: readonly CurriculumUnitMetadata[],
  progressByLessonId: Readonly<
    Record<string, LessonProgressRecord | undefined>
  >,
  unitStatuses: Readonly<Record<string, UnitUnlockStatus>>
): RecommendedLessonSummary {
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

/**
 * Generates 2 dynamic recommended tasks from the student's current active unit
 * (its roleplay/speaking lesson and its writing & grammar practice hub) with
 * zero fake due dates or hardcoded unit titles.
 */
export function buildDynamicAssignments(
  activeUnit: CurriculumUnitMetadata | undefined
): DashboardAssignment[] {
  if (!activeUnit) {
    return [];
  }

  const speakingLesson =
    activeUnit.lessons.find((lesson) => lesson.lessonType === 'roleplay') ??
    activeUnit.lessons.find((lesson) => lesson.lessonType === 'checkpoint') ??
    activeUnit.lessons[0];

  const assignments: DashboardAssignment[] = [];

  if (speakingLesson) {
    const normalizedTitle = speakingLesson.title.trim();
    const hasRoleplayPrefix = /^role[\s-]*play\s*:/i.test(normalizedTitle);
    const title =
      speakingLesson.lessonType === 'roleplay'
        ? hasRoleplayPrefix
          ? normalizedTitle
          : `Role-Play: ${normalizedTitle}`
        : `Speaking Practice: ${normalizedTitle}`;

    assignments.push({
      id: `assign-speaking-${speakingLesson.id}`,
      title,
      meta: `Unit ${activeUnit.orderIndex} · ${speakingLesson.speakingMin} min speaking`,
      ctaLabel: 'Start',
      href: `/speaking-studio?unit=${encodeURIComponent(activeUnit.id)}&lesson=${encodeURIComponent(speakingLesson.id)}&topic=${encodeURIComponent(normalizedTitle)}`,
    });
  }

  assignments.push({
    id: `assign-writing-${activeUnit.id}`,
    title: `Writing & Grammar: ${activeUnit.title}`,
    meta: `Unit ${activeUnit.orderIndex} · 40–120 words & grammar drill`,
    ctaLabel: 'Write',
    href: `/practice/writing-grammar?unit=${encodeURIComponent(activeUnit.id)}&tab=writing`,
  });

  return assignments;
}

export interface UnretriedCoachingCardSummary {
  id: string;
  sessionId: string;
  focusArea: string;
  title: string;
}

/**
 * Summarizes real unretried coaching cards from the student's completed
 * speaking sessions, or returns a clean empty state when 0 exist.
 */
export function buildRetriesSummary(
  unretriedCards: readonly UnretriedCoachingCardSummary[],
  latestCompletedSessionId: string | null
): {
  pendingRetriesCount: number;
  retriesSummary: string;
  targetSessionId: string;
} {
  if (unretriedCards.length === 0) {
    return {
      pendingRetriesCount: 0,
      retriesSummary: 'No pending retries yet',
      targetSessionId: latestCompletedSessionId ?? 'latest',
    };
  }

  const uniqueFocusAreas: string[] = [];
  for (const card of unretriedCards) {
    const label = card.focusArea.trim() || card.title.trim();
    if (label && !uniqueFocusAreas.includes(label)) {
      uniqueFocusAreas.push(label);
    }
  }

  const primaryAreas = uniqueFocusAreas.slice(0, 2);
  const extraCount = Math.max(0, uniqueFocusAreas.length - primaryAreas.length);
  const baseSummary =
    primaryAreas.length > 0
      ? primaryAreas.join(' & ')
      : `${unretriedCards.length} speaking ${unretriedCards.length === 1 ? 'retry' : 'retries'}`;

  const retriesSummary =
    extraCount > 0 ? `${baseSummary} (+${extraCount} more)` : baseSummary;

  const targetSessionId =
    unretriedCards[0]?.sessionId ?? latestCompletedSessionId ?? 'latest';

  return {
    pendingRetriesCount: unretriedCards.length,
    retriesSummary,
    targetSessionId,
  };
}

export interface ZeroLearningProgressInput {
  role?:
    | 'student'
    | 'teacher'
    | 'coordinator'
    | 'mualim_staff'
    | 'super_admin'
    | (string & {});
  hasLessonProgress: boolean;
  practicedVocabCount: number;
  completedSpeakingSessionsCount: number;
  totalVerifiedSpeakingSec: number;
  verifiedSpeakingTurnsCount: number;
  evaluatedWritingCount: number;
}

/**
 * Pure server-verified predicate identifying students with zero actual learning
 * progress across lessons, vocabulary, speaking sessions/turns, and evaluated writing.
 * Intentionally ignores account age, login count, and placement completion so
 * returning zero-progress students always receive contextual guided onboarding.
 */
export function computeHasZeroLearningProgress(
  params: ZeroLearningProgressInput
): boolean {
  return (
    params.role !== 'teacher' &&
    params.role !== 'coordinator' &&
    params.role !== 'mualim_staff' &&
    params.role !== 'super_admin' &&
    params.hasLessonProgress === false &&
    params.practicedVocabCount === 0 &&
    params.completedSpeakingSessionsCount === 0 &&
    params.totalVerifiedSpeakingSec === 0 &&
    params.verifiedSpeakingTurnsCount === 0 &&
    params.evaluatedWritingCount === 0
  );
}
