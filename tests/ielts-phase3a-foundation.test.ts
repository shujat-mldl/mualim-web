import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { CURRICULUM_BLUEPRINT } from '../curriculum/blueprint.ts';
import { loadAndValidateAuthoredIeltsModules } from '../curriculum/ielts/load-modules.ts';
import { findIeltsForbiddenTerms } from '../curriculum/ielts/schema.ts';
import { validateIeltsFullPipeline } from '../scripts/validate-ielts.ts';
import {
  computeIeltsLessonCompletionPct,
  computeIeltsWritingPaperBand,
  evaluateAdvisoryReadinessPosture,
  filterIeltsLessonForTrack,
  normalizeIeltsCompletedStages,
  roundIeltsOverallBand,
} from '../src/lib/ielts/band-math.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('IELTS Phase 3A Foundation — Band Math, Advisory Policy, Pipeline, Schema & UI Hygiene', () => {
  it('computes official IELTS 9-band half-band rounding and Writing Task 2 2:1 double weighting accurately', () => {
    // Official .125 -> .0, .25 -> .5, .625 -> .5, .75 -> next whole band boundaries
    assert.equal(roundIeltsOverallBand([6.0, 6.0, 6.0, 6.5]).overallBand, 6.0); // 6.125 -> 6.0
    assert.equal(roundIeltsOverallBand([6.0, 6.0, 6.5, 6.5]).overallBand, 6.5); // 6.25 -> 6.5
    assert.equal(roundIeltsOverallBand([6.5, 6.5, 6.5, 7.0]).overallBand, 6.5); // 6.625 -> 6.5
    assert.equal(roundIeltsOverallBand([6.5, 6.5, 7.0, 7.0]).overallBand, 7.0); // 6.75 -> 7.0
    assert.equal(roundIeltsOverallBand([7.0, 7.0, 7.5, 7.5]).overallBand, 7.5); // 7.25 -> 7.5
    assert.equal(roundIeltsOverallBand([7.5, 7.5, 8.0, 8.0]).overallBand, 8.0); // 7.75 -> 8.0

    // Writing Task 2 2:1 double weighting: (T1 + 2 * T2) / 3 rounded to nearest 0.5
    const w1 = computeIeltsWritingPaperBand(6.0, 7.5);
    assert.equal(w1.weightedRaw, 7);
    assert.equal(w1.writingBand, 7.0);

    const w2 = computeIeltsWritingPaperBand(6.5, 6.0);
    assert.equal(w2.writingBand, 6.0);

    const w3 = computeIeltsWritingPaperBand(6.5, 7.0);
    assert.equal(w3.weightedRaw, 6.8333);
    assert.equal(w3.writingBand, 7.0);
  });

  it('enforces open advisory readiness posture (hardLocked === false) and pure stage/track helpers', () => {
    const early = evaluateAdvisoryReadinessPosture(0, 24);
    assert.equal(early.tier, 'early_explorer');
    assert.equal(early.hardLocked, false);
    assert.equal(early.completionPct, 0);

    const building = evaluateAdvisoryReadinessPosture(12, 24);
    assert.equal(building.tier, 'building_foundation');
    assert.equal(building.hardLocked, false);
    assert.equal(building.completionPct, 50);

    const ready = evaluateAdvisoryReadinessPosture(24, 24);
    assert.equal(ready.tier, 'ready_post_u24');
    assert.equal(ready.hardLocked, false);
    assert.equal(ready.completionPct, 100);

    assert.deepEqual(
      normalizeIeltsCompletedStages([4, 0, 2, 2, -1, 9, 1.5]),
      [0, 2, 4]
    );
    assert.equal(computeIeltsLessonCompletionPct([0, 1, 2]), 60);
    assert.equal(computeIeltsLessonCompletionPct([0, 1, 2, 3, 4]), 100);

    assert.equal(filterIeltsLessonForTrack('both', 'academic'), true);
    assert.equal(filterIeltsLessonForTrack('both', 'general_training'), true);
    assert.equal(filterIeltsLessonForTrack('academic', 'academic'), true);
    assert.equal(
      filterIeltsLessonForTrack('academic', 'general_training'),
      false
    );
    assert.equal(
      filterIeltsLessonForTrack('general_training', 'general_training'),
      true
    );
  });

  it('passes full IELTS validation pipeline & authored M1 Lesson 1 integrity checks', () => {
    const fullReport = validateIeltsFullPipeline();
    assert.equal(
      fullReport.ok,
      true,
      `Expected validateIeltsFullPipeline() to pass, got errors:\n${fullReport.errors.join('\n')}`
    );
    assert.equal(fullReport.generatedInSync, true);

    const loaded = loadAndValidateAuthoredIeltsModules({
      unitsDir: resolve(ROOT, 'curriculum/ielts/units'),
      strictAll: false,
    });
    assert.ok(
      loaded.authoredSkillLessonCount >= 1,
      `Expected at least 1 authored IELTS skill lesson, found ${loaded.authoredSkillLessonCount}`
    );

    const m1Lesson1 = loaded.authoredLessonsById['ielts-m1-l1'];
    assert.ok(m1Lesson1, 'Expected authored lesson ielts-m1-l1');
    assert.match(
      m1Lesson1.content.eli5.urduMentalModel,
      /[\u0600-\u06FF]/,
      'eli5.urduMentalModel must contain Nastaliq Urdu script'
    );

    assert.equal(m1Lesson1.content.mastery.kind, 'orientation');
    if (m1Lesson1.content.mastery.kind === 'orientation') {
      assert.equal(m1Lesson1.content.mastery.triageItems.length, 5);
      const coreLessonMap = new Map<string, Set<string>>();
      for (const unit of CURRICULUM_BLUEPRINT) {
        coreLessonMap.set(
          unit.id,
          new Set(unit.lessons.map((lesson) => lesson.id))
        );
      }
      for (const item of m1Lesson1.content.mastery.triageItems) {
        const unitLessons = coreLessonMap.get(item.fallbackBridge.coreUnitId);
        assert.ok(
          unitLessons?.has(item.fallbackBridge.coreLessonId),
          `Invalid fallbackBridge ${item.fallbackBridge.coreUnitId}/${item.fallbackBridge.coreLessonId} on ${item.id}`
        );
      }
    }

    assert.equal(m1Lesson1.content.recall.retrievalItems.length, 3);
  });

  it('defines all 4 IELTS database tables with RLS, auth.uid() policies, and strict anon revoke in migration 0008 and database.ts', () => {
    const sql = readRepoFile('supabase/migrations/0008_ielts_module.sql');
    const dbTypes = readRepoFile('src/types/database.ts');

    const tables = [
      'ielts_preferences',
      'ielts_lesson_progress',
      'ielts_recall_items',
      'ielts_mock_attempts',
    ] as const;

    for (const table of tables) {
      assert.match(
        sql,
        new RegExp(`create\\s+table\\s+(?:if\\s+not\\s+exists\\s+)?public\\.${table}\\b`, 'i'),
        `Migration 0008 must create table public.${table}`
      );
      assert.match(
        sql,
        new RegExp(`alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`, 'i'),
        `Migration 0008 must enable RLS on public.${table}`
      );
      assert.match(
        dbTypes,
        new RegExp(`\\b${table}:\\s*\\{`),
        `src/types/database.ts must declare table ${table}`
      );
    }

    assert.match(sql, /auth\.uid\(\)\s*=\s*user_id/i);
    assert.match(sql, /revoke\s+all\s+on\s+[\s\S]*?from\s+anon\b/i);
    assert.match(sql, /grant\s+[\s\S]*?to\s+authenticated\b/i);
    assert.match(sql, /grant\s+[\s\S]*?to\s+service_role\b/i);
  });

  it('verifies IELTS navigation wiring, LearningPath top + grand finale showcase, Login marketing, M1-M8 stage themes, exact 6 Topbar pills, and zero Cobalt/forbidden terms', () => {
    const sidebar = readRepoFile('src/components/layout/Sidebar.tsx');
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const learningPath = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );
    const loginPage = readRepoFile('src/app/(auth)/login/page.tsx');
    const hubClient = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    const lessonClient = readRepoFile(
      'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx'
    );
    const globalsCss = readRepoFile('src/app/globals.css');

    assert.match(sidebar, /href:\s*'\/ielts'/);
    assert.match(learningPath, /href="\/ielts"/);
    assert.match(learningPath, /world-map-ielts-bridge-strip/);
    assert.match(learningPath, /ielts-pathway-launch-card/);
    assert.match(learningPath, /ielts-finale-feature-grid/);
    assert.doesNotMatch(
      learningPath,
      /<h3\b/,
      'LearningPathClient must not use <h3> tags (semantic heading hierarchy lock)'
    );
    assert.doesNotMatch(
      learningPath,
      /className="[^"]*roadmap-node[^"]*ielts-pathway-launch-card|className="[^"]*ielts-pathway-launch-card[^"]*roadmap-node/,
      'LearningPathClient must NOT attach .roadmap-node to the IELTS launch card'
    );

    assert.match(loginPage, /login-feature-tile-ielts/);
    const ieltsTileIdx = loginPage.indexOf('login-feature-tile-ielts');
    const visualStageIdx = loginPage.indexOf('login-visual-stage');
    const featureGridIdx = loginPage.indexOf('login-feature-grid');
    assert.ok(
      ieltsTileIdx > 0 &&
        ieltsTileIdx < visualStageIdx &&
        ieltsTileIdx < featureGridIdx,
      'login-feature-tile-ielts must appear above login-visual-stage and login-feature-grid at eye level above the fold'
    );

    // Exact 6 PRIMARY_NAV_ITEMS in Topbar.tsx including promoted IELTS link
    const navArrayMatch = topbar.match(
      /const PRIMARY_NAV_ITEMS:\s*PrimaryNavItem\[\]\s*=\s*\[([\s\S]*?)\];/
    );
    assert.ok(navArrayMatch, 'Expected PRIMARY_NAV_ITEMS array in Topbar.tsx');
    const labelMatches = navArrayMatch[1]!.match(/label:\s*'[^']+'/g) ?? [];
    assert.equal(
      labelMatches.length,
      6,
      `Topbar PRIMARY_NAV_ITEMS must have exact 6 items (including IELTS), found ${labelMatches.length}`
    );
    assert.match(navArrayMatch[1]!, /label:\s*'IELTS'/);
    assert.match(navArrayMatch[1]!, /href:\s*'\/ielts'/);

    // Distinct M1–M8 stage color-contrast themes + M8 Capstone Arena
    for (const themeClass of [
      'ielts-module-theme-m1',
      'ielts-module-theme-m2',
      'ielts-module-theme-m3',
      'ielts-module-theme-m4',
      'ielts-module-theme-m5',
      'ielts-module-theme-m6',
      'ielts-module-theme-m7',
      'ielts-module-theme-m8-capstone',
    ]) {
      assert.ok(
        hubClient.includes(themeClass),
        `IeltsHubClient.tsx must wire stage theme ${themeClass}`
      );
      assert.ok(
        globalsCss.includes(`.${themeClass}`),
        `src/app/globals.css must style .${themeClass}`
      );
    }

    const cobaltRegex = /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b/i;
    for (const [name, src] of [
      ['Topbar.tsx', topbar],
      ['LearningPathClient.tsx', learningPath],
      ['login/page.tsx', loginPage],
      ['IeltsHubClient.tsx', hubClient],
      ['IeltsLessonWorkspaceClient.tsx', lessonClient],
    ] as const) {
      assert.doesNotMatch(
        src,
        cobaltRegex,
        `${name} must contain ZERO Cobalt tokens or strings`
      );
      const forbidden = findIeltsForbiddenTerms(src);
      assert.deepEqual(
        forbidden,
        [],
        `${name} must contain ZERO forbidden terms, found: ${forbidden.join(', ')}`
      );
    }
  });
});
