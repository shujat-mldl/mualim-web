import { normalizeCompletedSteps } from '../curriculum/progress-logic.ts';
import { OLEVEL_ERROR_GENOME_BY_ID } from '../olevel/mark-scheme-math.ts';
import { normalizeOlevelErrorGenomeId } from '../olevel/recall-scheduler.ts';
import { getTodayDatePkt } from '../progress/streak.ts';
import {
  getInitials,
  toDisplayStage,
  type ProficiencyStage,
  type TeacherCohortKpis,
  type TeacherCohortStudentRow,
  type TeacherCrossVerticalBottleneck,
  type TeacherCrossVerticalCohortSummary,
  type TeacherDashboardViewModel,
  type TeacherFocusAreaInsight,
  type TeacherOlevelGenomeBreakdownItem,
  type TeacherStageCount,
} from '../../types/domain.ts';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
const CSV_FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;
const CSV_ESCAPE_TRIGGER_RE = /[",\r\n]/;

const ORDERED_STAGES: readonly ProficiencyStage[] = [
  'Foundation',
  'Developing',
  'Intermediate',
  'Advanced',
];

export interface TeacherProfileRowInput {
  id: string;
  role?: string | null;
  full_name: string;
  cohort_label: string;
  current_stage: string;
  fluency_xp: number;
  streak_days: number;
  last_active_date_pkt?: string | null;
}

export interface TeacherLessonProgressRowInput {
  user_id: string;
  lesson_id: string;
  completed_steps: readonly number[] | null;
}

export interface TeacherSpeakingSessionRowInput {
  id: string;
  user_id: string;
  active_speaking_sec: number | null;
  overall_score: number | null;
  status: string;
  started_at: string;
}

export interface TeacherCoachingCardRowInput {
  id: string;
  session_id: string;
  focus_area: string;
  mistake_summary: string;
  improved_text: string;
  retried: boolean;
}

export interface TeacherVocabProgressRowInput {
  user_id: string;
  practiced: boolean;
  pronunciation_verified: boolean;
}

export interface TeacherWritingSubmissionRowInput {
  user_id: string;
  feedback_json: unknown;
}

export interface TeacherVerticalLessonProgressRowInput {
  user_id: string;
  completed_stages: readonly number[] | null;
}

export interface TeacherIeltsMockAttemptRowInput {
  user_id: string;
  overall_band: number | null;
  status?: string | null;
  completed_at?: string | null;
}

export interface TeacherOetMockAttemptRowInput {
  user_id: string;
  paper_scores_json: unknown;
  regulator_passed?: boolean | null;
  status?: string | null;
  completed_at?: string | null;
}

export interface TeacherCareerMockAttemptRowInput {
  user_id: string;
  dimension_scores_json: unknown;
  hire_passed?: boolean | null;
  status?: string | null;
  completed_at?: string | null;
}

export interface TeacherOlevelMockAttemptRowInput {
  user_id: string;
  predicted_grade?: string | null;
  passed_target?: boolean | null;
  queued_genome_tags?: readonly string[] | null;
  created_at?: string | null;
}

export interface TeacherVerticalRecallItemRowInput {
  user_id: string;
  error_genome_tag: string;
  mastered?: boolean | null;
  next_due_at?: string | null;
}

export interface AggregateTeacherCohortInput {
  profiles: readonly TeacherProfileRowInput[];
  lessonProgress: readonly TeacherLessonProgressRowInput[];
  speakingSessions: readonly TeacherSpeakingSessionRowInput[];
  coachingCards: readonly TeacherCoachingCardRowInput[];
  vocabProgress: readonly TeacherVocabProgressRowInput[];
  writingSubmissions: readonly TeacherWritingSubmissionRowInput[];
  ieltsLessonProgress?: readonly TeacherVerticalLessonProgressRowInput[];
  ieltsMockAttempts?: readonly TeacherIeltsMockAttemptRowInput[];
  ieltsRecallItems?: readonly TeacherVerticalRecallItemRowInput[];
  oetLessonProgress?: readonly TeacherVerticalLessonProgressRowInput[];
  oetMockAttempts?: readonly TeacherOetMockAttemptRowInput[];
  oetRecallItems?: readonly TeacherVerticalRecallItemRowInput[];
  careerLessonProgress?: readonly TeacherVerticalLessonProgressRowInput[];
  careerMockAttempts?: readonly TeacherCareerMockAttemptRowInput[];
  careerRecallItems?: readonly TeacherVerticalRecallItemRowInput[];
  olevelLessonProgress?: readonly TeacherVerticalLessonProgressRowInput[];
  olevelMockAttempts?: readonly TeacherOlevelMockAttemptRowInput[];
  olevelRecallItems?: readonly TeacherVerticalRecallItemRowInput[];
  now?: Date;
}

export interface AggregatedTeacherCohortResult {
  generatedDatePkt: string;
  cohorts: string[];
  kpis: TeacherCohortKpis;
  stageDistribution: TeacherStageCount[];
  topFocusAreas: TeacherFocusAreaInsight[];
  students: TeacherCohortStudentRow[];
  crossVerticalCohortSummary: TeacherCrossVerticalCohortSummary;
}

function parseIsoDateToDayNumber(dateStr: string): number | null {
  const match = ISO_DATE_RE.exec(dateStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day);
  const verified = new Date(utcMs);

  if (
    verified.getUTCFullYear() !== year ||
    verified.getUTCMonth() !== month - 1 ||
    verified.getUTCDate() !== day
  ) {
    return null;
  }

  return Math.floor(utcMs / MS_PER_DAY);
}

function roundToOneDecimal(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 10) / 10;
}

function isNonEmptyFeedbackJson(feedback: unknown): boolean {
  return (
    feedback !== null &&
    typeof feedback === 'object' &&
    !Array.isArray(feedback) &&
    Object.keys(feedback as Record<string, unknown>).length > 0
  );
}

function extractOetMinScore(paperScoresJson: unknown): number | null {
  if (
    !paperScoresJson ||
    typeof paperScoresJson !== 'object' ||
    Array.isArray(paperScoresJson)
  ) {
    return null;
  }
  const vals = Object.values(paperScoresJson as Record<string, unknown>).filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
  );
  return vals.length > 0 ? Math.min(...vals) : null;
}

function extractCareerOverallBarsScore(dimensionScoresJson: unknown): number | null {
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
  const vals = [
    rec.ownership_agency,
    rec.structure_concision,
    rec.tradeoff_rigor,
    rec.impact_quantification,
    rec.executive_pragmatics,
  ].filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (vals.length === 0) return null;
  return Math.round((vals.reduce((s, n) => s + n, 0) / vals.length) * 100) / 100;
}

function isRecallDueOrActive(
  row: TeacherVerticalRecallItemRowInput,
  nowMs: number
): boolean {
  if (row.mastered) return false;
  if (!row.next_due_at) return true;
  const parsed = Date.parse(row.next_due_at);
  return !Number.isFinite(parsed) || parsed <= nowMs;
}

/**
 * Checks whether an ISO timestamp falls within the inclusive 7-day PKT
 * (Asia/Karachi) calendar window `[todayDatePkt - 6 days, todayDatePkt]`.
 */
export function isTimestampWithinLast7DaysPkt(
  isoTimestamp: string,
  todayDatePkt: string
): boolean {
  const parsedDate = new Date(isoTimestamp);
  if (Number.isNaN(parsedDate.getTime())) {
    return false;
  }

  const sessionDatePkt = getTodayDatePkt(parsedDate);
  const sessionDay = parseIsoDateToDayNumber(sessionDatePkt);
  const todayDay = parseIsoDateToDayNumber(todayDatePkt);

  if (sessionDay === null || todayDay === null) {
    return false;
  }

  const diffDays = todayDay - sessionDay;
  return diffDays >= 0 && diffDays <= 6;
}

/**
 * Pure cohort aggregation engine for the SpeakUp by Mualim Teacher & Lab
 * Coordinator portal. Filters strictly to student rows (`role === 'student'`
 * or omitted pre-0006 default) so staff profiles never skew cohort KPIs.
 */
export function aggregateTeacherCohortAnalytics(
  input: AggregateTeacherCohortInput
): AggregatedTeacherCohortResult {
  const now = input.now ?? new Date();
  const generatedDatePkt = getTodayDatePkt(now);

  const studentProfiles = input.profiles.filter((profile) => {
    const normalizedRole = (profile.role ?? 'student').trim().toLowerCase();
    return normalizedRole === '' || normalizedRole === 'student';
  });

  const studentIdSet = new Set(studentProfiles.map((p) => p.id));

  // Map speaking sessions by user_id and track session -> user ownership
  const sessionOwnerById = new Map<string, string>();
  const sessionsByUser = new Map<string, TeacherSpeakingSessionRowInput[]>();

  for (const session of input.speakingSessions) {
    if (!studentIdSet.has(session.user_id)) continue;
    sessionOwnerById.set(session.id, session.user_id);
    const list = sessionsByUser.get(session.user_id);
    if (list) {
      list.push(session);
    } else {
      sessionsByUser.set(session.user_id, [session]);
    }
  }

  // Group lesson progress by user_id
  const lessonsByUser = new Map<string, TeacherLessonProgressRowInput[]>();
  for (const lp of input.lessonProgress) {
    if (!studentIdSet.has(lp.user_id)) continue;
    const list = lessonsByUser.get(lp.user_id);
    if (list) {
      list.push(lp);
    } else {
      lessonsByUser.set(lp.user_id, [lp]);
    }
  }

  // Count verified/practiced vocab per user_id
  const vocabCountByUser = new Map<string, number>();
  for (const vp of input.vocabProgress) {
    if (!studentIdSet.has(vp.user_id)) continue;
    if (vp.pronunciation_verified || vp.practiced) {
      vocabCountByUser.set(
        vp.user_id,
        (vocabCountByUser.get(vp.user_id) ?? 0) + 1
      );
    }
  }

  // Count evaluated writing submissions per user_id
  const writingCountByUser = new Map<string, number>();
  for (const ws of input.writingSubmissions) {
    if (!studentIdSet.has(ws.user_id)) continue;
    if (isNonEmptyFeedbackJson(ws.feedback_json)) {
      writingCountByUser.set(
        ws.user_id,
        (writingCountByUser.get(ws.user_id) ?? 0) + 1
      );
    }
  }

  // Group coaching cards for student-owned sessions (per-student pending retries + cohort focus insights)
  const pendingRetriesByUser = new Map<string, number>();
  const focusBuckets = new Map<
    string,
    {
      focusArea: string;
      totalOccurrences: number;
      affectedStudentIds: Set<string>;
      retriedCount: number;
      sampleMistakeSummary: string;
      sampleImprovedText: string;
    }
  >();

  for (const card of input.coachingCards) {
    const ownerUserId = sessionOwnerById.get(card.session_id);
    if (!ownerUserId) continue;

    if (!card.retried) {
      pendingRetriesByUser.set(
        ownerUserId,
        (pendingRetriesByUser.get(ownerUserId) ?? 0) + 1
      );
    }

    const displayFocus = card.focus_area.trim() || 'Speaking Clarity';
    const focusKey = displayFocus.toLowerCase();
    const existing = focusBuckets.get(focusKey);

    if (existing) {
      existing.totalOccurrences += 1;
      existing.affectedStudentIds.add(ownerUserId);
      if (card.retried) {
        existing.retriedCount += 1;
      }
      if (!existing.sampleMistakeSummary && card.mistake_summary.trim()) {
        existing.sampleMistakeSummary = card.mistake_summary.trim();
      }
      if (!existing.sampleImprovedText && card.improved_text.trim()) {
        existing.sampleImprovedText = card.improved_text.trim();
      }
    } else {
      focusBuckets.set(focusKey, {
        focusArea: displayFocus,
        totalOccurrences: 1,
        affectedStudentIds: new Set([ownerUserId]),
        retriedCount: card.retried ? 1 : 0,
        sampleMistakeSummary: card.mistake_summary.trim(),
        sampleImprovedText: card.improved_text.trim(),
      });
    }
  }

  let totalAllStudentSpeakingSec = 0;
  let totalLessonsMastered = 0;
  let allScoredSessionsSum = 0;
  let allScoredSessionsCount = 0;

  const cohortSet = new Set<string>();
  const stageCounts: Record<ProficiencyStage, number> = {
    Foundation: 0,
    Developing: 0,
    Intermediate: 0,
    Advanced: 0,
  };

  // Cross-vertical aggregation (IELTS, OET, Career) — strictly student-filtered
  const nowMs = now.getTime();
  const ieltsMasteredByUser = new Map<string, number>();
  for (const row of input.ieltsLessonProgress ?? []) {
    if (!studentIdSet.has(row.user_id)) continue;
    if ((row.completed_stages ?? []).length >= 5) {
      ieltsMasteredByUser.set(
        row.user_id,
        (ieltsMasteredByUser.get(row.user_id) ?? 0) + 1
      );
    }
  }

  const oetMasteredByUser = new Map<string, number>();
  for (const row of input.oetLessonProgress ?? []) {
    if (!studentIdSet.has(row.user_id)) continue;
    if ((row.completed_stages ?? []).length >= 5) {
      oetMasteredByUser.set(
        row.user_id,
        (oetMasteredByUser.get(row.user_id) ?? 0) + 1
      );
    }
  }

  const careerMasteredByUser = new Map<string, number>();
  for (const row of input.careerLessonProgress ?? []) {
    if (!studentIdSet.has(row.user_id)) continue;
    if ((row.completed_stages ?? []).length >= 5) {
      careerMasteredByUser.set(
        row.user_id,
        (careerMasteredByUser.get(row.user_id) ?? 0) + 1
      );
    }
  }

  const olevelMasteredByUser = new Map<string, number>();
  for (const row of input.olevelLessonProgress ?? []) {
    if (!studentIdSet.has(row.user_id)) continue;
    if ((row.completed_stages ?? []).length >= 5) {
      olevelMasteredByUser.set(
        row.user_id,
        (olevelMasteredByUser.get(row.user_id) ?? 0) + 1
      );
    }
  }

  const ieltsLatestByUser = new Map<string, { band: number; ts: number }>();
  for (const row of input.ieltsMockAttempts ?? []) {
    if (!studentIdSet.has(row.user_id)) continue;
    if (row.status && row.status !== 'completed') continue;
    if (typeof row.overall_band !== 'number' || !Number.isFinite(row.overall_band))
      continue;
    const ts = row.completed_at ? Date.parse(row.completed_at) || 0 : 0;
    const prev = ieltsLatestByUser.get(row.user_id);
    if (!prev || ts >= prev.ts) {
      ieltsLatestByUser.set(row.user_id, { band: row.overall_band, ts });
    }
  }

  const oetLatestByUser = new Map<
    string,
    { minScore: number; regulatorPassed: boolean; ts: number }
  >();
  for (const row of input.oetMockAttempts ?? []) {
    if (!studentIdSet.has(row.user_id)) continue;
    if (row.status && row.status !== 'completed') continue;
    const minScore = extractOetMinScore(row.paper_scores_json);
    if (minScore === null) continue;
    const ts = row.completed_at ? Date.parse(row.completed_at) || 0 : 0;
    const prev = oetLatestByUser.get(row.user_id);
    if (!prev || ts >= prev.ts) {
      oetLatestByUser.set(row.user_id, {
        minScore,
        regulatorPassed: Boolean(row.regulator_passed) || minScore >= 350,
        ts,
      });
    }
  }

  const careerLatestByUser = new Map<
    string,
    { bars: number; hirePassed: boolean; ts: number }
  >();
  for (const row of input.careerMockAttempts ?? []) {
    if (!studentIdSet.has(row.user_id)) continue;
    if (row.status && row.status !== 'completed') continue;
    const bars = extractCareerOverallBarsScore(row.dimension_scores_json);
    if (bars === null) continue;
    const ts = row.completed_at ? Date.parse(row.completed_at) || 0 : 0;
    const prev = careerLatestByUser.get(row.user_id);
    if (!prev || ts >= prev.ts) {
      careerLatestByUser.set(row.user_id, {
        bars,
        hirePassed: Boolean(row.hire_passed) || bars >= 3.7,
        ts,
      });
    }
  }

  const olevelLatestByUser = new Map<
    string,
    { grade: string; targetReady: boolean; ts: number }
  >();
  for (const row of input.olevelMockAttempts ?? []) {
    if (!studentIdSet.has(row.user_id)) continue;
    const grade = (row.predicted_grade ?? '').trim();
    if (!grade) continue;
    const ts = row.created_at ? Date.parse(row.created_at) || 0 : 0;
    const prev = olevelLatestByUser.get(row.user_id);
    if (!prev || ts >= prev.ts) {
      const targetReady =
        row.passed_target === true ||
        /^(?:A\*|A1|A\b|Grade\s*1)/i.test(grade);
      olevelLatestByUser.set(row.user_id, {
        grade,
        targetReady,
        ts,
      });
    }
  }

  const dueGenomeCountByUser = new Map<string, number>();
  const bottleneckCounts = new Map<string, TeacherCrossVerticalBottleneck>();

  const recordRecallRows = (
    rows: readonly TeacherVerticalRecallItemRowInput[] | undefined,
    vertical: 'IELTS' | 'OET' | 'Career' | 'O-Level'
  ) => {
    for (const row of rows ?? []) {
      if (!studentIdSet.has(row.user_id)) continue;
      if (row.mastered) continue;
      if (isRecallDueOrActive(row, nowMs)) {
        dueGenomeCountByUser.set(
          row.user_id,
          (dueGenomeCountByUser.get(row.user_id) ?? 0) + 1
        );
      }
      const cleanTag = row.error_genome_tag.trim();
      if (!cleanTag) continue;
      const bucketKey = `${vertical}::${cleanTag}`;
      const existing = bottleneckCounts.get(bucketKey);
      if (existing) {
        existing.count += 1;
      } else {
        bottleneckCounts.set(bucketKey, {
          tag: cleanTag,
          vertical,
          count: 1,
        });
      }
    }
  };

  recordRecallRows(input.ieltsRecallItems, 'IELTS');
  recordRecallRows(input.oetRecallItems, 'OET');
  recordRecallRows(input.careerRecallItems, 'Career');
  recordRecallRows(input.olevelRecallItems, 'O-Level');

  // Privacy-safe O-Level Error-Genome cohort breakdown (recall items + mock queued tags)
  const olevelGenomeBuckets = new Map<
    string,
    {
      genomeId: string;
      title: string;
      activeCount: number;
      affectedStudentIds: Set<string>;
      recommendedDossierId: string;
    }
  >();

  const recordOlevelGenomeOccurrence = (userId: string, rawTag: string) => {
    const clean = rawTag.trim();
    if (!clean) return;
    const canonicalId = normalizeOlevelErrorGenomeId(clean);
    const meta = OLEVEL_ERROR_GENOME_BY_ID[canonicalId];
    const existing = olevelGenomeBuckets.get(canonicalId);
    if (existing) {
      existing.activeCount += 1;
      existing.affectedStudentIds.add(userId);
    } else {
      olevelGenomeBuckets.set(canonicalId, {
        genomeId: canonicalId,
        title: meta?.title ?? canonicalId,
        activeCount: 1,
        affectedStudentIds: new Set([userId]),
        recommendedDossierId: meta?.primaryDossierId ?? 'ob7-d1',
      });
    }
  };

  for (const row of input.olevelRecallItems ?? []) {
    if (!studentIdSet.has(row.user_id)) continue;
    if (row.mastered) continue;
    recordOlevelGenomeOccurrence(row.user_id, row.error_genome_tag);
  }

  for (const attempt of input.olevelMockAttempts ?? []) {
    if (!studentIdSet.has(attempt.user_id)) continue;
    const seenInAttempt = new Set<string>();
    for (const rawTag of attempt.queued_genome_tags ?? []) {
      const clean = String(rawTag ?? '').trim();
      if (!clean) continue;
      const canonical = normalizeOlevelErrorGenomeId(clean);
      if (seenInAttempt.has(canonical)) continue;
      seenInAttempt.add(canonical);
      recordOlevelGenomeOccurrence(attempt.user_id, canonical);
    }
  }

  const olevelGenomeBreakdown: TeacherOlevelGenomeBreakdownItem[] = Array.from(
    olevelGenomeBuckets.values()
  )
    .filter((b) => b.activeCount > 0)
    .map((b) => ({
      genomeId: b.genomeId,
      title: b.title,
      activeCount: b.activeCount,
      affectedStudentsCount: b.affectedStudentIds.size,
      recommendedDossierId: b.recommendedDossierId,
    }))
    .sort(
      (a, b) =>
        b.activeCount - a.activeCount ||
        b.affectedStudentsCount - a.affectedStudentsCount ||
        a.genomeId.localeCompare(b.genomeId)
    )
    .slice(0, 6);

  const students: TeacherCohortStudentRow[] = studentProfiles.map((profile) => {
    const fullName = profile.full_name.trim() || 'Student Learner';
    const cohortLabel = profile.cohort_label.trim() || 'Cohort A';
    const currentStage = toDisplayStage(profile.current_stage);

    cohortSet.add(cohortLabel);
    stageCounts[currentStage] += 1;

    const userSessions = sessionsByUser.get(profile.id) ?? [];
    let totalSec = 0;
    let sec7d = 0;
    let completedSessionsCount = 0;
    let scoreSum = 0;
    let scoredCount = 0;
    let latestSessionDatePkt: string | null = null;

    for (const session of userSessions) {
      const safeSec = Math.max(0, session.active_speaking_sec ?? 0);
      totalSec += safeSec;
      totalAllStudentSpeakingSec += safeSec;

      if (isTimestampWithinLast7DaysPkt(session.started_at, generatedDatePkt)) {
        sec7d += safeSec;
      }

      const startedDate = new Date(session.started_at);
      if (!Number.isNaN(startedDate.getTime())) {
        const sessionPkt = getTodayDatePkt(startedDate);
        if (
          latestSessionDatePkt === null ||
          sessionPkt > latestSessionDatePkt
        ) {
          latestSessionDatePkt = sessionPkt;
        }
      }

      if (session.status === 'completed') {
        completedSessionsCount += 1;
        if (
          typeof session.overall_score === 'number' &&
          Number.isFinite(session.overall_score)
        ) {
          scoreSum += session.overall_score;
          scoredCount += 1;
          allScoredSessionsSum += session.overall_score;
          allScoredSessionsCount += 1;
        }
      }
    }

    const userLessons = lessonsByUser.get(profile.id) ?? [];
    let lessonsMasteredCount = 0;
    let lessonsInProgressCount = 0;

    for (const lp of userLessons) {
      const normalizedCount = normalizeCompletedSteps(
        lp.completed_steps ?? []
      ).length;
      if (normalizedCount >= 5) {
        lessonsMasteredCount += 1;
      } else if (normalizedCount > 0) {
        lessonsInProgressCount += 1;
      }
    }

    totalLessonsMastered += lessonsMasteredCount;

    const verifiedSpeakingMinTotal = roundToOneDecimal(totalSec / 60);
    const verifiedSpeakingMin7d = roundToOneDecimal(sec7d / 60);
    const avgSpeakingScore =
      scoredCount > 0 ? Math.round(scoreSum / scoredCount) : null;
    const lastActiveDatePkt =
      profile.last_active_date_pkt?.trim() || latestSessionDatePkt || null;

    return {
      id: profile.id,
      fullName,
      initials: getInitials(fullName),
      cohortLabel,
      currentStage,
      fluencyXp: Math.max(0, Math.round(profile.fluency_xp ?? 0)),
      streakDays: Math.max(0, Math.round(profile.streak_days ?? 0)),
      lastActiveDatePkt,
      verifiedSpeakingMinTotal,
      verifiedSpeakingMin7d,
      completedSessionsCount,
      avgSpeakingScore,
      lessonsMasteredCount,
      lessonsInProgressCount,
      vocabVerifiedCount: vocabCountByUser.get(profile.id) ?? 0,
      writingEvaluatedCount: writingCountByUser.get(profile.id) ?? 0,
      pendingRetriesCount: pendingRetriesByUser.get(profile.id) ?? 0,
      isAtRiskInactive: verifiedSpeakingMin7d <= 0,
      ieltsLessonsMastered: ieltsMasteredByUser.get(profile.id) ?? 0,
      ieltsLatestBand: ieltsLatestByUser.get(profile.id)?.band ?? null,
      oetLessonsMastered: oetMasteredByUser.get(profile.id) ?? 0,
      oetLatestMinScore: oetLatestByUser.get(profile.id)?.minScore ?? null,
      careerLessonsMastered: careerMasteredByUser.get(profile.id) ?? 0,
      careerLatestBars: careerLatestByUser.get(profile.id)?.bars ?? null,
      olevelLessonsMastered: olevelMasteredByUser.get(profile.id) ?? 0,
      olevelLatestGrade: olevelLatestByUser.get(profile.id)?.grade ?? null,
      dueErrorGenomeCount: dueGenomeCountByUser.get(profile.id) ?? 0,
    };
  });

  students.sort(
    (a, b) =>
      b.verifiedSpeakingMin7d - a.verifiedSpeakingMin7d ||
      b.verifiedSpeakingMinTotal - a.verifiedSpeakingMinTotal ||
      a.fullName.localeCompare(b.fullName)
  );

  const totalStudents = students.length;
  const activeStudents7d = students.filter((s) => !s.isAtRiskInactive).length;
  const atRiskStudentsCount = totalStudents - activeStudents7d;
  const activeStudents7dPct =
    totalStudents > 0
      ? Math.round((activeStudents7d / totalStudents) * 100)
      : 0;
  const totalVerifiedSpeakingMin = roundToOneDecimal(
    totalAllStudentSpeakingSec / 60
  );
  const avgSpeakingMinPerStudent =
    totalStudents > 0
      ? roundToOneDecimal(totalAllStudentSpeakingSec / 60 / totalStudents)
      : 0;
  const avgRubricScore =
    allScoredSessionsCount > 0
      ? Math.round(allScoredSessionsSum / allScoredSessionsCount)
      : null;

  const kpis: TeacherCohortKpis = {
    totalStudents,
    activeStudents7d,
    activeStudents7dPct,
    atRiskStudentsCount,
    totalVerifiedSpeakingMin,
    avgSpeakingMinPerStudent,
    totalLessonsMastered,
    avgRubricScore,
  };

  const stageDistribution: TeacherStageCount[] = ORDERED_STAGES.map(
    (stage) => {
      const count = stageCounts[stage];
      const pct =
        totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0;
      return { stage, count, pct };
    }
  );

  const topFocusAreas: TeacherFocusAreaInsight[] = Array.from(
    focusBuckets.values()
  )
    .map((bucket) => ({
      focusArea: bucket.focusArea,
      totalOccurrences: bucket.totalOccurrences,
      affectedStudentsCount: bucket.affectedStudentIds.size,
      retriedCount: bucket.retriedCount,
      retryRatePct:
        bucket.totalOccurrences > 0
          ? Math.round((bucket.retriedCount / bucket.totalOccurrences) * 100)
          : 0,
      sampleMistakeSummary: bucket.sampleMistakeSummary,
      sampleImprovedText: bucket.sampleImprovedText,
    }))
    .sort(
      (a, b) =>
        b.totalOccurrences - a.totalOccurrences ||
        b.affectedStudentsCount - a.affectedStudentsCount ||
        a.focusArea.localeCompare(b.focusArea)
    )
    .slice(0, 6);

  const cohorts = Array.from(cohortSet).sort((a, b) => a.localeCompare(b));

  const ieltsActiveStudents = students.filter(
    (s) => (s.ieltsLessonsMastered ?? 0) > 0 || s.ieltsLatestBand !== null
  ).length;
  const ieltsBands = students
    .map((s) => s.ieltsLatestBand)
    .filter((b): b is number => typeof b === 'number' && Number.isFinite(b));
  const ieltsAvgBand =
    ieltsBands.length > 0
      ? roundToOneDecimal(
          ieltsBands.reduce((sum, b) => sum + b, 0) / ieltsBands.length
        )
      : null;

  const oetActiveStudents = students.filter(
    (s) => (s.oetLessonsMastered ?? 0) > 0 || s.oetLatestMinScore !== null
  ).length;
  const oetGradeBReadyCount = students.filter((s) => {
    const rec = oetLatestByUser.get(s.id);
    return Boolean(rec && (rec.regulatorPassed || rec.minScore >= 350));
  }).length;

  const careerActiveStudents = students.filter(
    (s) => (s.careerLessonsMastered ?? 0) > 0 || s.careerLatestBars !== null
  ).length;
  const careerHireReadyCount = students.filter((s) => {
    const rec = careerLatestByUser.get(s.id);
    return Boolean(rec && (rec.hirePassed || rec.bars >= 3.7));
  }).length;

  const olevelActiveStudents = students.filter(
    (s) => (s.olevelLessonsMastered ?? 0) > 0 || s.olevelLatestGrade !== null
  ).length;
  const olevelAStarOrTargetReadyCount = students.filter((s) => {
    const rec = olevelLatestByUser.get(s.id);
    return Boolean(rec && rec.targetReady);
  }).length;

  const topErrorGenomeBottlenecks = Array.from(bottleneckCounts.values())
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, 6);

  const crossVerticalCohortSummary: TeacherCrossVerticalCohortSummary = {
    ieltsActiveStudents,
    ieltsAvgBand,
    oetActiveStudents,
    oetGradeBReadyCount,
    careerActiveStudents,
    careerHireReadyCount,
    olevelActiveStudents,
    olevelAStarOrTargetReadyCount,
    topErrorGenomeBottlenecks,
    olevelGenomeBreakdown,
  };

  return {
    generatedDatePkt,
    cohorts,
    kpis,
    stageDistribution,
    topFocusAreas,
    students,
    crossVerticalCohortSummary,
  };
}

/**
 * RFC-4180 CSV cell sanitizer with spreadsheet formula-injection neutralization
 * (OWASP CWE-1236). Prepends a single apostrophe (`'`) whenever a string value
 * or its trimmed text starts with `=`, `+`, `-`, `@`, `\t`, or `\r`.
 */
export function sanitizeCsvCell(
  value: string | number | boolean | null | undefined
): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }

  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }

  let text = value;
  if (
    CSV_FORMULA_PREFIX_RE.test(text) ||
    CSV_FORMULA_PREFIX_RE.test(text.trimStart())
  ) {
    text = `'${text}`;
  }

  if (CSV_ESCAPE_TRIGGER_RE.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

const TEACHER_CSV_HEADERS: readonly string[] = [
  'Student Name',
  'Cohort',
  'Proficiency Stage',
  'Verified Speaking Min (7d PKT)',
  'Verified Speaking Min (Total)',
  'Lessons Mastered',
  'Lessons In Progress',
  'Avg Speaking Score',
  'Daily Streak (PKT)',
  'Last Active (PKT)',
  'Vocab Verified',
  'Writing Evaluated',
  'Pending Coaching Retries',
  'Activity Status',
];

const TEACHER_CROSS_VERTICAL_CSV_HEADERS: readonly string[] = [
  'IELTS Latest Band',
  'OET Min Subtest',
  'Career Latest BARS',
  'O-Level Latest Grade',
  'Due Error Genomes',
];

/**
 * Generates an RFC-4180, spreadsheet-formula-safe CSV report for the school
 * cohort roster (or currently filtered subset).
 * Preserves the exact 14-column baseline schema by default; pass
 * `{ includeCrossVerticalColumns: true }` to append IELTS, OET, Career,
 * and Due Error-Genome columns.
 */
export function buildTeacherCohortCsv(
  viewModel: Pick<
    TeacherDashboardViewModel,
    'schoolCode' | 'generatedDatePkt' | 'students'
  >,
  rowsToExport?: readonly TeacherCohortStudentRow[],
  options?: { includeCrossVerticalColumns?: boolean }
): string {
  const rows = rowsToExport ?? viewModel.students;
  const includeCrossVertical = Boolean(options?.includeCrossVerticalColumns);
  const headers = includeCrossVertical
    ? [...TEACHER_CSV_HEADERS, ...TEACHER_CROSS_VERTICAL_CSV_HEADERS]
    : TEACHER_CSV_HEADERS;
  const lines: string[] = [
    headers.map((header) => sanitizeCsvCell(header)).join(','),
  ];

  for (const row of rows) {
    const cells: Array<string | number | null> = [
      row.fullName,
      row.cohortLabel,
      row.currentStage,
      row.verifiedSpeakingMin7d,
      row.verifiedSpeakingMinTotal,
      row.lessonsMasteredCount,
      row.lessonsInProgressCount,
      row.avgSpeakingScore !== null ? `${row.avgSpeakingScore}%` : '',
      row.streakDays,
      row.lastActiveDatePkt ?? '',
      row.vocabVerifiedCount,
      row.writingEvaluatedCount,
      row.pendingRetriesCount,
      row.isAtRiskInactive ? 'Needs Attention (0 min / 7d)' : 'Active (7d)',
    ];
    if (includeCrossVertical) {
      cells.push(
        typeof row.ieltsLatestBand === 'number'
          ? row.ieltsLatestBand.toFixed(1)
          : '',
        typeof row.oetLatestMinScore === 'number'
          ? row.oetLatestMinScore
          : '',
        typeof row.careerLatestBars === 'number'
          ? row.careerLatestBars.toFixed(2)
          : '',
        row.olevelLatestGrade ?? '',
        row.dueErrorGenomeCount ?? 0
      );
    }
    lines.push(cells.map((cell) => sanitizeCsvCell(cell)).join(','));
  }

  return lines.join('\r\n');
}
