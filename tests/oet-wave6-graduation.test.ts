import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  OET_AUTHORED_LESSONS_BY_ID,
  OET_MODULE_CATALOG,
} from '../src/lib/oet/blueprint.ts';
import {
  ONBOARDING_ROUTE_KEYS,
  ONBOARDING_TOUR_REGISTRY,
  resolveOnboardingRouteKey,
} from '../src/lib/onboarding/tour-registry.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave OET-6 — Public Navigation Graduation (IELTS-First Exam Dropdown & Unbuilt Vertical Isolation)', () => {
  it('Test 1 — Topbar Warm-Gold IELTS Dropdown Graduation (IELTS Strictly First at Top, OET Healthcare Below)', () => {
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const globalsCss = readRepoFile('src/app/globals.css');

    // Backward-compatible 6-entry PRIMARY_NAV_ITEMS invariant stays intact
    const primaryNavMatch = topbar.match(
      /const PRIMARY_NAV_ITEMS:\s*PrimaryNavItem\[\]\s*=\s*\[([\s\S]*?)\];/
    );
    assert.ok(primaryNavMatch, 'PRIMARY_NAV_ITEMS must remain defined');
    const primaryLabels = primaryNavMatch[1]!.match(/label:\s*'[^']+'/g) ?? [];
    assert.equal(primaryLabels.length, 6);

    // Exported EXAMS_DROPDOWN_ITEMS has exact 4 graduated entries: IELTS, OET Healthcare, Career & Interviews, O-Level & Board
    const examsMatch = topbar.match(
      /export const EXAMS_DROPDOWN_ITEMS:\s*DomainDropdownItem\[\]\s*=\s*\[([\s\S]*?)\];/
    );
    assert.ok(examsMatch, 'Topbar.tsx must export EXAMS_DROPDOWN_ITEMS');
    const examsBlock = examsMatch[1]!;

    const itemLabels = [
      ...examsBlock.matchAll(/label:\s*'([^']+)'/g),
    ].map((m) => m[1]);
    const itemHrefs = [
      ...examsBlock.matchAll(/href:\s*'([^']+)'/g),
    ].map((m) => m[1]);

    assert.deepEqual(itemLabels, [
      'IELTS',
      'OET Healthcare',
      'Career & Interviews',
      'O-Level & Board',
    ]);
    assert.deepEqual(itemHrefs, ['/ielts', '/oet', '/career', '/olevel']);

    // DomainDropdownKey includes 'exams' with full WAI-ARIA keyboard navigation & right-aligned menu CSS
    assert.match(
      topbar,
      /type DomainDropdownKey = 'speaking' \| 'practice' \| 'exams';/
    );
    assert.match(topbar, /handleTriggerKeyDown\('exams', event\)/);
    assert.match(topbar, /handleMenuKeyDown\('exams', event\)/);
    assert.match(topbar, /topbar-nav-pill-ielts topbar-dropdown-trigger/);
    assert.match(topbar, /topbar-dropdown-menu topbar-dropdown-menu-right/);
    assert.match(topbar, /aria-label="IELTS & Beyond"/);
    assert.match(topbar, /if \(pathname === '\/oet'\)/);
    assert.match(topbar, /if \(pathname\.startsWith\('\/oet\/simulations\/'\)\)/);
    assert.match(
      globalsCss,
      /\.topbar-dropdown-menu-right\s*\{\s*left:\s*auto;\s*right:\s*0;\s*\}/
    );
  });

  it('Test 2 — Sidebar Exam Mastery & MobileBottomNav Parity', () => {
    const sidebar = readRepoFile('src/components/layout/Sidebar.tsx');
    const mobileNav = readRepoFile('src/components/layout/MobileBottomNav.tsx');

    // Sidebar Exam Mastery places IELTS Prep first, OET Healthcare second, and Career & Interviews third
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

    // MobileBottomNav preserves exact 5 tabs and highlights active state across /ielts, /oet, /career, and /olevel
    const tabLabels = [
      ...mobileNav.matchAll(/label:\s*'([^']+)'/g),
    ].map((m) => m[1]);
    assert.deepEqual(tabLabels, ['Today', 'Units', 'Speak', 'Practice', 'IELTS']);
    assert.match(
      mobileNav,
      /pathname\.startsWith\('\/ielts'\)\s*\|\|\s*pathname\.startsWith\('\/oet'\)\s*\|\|\s*pathname\.startsWith\('\/career'\)\s*\|\|\s*pathname\.startsWith\('\/olevel'\)/
    );
  });

  it('Test 3 — Stealth-Route Rollout Law Enforcement for Upcoming Unbuilt Verticals (PTE & Duolingo) & Clutter-Free Entry Surfaces', () => {
    const surfaces = [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ];

    const forbiddenUnbuiltVerticalRe =
      /\/pte\b|\/duolingo\b|Duolingo\s+English|PTE\s+Academic|Coming\s+Soon/i;

    for (const relPath of surfaces) {
      const src = readRepoFile(relPath);
      assert.doesNotMatch(
        src,
        forbiddenUnbuiltVerticalRe,
        `Unbuilt roadmap vertical leaked prematurely in ${relPath}`
      );
    }

    for (const entryPath of [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/learning-path/LearningPathClient.tsx',
      'src/app/(auth)/login/page.tsx',
    ]) {
      assert.doesNotMatch(
        readRepoFile(entryPath),
        /\/career\b|Career\s*&\s*Interviews|\/olevel\b|\/board-prep\b|O-Level/i,
        `Entry clutter contract breached: ${entryPath} must remain free of /career and /olevel banners`
      );
    }

    // Zero Cobalt or purple tokens introduced into Topbar, Sidebar, or MobileBottomNav
    const forbiddenColorRe =
      /#1D4ED8|#2563EB|#3B82F6|--cobalt-|\bcobalt\b|#9333EA|#FAF5FF|#581C87|#D8B4FE/i;
    for (const relPath of [
      'src/components/layout/Topbar.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/layout/MobileBottomNav.tsx',
    ]) {
      assert.doesNotMatch(
        readRepoFile(relPath),
        forbiddenColorRe,
        `Forbidden Cobalt/purple token found in ${relPath}`
      );
    }
  });

  it('Test 4 — End-to-End OET Healthcare Graduation Completeness Audit (44/44 Lessons, 12 Dossiers / 144 Pairs, 6 Arena Modes, RLS Migration, Middleware & 3/24 Tours)', () => {
    // 1. All 44 O1–O6 skill lessons authored
    assert.equal(Object.keys(OET_AUTHORED_LESSONS_BY_ID).length, 44);
    for (const mod of OET_MODULE_CATALOG) {
      for (const lesson of mod.lessons ?? []) {
        assert.equal(lesson.contentStatus, 'authored');
      }
      for (const dossier of mod.specialtyDossiers ?? []) {
        assert.equal(dossier.contentStatus, 'authored');
      }
      for (const slot of mod.mockSlots ?? []) {
        assert.equal(slot.contentStatus, 'authored');
      }
    }

    const o7 = OET_MODULE_CATALOG.find((m) => m.id === 'o7');
    const o8 = OET_MODULE_CATALOG.find((m) => m.id === 'o8');
    assert.equal(o7?.specialtyDossiers?.length, 12);
    const totalPairs = (o7?.specialtyDossiers ?? []).reduce(
      (sum, d) => sum + d.pairs.length,
      0
    );
    assert.equal(totalPairs, 144);
    assert.equal(o8?.mockSlots?.length, 6);

    // 2. Migration 0011 & Middleware protection active
    const migrationSql = readRepoFile(
      'supabase/migrations/0011_oet_healthcare_module.sql'
    );
    assert.match(migrationSql, /CREATE TABLE IF NOT EXISTS public\.oet_preferences/);
    assert.match(migrationSql, /CREATE TABLE IF NOT EXISTS public\.oet_mock_attempts/);

    const middleware = readRepoFile('src/lib/supabase/middleware.ts');
    assert.match(middleware, /['"]\/oet['"]/);

    // 3. All 3 OET contextual tours registered in the tour registry (>= 24 total)
    assert.ok(ONBOARDING_ROUTE_KEYS.length >= 24);
    assert.equal(
      Object.keys(ONBOARDING_TOUR_REGISTRY).length,
      ONBOARDING_ROUTE_KEYS.length
    );
    assert.equal(resolveOnboardingRouteKey('/oet'), 'oet-hub');
    assert.equal(resolveOnboardingRouteKey('/oet/lessons/o1-l1'), 'oet-lesson');
    assert.equal(
      resolveOnboardingRouteKey('/oet/simulations/o8-m1'),
      'oet-simulation'
    );
    assert.equal(ONBOARDING_TOUR_REGISTRY['oet-hub'].steps.length, 4);
    assert.equal(ONBOARDING_TOUR_REGISTRY['oet-lesson'].steps.length, 4);
    assert.equal(ONBOARDING_TOUR_REGISTRY['oet-simulation'].steps.length, 4);
  });
});
