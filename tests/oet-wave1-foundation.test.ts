import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  OET_AUTHORED_LESSONS_BY_ID,
  OET_ERROR_GENOME_FAMILIES,
  OET_MODULE_CATALOG,
  OET_OFFICIAL_PROFESSIONS,
  OET_SPIRAL_BRIDGE_LOOKUP,
} from '../src/lib/oet/blueprint.ts';
import {
  evaluateOetRegulatorPass,
  mapOetScoreToGrade,
  mapRawReceptiveToOetScaledScore,
  mapSpeakingCriteriaToOetScaledScore,
  mapWritingCriteriaToOetScaledScore,
  roundToOetTenPointStep,
} from '../src/lib/oet/score-math.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Wave OET-1 — Stealth Healthcare Foundation, 2026 Regulatory Math & O1–O8 Catalog', () => {
  it('Test 1 — Post-Wave-OET-6 Graduation & Clutter-Free Entry Contract (IELTS-First Dropdown + Zero Unbuilt Verticals)', () => {
    const clutterFreeEntryFiles = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];

    for (const file of clutterFreeEntryFiles) {
      const src = readRepoFile(file);
      assert.doesNotMatch(
        src,
        /\/oet\b|\bOET\b/,
        `Entry clutter contract violated: ${file} must stay free of unrequested /oet banners`
      );
    }

    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const examsBlock = topbar.match(
      /export const EXAMS_DROPDOWN_ITEMS:[\s\S]*?\];/
    );
    assert.ok(examsBlock, 'Topbar.tsx must export EXAMS_DROPDOWN_ITEMS');
    const ieltsIdx = examsBlock[0].indexOf("href: '/ielts'");
    const oetIdx = examsBlock[0].indexOf("href: '/oet'");
    const careerIdx = examsBlock[0].indexOf("href: '/career'");
    const olevelIdx = examsBlock[0].indexOf("href: '/olevel'");
    assert.ok(
      ieltsIdx > 0 && oetIdx > ieltsIdx && careerIdx > oetIdx && olevelIdx > careerIdx,
      'Topbar EXAMS_DROPDOWN_ITEMS must place /ielts strictly before /oet, /career, and /olevel'
    );
    assert.doesNotMatch(
      topbar,
      /\/pte\b|\/duolingo\b|Coming\s+Soon/i,
      'Topbar.tsx must contain ZERO premature links for unbuilt roadmap verticals'
    );
  });

  it('Test 2 — SQL Migration 0011, Database Types Parity, Service-Role-Free Actions & Middleware Auth Protection', () => {
    const migrationSql = readRepoFile(
      'supabase/migrations/0011_oet_healthcare_module.sql'
    );
    const databaseTs = readRepoFile('src/types/database.ts');
    const middlewareTs = readRepoFile('src/lib/supabase/middleware.ts');
    const oetQueries = readRepoFile('src/lib/oet/queries.ts');
    const oetActions = readRepoFile('src/lib/oet/actions.ts');

    for (const tableName of [
      'oet_preferences',
      'oet_lesson_progress',
      'oet_recall_items',
      'oet_mock_attempts',
    ]) {
      assert.match(
        migrationSql,
        new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${tableName}\\b`),
        `Migration 0011 must define public.${tableName}`
      );
      assert.match(
        migrationSql,
        new RegExp(`ALTER TABLE public\\.${tableName} ENABLE ROW LEVEL SECURITY;`),
        `Migration 0011 must enable RLS on public.${tableName}`
      );
      assert.match(
        databaseTs,
        new RegExp(`\\b${tableName}:\\s*\\{`),
        `src/types/database.ts must type ${tableName}`
      );
    }

    assert.match(migrationSql, /USING\s*\(auth\.uid\(\)\s*=\s*user_id\)/);
    assert.match(migrationSql, /REVOKE ALL ON TABLE[\s\S]*?FROM anon;/);
    assert.match(middlewareTs, /['"]\/oet['"]/);
    assert.match(middlewareTs, /['"]\/ielts['"]/);

    // Strictly createSupabaseServerClient() only — zero service-role usage in OET modules
    assert.doesNotMatch(
      oetQueries,
      /createSupabaseServiceRoleClient|SUPABASE_SERVICE_ROLE_KEY/
    );
    assert.doesNotMatch(
      oetActions,
      /createSupabaseServiceRoleClient|SUPABASE_SERVICE_ROLE_KEY/
    );
  });

  it('Test 3 — OET 0–500 Score Math, Non-Compensatory Writing Gate & Verified 2026 Regulatory Cutoffs', () => {
    // 10-point rounding & grade mapping
    assert.equal(roundToOetTenPointStep(354), 350);
    assert.equal(roundToOetTenPointStep(356), 360);
    assert.equal(mapOetScoreToGrade(460), 'A');
    assert.equal(mapOetScoreToGrade(360), 'B');
    assert.equal(mapOetScoreToGrade(350), 'B');
    assert.equal(mapOetScoreToGrade(340), 'C+');
    assert.equal(mapOetScoreToGrade(290), 'C');

    // Receptive raw benchmarks (42 items)
    assert.equal(mapRawReceptiveToOetScaledScore(24, 42), 300);
    assert.equal(mapRawReceptiveToOetScaledScore(30, 42), 350);
    assert.equal(mapRawReceptiveToOetScaledScore(32, 42), 370);
    assert.equal(mapRawReceptiveToOetScaledScore(36, 42), 410);
    assert.equal(mapRawReceptiveToOetScaledScore(39, 42), 450);
    assert.equal(mapRawReceptiveToOetScaledScore(42, 42), 500);

    // Non-compensatory Writing Purpose < 2 cap at 340 (C+)
    const buriedPurposeScore = mapWritingCriteriaToOetScaledScore({
      purpose: 1,
      content: 6,
      conciseness_clarity: 6,
      genre_style: 6,
      organisation_layout: 6,
      language: 6,
    });
    assert.equal(buriedPurposeScore, 340);

    const strongWritingScore = mapWritingCriteriaToOetScaledScore({
      purpose: 3,
      content: 6,
      conciseness_clarity: 6,
      genre_style: 6,
      organisation_layout: 6,
      language: 6,
    });
    assert.ok(strongWritingScore >= 400);

    // Speaking linguistic + clinical scoring & non-compensatory clinical floor
    const strongSpeaking = mapSpeakingCriteriaToOetScaledScore({
      linguistic: {
        intelligibility: 5,
        fluency: 5,
        appropriateness: 5,
        grammar_expression: 5,
      },
      clinical: {
        relationship_building: 2,
        patient_perspective: 2,
        providing_structure: 2,
        information_gathering: 2,
        information_giving: 2,
      },
    });
    assert.ok(strongSpeaking >= 350 && strongSpeaking <= 440);

    const roboticSpeaking = mapSpeakingCriteriaToOetScaledScore({
      linguistic: {
        intelligibility: 6,
        fluency: 6,
        appropriateness: 5,
        grammar_expression: 6,
      },
      clinical: {
        relationship_building: 1,
        patient_perspective: 1,
        providing_structure: 1,
        information_gathering: 2,
        information_giving: 1,
      },
    });
    assert.equal(roboticSpeaking, 340);

    // UK GMC: passes 350x4 in 1 sitting; rejects 370/360/350/340 + sitting2 (single-sitting lock)
    const gmcPass = evaluateOetRegulatorPass({
      regulator: 'uk_gmc',
      sitting1: { listening: 350, reading: 350, writing: 350, speaking: 350 },
    });
    assert.equal(gmcPass.passed, true);

    const gmcClubbingRejected = evaluateOetRegulatorPass({
      regulator: 'uk_gmc',
      sitting1: { listening: 370, reading: 360, writing: 350, speaking: 340 },
      sitting2: { listening: 340, reading: 360, writing: 350, speaking: 380 },
    });
    assert.equal(gmcClubbingRejected.passed, false);
    assert.equal(gmcClubbingRejected.usedTwoSittings, false);

    // Australia AHPRA (post-Apr 2026): rejects 350x4, passes 350/360/350/360 at venue, rejects OET@Home, enforces floors
    const ahpra350Fail = evaluateOetRegulatorPass({
      regulator: 'australia_ahpra',
      sitting1: { listening: 350, reading: 350, writing: 350, speaking: 350 },
      deliveryMode: 'venue_paper_or_computer',
    });
    assert.equal(ahpra350Fail.passed, false);

    const ahpraVenuePass = evaluateOetRegulatorPass({
      regulator: 'australia_ahpra',
      sitting1: { listening: 350, reading: 360, writing: 350, speaking: 360 },
      deliveryMode: 'venue_paper_or_computer',
    });
    assert.equal(ahpraVenuePass.passed, true);

    const ahpraHomeRejected = evaluateOetRegulatorPass({
      regulator: 'australia_ahpra',
      sitting1: { listening: 380, reading: 380, writing: 380, speaking: 380 },
      deliveryMode: 'oet_at_home',
    });
    assert.equal(ahpraHomeRejected.passed, false);
    assert.equal(ahpraHomeRejected.deliveryBlocked, true);

    const ahpraTwoSittingPass = evaluateOetRegulatorPass({
      regulator: 'australia_ahpra',
      sitting1: { listening: 330, reading: 360, writing: 350, speaking: 360 },
      sitting2: { listening: 360, reading: 340, writing: 350, speaking: 350 },
      deliveryMode: 'venue_paper_or_computer',
    });
    assert.equal(ahpraTwoSittingPass.passed, true);
    assert.equal(ahpraTwoSittingPass.usedTwoSittings, true);

    const ahpraTwoSittingFloorBreach = evaluateOetRegulatorPass({
      regulator: 'australia_ahpra',
      sitting1: { listening: 310, reading: 360, writing: 350, speaking: 360 },
      sitting2: { listening: 360, reading: 360, writing: 350, speaking: 360 },
      deliveryMode: 'venue_paper_or_computer',
    });
    assert.equal(ahpraTwoSittingFloorBreach.passed, false);

    // UK NMC: passes 2-sitting clubbing & rejects floor breaches (<300 L or <250 W)
    const nmcClubPass = evaluateOetRegulatorPass({
      regulator: 'uk_nmc',
      sitting1: { listening: 310, reading: 360, writing: 350, speaking: 360 },
      sitting2: { listening: 360, reading: 350, writing: 260, speaking: 350 },
    });
    assert.equal(nmcClubPass.passed, true);
    assert.equal(nmcClubPass.usedTwoSittings, true);

    const nmcListeningFloorFail = evaluateOetRegulatorPass({
      regulator: 'uk_nmc',
      sitting1: { listening: 360, reading: 360, writing: 350, speaking: 360 },
      sitting2: { listening: 290, reading: 350, writing: 320, speaking: 350 },
    });
    // Sitting 1 already passes cleanly without needing sitting 2, so test when sitting 1 needs clubbing:
    assert.equal(nmcListeningFloorFail.passed, true);

    const nmcListeningFloorBreach = evaluateOetRegulatorPass({
      regulator: 'uk_nmc',
      sitting1: { listening: 360, reading: 340, writing: 320, speaking: 360 },
      sitting2: { listening: 290, reading: 360, writing: 310, speaking: 360 },
    });
    assert.equal(nmcListeningFloorBreach.passed, false);

    const nmcWritingFloorBreach = evaluateOetRegulatorPass({
      regulator: 'uk_nmc',
      sitting1: { listening: 360, reading: 360, writing: 310, speaking: 330 },
      sitting2: { listening: 350, reading: 350, writing: 240, speaking: 360 },
    });
    assert.equal(nmcWritingFloorBreach.passed, false);
  });

  it('Test 4 — Complete 44-Lesson O1–O8 Catalog, Authored O1-L1..L4 Corpus & OET CSS/TSX Hygiene', () => {
    assert.equal(OET_OFFICIAL_PROFESSIONS.length, 12);
    assert.equal(OET_ERROR_GENOME_FAMILIES.length, 12);
    assert.equal(OET_MODULE_CATALOG.length, 8);

    const lessonCounts = OET_MODULE_CATALOG.filter((m) => m.lessons).map(
      (m) => m.lessons!.length
    );
    assert.deepEqual(lessonCounts, [4, 6, 6, 8, 10, 10]);
    const totalLessons = lessonCounts.reduce((a, b) => a + b, 0);
    assert.equal(totalLessons, 44);

    const o7 = OET_MODULE_CATALOG.find((m) => m.id === 'o7');
    const o8 = OET_MODULE_CATALOG.find((m) => m.id === 'o8');
    assert.equal(o7?.specialtyDossiers?.length, 12);
    assert.equal(o8?.mockSlots?.length, 6);

    // Every O7 dossier has 4 preview biomedical-to-lay translation pairs
    for (const dossier of o7?.specialtyDossiers ?? []) {
      assert.equal(dossier.previewPairs.length, 4);
    }

    // All 4 O1 lessons fully authored across all 5 clinical apprenticeship stages with valid spiral bridges
    for (const lessonId of ['o1-l1', 'o1-l2', 'o1-l3', 'o1-l4']) {
      const entry = OET_AUTHORED_LESSONS_BY_ID[lessonId];
      assert.ok(entry, `Expected authored lesson ${lessonId}`);
      assert.equal(entry.slot.contentStatus, 'authored');
      assert.ok(entry.content.wardBriefing.coreSpiralBridges.length >= 2);
      for (const bridge of entry.content.wardBriefing.coreSpiralBridges) {
        assert.ok(
          OET_SPIRAL_BRIDGE_LOOKUP[bridge.coreLessonId],
          `Invalid spiral bridge ${bridge.coreLessonId} in ${lessonId}`
        );
      }
      assert.match(entry.content.wardBriefing.urduBriefingGloss, /[\u0600-\u06FF]/);
      assert.match(entry.content.pragmaticShift.urduContrastiveNote, /[\u0600-\u06FF]/);
      assert.ok(entry.content.triageSprint.items.length >= 3);
      assert.equal(entry.content.clinicalStudio.kind, 'orientation_simulator');
      if (entry.content.clinicalStudio.kind === 'orientation_simulator') {
        assert.ok(entry.content.clinicalStudio.scenarios.length >= 3);
      }
      assert.equal(entry.content.genomeRecall.items.length, 3);
      assert.equal(entry.content.genomeRecall.targetSeconds, 90);
    }

    // Route-scoped oet.css braces, 12px floor, zero Cobalt/purple, and zero "Prompt" jargon
    const oetCss = readRepoFile('src/app/(student)/oet/oet.css');
    const openBraces = (oetCss.match(/\{/g) || []).length;
    const closeBraces = (oetCss.match(/\}/g) || []).length;
    assert.equal(openBraces, closeBraces, 'oet.css curly braces must be balanced');

    const cssNoComments = oetCss.replace(/\/\*[\s\S]*?\*\//g, '');
    const sub12Px = [...cssNoComments.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].filter(
      (m) => m[1] !== undefined && parseFloat(m[1]) < 12
    );
    const sub12Rem = [...cssNoComments.matchAll(/font-size:\s*(\d+(?:\.\d+)?)rem/g)].filter(
      (m) => m[1] !== undefined && parseFloat(m[1]) < 0.75
    );
    assert.deepEqual(sub12Px, [], 'oet.css must have zero font-size < 12px');
    assert.deepEqual(sub12Rem, [], 'oet.css must have zero font-size < 0.75rem');

    const oetHub = readRepoFile('src/components/features/oet/OetHubClient.tsx');
    const oetWorkspace = readRepoFile(
      'src/components/features/oet/OetLessonWorkspaceClient.tsx'
    );
    const oetBlueprint = readRepoFile('src/lib/oet/blueprint.ts');

    const forbiddenColorRe = /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b|#9333EA|#FAF5FF|#581C87|#D8B4FE/i;
    const forbiddenPromptRe = /\bPrompt\b/;

    for (const [label, src] of [
      ['oet.css', oetCss],
      ['OetHubClient.tsx', oetHub],
      ['OetLessonWorkspaceClient.tsx', oetWorkspace],
      ['blueprint.ts', oetBlueprint],
    ] as const) {
      assert.doesNotMatch(
        src,
        forbiddenColorRe,
        `${label} must contain zero Cobalt or forbidden purple tokens`
      );
      assert.doesNotMatch(
        src,
        forbiddenPromptRe,
        `${label} must contain zero user-facing "Prompt" AI jargon`
      );
    }

    assert.doesNotMatch(oetHub, /<h3\b/);
    assert.doesNotMatch(oetWorkspace, /<h3\b/);
  });
});
