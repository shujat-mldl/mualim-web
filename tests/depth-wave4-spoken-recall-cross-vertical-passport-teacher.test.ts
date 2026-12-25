import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateSpokenRecallRepair } from '../src/lib/speaking/spoken-recall-repair.ts';
import {
  aggregateTeacherCohortAnalytics,
  buildTeacherCohortCsv,
} from '../src/lib/teacher/analytics.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function stripSqlLineComments(sql: string): string {
  return sql
    .split('\n')
    .map((line) => line.replace(/--.*$/, ''))
    .join('\n');
}

test('DEPTH-4 Test 1: Retrieval-Induced 15-Second Spoken Recall Repair Evaluator across Career, OET & IELTS (Gap T1)', () => {
  // 1. Career: passes clean active first-person spoken repair, strips MCQ prefix & parenthetical
  const careerPass = evaluateSpokenRecallRepair({
    vertical: 'career',
    targetModelAnswer:
      'Option B: I refactored the checkout worker queue and cut p99 latency from 840ms to 190ms (active ownership)',
    spokenTranscript:
      'I refactored the checkout worker queue and cut p99 latency from 840ms to 190ms.',
    durationSec: 9,
  });
  assert.equal(careerPass.passed, true);
  assert.ok(
    careerPass.coveragePct >= 62,
    `Expected coveragePct >= 62, got ${careerPass.coveragePct}`
  );
  assert.equal(careerPass.relapseAlerts.length, 0);

  // Career relapse guards: Respected Sir, mistakes were made, action-clause "we" masking
  const careerDeferenceFail = evaluateSpokenRecallRepair({
    vertical: 'career',
    targetModelAnswer:
      'I refactored the checkout worker queue and cut p99 latency from 840ms to 190ms.',
    spokenTranscript:
      'Respected Sir, mistakes were made before we refactored the checkout worker queue and cut p99 latency.',
    durationSec: 11,
  });
  assert.equal(careerDeferenceFail.passed, false);
  assert.ok(careerDeferenceFail.relapseAlerts.length >= 2);

  // Thin / unrelated utterance fails
  const thinFail = evaluateSpokenRecallRepair({
    vertical: 'career',
    targetModelAnswer:
      'I proposed Option B over Option A to protect the Friday release SLA.',
    spokenTranscript: 'Yes okay fine.',
    durationSec: 3,
  });
  assert.equal(thinFail.passed, false);

  // 2. OET: passes compassionate lay translation, fails dismissive / authoritarian compliance
  const oetPass = evaluateSpokenRecallRepair({
    vertical: 'oet',
    targetModelAnswer:
      'Let us look at two options together so you feel comfortable taking your blood pressure tablets safely.',
    spokenTranscript:
      'Let us look at two options together so you feel comfortable taking your blood pressure tablets safely.',
    durationSec: 10,
  });
  assert.equal(oetPass.passed, true);

  const oetRelapseFail = evaluateSpokenRecallRepair({
    vertical: 'oet',
    targetModelAnswer:
      'Let us look at two options together so you feel comfortable taking your blood pressure tablets safely.',
    spokenTranscript:
      'You will not understand the options so just comply with taking your blood pressure tablets safely.',
    durationSec: 10,
  });
  assert.equal(oetRelapseFail.passed, false);
  assert.ok(oetRelapseFail.relapseAlerts.length >= 2);

  // 3. IELTS: passes natural academic synthesis, blocks memorized clichés
  const ieltsPass = evaluateSpokenRecallRepair({
    vertical: 'ielts',
    targetModelAnswer:
      'Public transit investment reduces urban congestion while lowering household commuting costs over the long term.',
    spokenTranscript:
      'Public transit investment reduces urban congestion while lowering household commuting costs over the long term.',
    durationSec: 11,
  });
  assert.equal(ieltsPass.passed, true);

  const ieltsClicheFail = evaluateSpokenRecallRepair({
    vertical: 'ielts',
    targetModelAnswer:
      'Public transit investment reduces urban congestion while lowering household commuting costs over the long term.',
    spokenTranscript:
      'Every coin has two sides, and in a nutshell public transit investment reduces urban congestion while lowering commuting costs.',
    durationSec: 12,
  });
  assert.equal(ieltsClicheFail.passed, false);
  assert.ok(ieltsClicheFail.relapseAlerts.length >= 2);
});

test('DEPTH-4 Test 2: Spaced Vault UI & Server Action 14-Day Spoken Graduation Wiring across Career, OET & IELTS (Gap T1)', () => {
  const widgetSrc = readRepoFile(
    'src/components/features/speaking/SpokenRecallRepairWidget.tsx'
  );
  assert.match(widgetSrc, /\/api\/speaking\/transcribe/);
  assert.match(widgetSrc, /evaluateSpokenRecallRepair/);
  assert.match(widgetSrc, /subscribeLabSignOut/);
  assert.match(widgetSrc, /Hear Target Model/);
  assert.match(widgetSrc, /Final 14d Mastery Gate/);

  for (const vaultFile of [
    'src/components/features/career/CareerRecallVaultClient.tsx',
    'src/components/features/oet/OetRecallVaultClient.tsx',
    'src/components/features/ielts/IeltsRecallVaultClient.tsx',
  ]) {
    const src = readRepoFile(vaultFile);
    assert.match(
      src,
      /SpokenRecallRepairWidget/,
      `Expected SpokenRecallRepairWidget wired in ${vaultFile}`
    );
    assert.match(
      src,
      /Practice 15s Spoken Repair/,
      `Expected Practice 15s Spoken Repair toggle in ${vaultFile}`
    );
    assert.match(
      src,
      /intervalIndex === 3/,
      `Expected final 14d mastery gate check (intervalIndex === 3) in ${vaultFile}`
    );
    assert.match(
      src,
      /spokenRepairTranscript/,
      `Expected spokenRepairTranscript forwarding in ${vaultFile}`
    );
  }

  for (const actionFile of [
    'src/lib/career/actions.ts',
    'src/lib/oet/actions.ts',
    'src/lib/ielts/actions.ts',
  ]) {
    const src = readRepoFile(actionFile);
    assert.match(
      src,
      /evaluateSpokenRecallRepair/,
      `Expected server-side evaluateSpokenRecallRepair validation in ${actionFile}`
    );
    assert.match(
      src,
      /spokenRepairTranscript/,
      `Expected optional spokenRepairTranscript schema field in ${actionFile}`
    );
  }
});

test('DEPTH-4 Test 3: Migration 0014 School-Scoped Read-Only Teacher RLS & Story-Vault Privacy Invariant (Gap T3)', () => {
  const sql = readRepoFile(
    'supabase/migrations/0014_cross_vertical_teacher_rls.sql'
  );
  const activeSql = stripSqlLineComments(sql);

  const requiredTables = [
    'ielts_lesson_progress',
    'ielts_mock_attempts',
    'ielts_recall_items',
    'oet_lesson_progress',
    'oet_mock_attempts',
    'oet_recall_items',
    'career_lesson_progress',
    'career_mock_attempts',
    'career_recall_items',
  ];

  for (const table of requiredTables) {
    const pattern = new RegExp(
      `IF\\s+to_regclass\\('public\\.${table}'\\)\\s+IS\\s+NOT\\s+NULL[\\s\\S]*?CREATE\\s+POLICY\\s+"[^"]+"\\s+ON\\s+public\\.${table}\\s+FOR\\s+SELECT\\s+TO\\s+authenticated[\\s\\S]*?public\\.get_my_teacher_school_id\\s*\\(\\s*\\)`,
      'i'
    );
    assert.match(
      activeSql,
      pattern,
      `Expected idempotent FOR SELECT TO authenticated same-school teacher RLS policy on public.${table}`
    );
  }

  // Strictly read-only (zero INSERT/UPDATE/DELETE/ALL policies)
  assert.doesNotMatch(
    activeSql,
    /FOR\s+(?:INSERT|UPDATE|DELETE|ALL)\b/i,
    'Migration 0014 must NOT grant any write policies to teachers'
  );

  // Critical Privacy Invariant: ZERO active SQL policy or reference to career_story_vault or speaking_turns
  assert.doesNotMatch(
    activeSql,
    /career_story_vault/i,
    'Migration 0014 must create ZERO teacher policy on public.career_story_vault'
  );
  assert.doesNotMatch(
    activeSql,
    /speaking_turns/i,
    'Migration 0014 must create ZERO teacher policy on public.speaking_turns'
  );
});

test('DEPTH-4 Test 4: Cross-Vertical Cohort Aggregation, Extended CSV Export & Unified /progress Dossier (Gap T3)', () => {
  const now = new Date('2026-04-15T12:00:00.000Z');
  const aggregated = aggregateTeacherCohortAnalytics({
    now,
    profiles: [
      {
        id: 'stu-1',
        role: 'student',
        full_name: 'Amina Tariq',
        cohort_label: 'Cohort A',
        current_stage: 'advanced',
        fluency_xp: 1200,
        streak_days: 7,
        last_active_date_pkt: '2026-04-15',
      },
      {
        id: 'stu-2',
        role: 'student',
        full_name: 'Bilal Ahmed',
        cohort_label: 'Cohort B',
        current_stage: 'intermediate',
        fluency_xp: 800,
        streak_days: 4,
        last_active_date_pkt: '2026-04-15',
      },
    ],
    lessonProgress: [],
    speakingSessions: [],
    coachingCards: [],
    vocabProgress: [],
    writingSubmissions: [],
    ieltsLessonProgress: [
      { user_id: 'stu-1', completed_stages: [0, 1, 2, 3, 4] },
    ],
    ieltsMockAttempts: [
      {
        user_id: 'stu-1',
        overall_band: 7.5,
        status: 'completed',
        completed_at: '2026-04-14T10:00:00.000Z',
      },
    ],
    ieltsRecallItems: [
      {
        user_id: 'stu-1',
        error_genome_tag: 'eg_tfng_false_vs_not_given',
        mastered: false,
        next_due_at: '2026-04-14T10:00:00.000Z',
      },
    ],
    oetLessonProgress: [
      { user_id: 'stu-1', completed_stages: [0, 1, 2, 3, 4] },
    ],
    oetMockAttempts: [
      {
        user_id: 'stu-1',
        paper_scores_json: {
          listening: 390,
          reading: 380,
          writing: 380,
          speaking: 380,
        },
        regulator_passed: true,
        status: 'completed',
        completed_at: '2026-04-14T10:00:00.000Z',
      },
    ],
    oetRecallItems: [
      {
        user_id: 'stu-2',
        error_genome_tag: 'eg_oet_01_jargon_leakage',
        mastered: false,
        next_due_at: '2026-04-14T10:00:00.000Z',
      },
    ],
    careerLessonProgress: [
      { user_id: 'stu-2', completed_stages: [0, 1, 2, 3, 4] },
    ],
    careerMockAttempts: [
      {
        user_id: 'stu-2',
        dimension_scores_json: { overallBars: 4.15 },
        hire_passed: true,
        status: 'completed',
        completed_at: '2026-04-14T10:00:00.000Z',
      },
    ],
    careerRecallItems: [
      {
        user_id: 'stu-1',
        error_genome_tag: 'eg_car_01_collective_we_masking',
        mastered: false,
        next_due_at: '2026-04-14T10:00:00.000Z',
      },
      {
        user_id: 'stu-2',
        error_genome_tag: 'eg_car_01_collective_we_masking',
        mastered: false,
        next_due_at: '2026-04-14T10:00:00.000Z',
      },
    ],
  });

  const summary = aggregated.crossVerticalCohortSummary;
  assert.equal(summary.ieltsActiveStudents, 1);
  assert.equal(summary.ieltsAvgBand, 7.5);
  assert.equal(summary.oetActiveStudents, 1);
  assert.equal(summary.oetGradeBReadyCount, 1);
  assert.equal(summary.careerActiveStudents, 1);
  assert.equal(summary.careerHireReadyCount, 1);
  assert.equal(summary.topErrorGenomeBottlenecks[0]?.tag, 'eg_car_01_collective_we_masking');
  assert.equal(summary.topErrorGenomeBottlenecks[0]?.vertical, 'Career');
  assert.equal(summary.topErrorGenomeBottlenecks[0]?.count, 2);

  const amina = aggregated.students.find((s) => s.id === 'stu-1');
  const bilal = aggregated.students.find((s) => s.id === 'stu-2');
  assert.equal(amina?.ieltsLatestBand, 7.5);
  assert.equal(amina?.oetLatestMinScore, 380);
  assert.equal(amina?.dueErrorGenomeCount, 2);
  assert.equal(bilal?.careerLatestBars, 4.15);
  assert.equal(bilal?.dueErrorGenomeCount, 2);

  // Extended CSV includes the 5 cross-vertical columns while default stays 14-col backward-compatible
  const extendedCsv = buildTeacherCohortCsv(
    {
      schoolCode: 'LHR-094',
      generatedDatePkt: '2026-04-15',
      students: aggregated.students,
    },
    aggregated.students,
    { includeCrossVerticalColumns: true }
  );
  const csvLines = extendedCsv.split('\r\n');
  assert.match(
    csvLines[0]!,
    /IELTS Latest Band,OET Min Subtest,Career Latest BARS,O-Level Latest Grade,Due Error Genomes$/
  );
  assert.ok(extendedCsv.includes('7.5,380,,,2'));
  assert.ok(extendedCsv.includes(',,4.15,,2'));

  // Verify /progress renders the unified Cross-Vertical Mastery Dossier
  const progressPageSrc = readRepoFile('src/app/(student)/progress/page.tsx');
  assert.match(
    progressPageSrc,
    /Cross-Vertical Exam &amp; Career Mastery Dossier/
  );
  assert.match(progressPageSrc, /IELTS Band 7\.5\+ Studio/);
  assert.match(progressPageSrc, /OET 2\.0 Clinical Studio/);
  assert.match(progressPageSrc, /Career &amp; Interviews Studio/);
  assert.match(progressPageSrc, /O-Level &amp; Board Studio/);
  assert.match(progressPageSrc, /\/ielts\/simulations\/ielts-m8-s1/);
  assert.match(progressPageSrc, /\/oet\/simulations\/o8-m1/);
  assert.match(progressPageSrc, /\/career\/simulations\/c8-m1/);
  assert.match(progressPageSrc, /\/olevel\/simulations\/ob8-m1/);
});

test('DEPTH-4 Test 5: CSS Brace Balance, >=12px Floor, Route-CSS Isolation & RLS-Only Security', () => {
  const cssFiles = [
    'src/app/globals.css',
    'src/app/(student)/ielts/ielts.css',
    'src/app/(student)/oet/oet.css',
    'src/app/(student)/career/career.css',
  ];

  for (const rel of cssFiles) {
    const css = readRepoFile(rel);
    const opens = (css.match(/\{/g) ?? []).length;
    const closes = (css.match(/\}/g) ?? []).length;
    assert.equal(
      opens,
      closes,
      `Unbalanced CSS braces in ${rel}: ${opens} vs ${closes}`
    );
  }

  // Zero .oet- or .career- class leakage in globals.css
  const globalsCss = readRepoFile('src/app/globals.css');
  assert.doesNotMatch(
    globalsCss,
    /\.oet-[a-z0-9_-]+|\.career-[a-z0-9_-]+/i,
    'globals.css must stay free of route-scoped .oet-* and .career-* selectors'
  );

  // Verify >= 12px floor in our new DEPTH-4 rules in globals.css
  const depth4Idx = globalsCss.indexOf('WAVE DEPTH-4');
  assert.ok(depth4Idx > 0, 'Expected WAVE DEPTH-4 CSS block in globals.css');
  const depth4Css = globalsCss.slice(depth4Idx);
  for (const m of depth4Css.matchAll(/font-size:\s*([0-9.]+)px/gi)) {
    assert.ok(
      Number(m[1]) >= 12,
      `Sub-12px font-size (${m[0]}) found in WAVE DEPTH-4 CSS`
    );
  }
  assert.doesNotMatch(
    depth4Css,
    /#1D4ED8|#2563EB|#3B82F6|#7C3AED|#8B5CF6|#9333EA/i,
    'WAVE DEPTH-4 CSS must contain zero Cobalt or purple tokens'
  );

  // RLS-only loaders (zero service_role; zero career_story_vault / speaking_turns queries in teacher loader)
  const dashboardLoaderSrc = readRepoFile('src/lib/dashboard/loader.ts');
  assert.doesNotMatch(
    dashboardLoaderSrc,
    /SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i
  );

  const teacherLoaderSrc = readRepoFile('src/lib/teacher/loader.ts');
  assert.doesNotMatch(
    teacherLoaderSrc,
    /SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i
  );
  assert.doesNotMatch(
    teacherLoaderSrc,
    /\.from\(\s*['"](?:career_story_vault|speaking_turns)['"]\s*\)/
  );

  // Hygiene checks across new/modified TSX components
  const tsxFiles = [
    'src/components/features/speaking/SpokenRecallRepairWidget.tsx',
    'src/components/features/career/CareerRecallVaultClient.tsx',
    'src/components/features/oet/OetRecallVaultClient.tsx',
    'src/components/features/ielts/IeltsRecallVaultClient.tsx',
    'src/app/(student)/progress/page.tsx',
    'src/components/features/teacher/TeacherAnalyticsClient.tsx',
  ];

  for (const rel of tsxFiles) {
    const src = readRepoFile(rel);
    assert.doesNotMatch(
      src,
      /#1D4ED8|#2563EB|#3B82F6|#7C3AED|#8B5CF6|#9333EA/i,
      `Forbidden Cobalt/purple hex token in ${rel}`
    );
    assert.doesNotMatch(src, /<h3[\s>]/i, `Forbidden <h3> tag in ${rel}`);
    assert.doesNotMatch(
      src,
      /\bPrompt\b/,
      `Forbidden standalone capitalized "Prompt" in ${rel}`
    );
    assert.doesNotMatch(
      src,
      /career-groq-grader|panel-groq-grader|workplace-groq-grader|speaking-groq-grader|writing-groq-grader/,
      `Forbidden client import of server-only grader in ${rel}`
    );
  }
});
