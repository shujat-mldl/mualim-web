import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  CAREER_ARENA_LOOP_SETS_BY_SLOT_ID,
  CAREER_AUTHORED_LESSONS_BY_ID,
  CAREER_AUTHORED_PHRASEBOOK_DOSSIERS,
  CAREER_DIAGNOSTIC_BASELINE_DRILLS,
  CAREER_MODULE_CATALOG,
} from '../src/lib/career/blueprint.ts';
import {
  ONBOARDING_ROUTE_KEYS,
  ONBOARDING_TOUR_REGISTRY,
  resolveOnboardingRouteKey,
} from '../src/lib/onboarding/tour-registry.ts';
import type { CareerTrackId } from '../src/types/career.ts';

const ALL_TRACKS: readonly CareerTrackId[] = [
  'software_engineering',
  'business_consulting',
  'healthcare_nhs',
  'global_remote_ops',
  'grad_fellowships',
];

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave CAR-6 — Public Navigation Graduation (IELTS #1 -> OET Healthcare #2 -> Career & Interviews #3)', () => {
  it('Test 1 — Topbar Warm-Gold IELTS Dropdown Graduation (IELTS #1 -> OET Healthcare #2 -> Career & Interviews #3)', () => {
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const globalsCss = readRepoFile('src/app/globals.css');

    // Backward-compatible 6-entry PRIMARY_NAV_ITEMS invariant stays intact
    const primaryNavMatch = topbar.match(
      /const PRIMARY_NAV_ITEMS:\s*PrimaryNavItem\[\]\s*=\s*\[([\s\S]*?)\];/
    );
    assert.ok(primaryNavMatch, 'PRIMARY_NAV_ITEMS must remain defined');
    const primaryLabels = primaryNavMatch[1]!.match(/label:\s*'[^']+'/g) ?? [];
    assert.equal(primaryLabels.length, 6);

    // Exported EXAMS_DROPDOWN_ITEMS has exact 3 entries in strict order using Briefcase for Item #3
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
    assert.deepEqual(itemLabels, [
      'IELTS',
      'OET Healthcare',
      'Career & Interviews',
      'O-Level & Board',
    ]);
    assert.deepEqual(itemHrefs, ['/ielts', '/oet', '/career', '/olevel']);
    assert.match(topbar, /\bBriefcase\b/);
    assert.match(examsBlock, /href:\s*'\/career'[\s\S]*?icon:\s*Briefcase/);

    // getCurrentRouteLabel, examsActive, trigger pill label & ARIA contracts
    assert.match(
      topbar,
      /if\s*\(pathname === '\/career'\)\s*return 'Career & Interviews Mastery Studio';/
    );
    assert.match(
      topbar,
      /if\s*\(pathname\.startsWith\('\/career\/simulations\/'\)\)\s*\n?\s*return 'Career Hiring Loop & Recall Arena';/
    );
    assert.match(
      topbar,
      /if\s*\(pathname\.startsWith\('\/career\/'\)\)\s*\n?\s*return 'Career 5-Stage Executive Lesson';/
    );
    assert.match(
      topbar,
      /const examsActive =\s*pathname\.startsWith\('\/ielts'\)\s*\|\|\s*pathname\.startsWith\('\/oet'\)\s*\|\|\s*pathname\.startsWith\('\/career'\)\s*\|\|\s*pathname\.startsWith\('\/olevel'\);/
    );
    assert.match(topbar, /<span>IELTS &amp; Beyond<\/span>/);
    assert.match(topbar, /aria-label="IELTS & Beyond"/);
    assert.match(topbar, /topbar-dropdown-menu topbar-dropdown-menu-right/);
    assert.match(
      globalsCss,
      /\.topbar-dropdown-menu-right\s*\{\s*left:\s*auto;\s*right:\s*0;\s*\}/
    );
  });

  it('Test 2 — Sidebar.tsx Exam Mastery & MobileBottomNav.tsx 3-Vertical Parity', () => {
    const sidebar = readRepoFile('src/components/layout/Sidebar.tsx');
    const mobileNav = readRepoFile('src/components/layout/MobileBottomNav.tsx');

    // Sidebar Exam Mastery lists IELTS Prep #1, OET Healthcare #2, Career & Interviews #3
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
    assert.match(sidebar, /\bBriefcase\b/);
    assert.match(
      examGroup,
      /href:\s*'\/career'[\s\S]*?icon:\s*Briefcase[\s\S]*?tone:\s*'teal'[\s\S]*?badge:\s*'5 Tracks'/
    );

    // MobileBottomNav preserves exact 5 tabs, active state across all 4 verticals, and dynamic 'Career' label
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
      /tab\.href === '\/ielts' && pathname\.startsWith\('\/career'\)\s*\?\s*'Career'/
    );
  });

  it('Test 3 — Clutter-Free Entry Surfaces & Stealth-Route Rollout Law for Unbuilt Verticals (PTE & Duolingo)', () => {
    const entrySurfaces = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];
    for (const relPath of entrySurfaces) {
      assert.doesNotMatch(
        readRepoFile(relPath),
        /\/career\b|Career\s*&\s*Interviews|\/olevel\b|\/board-prep\b|O-Level/i,
        `Clutter-free entry surface breached in ${relPath}`
      );
    }

    const allPublicSurfaces = [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      ...entrySurfaces,
    ];
    const forbiddenUnbuiltVerticalRe =
      /\/pte\b|\/duolingo\b|PTE\s+Academic|Duolingo\s+English|Coming\s+Soon/i;
    for (const relPath of allPublicSurfaces) {
      assert.doesNotMatch(
        readRepoFile(relPath),
        forbiddenUnbuiltVerticalRe,
        `Unbuilt roadmap vertical leaked prematurely in ${relPath}`
      );
    }

    // Zero Cobalt or purple tokens across global nav & career.css
    const forbiddenColorRe =
      /#1D4ED8|#2563EB|#3B82F6|--cobalt-|\bcobalt\b|#7C3AED|#8B5CF6|#9333EA|#FAF5FF|#581C87|#D8B4FE/i;
    for (const relPath of [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      'src/app/(student)/career/career.css',
    ]) {
      assert.doesNotMatch(
        readRepoFile(relPath),
        forbiddenColorRe,
        `Forbidden Cobalt/purple token found in ${relPath}`
      );
    }

    // Zero .career- rules in globals.css & balanced { / } braces across all 4 stylesheets
    const globalsCss = readRepoFile('src/app/globals.css');
    assert.doesNotMatch(globalsCss, /\.career-/);

    for (const cssPath of [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
    ]) {
      const css = readRepoFile(cssPath);
      const open = (css.match(/\{/g) ?? []).length;
      const close = (css.match(/\}/g) ?? []).length;
      assert.equal(open, close, `Unbalanced curly braces in ${cssPath}`);
    }
  });

  it('Test 4 — End-to-End Career & Interviews Graduation Completeness Audit (100% C1–C8 Authored, RLS Migration 0013, Middleware, API Auth/Rate-Limit & 27 Spotlight Tours)', () => {
    // 1. 40/40 C1–C6 authored lessons & zero upcoming/preview items anywhere in CAREER_MODULE_CATALOG
    assert.equal(Object.keys(CAREER_AUTHORED_LESSONS_BY_ID).length, 40);
    for (const mod of CAREER_MODULE_CATALOG) {
      for (const lesson of mod.lessons ?? []) {
        assert.equal(lesson.contentStatus, 'authored', `${lesson.id} must be authored`);
      }
      for (const dossier of mod.phrasebookDossiers ?? []) {
        assert.equal(dossier.contentStatus, 'authored', `${dossier.id} must be authored`);
      }
      for (const slot of mod.arenaSlots ?? []) {
        assert.equal(slot.contentStatus, 'authored', `${slot.id} must be authored`);
      }
    }

    // 2. 12/12 C7 phrasebook dossiers -> 144 audio pairs (72 female / 72 male)
    assert.equal(CAREER_AUTHORED_PHRASEBOOK_DOSSIERS.length, 12);
    let totalPairs = 0;
    let femalePairs = 0;
    let malePairs = 0;
    for (const dossier of CAREER_AUTHORED_PHRASEBOOK_DOSSIERS) {
      assert.equal(dossier.pairs?.length, 12);
      for (const pair of dossier.pairs ?? []) {
        totalPairs += 1;
        if (pair.speakerGender === 'female') femalePairs += 1;
        else malePairs += 1;
      }
    }
    assert.equal(totalPairs, 144);
    assert.equal(femalePairs, 72);
    assert.equal(malePairs, 72);

    // 3. 12 c8-m1 diagnostic baseline drills across all 12 EG-CAR-01..12 families
    assert.equal(CAREER_DIAGNOSTIC_BASELINE_DRILLS.length, 12);
    const baselineGenomes = new Set(
      CAREER_DIAGNOSTIC_BASELINE_DRILLS.map((d) => d.errorGenomeId)
    );
    assert.equal(baselineGenomes.size, 12);

    // 4. 6/6 C8 Arena modes (c8-m1..c8-m6) including zero-overlap Form A & Form B 45m Hiring Loops across all 5 tracks
    const c8 = CAREER_MODULE_CATALOG.find((m) => m.id === 'c8');
    assert.equal(c8?.arenaSlots?.length, 6);
    assert.deepEqual(
      (c8?.arenaSlots ?? []).map((s) => s.id),
      ['c8-m1', 'c8-m2', 'c8-m3', 'c8-m4', 'c8-m5', 'c8-m6']
    );
    const formASlot = CAREER_ARENA_LOOP_SETS_BY_SLOT_ID['c8-m2']!;
    const formBSlot = CAREER_ARENA_LOOP_SETS_BY_SLOT_ID['c8-m3']!;
    assert.equal(formASlot.defaultLoopForm, 'form_a');
    assert.equal(formBSlot.defaultLoopForm, 'form_b');
    for (const track of ALL_TRACKS) {
      const packA = formASlot.loopForms!.form_a.tracks[track];
      const packB = formBSlot.loopForms!.form_b.tracks[track];
      assert.notEqual(packA.loopTitle, packB.loopTitle);
      assert.notEqual(
        packA.round1ColdCamera.screenQuestion,
        packB.round1ColdCamera.screenQuestion
      );
      assert.notEqual(
        packA.round2PanelProbing.openingQuestion,
        packB.round2PanelProbing.openingQuestion
      );
      assert.notEqual(
        packA.round3TechnicalTradeoff.ambiguousProblemBrief,
        packB.round3TechnicalTradeoff.ambiguousProblemBrief
      );
      assert.notEqual(
        packA.round4WorkplaceAuthority.incomingStakeholderTrigger,
        packB.round4WorkplaceAuthority.incomingStakeholderTrigger
      );
    }

    // 5. Migration 0013 defines all 5 tables with ENABLE ROW LEVEL SECURITY + award_career_lesson_xp
    const migrationSql = readRepoFile(
      'supabase/migrations/0013_career_interviews_module.sql'
    );
    for (const table of [
      'career_preferences',
      'career_lesson_progress',
      'career_story_vault',
      'career_recall_items',
      'career_mock_attempts',
    ]) {
      assert.match(
        migrationSql,
        new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table}\\b`),
        `Migration 0013 missing public.${table}`
      );
      assert.match(
        migrationSql,
        new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY;`),
        `Migration 0013 missing RLS on public.${table}`
      );
    }
    assert.match(
      migrationSql,
      /CREATE OR REPLACE FUNCTION public\.award_career_lesson_xp\(/
    );

    // 6. Middleware protection & API auth + distributed rate limit
    const middleware = readRepoFile('src/lib/supabase/middleware.ts');
    assert.match(middleware, /['"]\/career['"]/);

    const apiRoute = readRepoFile(
      'src/app/api/career/interviewer-turn/route.ts'
    );
    assert.match(apiRoute, /authenticateSpeakingApi\(/);
    assert.match(apiRoute, /checkDistributedRateLimit\(/);

    // 7. All 30 registered Spotlight tours including career-hub, career-lesson, and career-simulation
    assert.equal(ONBOARDING_ROUTE_KEYS.length, 30);
    assert.equal(
      Object.keys(ONBOARDING_TOUR_REGISTRY).length,
      ONBOARDING_ROUTE_KEYS.length
    );
    assert.equal(resolveOnboardingRouteKey('/career'), 'career-hub');
    assert.equal(
      resolveOnboardingRouteKey('/career/lessons/c1-l1'),
      'career-lesson'
    );
    assert.equal(
      resolveOnboardingRouteKey('/career/simulations/c8-m1'),
      'career-simulation'
    );
    assert.equal(ONBOARDING_TOUR_REGISTRY['career-hub'].steps.length, 4);
    assert.equal(ONBOARDING_TOUR_REGISTRY['career-lesson'].steps.length, 4);
    assert.equal(ONBOARDING_TOUR_REGISTRY['career-simulation'].steps.length, 4);
  });
});
