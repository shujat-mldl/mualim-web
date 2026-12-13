import { normalizeCompletedSteps } from '../curriculum/progress-logic.ts';
import { getTodayDatePkt } from '../progress/streak.ts';
import {
  getInitials,
  toDisplayStage,
  type ProficiencyStage,
  type TeacherCohortKpis,
  type TeacherCohortStudentRow,
  type TeacherDashboardViewModel,
  type TeacherFocusAreaInsight,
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

export interface AggregateTeacherCohortInput {
  profiles: readonly TeacherProfileRowInput[];
  lessonProgress: readonly TeacherLessonProgressRowInput[];
  speakingSessions: readonly TeacherSpeakingSessionRowInput[];
  coachingCards: readonly TeacherCoachingCardRowInput[];
  vocabProgress: readonly TeacherVocabProgressRowInput[];
  writingSubmissions: readonly TeacherWritingSubmissionRowInput[];
  now?: Date;
}

export interface AggregatedTeacherCohortResult {
  generatedDatePkt: string;
  cohorts: string[];
  kpis: TeacherCohortKpis;
  stageDistribution: TeacherStageCount[];
  topFocusAreas: TeacherFocusAreaInsight[];
  students: TeacherCohortStudentRow[];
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

  return {
    generatedDatePkt,
    cohorts,
    kpis,
    stageDistribution,
    topFocusAreas,
    students,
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

/**
 * Generates an RFC-4180, spreadsheet-formula-safe CSV report for the school
 * cohort roster (or currently filtered subset).
 */
export function buildTeacherCohortCsv(
  viewModel: Pick<
    TeacherDashboardViewModel,
    'schoolCode' | 'generatedDatePkt' | 'students'
  >,
  rowsToExport?: readonly TeacherCohortStudentRow[]
): string {
  const rows = rowsToExport ?? viewModel.students;
  const lines: string[] = [
    TEACHER_CSV_HEADERS.map((header) => sanitizeCsvCell(header)).join(','),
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
    lines.push(cells.map((cell) => sanitizeCsvCell(cell)).join(','));
  }

  return lines.join('\r\n');
}
