import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { findForbiddenTerms } from '../curriculum/schema.ts';
import {
  aggregateTeacherCohortAnalytics,
  buildTeacherCohortCsv,
  isTimestampWithinLast7DaysPkt,
  sanitizeCsvCell,
  type AggregateTeacherCohortInput,
} from '../src/lib/teacher/analytics.ts';

function stripSqlLineComments(sql: string): string {
  return sql
    .split('\n')
    .map((line) => line.replace(/--.*$/, ''))
    .join('\n');
}

describe('PKT 7-Day Activity Window Math (isTimestampWithinLast7DaysPkt)', () => {
  it('evaluates the inclusive 7-day Asia/Karachi window across UTC midnight boundaries', () => {
    const todayDatePkt = '2026-04-15';

    // Same PKT calendar day (2026-04-15 23:30:00 PKT)
    assert.equal(
      isTimestampWithinLast7DaysPkt('2026-04-15T18:30:00.000Z', todayDatePkt),
      true
    );

    // Exact lower bound: 2026-04-09 00:00:00 PKT === 2026-04-08T19:00:00Z (diffDays = 6)
    assert.equal(
      isTimestampWithinLast7DaysPkt('2026-04-08T19:00:00.000Z', todayDatePkt),
      true
    );

    // 1 second earlier: 2026-04-08 23:59:59 PKT === 2026-04-08T18:59:59Z (diffDays = 7 -> outside)
    assert.equal(
      isTimestampWithinLast7DaysPkt('2026-04-08T18:59:59.000Z', todayDatePkt),
      false
    );

    // Future PKT calendar day: 2026-04-16 00:00:00 PKT === 2026-04-15T19:00:00Z (diffDays = -1 -> outside)
    assert.equal(
      isTimestampWithinLast7DaysPkt('2026-04-15T19:00:00.000Z', todayDatePkt),
      false
    );
  });

  it('rejects invalid timestamps and malformed PKT calendar date strings', () => {
    assert.equal(
      isTimestampWithinLast7DaysPkt('not-a-timestamp', '2026-04-15'),
      false
    );
    assert.equal(
      isTimestampWithinLast7DaysPkt('2026-04-15T10:00:00.000Z', '2026-02-30'),
      false
    );
    assert.equal(
      isTimestampWithinLast7DaysPkt('2026-04-15T10:00:00.000Z', '15-04-2026'),
      false
    );
  });
});

describe('Teacher Cohort Analytics Aggregation (aggregateTeacherCohortAnalytics)', () => {
  it('excludes teacher/coordinator profiles, computes PKT 7d active/at-risk KPIs, mastered vs in-progress lessons, and topFocusAreas', () => {
    // 2026-04-15T12:00:00Z -> 2026-04-15 17:00:00 PKT
    const now = new Date('2026-04-15T12:00:00.000Z');

    const input: AggregateTeacherCohortInput = {
      now,
      profiles: [
        {
          id: 'staff-teacher-1',
          role: 'teacher',
          full_name: 'Ms. Farah Jabeen',
          cohort_label: 'Staff',
          current_stage: 'advanced',
          fluency_xp: 9999,
          streak_days: 50,
          last_active_date_pkt: '2026-04-15',
        },
        {
          id: 'staff-coord-1',
          role: '  COORDINATOR ',
          full_name: 'Mr. Tariq Mehmood',
          cohort_label: 'Lab Admin',
          current_stage: 'advanced',
          fluency_xp: 5000,
          streak_days: 20,
          last_active_date_pkt: '2026-04-15',
        },
        {
          id: 'stu-active-1',
          role: 'student',
          full_name: 'Amina Tariq',
          cohort_label: 'Cohort B',
          current_stage: 'advanced',
          fluency_xp: 1200,
          streak_days: 7,
          last_active_date_pkt: '2026-04-15',
        },
        {
          id: 'stu-active-2',
          // Omitted role simulates pre-0006 fallback default ('student')
          full_name: 'Bilal Ahmed',
          cohort_label: 'Cohort A',
          current_stage: 'intermediate',
          fluency_xp: 840,
          streak_days: 4,
          last_active_date_pkt: null,
        },
        {
          id: 'stu-at-risk-old',
          role: 'student',
          full_name: 'Zainab Raza',
          cohort_label: 'Cohort A',
          current_stage: 'foundation',
          fluency_xp: 310,
          streak_days: 0,
          last_active_date_pkt: '2026-04-02',
        },
        {
          id: 'stu-at-risk-zero',
          role: '',
          full_name: 'Danish Ali',
          cohort_label: 'Cohort B',
          current_stage: 'developing',
          fluency_xp: 120,
          streak_days: 0,
          last_active_date_pkt: null,
        },
      ],
      lessonProgress: [
        // Staff row must be excluded from totalLessonsMastered
        {
          user_id: 'staff-teacher-1',
          lesson_id: 'u1-l1',
          completed_steps: [0, 1, 2, 3, 4],
        },
        // Amina: 2 mastered (including duplicate/invalid step values normalized out), 1 in-progress, 1 empty
        {
          user_id: 'stu-active-1',
          lesson_id: 'u1-l1',
          completed_steps: [0, 1, 2, 3, 4],
        },
        {
          user_id: 'stu-active-1',
          lesson_id: 'u1-l2',
          completed_steps: [4, 3, 2, 1, 0, 2, 99, -1],
        },
        {
          user_id: 'stu-active-1',
          lesson_id: 'u1-l3',
          completed_steps: [0, 1, 2, 2],
        },
        {
          user_id: 'stu-active-1',
          lesson_id: 'u1-l4',
          completed_steps: [99, -2],
        },
        // Bilal: 1 mastered, 2 in-progress
        {
          user_id: 'stu-active-2',
          lesson_id: 'u1-l1',
          completed_steps: [0, 1, 2, 3, 4],
        },
        {
          user_id: 'stu-active-2',
          lesson_id: 'u1-l2',
          completed_steps: [0],
        },
        {
          user_id: 'stu-active-2',
          lesson_id: 'u1-l3',
          completed_steps: [0, 1, 2, 3],
        },
        // Zainab: 1 in-progress
        {
          user_id: 'stu-at-risk-old',
          lesson_id: 'u1-l1',
          completed_steps: [0, 1],
        },
      ],
      speakingSessions: [
        // Staff session must be ignored completely
        {
          id: 'sess-staff',
          user_id: 'staff-teacher-1',
          active_speaking_sec: 3600,
          overall_score: 100,
          status: 'completed',
          started_at: '2026-04-15T10:00:00.000Z',
        },
        // Amina: 2 sessions inside 7d PKT (15m + 10.5m = 25.5m) + 1 outside 7d (10m) => 35.5m total
        {
          id: 'sess-a1',
          user_id: 'stu-active-1',
          active_speaking_sec: 900,
          overall_score: 90,
          status: 'completed',
          started_at: '2026-04-15T06:00:00.000Z',
        },
        {
          id: 'sess-a2',
          user_id: 'stu-active-1',
          active_speaking_sec: 630,
          overall_score: 80,
          status: 'completed',
          started_at: '2026-04-08T19:00:00.000Z', // 2026-04-09 00:00 PKT (exact 6-day boundary -> INCLUDED)
        },
        {
          id: 'sess-a3-old',
          user_id: 'stu-active-1',
          active_speaking_sec: 600,
          overall_score: null,
          status: 'completed',
          started_at: '2026-04-08T18:59:59.000Z', // 2026-04-08 23:59:59 PKT (7 days ago -> EXCLUDED from 7d)
        },
        // Bilal: 1 completed 7d session (6m, score 74) + 1 in-progress session (3m, score ignored)
        {
          id: 'sess-b1',
          user_id: 'stu-active-2',
          active_speaking_sec: 360,
          overall_score: 74,
          status: 'completed',
          started_at: '2026-04-13T10:00:00.000Z',
        },
        {
          id: 'sess-b2',
          user_id: 'stu-active-2',
          active_speaking_sec: 180,
          overall_score: 99,
          status: 'in_progress',
          started_at: '2026-04-14T19:30:00.000Z', // 2026-04-15 00:30 PKT -> latestSessionDatePkt fallback
        },
        // Zainab: historical session only (outside 7d -> 0 min 7d -> at-risk!)
        {
          id: 'sess-z1-old',
          user_id: 'stu-at-risk-old',
          active_speaking_sec: 480,
          overall_score: 68,
          status: 'completed',
          started_at: '2026-04-02T09:00:00.000Z',
        },
        // Danish: negative duration guarded to 0 -> still at-risk
        {
          id: 'sess-d1',
          user_id: 'stu-at-risk-zero',
          active_speaking_sec: -45,
          overall_score: null,
          status: 'abandoned',
          started_at: '2026-04-14T10:00:00.000Z',
        },
      ],
      coachingCards: [
        // Staff card must be ignored
        {
          id: 'card-staff',
          session_id: 'sess-staff',
          focus_area: 'Past-Tense Consistency',
          mistake_summary: 'Staff sample',
          improved_text: 'Staff target',
          retried: true,
        },
        // Past-Tense Consistency: 3 occurrences across 2 unique students (Amina x2, Bilal x1), 2 retried => 67%
        {
          id: 'card-1',
          session_id: 'sess-a1',
          focus_area: 'Past-Tense Consistency',
          mistake_summary: 'Used "go" instead of "went".',
          improved_text: 'Yesterday our group went to the science lab.',
          retried: true,
        },
        {
          id: 'card-2',
          session_id: 'sess-a2',
          focus_area: '  past-tense consistency  ',
          mistake_summary: 'Mixed tense in narrative.',
          improved_text: 'We tested the model and recorded results.',
          retried: false,
        },
        {
          id: 'card-3',
          session_id: 'sess-b1',
          focus_area: 'Past-Tense Consistency',
          mistake_summary: 'Dropped -ed ending.',
          improved_text: 'Our class presented the project.',
          retried: true,
        },
        // Redundant Prepositions: 2 occurrences across 2 students (Bilal, Zainab), 1 retried => 50%
        {
          id: 'card-4',
          session_id: 'sess-b1',
          focus_area: 'Redundant Prepositions',
          mistake_summary: 'Said "discuss about".',
          improved_text: 'Let us discuss clean water solutions.',
          retried: true,
        },
        {
          id: 'card-5',
          session_id: 'sess-z1-old',
          focus_area: 'Redundant Prepositions',
          mistake_summary: 'Said "reached to school".',
          improved_text: 'We reached school before assembly.',
          retried: false,
        },
        // Article Precision: 1 occurrence across 1 student (Amina), 0 retried => 0%
        {
          id: 'card-6',
          session_id: 'sess-a1',
          focus_area: 'Article Precision',
          mistake_summary: 'Omitted "a" before countable noun.',
          improved_text: 'We prepared a clear summary.',
          retried: false,
        },
      ],
      vocabProgress: [
        { user_id: 'staff-teacher-1', practiced: true, pronunciation_verified: true },
        { user_id: 'stu-active-1', practiced: true, pronunciation_verified: false },
        { user_id: 'stu-active-1', practiced: false, pronunciation_verified: true },
        { user_id: 'stu-active-1', practiced: false, pronunciation_verified: false },
        { user_id: 'stu-active-2', practiced: true, pronunciation_verified: true },
      ],
      writingSubmissions: [
        { user_id: 'staff-teacher-1', feedback_json: { score: 95 } },
        { user_id: 'stu-active-1', feedback_json: { passed: true, score: 86 } },
        { user_id: 'stu-active-1', feedback_json: {} }, // empty object ignored
        { user_id: 'stu-active-1', feedback_json: [] }, // array ignored
        { user_id: 'stu-active-2', feedback_json: null }, // null ignored
      ],
    };

    const result = aggregateTeacherCohortAnalytics(input);

    assert.equal(result.generatedDatePkt, '2026-04-15');
    assert.deepEqual(result.cohorts, ['Cohort A', 'Cohort B']);

    // Strictly 4 students; staff profiles completely excluded
    assert.equal(result.kpis.totalStudents, 4);
    assert.equal(result.kpis.activeStudents7d, 2);
    assert.equal(result.kpis.atRiskStudentsCount, 2);
    assert.equal(result.kpis.activeStudents7dPct, 50);

    // Total speaking sec: Amina (2130) + Bilal (540) + Zainab (480) + Danish (0) = 3150s = 52.5 min
    assert.equal(result.kpis.totalVerifiedSpeakingMin, 52.5);
    // Avg per student: 52.5 / 4 = 13.125 -> 13.1 min
    assert.equal(result.kpis.avgSpeakingMinPerStudent, 13.1);
    // Mastered lessons: Amina (2) + Bilal (1) + Zainab (0) + Danish (0) = 3
    assert.equal(result.kpis.totalLessonsMastered, 3);
    // Scored completed sessions: 90, 80, 74, 68 => avg 78
    assert.equal(result.kpis.avgRubricScore, 78);

    // Sorted by verifiedSpeakingMin7d desc, then total desc, then fullName asc
    assert.deepEqual(
      result.students.map((s) => s.id),
      ['stu-active-1', 'stu-active-2', 'stu-at-risk-old', 'stu-at-risk-zero']
    );

    const amina = result.students[0]!;
    assert.equal(amina.verifiedSpeakingMin7d, 25.5);
    assert.equal(amina.verifiedSpeakingMinTotal, 35.5);
    assert.equal(amina.completedSessionsCount, 3);
    assert.equal(amina.avgSpeakingScore, 85);
    assert.equal(amina.lessonsMasteredCount, 2);
    assert.equal(amina.lessonsInProgressCount, 1);
    assert.equal(amina.vocabVerifiedCount, 2);
    assert.equal(amina.writingEvaluatedCount, 1);
    assert.equal(amina.pendingRetriesCount, 2);
    assert.equal(amina.isAtRiskInactive, false);

    const bilal = result.students[1]!;
    assert.equal(bilal.verifiedSpeakingMin7d, 9);
    assert.equal(bilal.verifiedSpeakingMinTotal, 9);
    assert.equal(bilal.completedSessionsCount, 1);
    assert.equal(bilal.avgSpeakingScore, 74);
    assert.equal(bilal.lessonsMasteredCount, 1);
    assert.equal(bilal.lessonsInProgressCount, 2);
    assert.equal(bilal.lastActiveDatePkt, '2026-04-15');
    assert.equal(bilal.isAtRiskInactive, false);

    const zainab = result.students[2]!;
    assert.equal(zainab.verifiedSpeakingMin7d, 0);
    assert.equal(zainab.verifiedSpeakingMinTotal, 8);
    assert.equal(zainab.lessonsMasteredCount, 0);
    assert.equal(zainab.lessonsInProgressCount, 1);
    assert.equal(zainab.pendingRetriesCount, 1);
    assert.equal(zainab.isAtRiskInactive, true);

    const danish = result.students[3]!;
    assert.equal(danish.verifiedSpeakingMin7d, 0);
    assert.equal(danish.verifiedSpeakingMinTotal, 0);
    assert.equal(danish.avgSpeakingScore, null);
    assert.equal(danish.isAtRiskInactive, true);

    // Stage distribution across all 4 ordered stages
    assert.deepEqual(result.stageDistribution, [
      { stage: 'Foundation', count: 1, pct: 25 },
      { stage: 'Developing', count: 1, pct: 25 },
      { stage: 'Intermediate', count: 1, pct: 25 },
      { stage: 'Advanced', count: 1, pct: 25 },
    ]);

    // Top Focus Areas ranked by totalOccurrences desc, with accurate retry rates
    assert.equal(result.topFocusAreas.length, 3);
    assert.deepEqual(result.topFocusAreas[0], {
      focusArea: 'Past-Tense Consistency',
      totalOccurrences: 3,
      affectedStudentsCount: 2,
      retriedCount: 2,
      retryRatePct: 67,
      sampleMistakeSummary: 'Used "go" instead of "went".',
      sampleImprovedText: 'Yesterday our group went to the science lab.',
    });
    assert.deepEqual(result.topFocusAreas[1], {
      focusArea: 'Redundant Prepositions',
      totalOccurrences: 2,
      affectedStudentsCount: 2,
      retriedCount: 1,
      retryRatePct: 50,
      sampleMistakeSummary: 'Said "discuss about".',
      sampleImprovedText: 'Let us discuss clean water solutions.',
    });
    assert.deepEqual(result.topFocusAreas[2], {
      focusArea: 'Article Precision',
      totalOccurrences: 1,
      affectedStudentsCount: 1,
      retriedCount: 0,
      retryRatePct: 0,
      sampleMistakeSummary: 'Omitted "a" before countable noun.',
      sampleImprovedText: 'We prepared a clear summary.',
    });
  });

  it('handles an empty or staff-only school roster cleanly without NaN or division by zero', () => {
    const result = aggregateTeacherCohortAnalytics({
      now: new Date('2026-04-15T12:00:00.000Z'),
      profiles: [
        {
          id: 'coord-only',
          role: 'coordinator',
          full_name: 'Prof. Nadia Qureshi',
          cohort_label: 'Staff',
          current_stage: 'advanced',
          fluency_xp: 0,
          streak_days: 0,
        },
      ],
      lessonProgress: [],
      speakingSessions: [],
      coachingCards: [],
      vocabProgress: [],
      writingSubmissions: [],
    });

    assert.equal(result.students.length, 0);
    assert.deepEqual(result.cohorts, []);
    assert.deepEqual(result.topFocusAreas, []);
    assert.deepEqual(result.kpis, {
      totalStudents: 0,
      activeStudents7d: 0,
      activeStudents7dPct: 0,
      atRiskStudentsCount: 0,
      totalVerifiedSpeakingMin: 0,
      avgSpeakingMinPerStudent: 0,
      totalLessonsMastered: 0,
      avgRubricScore: null,
    });
    assert.deepEqual(result.stageDistribution, [
      { stage: 'Foundation', count: 0, pct: 0 },
      { stage: 'Developing', count: 0, pct: 0 },
      { stage: 'Intermediate', count: 0, pct: 0 },
      { stage: 'Advanced', count: 0, pct: 0 },
    ]);
  });
});

describe('Formula-Safe RFC-4180 CSV Builder (sanitizeCsvCell & buildTeacherCohortCsv)', () => {
  it('neutralizes spreadsheet formula-injection prefixes raw or trimmed while escaping quotes, commas, and newlines', () => {
    assert.equal(sanitizeCsvCell('=CMD()'), "'=CMD()");
    assert.equal(sanitizeCsvCell('  +SUM(A1:A2)'), "'  +SUM(A1:A2)");
    assert.equal(sanitizeCsvCell('-1+2'), "'-1+2");
    assert.equal(sanitizeCsvCell('@IMPORT'), "'@IMPORT");
    assert.equal(sanitizeCsvCell('\t=1+1'), "'\t=1+1");
    assert.equal(sanitizeCsvCell('\r=1+1'), "\"'\r=1+1\"");
    assert.equal(
      sanitizeCsvCell('=HYPERLINK("https://evil.test","Click")'),
      "\"'=HYPERLINK(\"\"https://evil.test\"\",\"\"Click\"\")\""
    );

    // Embedded quotes, commas, and newlines follow RFC-4180 quoting
    assert.equal(sanitizeCsvCell('Khan, "Amina"'), '"Khan, ""Amina"""');
    assert.equal(sanitizeCsvCell('Line 1\nLine 2'), '"Line 1\nLine 2"');
    assert.equal(sanitizeCsvCell('Plain Student'), 'Plain Student');
  });

  it('leaves finite numeric cells unprefixed and handles nullish/boolean/non-finite cells cleanly', () => {
    assert.equal(sanitizeCsvCell(0), '0');
    assert.equal(sanitizeCsvCell(42.5), '42.5');
    assert.equal(sanitizeCsvCell(-12), '-12');
    assert.equal(sanitizeCsvCell(Number.NaN), '');
    assert.equal(sanitizeCsvCell(Number.POSITIVE_INFINITY), '');
    assert.equal(sanitizeCsvCell(null), '');
    assert.equal(sanitizeCsvCell(undefined), '');
    assert.equal(sanitizeCsvCell(true), 'true');
    assert.equal(sanitizeCsvCell(false), 'false');
  });

  it('builds RFC-4180 CRLF CSV output with exact headers, formula neutralization, and filtered subset export', () => {
    const viewModel = {
      schoolCode: 'LHR-094',
      generatedDatePkt: '2026-04-15',
      students: [
        {
          id: 's1',
          fullName: '=CMD("calc")',
          initials: 'CM',
          cohortLabel: 'Cohort A, Morning',
          currentStage: 'Intermediate' as const,
          fluencyXp: 900,
          streakDays: 5,
          lastActiveDatePkt: '2026-04-15',
          verifiedSpeakingMinTotal: 42.5,
          verifiedSpeakingMin7d: 18.2,
          completedSessionsCount: 4,
          avgSpeakingScore: 84,
          lessonsMasteredCount: 7,
          lessonsInProgressCount: 1,
          vocabVerifiedCount: 14,
          writingEvaluatedCount: 3,
          pendingRetriesCount: 1,
          isAtRiskInactive: false,
        },
        {
          id: 's2',
          fullName: '  +SUM(A1:A2)',
          initials: 'SU',
          cohortLabel: 'Cohort B',
          currentStage: 'Foundation' as const,
          fluencyXp: 150,
          streakDays: 0,
          lastActiveDatePkt: null,
          verifiedSpeakingMinTotal: 6,
          verifiedSpeakingMin7d: 0,
          completedSessionsCount: 1,
          avgSpeakingScore: null,
          lessonsMasteredCount: 1,
          lessonsInProgressCount: 2,
          vocabVerifiedCount: 3,
          writingEvaluatedCount: 0,
          pendingRetriesCount: 2,
          isAtRiskInactive: true,
        },
      ],
    };

    const fullCsv = buildTeacherCohortCsv(viewModel);
    const lines = fullCsv.split('\r\n');
    assert.equal(lines.length, 3);
    assert.equal(
      lines[0],
      'Student Name,Cohort,Proficiency Stage,Verified Speaking Min (7d PKT),Verified Speaking Min (Total),Lessons Mastered,Lessons In Progress,Avg Speaking Score,Daily Streak (PKT),Last Active (PKT),Vocab Verified,Writing Evaluated,Pending Coaching Retries,Activity Status'
    );
    assert.equal(
      lines[1],
      "\"'=CMD(\"\"calc\"\")\",\"Cohort A, Morning\",Intermediate,18.2,42.5,7,1,84%,5,2026-04-15,14,3,1,Active (7d)"
    );
    assert.equal(
      lines[2],
      "'  +SUM(A1:A2),Cohort B,Foundation,0,6,1,2,,0,,3,0,2,Needs Attention (0 min / 7d)"
    );

    // Filtered subset export emits header + strictly the filtered rows
    const filteredCsv = buildTeacherCohortCsv(viewModel, [
      viewModel.students[1]!,
    ]);
    assert.equal(filteredCsv.split('\r\n').length, 2);
    assert.ok(filteredCsv.includes('Needs Attention (0 min / 7d)'));
    assert.ok(!filteredCsv.includes('Cohort A, Morning'));
  });
});

describe('Migration 0006, Loader & Teacher UI Security Contracts', () => {
  it('enforces role immutability, SECURITY DEFINER school scope, SELECT-only analytics RLS, and zero teacher policy on speaking_turns', () => {
    const migrationPath = path.resolve(
      process.cwd(),
      'supabase/migrations/0006_teacher_role_and_school_analytics.sql'
    );
    const sql = fs.readFileSync(migrationPath, 'utf8');
    const activeSql = stripSqlLineComments(sql);

    // 1. Role column + check constraint
    assert.match(
      activeSql,
      /ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+role\s+text\s+NOT\s+NULL\s+DEFAULT\s+'student'/i
    );
    assert.match(
      activeSql,
      /CHECK\s*\(\s*role\s+IN\s*\(\s*'student'\s*,\s*'teacher'\s*,\s*'coordinator'\s*\)\s*\)/i
    );

    // 2. Privilege-escalation guard in protect_profile_sensitive_columns()
    assert.match(
      activeSql,
      /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.protect_profile_sensitive_columns\s*\(\s*\)/i
    );
    assert.match(
      activeSql,
      /NEW\.role\s+IS\s+DISTINCT\s+FROM\s+OLD\.role/i
    );

    // 3. Non-recursive SECURITY DEFINER helper
    assert.match(
      activeSql,
      /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.get_my_teacher_school_id\s*\(\s*\)[\s\S]*?SECURITY\s+DEFINER[\s\S]*?SET\s+search_path\s*=\s*public/i
    );
    assert.match(
      activeSql,
      /p\.role\s+IN\s*\(\s*'teacher'\s*,\s*'coordinator'\s*\)/i
    );
    assert.match(
      activeSql,
      /REVOKE\s+ALL\s+ON\s+FUNCTION\s+public\.get_my_teacher_school_id\s*\(\s*\)\s+FROM\s+PUBLIC\s*,\s*anon/i
    );
    assert.match(
      activeSql,
      /GRANT\s+EXECUTE\s+ON\s+FUNCTION\s+public\.get_my_teacher_school_id\s*\(\s*\)\s+TO\s+authenticated\s*,\s*service_role/i
    );

    // 4. FOR SELECT same-school policies on all 6 analytics tables
    for (const tableName of [
      'profiles',
      'lesson_progress',
      'speaking_sessions',
      'coaching_cards',
      'vocab_progress',
      'writing_submissions',
    ]) {
      const policyPattern = new RegExp(
        `CREATE\\s+POLICY\\s+"[^"]+"\\s+ON\\s+public\\.${tableName}\\s+FOR\\s+SELECT\\s+TO\\s+authenticated[\\s\\S]*?public\\.get_my_teacher_school_id\\s*\\(\\s*\\)`,
        'i'
      );
      assert.match(
        activeSql,
        policyPattern,
        `Expected FOR SELECT TO authenticated same-school policy on public.${tableName}`
      );
    }

    // 5. Strictly read-only (zero INSERT/UPDATE/DELETE/ALL policies)
    assert.doesNotMatch(
      activeSql,
      /FOR\s+(INSERT|UPDATE|DELETE|ALL)\b/i,
      'Migration 0006 must not grant any write policies to teachers/coordinators'
    );

    // 6. Privacy invariant: ZERO teacher policy (or active SQL reference) on speaking_turns
    assert.doesNotMatch(
      activeSql,
      /speaking_turns/i,
      'Migration 0006 must intentionally create ZERO RLS policy on public.speaking_turns'
    );

    // 7. Zero forbidden exam-board/grade terms
    assert.deepEqual(findForbiddenTerms(sql), []);
  });

  it('keeps teacher server loader RLS-scoped, service-role-free, transcript-free, and middleware-protected', () => {
    const loaderSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/teacher/loader.ts'),
      'utf8'
    );
    const middlewareSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/supabase/middleware.ts'),
      'utf8'
    );

    assert.match(loaderSource, /createSupabaseServerClient/);
    assert.doesNotMatch(loaderSource, /createSupabaseServiceRoleClient/);
    assert.doesNotMatch(loaderSource, /SUPABASE_SERVICE_ROLE_KEY/);
    assert.doesNotMatch(loaderSource, /\.from\(\s*['"]speaking_turns['"]\s*\)/);
    assert.match(loaderSource, /process\.env\.NODE_ENV\s*===\s*['"]production['"]/);
    assert.match(loaderSource, /redirect\(\s*['"]\/dashboard['"]\s*\)/);
    assert.deepEqual(findForbiddenTerms(loaderSource), []);

    assert.match(middlewareSource, /['"]\/teacher['"]/);
  });

  it('keeps TeacherAnalyticsClient free of forbidden exam/grade terms, Cobalt tokens, and low-contrast green misuse', () => {
    const clientSource = fs.readFileSync(
      path.resolve(
        process.cwd(),
        'src/components/features/teacher/TeacherAnalyticsClient.tsx'
      ),
      'utf8'
    );

    assert.deepEqual(
      findForbiddenTerms(clientSource),
      [],
      'TeacherAnalyticsClient.tsx must contain zero forbidden exam-board or grade strings'
    );
    assert.doesNotMatch(
      clientSource,
      /#1D4ED8|--cobalt-|\bcobalt\b/i,
      'TeacherAnalyticsClient.tsx must contain zero Cobalt tokens or comments'
    );
    assert.doesNotMatch(
      clientSource,
      /#20A854/i,
      'TeacherAnalyticsClient.tsx must not use #20A854 as a background for white body text'
    );
    assert.match(clientSource, /buildTeacherCohortCsv/);
    assert.match(clientSource, /Export Cohort CSV/);
  });
});
