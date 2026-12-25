import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  findOlevelLessonSlot,
  getOlevelHubCatalogData,
  OLEVEL_ALL_SKILL_LESSONS,
  OLEVEL_AUTHORED_LESSONS_BY_ID,
} from '../src/lib/olevel/blueprint.ts';
import {
  evaluateOlevelDiagnosticTriage,
  OLEVEL_DIAGNOSTIC_ITEMS,
  OLEVEL_DIAGNOSTIC_TIME_LIMIT_SEC,
} from '../src/lib/olevel/diagnostic-triage.ts';
import {
  analyzeOlevelScriptSignals,
  evaluateOlevelGradeSimulator,
  OLEVEL_ERROR_GENOME_FAMILIES,
} from '../src/lib/olevel/mark-scheme-math.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave OB-1 — Stealth O-Level (1123), IGCSE (0500/0510) & Pakistani Board (FBISE/BISE) Foundation', () => {
  it('Test 1 — Post-Wave-OB-6 Entry-Surface Isolation & Stylesheet Guard (zero /olevel banners in core entry surfaces, globals.css, or sibling vertical hubs)', () => {
    const clutterFreeEntrySurfaces = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];

    for (const rel of clutterFreeEntrySurfaces) {
      const src = readRepoFile(rel);
      assert.doesNotMatch(
        src,
        /\/olevel\b|\/board-prep\b|O-Level/i,
        `${rel} must remain clutter-free with zero /olevel or O-Level banners`
      );
    }

    for (const navFile of [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
    ]) {
      const navSrc = readRepoFile(navFile);
      assert.match(navSrc, /\/olevel\b/);
      assert.doesNotMatch(navSrc, /\/pte\b|\/duolingo\b|Coming\s+Soon/i);
    }

    const globalsCss = readRepoFile('src/app/globals.css');
    assert.doesNotMatch(
      globalsCss,
      /\.olevel-[a-z0-9_-]+\s*\{/,
      'globals.css must contain zero .olevel-* route-scoped selectors'
    );

    const oetHub = readRepoFile('src/components/features/oet/OetHubClient.tsx');
    const ieltsHub = readRepoFile('src/components/features/ielts/IeltsHubClient.tsx');
    const careerHub = readRepoFile('src/components/features/career/CareerHubClient.tsx');
    for (const [name, src] of [
      ['OetHubClient', oetHub],
      ['IeltsHubClient', ieltsHub],
      ['CareerHubClient', careerHub],
    ] as const) {
      assert.doesNotMatch(
        src,
        /\/olevel\b/i,
        `${name} must contain zero /olevel references`
      );
    }
  });

  it('Test 2 — Migration 0015 Forced RLS, Teacher Same-School Read-Only Policies, Zero Anon & RLS-Only Server Layer', () => {
    const migration = readRepoFile(
      'supabase/migrations/0015_olevel_board_english_module.sql'
    );
    const tables = [
      'public.olevel_preferences',
      'public.olevel_lesson_progress',
      'public.olevel_recall_items',
      'public.olevel_mock_attempts',
    ];

    for (const tbl of tables) {
      assert.ok(
        migration.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`),
        `Migration 0015 must create ${tbl}`
      );
      assert.ok(
        migration.includes(`ALTER TABLE ${tbl} ENABLE ROW LEVEL SECURITY;`),
        `Migration 0015 must ENABLE RLS on ${tbl}`
      );
      assert.ok(
        migration.includes(`ALTER TABLE ${tbl} FORCE ROW LEVEL SECURITY;`),
        `Migration 0015 must FORCE RLS on ${tbl}`
      );
      assert.ok(
        migration.includes(`REVOKE ALL ON ${tbl} FROM anon;`),
        `Migration 0015 must REVOKE ALL FROM anon on ${tbl}`
      );
      assert.ok(
        migration.includes(`ON ${tbl} FOR SELECT TO authenticated`),
        `Migration 0015 must grant SELECT-only same-school teacher RLS on ${tbl}`
      );
    }

    assert.match(migration, /public\.get_my_teacher_school_id\(\)/);
    assert.match(migration, /CREATE OR REPLACE FUNCTION public\.award_olevel_lesson_xp/);

    for (const serverFile of [
      'src/lib/olevel/queries.ts',
      'src/lib/olevel/actions.ts',
    ]) {
      const src = readRepoFile(serverFile);
      assert.doesNotMatch(
        src,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient/i,
        `${serverFile} must remain strictly RLS-only with zero service_role usage`
      );
    }
  });

  it('Test 3 — Official Mark-Scheme Math (1123, 0500, 0510 Weighted, FBISE/BISE), 12 Error-Genomes & 10-Min Diagnostic Triage', () => {
    // 1123: 50 + 50 = 100
    const res1123 = evaluateOlevelGradeSimulator({
      track: 'cambridge_1123',
      targetGrade: 'A_star',
      componentRawScores: { p1_reading: 43, p2_writing: 42 },
    });
    assert.equal(res1123.achievedWeightedMarks, 85);
    assert.equal(res1123.maxWeightedMarks, 100);
    assert.equal(res1123.predictedGrade, 'A*');
    assert.equal(res1123.meetsTarget, true);

    // 0500: 80 + 80 = 160
    const res0500 = evaluateOlevelGradeSimulator({
      track: 'igcse_0500',
      targetGrade: 'A',
      componentRawScores: { p1_reading_0500: 62, p2_writing_0500: 60 },
    });
    assert.equal(res0500.achievedWeightedMarks, 122);
    assert.equal(res0500.maxWeightedMarks, 160);
    assert.equal(res0500.predictedGrade, 'A');

    // 0510: raw 60 * 1.75 (105) + raw 40 * 1.125 (45) = 150; Speaking is 0-weight separate endorsement
    const res0510Full = evaluateOlevelGradeSimulator({
      track: 'igcse_0510',
      targetGrade: 'A_star',
      componentRawScores: { p1_rw_0510: 60, p2_listening_0510: 40 },
      speakingEndorsementRaw: 10,
    });
    assert.equal(res0510Full.achievedWeightedMarks, 150);
    assert.equal(res0510Full.maxWeightedMarks, 150);
    assert.equal(res0510Full.predictedGrade, 'A*');
    assert.equal(res0510Full.speakingEndorsementGrade, 'Grade 5');

    // Verify 0510 Cambridge .5 round-up: 54 * 1.75 = 94.5 + 32 * 1.125 = 36 -> 130.5 -> 131
    const res0510Round = evaluateOlevelGradeSimulator({
      track: 'igcse_0510',
      targetGrade: 'A',
      componentRawScores: { p1_rw_0510: 54, p2_listening_0510: 32 },
      speakingEndorsementRaw: 38,
    });
    assert.equal(res0510Round.achievedWeightedMarks, 131);
    assert.equal(res0510Round.speakingEndorsementGrade, 'Grade 1 (High)');

    // FBISE / BISE: 20 + 40 + 40 = 100
    const resBoard = evaluateOlevelGradeSimulator({
      track: 'pak_fbise_bise',
      targetGrade: 'A1_board_90',
      componentRawScores: {
        sec_a_objective: 19,
        sec_b_slo_precis: 36,
        sec_c_composition: 36,
      },
    });
    assert.equal(resBoard.achievedWeightedMarks, 91);
    assert.equal(resBoard.predictedGrade, 'A1 (90%+)');
    assert.equal(resBoard.meetsTarget, true);

    // 12 Pakistani School Exam Error-Genomes signal detection
    assert.equal(OLEVEL_ERROR_GENOME_FAMILIES.length, 12);

    const stimulus =
      'Decades of unchecked construction vibration had already fractured the plaster arches of his grandfather workshop.';
    const liftCheck = analyzeOlevelScriptSignals(
      'Decades of unchecked construction vibration had already fractured the plaster arches.',
      'explicit_implicit_own_words',
      stimulus
    );
    assert.ok(liftCheck.triggeredGenomeIds.includes('EG-OB-01'));

    const longSummary = Array.from({ length: 162 }, () => 'cooling').join(' ');
    const overflowCheck = analyzeOlevelScriptSignals(longSummary, 'summary_150w');
    assert.ok(overflowCheck.overWordLimitBy === 12);
    assert.ok(overflowCheck.triggeredGenomeIds.includes('EG-OB-02'));

    const calqueCheck = analyzeOlevelScriptSignals(
      'Respected Sir, I beg to state that students cannot cope up with the syllabus before they give an exam.',
      'directed_writing'
    );
    assert.ok(calqueCheck.triggeredGenomeIds.includes('EG-OB-08'));

    const driftCheck = analyzeOlevelScriptSignals(
      'First I woke up early and then we drove to the station. Suddenly a thief grabbed a suitcase.',
      'descriptive_composition'
    );
    assert.ok(driftCheck.triggeredGenomeIds.includes('EG-OB-04'));

    // 10-Min 12-Item Diagnostic covers all 12 EG-OB-01..12 1-to-1
    assert.equal(OLEVEL_DIAGNOSTIC_TIME_LIMIT_SEC, 600);
    assert.equal(OLEVEL_DIAGNOSTIC_ITEMS.length, 12);
    const coveredGenomes = new Set(
      OLEVEL_DIAGNOSTIC_ITEMS.map((item) => item.errorGenomeId)
    );
    assert.equal(coveredGenomes.size, 12);

    const diagEval = evaluateOlevelDiagnosticTriage(
      { 'ob-diag-01': OLEVEL_DIAGNOSTIC_ITEMS[0]!.correctAnswer },
      'cambridge_1123'
    );
    assert.equal(diagEval.correctCount, 1);
    assert.equal(diagEval.totalCount, 12);
    assert.equal(diagEval.prescribedLessons.length, 3);
  });

  it('Test 4 — 8-Module Blueprint (40 OB1–OB6 Lessons, 12 OB7 Dossiers, 6 OB8 Slots) & Complete 5-Stage OB1 Corpus', () => {
    const catalog = getOlevelHubCatalogData();
    assert.equal(catalog.modules.length, 8);
    assert.equal(catalog.totalSkillLessons, 40);
    assert.ok(
      catalog.authoredSkillLessons >= 5,
      `Expected >= 5 authored skill lessons, got ${catalog.authoredSkillLessons}`
    );
    assert.equal(catalog.totalDossiers, 12);
    assert.equal(catalog.totalMockSlots, 6);
    assert.equal(OLEVEL_ALL_SKILL_LESSONS.length, 40);

    for (const id of ['ob1-l1', 'ob1-l2', 'ob1-l3', 'ob1-l4', 'ob1-l5']) {
      const entry = OLEVEL_AUTHORED_LESSONS_BY_ID[id];
      assert.ok(entry, `Expected authored lesson ${id}`);
      assert.ok(entry.slot.coreUnitBridges.length >= 1);
      assert.equal(entry.content.markSchemeContrast.pairs.length, 3);
      assert.equal(entry.content.commandWordTriage.items.length, 4);
      assert.equal(entry.content.genomeRecall.items.length, 2);
      assert.ok(entry.content.examinerBriefing.urduSummary.length > 20);
      assert.ok(entry.content.timedScriptStudio.modelResponseText.length > 100);
      assert.ok(findOlevelLessonSlot(id)?.authoredLesson);
    }
  });

  it('Test 5 — Unified Decluttered Units UI, Bounded Sticky dvh Editor, Balanced Braces, >=12px Floor & Palette/Jargon Hygiene', () => {
    const hubSrc = readRepoFile(
      'src/components/features/olevel/OlevelHubClient.tsx'
    );
    const workspaceSrc = readRepoFile(
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx'
    );
    const cssSrc = readRepoFile('src/app/(student)/olevel/olevel.css');
    const corpusSrc = readRepoFile('src/lib/olevel/corpus-ob1.ts');

    // Minimalist decluttered hero (zero awkward Start/Baseline pills), co-located Grade Verifier, Guided Path Bar + ★ Priority badges
    const heroSlice =
      hubSrc.match(
        /<header className="olevel-hero-banner"[\s\S]*?<\/header>/
      )?.[0] ?? '';
    assert.equal(
      (heroSlice.match(/className="world-ielts-hero-pill"/g) ?? []).length,
      0,
      'O-Level hero must remove awkward inline Start/Continue pill'
    );
    assert.doesNotMatch(heroSlice, /className="hero-ghost-action-pill"/);
    assert.match(hubSrc, /viewBox="0 0 52 52"/);
    assert.match(hubSrc, /viewBox="0 0 48 48"/);
    assert.match(hubSrc, /viewBox="0 0 46 46"/);
    assert.match(hubSrc, /id="olevel-guided-path-bar"/);
    assert.match(hubSrc, /id="olevel-grade-verifier-panel"/);
    assert.match(hubSrc, /★ Priority #\{prescribedItem\.priorityRank\}/);
    assert.equal((hubSrc.match(/<Modal\s+size="lg"/g) ?? []).length, 1);

    // Unified Units lesson workspace + connected filament stepper
    assert.match(workspaceSrc, /className="lesson-stage-header"/);
    assert.match(workspaceSrc, /className="lesson-node-link"/);
    assert.match(workspaceSrc, /stepper stepper-connected/);
    assert.match(workspaceSrc, /className="stepper-filament-track"/);
    assert.match(workspaceSrc, /step-node-orb/);
    assert.match(workspaceSrc, /'✓ Done'/);

    // Bounded dvh sticky editor & print/mobile resets in olevel.css
    assert.match(
      cssSrc,
      /\.olevel-editor-pane\s*\{[\s\S]*?position:\s*sticky;[\s\S]*?max-height:\s*calc\(100dvh - 92px\);[\s\S]*?overflow-y:\s*auto;/
    );
    assert.match(
      cssSrc,
      /@media \(max-width: 1079px\)\s*\{[\s\S]*?\.olevel-editor-pane\s*\{[\s\S]*?position:\s*static;[\s\S]*?max-height:\s*none;/
    );
    assert.match(
      cssSrc,
      /@media print\s*\{[\s\S]*?\.olevel-editor-pane\s*\{[\s\S]*?position:\s*static !important;[\s\S]*?max-height:\s*none !important;/
    );

    // Balanced braces & >= 12px floor in olevel.css
    const opens = (cssSrc.match(/\{/g) ?? []).length;
    const closes = (cssSrc.match(/\}/g) ?? []).length;
    assert.equal(opens, closes, `Unbalanced braces in olevel.css: {=${opens} vs }=${closes}`);
    for (const m of cssSrc.matchAll(/font-size\s*:\s*([0-9.]+)(px|rem)/gi)) {
      const val = Number(m[1]);
      const unit = (m[2] ?? '').toLowerCase();
      if (unit === 'px') {
        assert.ok(val >= 12, `Sub-12px font-size in olevel.css: ${m[0]}`);
      } else if (unit === 'rem') {
        assert.ok(val >= 0.75, `Sub-0.75rem font-size in olevel.css: ${m[0]}`);
      }
    }

    // Zero <h3> skips, zero capital-P "Prompt" jargon, zero Cobalt/purple hex tokens
    const forbiddenPaletteRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;
    for (const [label, text] of [
      ['OlevelHubClient.tsx', hubSrc],
      ['OlevelLessonWorkspaceClient.tsx', workspaceSrc],
      ['olevel.css', cssSrc],
      ['corpus-ob1.ts', corpusSrc],
    ] as const) {
      assert.doesNotMatch(text, /<h3\b/i, `${label} must contain zero <h3> skips`);
      assert.doesNotMatch(
        text,
        /\bPrompt\b/,
        `${label} must contain zero user-facing "Prompt" jargon`
      );
      assert.equal(
        forbiddenPaletteRe.test(text),
        false,
        `${label} must contain zero forbidden Cobalt/purple hex tokens`
      );
    }
  });
});
