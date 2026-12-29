import { cache } from 'react';
import { redirect } from 'next/navigation';
import {
  createSupabaseServerClient,
  getAuthenticatedUser,
  isSupabaseServerConfigured,
} from '@/lib/supabase/server';
import {
  aggregateTeacherCohortAnalytics,
  type TeacherCareerMockAttemptRowInput,
  type TeacherCoachingCardRowInput,
  type TeacherIeltsMockAttemptRowInput,
  type TeacherLessonProgressRowInput,
  type TeacherOetMockAttemptRowInput,
  type TeacherOlevelMockAttemptRowInput,
  type TeacherProfileRowInput,
  type TeacherSpeakingSessionRowInput,
  type TeacherVerticalLessonProgressRowInput,
  type TeacherVerticalRecallItemRowInput,
  type TeacherVocabProgressRowInput,
  type TeacherWritingSubmissionRowInput,
} from '@/lib/teacher/analytics';
import type { TeacherDashboardViewModel } from '@/types/domain';

function isoDaysAgo(base: Date, daysAgo: number): string {
  return new Date(base.getTime() - daysAgo * 86_400_000).toISOString();
}

function isMissingColumnError(
  error: { code?: string; message?: string } | null,
  columnName: string
): boolean {
  if (!error) return false;
  return (
    error.code === '42703' ||
    (error.message ?? '').toLowerCase().includes(columnName.toLowerCase())
  );
}

/**
 * Deterministic 10-student school cohort ONLY used in non-production local
 * development preview when Supabase env vars are unconfigured.
 * Spans Cohort A & Cohort B, all 4 unified stages (Foundation -> Advanced),
 * 8 active speakers + 2 inactive Needs Attention learners, and 4 authentic
 * Pakistani English coaching focus areas.
 */
function buildDevPreviewTeacherViewModel(now: Date = new Date()): TeacherDashboardViewModel {
  const profiles: TeacherProfileRowInput[] = [
    {
      id: 'stu-01',
      role: 'student',
      full_name: 'Amina Tariq',
      cohort_label: 'Cohort A',
      current_stage: 'advanced',
      fluency_xp: 1480,
      streak_days: 9,
    },
    {
      id: 'stu-02',
      role: 'student',
      full_name: 'Bilal Ahmed',
      cohort_label: 'Cohort A',
      current_stage: 'intermediate',
      fluency_xp: 1120,
      streak_days: 6,
    },
    {
      id: 'stu-03',
      role: 'student',
      full_name: 'Hira Siddiqui',
      cohort_label: 'Cohort A',
      current_stage: 'intermediate',
      fluency_xp: 980,
      streak_days: 5,
    },
    {
      id: 'stu-04',
      role: 'student',
      full_name: 'Usman Farooq',
      cohort_label: 'Cohort A',
      current_stage: 'developing',
      fluency_xp: 640,
      streak_days: 3,
    },
    {
      id: 'stu-05',
      role: 'student',
      full_name: 'Zainab Raza',
      cohort_label: 'Cohort A',
      current_stage: 'foundation',
      fluency_xp: 260,
      streak_days: 0,
    },
    {
      id: 'stu-06',
      role: 'student',
      full_name: 'Hamza Nawaz',
      cohort_label: 'Cohort B',
      current_stage: 'advanced',
      fluency_xp: 1360,
      streak_days: 7,
    },
    {
      id: 'stu-07',
      role: 'student',
      full_name: 'Sana Iqbal',
      cohort_label: 'Cohort B',
      current_stage: 'intermediate',
      fluency_xp: 890,
      streak_days: 4,
    },
    {
      id: 'stu-08',
      role: 'student',
      full_name: 'Saad Mahmood',
      cohort_label: 'Cohort B',
      current_stage: 'developing',
      fluency_xp: 710,
      streak_days: 4,
    },
    {
      id: 'stu-09',
      role: 'student',
      full_name: 'Mariam Khan',
      cohort_label: 'Cohort B',
      current_stage: 'foundation',
      fluency_xp: 520,
      streak_days: 2,
    },
    {
      id: 'stu-10',
      role: 'student',
      full_name: 'Danish Ali',
      cohort_label: 'Cohort B',
      current_stage: 'developing',
      fluency_xp: 310,
      streak_days: 0,
    },
    // Staff row included to verify student-only filtering in preview too
    {
      id: 'staff-coord-1',
      role: 'coordinator',
      full_name: 'Prof. Nadia Qureshi',
      cohort_label: 'Staff',
      current_stage: 'advanced',
      fluency_xp: 0,
      streak_days: 0,
    },
  ];

  const makeMastered = (userId: string, count: number): TeacherLessonProgressRowInput[] =>
    Array.from({ length: count }, (_, idx) => ({
      user_id: userId,
      lesson_id: `u${Math.floor(idx / 5) + 1}-l${(idx % 5) + 1}`,
      completed_steps: [0, 1, 2, 3, 4],
    }));

  const lessonProgress: TeacherLessonProgressRowInput[] = [
    ...makeMastered('stu-01', 14),
    { user_id: 'stu-01', lesson_id: 'u3-l5', completed_steps: [0, 1, 2] },
    ...makeMastered('stu-02', 10),
    { user_id: 'stu-02', lesson_id: 'u3-l1', completed_steps: [0, 1] },
    ...makeMastered('stu-03', 9),
    ...makeMastered('stu-04', 5),
    { user_id: 'stu-04', lesson_id: 'u2-l1', completed_steps: [0, 1, 2] },
    ...makeMastered('stu-05', 2),
    { user_id: 'stu-05', lesson_id: 'u1-l3', completed_steps: [0] },
    ...makeMastered('stu-06', 12),
    ...makeMastered('stu-07', 8),
    { user_id: 'stu-07', lesson_id: 'u2-l4', completed_steps: [0, 1, 2, 3] },
    ...makeMastered('stu-08', 6),
    ...makeMastered('stu-09', 4),
    ...makeMastered('stu-10', 2),
  ];

  const speakingSessions: TeacherSpeakingSessionRowInput[] = [
    // Active 7d speakers (8 students: stu-01..04, stu-06..09)
    { id: 'sess-01a', user_id: 'stu-01', active_speaking_sec: 1440, overall_score: 91, status: 'completed', started_at: isoDaysAgo(now, 1) },
    { id: 'sess-01b', user_id: 'stu-01', active_speaking_sec: 1200, overall_score: 89, status: 'completed', started_at: isoDaysAgo(now, 4) },
    { id: 'sess-01c', user_id: 'stu-01', active_speaking_sec: 1500, overall_score: 87, status: 'completed', started_at: isoDaysAgo(now, 12) },

    { id: 'sess-02a', user_id: 'stu-02', active_speaking_sec: 1140, overall_score: 84, status: 'completed', started_at: isoDaysAgo(now, 0) },
    { id: 'sess-02b', user_id: 'stu-02', active_speaking_sec: 900, overall_score: 80, status: 'completed', started_at: isoDaysAgo(now, 3) },
    { id: 'sess-02c', user_id: 'stu-02', active_speaking_sec: 1080, overall_score: 78, status: 'completed', started_at: isoDaysAgo(now, 11) },

    { id: 'sess-03a', user_id: 'stu-03', active_speaking_sec: 1020, overall_score: 82, status: 'completed', started_at: isoDaysAgo(now, 2) },
    { id: 'sess-03b', user_id: 'stu-03', active_speaking_sec: 960, overall_score: 79, status: 'completed', started_at: isoDaysAgo(now, 10) },

    { id: 'sess-04a', user_id: 'stu-04', active_speaking_sec: 720, overall_score: 74, status: 'completed', started_at: isoDaysAgo(now, 3) },
    { id: 'sess-04b', user_id: 'stu-04', active_speaking_sec: 660, overall_score: 71, status: 'completed', started_at: isoDaysAgo(now, 14) },

    // Inactive >7d (Needs Attention #1: Zainab Raza, Cohort A)
    { id: 'sess-05a', user_id: 'stu-05', active_speaking_sec: 480, overall_score: 68, status: 'completed', started_at: isoDaysAgo(now, 12) },

    { id: 'sess-06a', user_id: 'stu-06', active_speaking_sec: 1380, overall_score: 88, status: 'completed', started_at: isoDaysAgo(now, 1) },
    { id: 'sess-06b', user_id: 'stu-06', active_speaking_sec: 1020, overall_score: 86, status: 'completed', started_at: isoDaysAgo(now, 5) },

    { id: 'sess-07a', user_id: 'stu-07', active_speaking_sec: 960, overall_score: 81, status: 'completed', started_at: isoDaysAgo(now, 2) },
    { id: 'sess-07b', user_id: 'stu-07', active_speaking_sec: 840, overall_score: 77, status: 'completed', started_at: isoDaysAgo(now, 9) },

    { id: 'sess-08a', user_id: 'stu-08', active_speaking_sec: 780, overall_score: 76, status: 'completed', started_at: isoDaysAgo(now, 4) },

    { id: 'sess-09a', user_id: 'stu-09', active_speaking_sec: 600, overall_score: 72, status: 'completed', started_at: isoDaysAgo(now, 5) },

    // Inactive >7d (Needs Attention #2: Danish Ali, Cohort B)
    { id: 'sess-10a', user_id: 'stu-10', active_speaking_sec: 420, overall_score: 66, status: 'completed', started_at: isoDaysAgo(now, 15) },
  ];

  const coachingCards: TeacherCoachingCardRowInput[] = [
    // 1. Past-Tense Consistency (5 occurrences across 5 students, 3 retried)
    {
      id: 'card-01',
      session_id: 'sess-02a',
      focus_area: 'Past-Tense Consistency',
      mistake_summary: 'Switched back to present tense ("go", "see") after opening with "Last summer".',
      improved_text: 'Last summer our class visited Lahore Fort and observed the carved marble arches.',
      retried: true,
    },
    {
      id: 'card-02',
      session_id: 'sess-04a',
      focus_area: 'Past-Tense Consistency',
      mistake_summary: 'Used base verb "make" instead of "made" when recounting yesterday’s lab test.',
      improved_text: 'Yesterday our science team made a simple solar water heater in the courtyard.',
      retried: true,
    },
    {
      id: 'card-03',
      session_id: 'sess-05a',
      focus_area: 'Past-Tense Consistency',
      mistake_summary: 'Mixed past and present tense in the same story sentence.',
      improved_text: 'When the bell rang, every teammate divided the poster tasks calmly.',
      retried: false,
    },
    {
      id: 'card-04',
      session_id: 'sess-08a',
      focus_area: 'Past-Tense Consistency',
      mistake_summary: 'Used "did not went" instead of "did not go" in a negative past statement.',
      improved_text: 'We did not go to the auditorium until our group finished rehearsing.',
      retried: true,
    },
    {
      id: 'card-05',
      session_id: 'sess-10a',
      focus_area: 'Past-Tense Consistency',
      mistake_summary: 'Omitted "-ed" ending on completed past actions.',
      improved_text: 'Our cohort collaborated closely and presented clear measurements.',
      retried: false,
    },

    // 2. Redundant Prepositions (4 occurrences across 4 students, 2 retried)
    {
      id: 'card-06',
      session_id: 'sess-03a',
      focus_area: 'Redundant Prepositions',
      mistake_summary: 'Added "about" after "discuss" ("discuss about water conservation").',
      improved_text: 'Today let us discuss practical water conservation ideas for our campus.',
      retried: true,
    },
    {
      id: 'card-07',
      session_id: 'sess-07a',
      focus_area: 'Redundant Prepositions',
      mistake_summary: 'Said "reached to the school hall" instead of "reached the school hall".',
      improved_text: 'Our debate team reached the school hall ten minutes before the session.',
      retried: true,
    },
    {
      id: 'card-08',
      session_id: 'sess-09a',
      focus_area: 'Redundant Prepositions',
      mistake_summary: 'Used "repeat again" instead of "repeat" during partner clarification.',
      improved_text: 'Could you please repeat your second point about solar efficiency?',
      retried: false,
    },
    {
      id: 'card-09',
      session_id: 'sess-10a',
      focus_area: 'Redundant Prepositions',
      mistake_summary: 'Added "of" after "despite" ("despite of slow Wi-Fi").',
      improved_text: 'Despite the slow connection, we completed our speaking practice on time.',
      retried: false,
    },

    // 3. Article Precision (3 occurrences across 3 students, 2 retried)
    {
      id: 'card-10',
      session_id: 'sess-02b',
      focus_area: 'Article Precision',
      mistake_summary: 'Omitted "a" before a singular countable noun ("prepared short presentation").',
      improved_text: 'Our lab group prepared a short presentation on clean drinking water.',
      retried: true,
    },
    {
      id: 'card-11',
      session_id: 'sess-06a',
      focus_area: 'Article Precision',
      mistake_summary: 'Used "the" before a general plural concept ("the students need practice").',
      improved_text: 'Students gain real speaking fluency when they rehearse aloud daily.',
      retried: true,
    },
    {
      id: 'card-12',
      session_id: 'sess-09a',
      focus_area: 'Article Precision',
      mistake_summary: 'Dropped "an" before a vowel sound ("important experiment").',
      improved_text: 'We shared an important experiment from our school computer lab.',
      retried: false,
    },

    // 4. Topic Signposting (2 occurrences across 2 students, 1 retried)
    {
      id: 'card-13',
      session_id: 'sess-01a',
      focus_area: 'Topic Signposting',
      mistake_summary: 'Moved between two supporting reasons without a verbal transition.',
      improved_text: 'Building on that point, a second benefit is faster peer feedback in class.',
      retried: true,
    },
    {
      id: 'card-14',
      session_id: 'sess-07b',
      focus_area: 'Topic Signposting',
      mistake_summary: 'Ended the response abruptly without a brief closing takeaway.',
      improved_text: 'Overall, listening carefully helps our entire group stay on the same page.',
      retried: false,
    },
  ];

  const makeVocab = (userId: string, count: number): TeacherVocabProgressRowInput[] =>
    Array.from({ length: count }, () => ({
      user_id: userId,
      practiced: true,
      pronunciation_verified: true,
    }));

  const vocabProgress: TeacherVocabProgressRowInput[] = [
    ...makeVocab('stu-01', 28),
    ...makeVocab('stu-02', 20),
    ...makeVocab('stu-03', 18),
    ...makeVocab('stu-04', 12),
    ...makeVocab('stu-05', 5),
    ...makeVocab('stu-06', 24),
    ...makeVocab('stu-07', 16),
    ...makeVocab('stu-08', 14),
    ...makeVocab('stu-09', 9),
    ...makeVocab('stu-10', 4),
  ];

  const makeWriting = (userId: string, count: number): TeacherWritingSubmissionRowInput[] =>
    Array.from({ length: count }, () => ({
      user_id: userId,
      feedback_json: { passed: true, score: 82 },
    }));

  const writingSubmissions: TeacherWritingSubmissionRowInput[] = [
    ...makeWriting('stu-01', 7),
    ...makeWriting('stu-02', 5),
    ...makeWriting('stu-03', 4),
    ...makeWriting('stu-04', 3),
    ...makeWriting('stu-05', 1),
    ...makeWriting('stu-06', 6),
    ...makeWriting('stu-07', 4),
    ...makeWriting('stu-08', 3),
    ...makeWriting('stu-09', 2),
    ...makeWriting('stu-10', 1),
  ];

  const ieltsLessonProgress: TeacherVerticalLessonProgressRowInput[] = [
    { user_id: 'stu-01', completed_stages: [0, 1, 2, 3, 4] },
    { user_id: 'stu-01', completed_stages: [0, 1, 2, 3, 4] },
    { user_id: 'stu-02', completed_stages: [0, 1, 2, 3, 4] },
    { user_id: 'stu-06', completed_stages: [0, 1, 2, 3, 4] },
  ];
  const ieltsMockAttempts: TeacherIeltsMockAttemptRowInput[] = [
    { user_id: 'stu-01', overall_band: 7.5, status: 'completed', completed_at: isoDaysAgo(now, 2) },
    { user_id: 'stu-02', overall_band: 6.5, status: 'completed', completed_at: isoDaysAgo(now, 4) },
    { user_id: 'stu-06', overall_band: 7.0, status: 'completed', completed_at: isoDaysAgo(now, 3) },
  ];
  const ieltsRecallItems: TeacherVerticalRecallItemRowInput[] = [
    { user_id: 'stu-02', error_genome_tag: 'eg_tfng_false_vs_not_given', mastered: false, next_due_at: isoDaysAgo(now, 1) },
    { user_id: 'stu-03', error_genome_tag: 'eg_tfng_false_vs_not_given', mastered: false, next_due_at: isoDaysAgo(now, 1) },
  ];

  const oetLessonProgress: TeacherVerticalLessonProgressRowInput[] = [
    { user_id: 'stu-01', completed_stages: [0, 1, 2, 3, 4] },
    { user_id: 'stu-03', completed_stages: [0, 1, 2, 3, 4] },
  ];
  const oetMockAttempts: TeacherOetMockAttemptRowInput[] = [
    {
      user_id: 'stu-01',
      paper_scores_json: { listening: 390, reading: 380, writing: 360, speaking: 380 },
      regulator_passed: true,
      status: 'completed',
      completed_at: isoDaysAgo(now, 2),
    },
    {
      user_id: 'stu-03',
      paper_scores_json: { listening: 360, reading: 350, writing: 340, speaking: 360 },
      regulator_passed: false,
      status: 'completed',
      completed_at: isoDaysAgo(now, 5),
    },
  ];
  const oetRecallItems: TeacherVerticalRecallItemRowInput[] = [
    { user_id: 'stu-03', error_genome_tag: 'eg_oet_01_jargon_leakage', mastered: false, next_due_at: isoDaysAgo(now, 1) },
  ];

  const careerLessonProgress: TeacherVerticalLessonProgressRowInput[] = [
    { user_id: 'stu-01', completed_stages: [0, 1, 2, 3, 4] },
    { user_id: 'stu-06', completed_stages: [0, 1, 2, 3, 4] },
    { user_id: 'stu-07', completed_stages: [0, 1, 2, 3, 4] },
  ];
  const careerMockAttempts: TeacherCareerMockAttemptRowInput[] = [
    {
      user_id: 'stu-01',
      dimension_scores_json: { overallBars: 4.25 },
      hire_passed: true,
      status: 'completed',
      completed_at: isoDaysAgo(now, 1),
    },
    {
      user_id: 'stu-06',
      dimension_scores_json: { overallBars: 3.95 },
      hire_passed: true,
      status: 'completed',
      completed_at: isoDaysAgo(now, 3),
    },
    {
      user_id: 'stu-07',
      dimension_scores_json: { overallBars: 3.35 },
      hire_passed: false,
      status: 'completed',
      completed_at: isoDaysAgo(now, 4),
    },
  ];
  const careerRecallItems: TeacherVerticalRecallItemRowInput[] = [
    { user_id: 'stu-07', error_genome_tag: 'eg_car_01_collective_we_masking', mastered: false, next_due_at: isoDaysAgo(now, 1) },
    { user_id: 'stu-08', error_genome_tag: 'eg_car_01_collective_we_masking', mastered: false, next_due_at: isoDaysAgo(now, 1) },
    { user_id: 'stu-02', error_genome_tag: 'eg_car_06_honorific_apology_overdeference', mastered: false, next_due_at: isoDaysAgo(now, 1) },
  ];

  const olevelLessonProgress: TeacherVerticalLessonProgressRowInput[] = [
    { user_id: 'stu-01', completed_stages: [0, 1, 2, 3, 4] },
    { user_id: 'stu-02', completed_stages: [0, 1, 2, 3, 4] },
    { user_id: 'stu-04', completed_stages: [0, 1, 2, 3, 4] },
  ];
  const olevelMockAttempts: TeacherOlevelMockAttemptRowInput[] = [
    {
      user_id: 'stu-01',
      predicted_grade: 'A*',
      passed_target: true,
      queued_genome_tags: ['EG-OB-03'],
      created_at: isoDaysAgo(now, 2),
    },
    {
      user_id: 'stu-02',
      predicted_grade: 'A1 (90%+)',
      passed_target: true,
      queued_genome_tags: ['EG-OB-02', 'EG-OB-08'],
      created_at: isoDaysAgo(now, 3),
    },
    {
      user_id: 'stu-04',
      predicted_grade: 'B',
      passed_target: false,
      queued_genome_tags: ['EG-OB-02', 'EG-OB-07'],
      created_at: isoDaysAgo(now, 4),
    },
  ];
  const olevelRecallItems: TeacherVerticalRecallItemRowInput[] = [
    { user_id: 'stu-04', error_genome_tag: 'EG-OB-02', mastered: false, next_due_at: isoDaysAgo(now, 1) },
    { user_id: 'stu-05', error_genome_tag: 'EG-OB-08', mastered: false, next_due_at: isoDaysAgo(now, 1) },
  ];

  const aggregated = aggregateTeacherCohortAnalytics({
    profiles,
    lessonProgress,
    speakingSessions,
    coachingCards,
    vocabProgress,
    writingSubmissions,
    ieltsLessonProgress,
    ieltsMockAttempts,
    ieltsRecallItems,
    oetLessonProgress,
    oetMockAttempts,
    oetRecallItems,
    careerLessonProgress,
    careerMockAttempts,
    careerRecallItems,
    olevelLessonProgress,
    olevelMockAttempts,
    olevelRecallItems,
    now,
  });

  return {
    schoolName: 'Model Secondary School, Lahore',
    schoolCode: 'LHR-094',
    viewerName: 'Prof. Nadia Qureshi',
    viewerRoleLabel: 'Preview Coordinator',
    ...aggregated,
    isDevPreview: true,
  };
}

/**
 * Uncached, RLS-scoped server loader for `/teacher`.
 * Strictly uses `createSupabaseServerClient()` (NEVER `service_role`) so
 * PostgreSQL Row Level Security enforces same-school SELECT-only tenancy.
 */
export const loadTeacherDashboardViewModel = cache(
  async (): Promise<TeacherDashboardViewModel> => {
    if (!isSupabaseServerConfigured()) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Supabase configuration is required in production.');
      }
      return buildDevPreviewTeacherViewModel();
    }

    const [user, supabase] = await Promise.all([
      getAuthenticatedUser(),
      createSupabaseServerClient(),
    ]);

    if (!user) {
      redirect('/login?next=/teacher');
    }

    const viewerRes = await supabase
      .from('profiles')
      .select('id, school_id, role, full_name, schools(code, name)')
      .eq('id', user.id)
      .maybeSingle();

    if (
      viewerRes.error &&
      isMissingColumnError(viewerRes.error, 'role')
    ) {
      // Migration 0006 has not been applied yet; no teacher accounts exist.
      redirect('/dashboard');
    }

    const viewerProfile = viewerRes.data;
    if (
      !viewerProfile ||
      (viewerProfile.role !== 'teacher' &&
        viewerProfile.role !== 'coordinator')
    ) {
      redirect('/dashboard');
    }

    const rawSchool = viewerProfile.schools;
    const school = Array.isArray(rawSchool)
      ? (rawSchool[0] ?? null)
      : rawSchool;

    // Fetch same-school analytics tables in parallel under authenticated RLS.
    // NOTE: public.speaking_turns and public.career_story_vault are intentionally
    // NEVER queried here so raw transcripts and personal stories stay private.
    const [
      profilesRes,
      lessonProgressRes,
      speakingSessionsRes,
      coachingCardsRes,
      vocabProgressRes,
      writingSubmissionsRes,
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
      (async () => {
        const primary = await supabase
          .from('profiles')
          .select(
            'id, role, full_name, cohort_label, current_stage, fluency_xp, streak_days, last_active_date_pkt'
          )
          .eq('school_id', viewerProfile.school_id);

        if (
          primary.error &&
          isMissingColumnError(primary.error, 'last_active_date_pkt')
        ) {
          return supabase
            .from('profiles')
            .select(
              'id, role, full_name, cohort_label, current_stage, fluency_xp, streak_days'
            )
            .eq('school_id', viewerProfile.school_id);
        }
        return primary;
      })(),
      supabase
        .from('lesson_progress')
        .select('user_id, lesson_id, completed_steps'),
      supabase
        .from('speaking_sessions')
        .select('id, user_id, active_speaking_sec, overall_score, status, started_at'),
      supabase
        .from('coaching_cards')
        .select('id, session_id, focus_area, mistake_summary, improved_text, retried'),
      supabase
        .from('vocab_progress')
        .select('user_id, practiced, pronunciation_verified'),
      supabase
        .from('writing_submissions')
        .select('user_id, feedback_json'),
      supabase
        .from('ielts_lesson_progress')
        .select('user_id, completed_stages'),
      supabase
        .from('ielts_mock_attempts')
        .select('user_id, overall_band, status, completed_at'),
      supabase
        .from('ielts_recall_items')
        .select('user_id, error_genome_tag, mastered, next_due_at'),
      supabase
        .from('oet_lesson_progress')
        .select('user_id, completed_stages'),
      supabase
        .from('oet_mock_attempts')
        .select('user_id, paper_scores_json, regulator_passed, status, completed_at'),
      supabase
        .from('oet_recall_items')
        .select('user_id, error_genome_tag, mastered, next_due_at'),
      supabase
        .from('career_lesson_progress')
        .select('user_id, completed_stages'),
      supabase
        .from('career_mock_attempts')
        .select('user_id, dimension_scores_json, hire_passed, status, completed_at'),
      supabase
        .from('career_recall_items')
        .select('user_id, error_genome_tag, mastered, next_due_at'),
      supabase
        .from('olevel_lesson_progress')
        .select('user_id, completed_stages'),
      (async () => {
        const primary = await supabase
          .from('olevel_mock_attempts')
          .select(
            'user_id, predicted_grade, passed_target, queued_genome_tags, created_at'
          );

        if (
          primary.error &&
          isMissingColumnError(primary.error, 'queued_genome_tags')
        ) {
          return supabase
            .from('olevel_mock_attempts')
            .select('user_id, predicted_grade, passed_target, created_at');
        }
        return primary;
      })(),
      supabase
        .from('olevel_recall_items')
        .select('user_id, error_genome_tag, mastered, next_due_at'),
    ]);

    const aggregated = aggregateTeacherCohortAnalytics({
      profiles: (profilesRes.data ?? []) as TeacherProfileRowInput[],
      lessonProgress: (lessonProgressRes.data ?? []) as TeacherLessonProgressRowInput[],
      speakingSessions: (speakingSessionsRes.data ?? []) as TeacherSpeakingSessionRowInput[],
      coachingCards: (coachingCardsRes.data ?? []) as TeacherCoachingCardRowInput[],
      vocabProgress: (vocabProgressRes.data ?? []) as TeacherVocabProgressRowInput[],
      writingSubmissions: (writingSubmissionsRes.data ?? []) as TeacherWritingSubmissionRowInput[],
      ieltsLessonProgress: (ieltsLpRes.error ? [] : (ieltsLpRes.data ?? [])) as TeacherVerticalLessonProgressRowInput[],
      ieltsMockAttempts: (ieltsMocksRes.error ? [] : (ieltsMocksRes.data ?? [])) as TeacherIeltsMockAttemptRowInput[],
      ieltsRecallItems: (ieltsRecallRes.error ? [] : (ieltsRecallRes.data ?? [])) as TeacherVerticalRecallItemRowInput[],
      oetLessonProgress: (oetLpRes.error ? [] : (oetLpRes.data ?? [])) as TeacherVerticalLessonProgressRowInput[],
      oetMockAttempts: (oetMocksRes.error ? [] : (oetMocksRes.data ?? [])) as TeacherOetMockAttemptRowInput[],
      oetRecallItems: (oetRecallRes.error ? [] : (oetRecallRes.data ?? [])) as TeacherVerticalRecallItemRowInput[],
      careerLessonProgress: (careerLpRes.error ? [] : (careerLpRes.data ?? [])) as TeacherVerticalLessonProgressRowInput[],
      careerMockAttempts: (careerMocksRes.error ? [] : (careerMocksRes.data ?? [])) as TeacherCareerMockAttemptRowInput[],
      careerRecallItems: (careerRecallRes.error ? [] : (careerRecallRes.data ?? [])) as TeacherVerticalRecallItemRowInput[],
      olevelLessonProgress: (olevelLpRes.error ? [] : (olevelLpRes.data ?? [])) as TeacherVerticalLessonProgressRowInput[],
      olevelMockAttempts: (olevelMocksRes.error ? [] : (olevelMocksRes.data ?? [])) as TeacherOlevelMockAttemptRowInput[],
      olevelRecallItems: (olevelRecallRes.error ? [] : (olevelRecallRes.data ?? [])) as TeacherVerticalRecallItemRowInput[],
    });

    return {
      schoolName: school?.name ?? 'Partner School',
      schoolCode: school?.code ?? '',
      viewerName: viewerProfile.full_name,
      viewerRoleLabel:
        viewerProfile.role === 'coordinator' ? 'Lab Coordinator' : 'Teacher',
      ...aggregated,
      isDevPreview: false,
    };
  }
);
