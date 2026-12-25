import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  CAREER_AUTHORED_LESSONS_BY_ID,
  CAREER_ERROR_GENOME_FAMILIES,
  CAREER_MODULE_CATALOG,
  CAREER_SPIRAL_BRIDGE_LOOKUP,
  CAREER_TRACK_CATALOG,
} from '../src/lib/career/blueprint.ts';
import {
  buildCareerPrescriptionFromSavedDimensions,
  CAREER_DIAGNOSTIC_QUESTIONS,
  CAREER_DIAGNOSTIC_TIME_LIMIT_SEC,
  evaluateCareerDiagnosticIntake,
} from '../src/lib/career/diagnostic-intake.ts';
import {
  analyzeCareerTranscriptSignals,
  CAREER_EMPLOYER_BAR_ORDER,
  CAREER_EMPLOYER_BAR_PROFILES,
  computeCareerLessonCompletionPct,
  evaluateCareerHireReadiness,
  mapBarsToNhsZeroToThree,
  normalizeCareerCompletedStages,
} from '../src/lib/career/rubric-math.ts';
import {
  ONBOARDING_ROUTE_KEYS,
  ONBOARDING_TOUR_REGISTRY,
  resolveOnboardingRouteKey,
} from '../src/lib/onboarding/tour-registry.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave CAR-1 — Career & Interviews (/career) Stealth Foundation, Psychometrics & C1 Authored Corpus', () => {
  it('Test 1 — Post-Wave-CAR-6 Graduation & Clutter-Free Entry Contract (IELTS #1, OET #2, Career #3 + Zero Unbuilt Verticals)', () => {
    const clutterFreeEntrySurfaces = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];
    for (const relPath of clutterFreeEntrySurfaces) {
      const src = readRepoFile(relPath);
      assert.doesNotMatch(
        src,
        /\/career\b|Career\s*&\s*Interviews|\/pte\b|\/duolingo\b|\/olevel\b/i,
        `Entry clutter or unbuilt vertical leaked into ${relPath}`
      );
    }

    const publicSurfaces = [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      ...clutterFreeEntrySurfaces,
    ];
    const forbiddenUnbuiltRe = /\/pte\b|\/duolingo\b|Coming\s+Soon/i;
    for (const relPath of publicSurfaces) {
      const src = readRepoFile(relPath);
      assert.doesNotMatch(
        src,
        forbiddenUnbuiltRe,
        `Unbuilt vertical leaked prematurely into public surface ${relPath}`
      );
    }

    // Verify Topbar EXAMS_DROPDOWN_ITEMS places IELTS (#1), OET Healthcare (#2), Career & Interviews (#3), O-Level & Board (#4)
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const examsMatch = topbar.match(
      /export const EXAMS_DROPDOWN_ITEMS:\s*DomainDropdownItem\[\]\s*=\s*\[([\s\S]*?)\];/
    );
    assert.ok(examsMatch, 'EXAMS_DROPDOWN_ITEMS must remain exported');
    const itemLabels = [
      ...examsMatch[1]!.matchAll(/label:\s*'([^']+)'/g),
    ].map((m) => m[1]);
    const itemHrefs = [...examsMatch[1]!.matchAll(/href:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );
    assert.deepEqual(itemLabels, [
      'IELTS',
      'OET Healthcare',
      'Career & Interviews',
      'O-Level & Board',
    ]);
    assert.deepEqual(itemHrefs, ['/ielts', '/oet', '/career', '/olevel']);
  });

  it('Test 2 — SQL Migration 0013, Database Types Parity, RLS-Only Boundary & Middleware Auth Protection', () => {
    const sql = readRepoFile(
      'supabase/migrations/0013_career_interviews_module.sql'
    );
    const requiredTables = [
      'career_preferences',
      'career_lesson_progress',
      'career_story_vault',
      'career_recall_items',
      'career_mock_attempts',
    ];

    for (const table of requiredTables) {
      assert.match(
        sql,
        new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table}\\b`),
        `Migration 0013 must create public.${table}`
      );
      assert.match(
        sql,
        new RegExp(
          `ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY;`
        ),
        `Migration 0013 must enable RLS on public.${table}`
      );
    }

    assert.match(sql, /CREATE OR REPLACE FUNCTION public\.award_career_lesson_xp\(/);
    assert.match(sql, /SECURITY DEFINER/);
    assert.match(
      sql,
      /REVOKE ALL ON TABLE[\s\S]*public\.career_preferences[\s\S]*FROM anon;/
    );

    // TypeScript database.ts parity
    const dbTypes = readRepoFile('src/types/database.ts');
    for (const table of requiredTables) {
      assert.match(
        dbTypes,
        new RegExp(`\\b${table}:\\s*\\{`),
        `src/types/database.ts must define ${table}`
      );
    }
    assert.match(dbTypes, /\baward_career_lesson_xp:\s*\{/);

    // Middleware auth protection
    const middleware = readRepoFile('src/lib/supabase/middleware.ts');
    assert.match(middleware, /['"]\/career['"]/);

    // Strict RLS-only server boundary: zero service_role or createSupabaseAdminClient in src/lib/career/*
    for (const careerServerFile of [
      'src/lib/career/queries.ts',
      'src/lib/career/actions.ts',
      'src/lib/career/blueprint.ts',
      'src/lib/career/rubric-math.ts',
      'src/lib/career/diagnostic-intake.ts',
    ]) {
      const content = readRepoFile(careerServerFile);
      assert.doesNotMatch(
        content,
        /service_role|SUPABASE_SERVICE_ROLE_KEY|createSupabaseAdminClient/i,
        `${careerServerFile} must remain strictly RLS-scoped with zero service_role usage`
      );
    }
  });

  it('Test 3 — 5-Track Hiring-Bar Psychometrics, Transcript Signal Analyzer & 10-Min Diagnostic Intake (All 12 EG-CAR Families)', () => {
    // 1. Transcript signal analyzer traps
    const trapTranscript =
      'Respected Sir, usually I would try to help when issues happen. Earlier this year we had a slow checkout system, we checked logs together, we discussed solutions, and we worked really hard, though unfortunately mistakes were made and the deadline was missed before our squad finished.';
    const trapAudit = analyzeCareerTranscriptSignals(trapTranscript, 12); // ~235 WPM
    assert.equal(trapAudit.hasCollectiveWeMasking, true);
    assert.equal(trapAudit.missingQuantifiedResult, true);
    assert.ok(trapAudit.honorificOrApologyMatches.length >= 1);
    assert.ok(trapAudit.passiveEvasionMatches.length >= 1);
    assert.ok(trapAudit.hypotheticalDriftMatches.length >= 1);
    assert.equal(trapAudit.wpmStatus, 'too_fast');
    assert.ok(
      trapAudit.triggeredErrorGenomeIds.includes(
        'eg_car_01_collective_we_masking'
      )
    );
    assert.ok(
      trapAudit.triggeredErrorGenomeIds.includes(
        'eg_car_02_result_metric_amputation'
      )
    );
    assert.ok(
      trapAudit.triggeredErrorGenomeIds.includes(
        'eg_car_04_hypothetical_generalization_drift'
      )
    );
    assert.ok(
      trapAudit.triggeredErrorGenomeIds.includes(
        'eg_car_06_honorific_apology_overdeference'
      )
    );
    assert.ok(
      trapAudit.triggeredErrorGenomeIds.includes(
        'eg_car_08_passive_accountability_evasion'
      )
    );
    assert.ok(
      trapAudit.triggeredErrorGenomeIds.includes(
        'eg_car_10_burst_freeze_rate_dysfluency'
      )
    );

    const strongTranscript =
      'First, during peak checkout traffic last October, I led the API latency triage on a 4-engineer squad. Specifically, I isolated an unindexed query, I rejected a full cache rewrite because of rollback risk, and I shipped a targeted composite index. As a result, p99 latency dropped from 4.1 seconds to 0.7 seconds across 40,000 daily orders, cutting timeouts by 38 percent.';
    const strongAudit = analyzeCareerTranscriptSignals(strongTranscript, 28); // ~141 WPM
    assert.equal(strongAudit.hasCollectiveWeMasking, false);
    assert.equal(strongAudit.missingQuantifiedResult, false);
    assert.equal(strongAudit.honorificOrApologyMatches.length, 0);
    assert.equal(strongAudit.passiveEvasionMatches.length, 0);
    assert.equal(strongAudit.wpmStatus, 'optimal_125_155');
    assert.ok(strongAudit.quantifiedMetricMatches.length >= 2);
    assert.ok(strongAudit.structureSignpostMatches.length >= 2);
    assert.equal(strongAudit.triggeredErrorGenomeIds.length, 0);

    // 2. Employer hiring-bar evaluator across all 5 bars
    assert.equal(CAREER_EMPLOYER_BAR_ORDER.length, 5);
    for (const barId of CAREER_EMPLOYER_BAR_ORDER) {
      assert.ok(CAREER_EMPLOYER_BAR_PROFILES[barId]);
    }

    // Bar-Raiser Ownership floor veto even when other dimensions are 4.8
    const vetoVerdict = evaluateCareerHireReadiness({
      employerBar: 'big_tech_bar_raiser',
      dimensions: {
        ownership_agency: 3.4,
        structure_concision: 4.8,
        tradeoff_rigor: 4.8,
        impact_quantification: 4.8,
        executive_pragmatics: 4.8,
      },
    });
    assert.equal(vetoVerdict.vetoTriggered, true);
    assert.equal(vetoVerdict.passed, false);

    // Teleprompter penalty reduces BARS by 0.35
    const cleanHire = evaluateCareerHireReadiness({
      employerBar: 'global_remote_async_avi',
      dimensions: {
        ownership_agency: 3.9,
        structure_concision: 3.9,
        tradeoff_rigor: 3.9,
        impact_quantification: 3.9,
        executive_pragmatics: 3.9,
      },
      prepMode: 'cold_camera_30s',
      usedTeleprompterNotes: false,
    });
    const teleprompterFail = evaluateCareerHireReadiness({
      employerBar: 'global_remote_async_avi',
      dimensions: {
        ownership_agency: 3.9,
        structure_concision: 3.9,
        tradeoff_rigor: 3.9,
        impact_quantification: 3.9,
        executive_pragmatics: 3.9,
      },
      prepMode: 'cold_camera_30s',
      usedTeleprompterNotes: true,
    });
    assert.equal(cleanHire.passed, true);
    assert.equal(teleprompterFail.passed, false);
    assert.equal(
      Number((cleanHire.overallBars - teleprompterFail.overallBars).toFixed(2)),
      0.35
    );

    // UK NHS 0–3 conversion & threshold
    assert.equal(mapBarsToNhsZeroToThree(1.0), 0);
    assert.equal(mapBarsToNhsZeroToThree(5.0), 3);
    const nhsPass = evaluateCareerHireReadiness({
      employerBar: 'uk_nhs_values_panel',
      dimensions: {
        ownership_agency: 4.2,
        structure_concision: 4.2,
        tradeoff_rigor: 4.2,
        impact_quantification: 4.2,
        executive_pragmatics: 4.3,
      },
    });
    assert.equal(nhsPass.passed, true);
    assert.ok(
      nhsPass.nhsEquivalentOutOf3 !== null &&
        nhsPass.nhsEquivalentOutOf3 >= 2.4
    );

    // Stage progress helpers
    assert.deepEqual(normalizeCareerCompletedStages([2, 0, 2, 9, -1, 4]), [
      0, 2, 4,
    ]);
    assert.equal(computeCareerLessonCompletionPct([0, 1, 2]), 60);

    // 3. 10-Minute Diagnostic Intake covers all 12 EG-CAR-01..12 families across 6 domains
    assert.equal(CAREER_DIAGNOSTIC_TIME_LIMIT_SEC, 600);
    assert.equal(CAREER_DIAGNOSTIC_QUESTIONS.length, 12);
    const coveredGenomeIds = new Set(
      CAREER_DIAGNOSTIC_QUESTIONS.map((q) => q.errorGenomeId)
    );
    assert.equal(coveredGenomeIds.size, 12);

    const perfectAnswers: Record<string, string> = {};
    for (const q of CAREER_DIAGNOSTIC_QUESTIONS) {
      perfectAnswers[q.id] = q.correctAnswer;
    }
    const perfectEval = evaluateCareerDiagnosticIntake(
      perfectAnswers,
      'big_tech_bar_raiser'
    );
    assert.equal(perfectEval.correctCount, 12);
    assert.equal(perfectEval.accuracyPct, 100);
    assert.equal(perfectEval.estimatedBaselineBars, 5);
    assert.ok(
      perfectEval.prescribedLessons.length >= 3 &&
        perfectEval.prescribedLessons.length <= 5
    );

    // Targeted miss profile & saved dimension rehydration
    const partialAnswers = { ...perfectAnswers };
    partialAnswers['car-diag-q1'] = CAREER_DIAGNOSTIC_QUESTIONS[0]!.options[0];
    partialAnswers['car-diag-q3'] = CAREER_DIAGNOSTIC_QUESTIONS[2]!.options[0];
    partialAnswers['car-diag-q7'] = CAREER_DIAGNOSTIC_QUESTIONS[6]!.options[0];
    const partialEval = evaluateCareerDiagnosticIntake(
      partialAnswers,
      'uk_nhs_values_panel'
    );
    assert.equal(partialEval.correctCount, 9);
    assert.equal(partialEval.triggeredErrorGenomeIds.length, 3);
    assert.ok(partialEval.weakestDimensions.length >= 3);

    const rehydrated = buildCareerPrescriptionFromSavedDimensions(
      partialEval.weakestDimensions
    );
    assert.ok(rehydrated.length >= 3 && rehydrated.length <= 5);
  });

  it('Test 4 — Complete 40-Lesson C1–C8 Catalog, Authored C1-L1..L4 5-Stage Corpus, Spiral Bridges, Tours & CSS/TSX Hygiene', () => {
    // 1. 5 Tracks & 12 Error-Genome Families
    assert.equal(CAREER_TRACK_CATALOG.length, 5);
    assert.equal(CAREER_ERROR_GENOME_FAMILIES.length, 12);

    // 2. 8 Modules: 40 lessons (4+8+6+8+6+8), 12 C7 dossiers × 4 preview pairs, 6 C8 arena slots
    assert.equal(CAREER_MODULE_CATALOG.length, 8);
    const lessonCounts = CAREER_MODULE_CATALOG.filter((m) => m.lessons).map(
      (m) => m.lessons!.length
    );
    assert.deepEqual(lessonCounts, [4, 8, 6, 8, 6, 8]);
    assert.equal(
      lessonCounts.reduce((a, b) => a + b, 0),
      40
    );

    const c7 = CAREER_MODULE_CATALOG.find((m) => m.id === 'c7');
    assert.equal(c7?.phrasebookDossiers?.length, 12);
    const totalPreviewPairs = (c7?.phrasebookDossiers ?? []).reduce(
      (sum, d) => sum + d.previewPairs.length,
      0
    );
    assert.equal(totalPreviewPairs, 48);

    const c8 = CAREER_MODULE_CATALOG.find((m) => m.id === 'c8');
    assert.equal(c8?.arenaSlots?.length, 6);
    assert.deepEqual(
      (c8?.arenaSlots ?? []).map((s) => s.id),
      ['c8-m1', 'c8-m2', 'c8-m3', 'c8-m4', 'c8-m5', 'c8-m6']
    );

    // 3. All 4 C1 foundation lessons fully authored with 5 stages, valid Spiral Bridges & Urdu script
    for (const c1Id of ['c1-l1', 'c1-l2', 'c1-l3', 'c1-l4']) {
      const entry = CAREER_AUTHORED_LESSONS_BY_ID[c1Id];
      assert.ok(entry, `${c1Id} must be authored`);
      assert.equal(entry.slot.contentStatus, 'authored');
      const { content } = entry;
      assert.match(content.hiringBriefing.urduBriefingGloss, /[\u0600-\u06FF]/);
      assert.match(
        content.pragmaticContrast.urduContrastiveNote,
        /[\u0600-\u06FF]/
      );
      assert.equal(content.pragmaticContrast.verificationCheck.options.length, 3);
      assert.equal(content.signalTriage.items.length, 4);
      assert.equal(content.committeeStudio.kind, 'committee_simulator');
      if (content.committeeStudio.kind === 'committee_simulator') {
        assert.equal(content.committeeStudio.scenarios.length, 4);
      }
      assert.equal(content.genomeRecall.items.length, 3);
      assert.equal(content.genomeRecall.targetSeconds, 90);

      for (const bridge of content.hiringBriefing.coreSpiralBridges) {
        assert.ok(
          CAREER_SPIRAL_BRIDGE_LOOKUP[bridge.coreLessonId],
          `Spiral bridge ${bridge.coreLessonId} in ${entry.slot.id} must resolve in CAREER_SPIRAL_BRIDGE_LOOKUP`
        );
      }
    }

    // 4. Contextual tours registered cleanly (27 total)
    assert.ok(ONBOARDING_ROUTE_KEYS.length >= 26);
    assert.equal(resolveOnboardingRouteKey('/career'), 'career-hub');
    assert.equal(
      resolveOnboardingRouteKey('/career/lessons/c1-l1'),
      'career-lesson'
    );
    assert.equal(ONBOARDING_TOUR_REGISTRY['career-hub'].steps.length, 4);
    assert.equal(ONBOARDING_TOUR_REGISTRY['career-lesson'].steps.length, 4);

    // 5. Route-scoped career.css braces, >= 12px font floor, zero .career- bloat in globals.css
    const careerCss = readRepoFile('src/app/(student)/career/career.css');
    const openBraces = (careerCss.match(/\{/g) ?? []).length;
    const closeBraces = (careerCss.match(/\}/g) ?? []).length;
    assert.equal(openBraces, closeBraces, 'career.css braces must be balanced');

    for (const m of careerCss.matchAll(/font-size:\s*([0-9.]+)(px|rem)/g)) {
      const value = Number.parseFloat(m[1]!);
      const unit = m[2]!;
      const pxEquiv = unit === 'rem' ? value * 16 : value;
      assert.ok(
        pxEquiv >= 12,
        `career.css font-size ${value}${unit} violates the 12px readability floor`
      );
    }

    const globalsCss = readRepoFile('src/app/globals.css');
    assert.doesNotMatch(
      globalsCss,
      /\.career-/,
      'globals.css must contain zero .career-* rules (strict route-scoped isolation)'
    );

    // 6. Zero Cobalt/purple tokens, zero <h3> heading skips, zero capital-P "Prompt" jargon in Career UI/CSS
    const forbiddenColorRe =
      /#1D4ED8|#2563EB|#3B82F6|--cobalt-|\bcobalt\b|#7C3AED|#8B5CF6|#9333EA|#FAF5FF|#581C87|#D8B4FE/i;
    const careerUiFiles = [
      'src/app/(student)/career/career.css',
      'src/components/features/career/CareerHubClient.tsx',
      'src/components/features/career/CareerLessonWorkspaceClient.tsx',
    ];

    for (const relPath of careerUiFiles) {
      const src = readRepoFile(relPath);
      assert.doesNotMatch(
        src,
        forbiddenColorRe,
        `${relPath} must contain zero Cobalt or purple color tokens`
      );
      if (relPath.endsWith('.tsx')) {
        assert.doesNotMatch(
          src,
          /<h3\b/,
          `${relPath} must not introduce <h3> heading skips`
        );
        assert.doesNotMatch(
          src,
          new RegExp(`\\b${'Pro' + 'mpt'}\\b`),
          `${relPath} must not display AI jargon to learners`
        );
      }
    }
  });
});
