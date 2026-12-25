import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  getOlevelHubCatalogData,
  getOlevelSimulationPack,
  OB7_GENRE_DOSSIERS,
  OB8_MOCK_ARENA_SLOTS,
  OLEVEL_AUTHORED_LESSONS_BY_ID,
  OLEVEL_MODULE_CATALOG,
} from '../src/lib/olevel/blueprint.ts';
import {
  OLEVEL_ARENA_SIMULATIONS_BY_SLOT_ID,
  OLEVEL_RECALL_BASELINE_DRILLS,
} from '../src/lib/olevel/corpus-dossiers-arena.ts';
import {
  ONBOARDING_ROUTE_KEYS,
  ONBOARDING_TOUR_REGISTRY,
  resolveOnboardingRouteKey,
} from '../src/lib/onboarding/tour-registry.ts';
import {
  aggregateTeacherCohortAnalytics,
  buildTeacherCohortCsv,
} from '../src/lib/teacher/analytics.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave OB-6 — Public Navigation Graduation (IELTS -> OET Healthcare -> Career & Interviews -> O-Level & Board)', () => {
  it('Test 1 — Topbar "IELTS & Beyond" 4-Vertical Graduation (Item #4 O-Level & Board with BookOpen & amber medallion)', () => {
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const globalsCss = readRepoFile('src/app/globals.css');

    // Backward-compatible 6-entry PRIMARY_NAV_ITEMS invariant stays intact
    const primaryNavMatch = topbar.match(
      /const PRIMARY_NAV_ITEMS:\s*PrimaryNavItem\[\]\s*=\s*\[([\s\S]*?)\];/
    );
    assert.ok(primaryNavMatch, 'PRIMARY_NAV_ITEMS must remain defined');
    const primaryLabels = primaryNavMatch[1]!.match(/label:\s*'[^']+'/g) ?? [];
    assert.equal(primaryLabels.length, 6);

    // EXAMS_DROPDOWN_ITEMS lists exact 4 graduated verticals in locked order & tones
    const examsMatch = topbar.match(
      /export const EXAMS_DROPDOWN_ITEMS:\s*DomainDropdownItem\[\]\s*=\s*\[([\s\S]*?)\];/
    );
    assert.ok(examsMatch, 'Topbar.tsx must export EXAMS_DROPDOWN_ITEMS');
    const examsBlock = examsMatch[1]!;

    const itemLabels = [...examsBlock.matchAll(/label:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );
    const itemHrefs = [...examsBlock.matchAll(/href:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );
    const itemTones = [...examsBlock.matchAll(/tone:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );

    assert.deepEqual(itemLabels, [
      'IELTS',
      'OET Healthcare',
      'Career & Interviews',
      'O-Level & Board',
    ]);
    assert.deepEqual(itemHrefs, ['/ielts', '/oet', '/career', '/olevel']);
    assert.deepEqual(itemTones, ['gold', 'teal', 'emerald', 'amber']);
    assert.match(topbar, /\bBookOpen\b/);
    assert.match(
      examsBlock,
      /href:\s*'\/olevel'[\s\S]*?icon:\s*BookOpen[\s\S]*?tone:\s*'amber'/
    );

    // getCurrentRouteLabel, examsActive, trigger pill & right-aligned menu CSS
    assert.match(
      topbar,
      /if\s*\(pathname === '\/olevel'\)\s*\n?\s*return 'O-Level & Board Mastery Studio';/
    );
    assert.match(
      topbar,
      /if\s*\(pathname\.startsWith\('\/olevel\/simulations\/'\)\)\s*\n?\s*return 'O-Level Mock Paper & Recall Arena';/
    );
    assert.match(
      topbar,
      /if\s*\(pathname\.startsWith\('\/olevel\/'\)\)\s*\n?\s*return 'O-Level 5-Stage Exam Lesson';/
    );
    assert.match(
      topbar,
      /const examsActive =\s*pathname\.startsWith\('\/ielts'\)\s*\|\|\s*pathname\.startsWith\('\/oet'\)\s*\|\|\s*pathname\.startsWith\('\/career'\)\s*\|\|\s*pathname\.startsWith\('\/olevel'\);/
    );
    assert.match(topbar, /<span>IELTS &amp; Beyond<\/span>/);
    assert.match(topbar, /aria-label="IELTS & Beyond"/);
    assert.match(
      globalsCss,
      /\.topbar-dropdown-menu-right\s*\{\s*left:\s*auto;\s*right:\s*0;\s*\}/
    );
  });

  it('Test 2 — Sidebar.tsx Exam Mastery 4-Vertical Parity & MobileBottomNav.tsx 5-Tab Contract with Dynamic "Board" Active Label', () => {
    const sidebar = readRepoFile('src/components/layout/Sidebar.tsx');
    const mobileNav = readRepoFile('src/components/layout/MobileBottomNav.tsx');

    const examGroupMatch = sidebar.match(
      /title:\s*'Exam Mastery',\s*items:\s*\[([\s\S]*?)\],\s*\},/
    );
    assert.ok(examGroupMatch, 'Sidebar.tsx must define Exam Mastery group');
    const examGroup = examGroupMatch[1]!;

    const labels = [...examGroup.matchAll(/label:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );
    const hrefs = [...examGroup.matchAll(/href:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );
    assert.deepEqual(labels, [
      'IELTS Prep',
      'OET Healthcare',
      'Career & Interviews',
      'O-Level & Board',
    ]);
    assert.deepEqual(hrefs, ['/ielts', '/oet', '/career', '/olevel']);
    assert.match(
      examGroup,
      /href:\s*'\/olevel'[\s\S]*?icon:\s*BookOpen[\s\S]*?tone:\s*'amber'[\s\S]*?badge:\s*'1123 & Board'/
    );

    // MobileBottomNav preserves exact 5 tabs, highlights across all 4 verticals & switches active label to 'Board' on /olevel*
    const tabLabels = [...mobileNav.matchAll(/label:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );
    assert.deepEqual(tabLabels, ['Today', 'Units', 'Speak', 'Practice', 'IELTS']);
    assert.match(
      mobileNav,
      /pathname\.startsWith\('\/ielts'\)\s*\|\|\s*pathname\.startsWith\('\/oet'\)\s*\|\|\s*pathname\.startsWith\('\/career'\)\s*\|\|\s*pathname\.startsWith\('\/olevel'\)/
    );
    assert.match(
      mobileNav,
      /tab\.href === '\/ielts' && pathname\.startsWith\('\/olevel'\)\s*\?\s*'Board'/
    );
  });

  it('Test 3 — Clutter-Free Entry Surfaces, Zero Unbuilt /pte & /duolingo Leaks, CSS Isolation & Balanced Braces Across All 5 Stylesheets', () => {
    const clutterFreeEntrySurfaces = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];
    for (const rel of clutterFreeEntrySurfaces) {
      assert.doesNotMatch(
        readRepoFile(rel),
        /\/olevel\b|\/board-prep\b|O-Level|\/career\b|Career\s*&\s*Interviews/i,
        `Clutter-free entry surface contract breached in ${rel}`
      );
    }

    const allPublicSurfaces = [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      ...clutterFreeEntrySurfaces,
    ];
    for (const rel of allPublicSurfaces) {
      assert.doesNotMatch(
        readRepoFile(rel),
        /\/pte\b|\/duolingo\b|PTE\s+Academic|Duolingo\s+English|Coming\s+Soon/i,
        `Unbuilt roadmap vertical leaked prematurely in ${rel}`
      );
    }

    // globals.css stays < 14,450 lines and zero .olevel-* leakage
    const globalsCss = readRepoFile('src/app/globals.css');
    assert.ok(
      globalsCss.split('\n').length < 14450,
      `globals.css exceeded 14,450-line budget (${globalsCss.split('\n').length})`
    );
    assert.doesNotMatch(globalsCss, /\.olevel-[a-z0-9_-]+\s*\{/);

    // Balanced curly braces across all 5 stylesheets
    for (const cssPath of [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
      'src/app/(student)/olevel/olevel.css',
    ]) {
      const css = readRepoFile(cssPath);
      const opens = (css.match(/\{/g) ?? []).length;
      const closes = (css.match(/\}/g) ?? []).length;
      assert.equal(opens, closes, `Unbalanced curly braces in ${cssPath}`);
    }

    // Zero Cobalt or purple hex tokens in nav & O-Level CSS
    const forbiddenColorRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;
    for (const rel of [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      'src/app/(student)/olevel/olevel.css',
      'src/app/(student)/progress/page.tsx',
      'src/components/features/teacher/TeacherAnalyticsClient.tsx',
    ]) {
      assert.doesNotMatch(
        readRepoFile(rel),
        forbiddenColorRe,
        `Forbidden Cobalt/purple token found in ${rel}`
      );
    }
  });

  it('Test 4 — Unified 4-Vertical /progress Mastery Dossier & /teacher Cohort Readiness + 19-Column Extended CSV Export', () => {
    const now = new Date('2026-04-20T12:00:00.000Z');
    const aggregated = aggregateTeacherCohortAnalytics({
      now,
      profiles: [
        {
          id: 'stu-ob-1',
          role: 'student',
          full_name: 'Zoya Khalid',
          cohort_label: 'Grade 11-A',
          current_stage: 'advanced',
          fluency_xp: 1640,
          streak_days: 9,
          last_active_date_pkt: '2026-04-20',
        },
        {
          id: 'stu-ob-2',
          role: 'student',
          full_name: 'Hamza Tariq',
          cohort_label: 'Grade 11-B',
          current_stage: 'intermediate',
          fluency_xp: 920,
          streak_days: 3,
          last_active_date_pkt: '2026-04-20',
        },
      ],
      lessonProgress: [],
      speakingSessions: [],
      coachingCards: [],
      vocabProgress: [],
      writingSubmissions: [],
      olevelLessonProgress: [
        { user_id: 'stu-ob-1', completed_stages: [0, 1, 2, 3, 4] },
        { user_id: 'stu-ob-1', completed_stages: [0, 1, 2, 3, 4] },
        { user_id: 'stu-ob-2', completed_stages: [0, 1] },
      ],
      olevelMockAttempts: [
        {
          user_id: 'stu-ob-1',
          predicted_grade: 'A*',
          passed_target: true,
          created_at: '2026-04-19T10:00:00.000Z',
        },
        {
          user_id: 'stu-ob-2',
          predicted_grade: 'B',
          passed_target: false,
          created_at: '2026-04-19T11:00:00.000Z',
        },
      ],
      olevelRecallItems: [
        {
          user_id: 'stu-ob-1',
          error_genome_tag: 'EG-OB-02',
          mastered: false,
          next_due_at: '2026-04-19T08:00:00.000Z',
        },
        {
          user_id: 'stu-ob-2',
          error_genome_tag: 'EG-OB-02',
          mastered: false,
          next_due_at: '2026-04-19T09:00:00.000Z',
        },
      ],
    });

    const summary = aggregated.crossVerticalCohortSummary;
    assert.equal(summary.olevelActiveStudents, 2);
    assert.equal(summary.olevelAStarOrTargetReadyCount, 1);
    assert.equal(summary.topErrorGenomeBottlenecks[0]?.tag, 'EG-OB-02');
    assert.equal(summary.topErrorGenomeBottlenecks[0]?.vertical, 'O-Level');
    assert.equal(summary.topErrorGenomeBottlenecks[0]?.count, 2);

    const zoya = aggregated.students.find((s) => s.id === 'stu-ob-1');
    const hamza = aggregated.students.find((s) => s.id === 'stu-ob-2');
    assert.equal(zoya?.olevelLessonsMastered, 2);
    assert.equal(zoya?.olevelLatestGrade, 'A*');
    assert.equal(hamza?.olevelLessonsMastered, 0);
    assert.equal(hamza?.olevelLatestGrade, 'B');

    // Extended CSV exports O-Level Latest Grade cleanly; default CSV stays 14 columns
    const defaultCsv = buildTeacherCohortCsv(
      {
        schoolCode: 'ISL-1123',
        generatedDatePkt: '2026-04-20',
        students: aggregated.students,
      },
      aggregated.students
    );
    assert.equal(defaultCsv.split('\r\n')[0]!.split(',').length, 14);

    const extendedCsv = buildTeacherCohortCsv(
      {
        schoolCode: 'ISL-1123',
        generatedDatePkt: '2026-04-20',
        students: aggregated.students,
      },
      aggregated.students,
      { includeCrossVerticalColumns: true }
    );
    const lines = extendedCsv.split('\r\n');
    assert.equal(lines[0]!.split(',').length, 19);
    assert.ok(lines[0]!.endsWith(',O-Level Latest Grade,Due Error Genomes'));
    assert.ok(extendedCsv.includes(',,,A*,1'));
    assert.ok(extendedCsv.includes(',,,B,1'));

    // Static checks on /progress, /teacher & RLS-only loaders
    const progressPage = readRepoFile('src/app/(student)/progress/page.tsx');
    assert.match(progressPage, /O-Level &amp; Board Studio/);
    assert.match(progressPage, /\/olevel\/simulations\/ob8-m1/);
    assert.doesNotMatch(progressPage, /<h3[\s>]/i);

    const teacherClient = readRepoFile(
      'src/components/features/teacher/TeacherAnalyticsClient.tsx'
    );
    assert.match(teacherClient, /O-Level A\* \/ Target Ready/);
    assert.match(teacherClient, /olevelAStarOrTargetReadyCount/);
    assert.doesNotMatch(teacherClient, /<h3[\s>]/i);

    const teacherLoader = readRepoFile('src/lib/teacher/loader.ts');
    assert.match(teacherLoader, /\.from\('olevel_lesson_progress'\)/);
    assert.match(teacherLoader, /\.from\('olevel_mock_attempts'\)/);
    assert.match(teacherLoader, /\.from\('olevel_recall_items'\)/);
    assert.doesNotMatch(
      teacherLoader,
      /\.from\(\s*['"](?:career_story_vault|speaking_turns)['"]\s*\)/
    );
    assert.doesNotMatch(
      teacherLoader,
      /SUPABASE_SERVICE_ROLE_KEY|createSupabaseServiceRoleClient|createSupabaseAdminClient/i
    );
  });

  it('Test 5 — End-to-End O-Level, IGCSE & Board Graduation Completeness Audit (40/40 Lessons, 12 Dossiers / 144 Pairs, 6 Arena Slots, Migration 0015 + database.ts, Middleware, Examiner API & 30 Spotlight Tours)', () => {
    // 1. 40/40 OB1–OB6 authored lessons, 12/12 OB7 dossiers (144 pairs + Active Forge), 6/6 OB8 Arena slots
    const catalog = getOlevelHubCatalogData();
    assert.equal(catalog.totalSkillLessons, 40);
    assert.equal(catalog.authoredSkillLessons, 40);
    assert.equal(Object.keys(OLEVEL_AUTHORED_LESSONS_BY_ID).length, 40);
    assert.equal(OB7_GENRE_DOSSIERS.length, 12);
    assert.equal(OB8_MOCK_ARENA_SLOTS.length, 6);
    assert.equal(OLEVEL_RECALL_BASELINE_DRILLS.length, 12);
    assert.equal(Object.keys(OLEVEL_ARENA_SIMULATIONS_BY_SLOT_ID).length, 5);

    let totalDossierPairs = 0;
    for (const mod of OLEVEL_MODULE_CATALOG) {
      for (const l of mod.lessons ?? []) {
        assert.equal(l.contentStatus, 'authored', `${l.id} must be authored`);
      }
      for (const d of mod.dossiers ?? []) {
        assert.equal(d.contentStatus, 'authored', `${d.id} must be authored`);
        assert.equal(d.fullPairs?.length, 12, `${d.id} must have 12 fullPairs`);
        assert.ok(d.activeForge, `${d.id} must include activeForge`);
        assert.equal(d.quickQuizCheck?.options.length, 3);
        totalDossierPairs += d.fullPairs?.length ?? 0;
      }
      for (const s of mod.mockSlots ?? []) {
        assert.equal(s.contentStatus, 'authored', `${s.id} must be authored`);
      }
    }
    assert.equal(totalDossierPairs, 144);

    // Zero-overlap Form A vs. Form B packs across ob8-m2..ob8-m6
    for (const slotId of ['ob8-m2', 'ob8-m3', 'ob8-m4', 'ob8-m5', 'ob8-m6']) {
      const formA = getOlevelSimulationPack(slotId, 'form_a');
      const formB = getOlevelSimulationPack(slotId, 'form_b');
      assert.ok(formA && formB, `${slotId} must ship Form A and Form B`);
      assert.notEqual(formA!.paperTitle, formB!.paperTitle);
    }

    // 2. Migration 0015 + src/types/database.ts table/RPC parity
    const migrationSql = readRepoFile(
      'supabase/migrations/0015_olevel_board_english_module.sql'
    );
    const databaseTs = readRepoFile('src/types/database.ts');
    for (const table of [
      'olevel_preferences',
      'olevel_lesson_progress',
      'olevel_recall_items',
      'olevel_mock_attempts',
    ]) {
      assert.match(
        migrationSql,
        new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table}\\b`)
      );
      assert.match(
        migrationSql,
        new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY;`)
      );
      assert.match(
        migrationSql,
        new RegExp(`ALTER TABLE public\\.${table} FORCE ROW LEVEL SECURITY;`)
      );
      assert.match(databaseTs, new RegExp(`\\b${table}:\\s*\\{`));
    }
    assert.match(databaseTs, /\baward_olevel_lesson_xp:\s*\{/);

    // 3. Middleware protection & authenticated + rate-limited live examiner endpoint
    const middleware = readRepoFile('src/lib/supabase/middleware.ts');
    assert.match(middleware, /['"]\/olevel['"]/);

    const apiRoute = readRepoFile(
      'src/app/api/olevel/examiner-turn/route.ts'
    );
    assert.match(apiRoute, /authenticateSpeakingApi\(/);
    assert.match(apiRoute, /checkDistributedRateLimit\(/);

    // 4. All 30 Spotlight tours registered with 40..130-char game-guide brevity & data-tour anchors
    assert.equal(ONBOARDING_ROUTE_KEYS.length, 30);
    assert.equal(
      Object.keys(ONBOARDING_TOUR_REGISTRY).length,
      ONBOARDING_ROUTE_KEYS.length
    );
    assert.equal(resolveOnboardingRouteKey('/olevel'), 'olevel-hub');
    assert.equal(
      resolveOnboardingRouteKey('/olevel/lessons/ob1-l1'),
      'olevel-lesson'
    );
    assert.equal(
      resolveOnboardingRouteKey('/olevel/simulations/ob8-m1'),
      'olevel-simulation'
    );
    for (const key of [
      'olevel-hub',
      'olevel-lesson',
      'olevel-simulation',
    ] as const) {
      const tour = ONBOARDING_TOUR_REGISTRY[key];
      assert.equal(tour.steps.length, 4);
      for (const step of tour.steps) {
        const len = step.body.trim().length;
        assert.ok(
          len >= 40 && len <= 130,
          `${key}:${step.id} body length must stay within 40..130 chars, got ${len}`
        );
      }
    }

    const lessonWorkspace = readRepoFile(
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx'
    );
    for (const anchor of [
      'data-tour="olevel-lesson-stepper"',
      'data-tour="olevel-stage-workspace"',
      'data-tour="olevel-lesson-bridges"',
      'data-tour="olevel-lesson-recall"',
    ]) {
      assert.ok(
        lessonWorkspace.includes(anchor),
        `OlevelLessonWorkspaceClient missing ${anchor}`
      );
    }

    // 5. Design Specification documents Section 3.11 and 30 tours
    const designSpec = readRepoFile('docs/handoff/UI_UX_DESIGN_SPECIFICATION.md');
    assert.match(
      designSpec,
      /### 3\.11 O-Level \(1123\), Cambridge \(0500\/0510\) & Pakistani Board \(FBISE\/BISE\) Mastery Studio \(`\/olevel`\)/
    );
    assert.match(designSpec, /30-Tour Non-Blocking Interactive Spotlight System/);
    assert.match(designSpec, /across all 30 student routes/);
  });
});
