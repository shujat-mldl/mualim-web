import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  ONBOARDING_ROUTE_KEYS,
  ONBOARDING_TOUR_REGISTRY,
} from '../src/lib/onboarding/tour-registry.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave UI-CLICKUP-POLISH — All 6 ClickUp Mualim UI/UX Remediation Tasks Across 4 Verticals', () => {
  it('Test 1 (z8rctf8n32 & z8rctf8myt) — Decluttered Hero Command Bars across O-Level, OET, Career & IELTS with zero awkward Start/Baseline pills and human-readable Unit focus', () => {
    const hubs = [
      {
        name: 'O-Level',
        path: 'src/components/features/olevel/OlevelHubClient.tsx',
        heroRe: /<header className="olevel-hero-banner"[\s\S]*?<\/header>/,
        focusRe: /Unit \{nextLessonModuleNumber\} · \{nextLessonTitle\}/,
      },
      {
        name: 'OET',
        path: 'src/components/features/oet/OetHubClient.tsx',
        heroRe: /<header className="oet-hero-banner"[\s\S]*?<\/header>/,
        focusRe: /Unit \{nextOetStageNumber\} · \{nextOetLessonTitle\}/,
      },
      {
        name: 'Career',
        path: 'src/components/features/career/CareerHubClient.tsx',
        heroRe: /<section[\s\S]*?className="career-hero-banner"[\s\S]*?<\/section>/,
        focusRe: /Unit \{nextCareerStageNumber\} · \{nextCareerLessonTitle\}/,
      },
      {
        name: 'IELTS',
        path: 'src/components/features/ielts/IeltsHubClient.tsx',
        heroRe: /<section className="ielts-hero">[\s\S]*?<\/section>/,
        focusRe: /Unit \{nextIeltsUnitNumber\} · \{nextIeltsLessonTitle\}/,
      },
    ] as const;

    for (const hub of hubs) {
      const src = readRepoFile(hub.path);
      const hero = src.match(hub.heroRe)?.[0] ?? '';
      assert.ok(hero.length > 0, `${hub.name} hero banner must exist`);
      assert.doesNotMatch(
        hero,
        /world-ielts-hero-pill/,
        `${hub.name} hero must remove awkward Start/Continue pill`
      );
      assert.doesNotMatch(
        hero,
        /hero-ghost-action-pill/,
        `${hub.name} hero must remove awkward inline Baseline button`
      );
      assert.match(
        hero,
        hub.focusRe,
        `${hub.name} hero must render human-readable Unit + Lesson title focus`
      );
      assert.match(hero, /viewBox="0 0 52 52"/);
      assert.match(hero, /<span>Map<\/span>/);
      assert.match(hero, /<span>Syllabus<\/span>/);
    }
  });

  it('Test 2 (z8rctf8mzx) — Refined 24x24 Non-Overlapping Select Chevron & Teal Focus Rings across all 4 vertical stylesheets', () => {
    const cssTargets = [
      {
        name: 'olevel.css',
        path: 'src/app/(student)/olevel/olevel.css',
        wrap: '.olevel-select-wrap',
      },
      {
        name: 'oet.css',
        path: 'src/app/(student)/oet/oet.css',
        wrap: '.oet-select-wrap',
      },
      {
        name: 'career.css',
        path: 'src/app/(student)/career/career.css',
        wrap: '.career-select-wrap',
      },
      {
        name: 'ielts.css',
        path: 'src/app/(student)/ielts/ielts.css',
        wrap: '.ielts-select-wrap',
      },
    ] as const;

    for (const target of cssTargets) {
      const css = readRepoFile(target.path);
      const waveIdx = css.indexOf('WAVE UI-CLICKUP-POLISH');
      assert.ok(waveIdx > 0, `${target.name} missing WAVE UI-CLICKUP-POLISH block`);
      const block = css.slice(waveIdx);

      assert.match(block, /appearance:\s*none;/);
      assert.match(block, /padding:\s*6px 40px 6px/);
      assert.match(
        block,
        new RegExp(
          `\\${target.wrap}\\s+\\.select-chevron-badge\\s*\\{[\\s\\S]*?width:\\s*24px;[\\s\\S]*?height:\\s*24px;[\\s\\S]*?right:\\s*7px;`
        )
      );
      assert.match(block, /box-shadow:\s*0 0 0 3px rgba\(15, 118, 110, 0\.2\);/);
    }
  });

  it('Test 3 (z8rctf8mzu) — Zero user-facing Wave / OB1–OB8 / O1–O8 / C1–C8 / M1–M8 / raw EG-code jargon across UI and all 30 Spotlight Tours', () => {
    const uiFiles = [
      'src/components/features/olevel/OlevelHubClient.tsx',
      'src/components/features/olevel/OlevelLessonWorkspaceClient.tsx',
      'src/components/features/olevel/OlevelMockSimulatorClient.tsx',
      'src/components/features/olevel/OlevelRecallVaultClient.tsx',
      'src/components/features/olevel/OlevelPaper1ReadingSummaryStudio.tsx',
      'src/components/features/olevel/OlevelPaper2WritingCompositionStudio.tsx',
      'src/components/features/olevel/OlevelBoardOralMasteryStudio.tsx',
      'src/components/features/oet/OetHubClient.tsx',
      'src/components/features/oet/OetLessonWorkspaceClient.tsx',
      'src/components/features/oet/OetMockSimulatorClient.tsx',
      'src/components/features/oet/OetRecallVaultClient.tsx',
      'src/components/features/oet/OetConsultationListeningStudio.tsx',
      'src/components/features/career/CareerHubClient.tsx',
      'src/components/features/career/CareerLessonWorkspaceClient.tsx',
      'src/components/features/career/CareerHiringLoopSimulatorClient.tsx',
      'src/components/features/career/CareerRecallVaultClient.tsx',
      'src/components/features/ielts/IeltsHubClient.tsx',
      'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx',
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx',
      'src/components/features/ielts/IeltsRecallVaultClient.tsx',
    ];

    const forbiddenJargonRe =
      /Wave OB-|Wave OET-|Wave CAR-|Scheduled for (?:Delivery )?Wave|Preview Wave|\(OB1–OB8\)|\(O1–O8\)|\(C1–C8\)|\(M1–M8\)|\[EG-OB-\d+\]|\(EG-OET-\d+\)|C8-M1 ·|O8-M1 ·|OB8 Arena|C8 Arena|O8 Arena|M8 Arena/;

    for (const rel of uiFiles) {
      assert.doesNotMatch(
        readRepoFile(rel),
        forbiddenJargonRe,
        `Internal code jargon leaked in ${rel}`
      );
    }

    // All 30 Spotlight Tours remain jargon-clean & preserve strict 40..130-char body brevity
    assert.equal(ONBOARDING_ROUTE_KEYS.length, 30);
    const tourForbiddenRe =
      /\b(?:OB1–OB8|OB1–OB6|OB7|OB8|OB8-M1|O1–O8|O1–O6|O7|O8-M1|O8-M2|C1–C8|C1–C6|C7|C8-M1|M1–M8|M1–M6|M7|M8|EG-OB|EG-OET|EG-CAR)\b/;
    for (const key of ONBOARDING_ROUTE_KEYS) {
      const tour = ONBOARDING_TOUR_REGISTRY[key];
      assert.doesNotMatch(tour.tourTitle, tourForbiddenRe, `Jargon in ${key}.tourTitle`);
      assert.doesNotMatch(tour.tourBadge, tourForbiddenRe, `Jargon in ${key}.tourBadge`);
      for (const step of tour.steps) {
        const len = step.body.trim().length;
        assert.ok(
          len >= 40 && len <= 130,
          `${key}:${step.id} body length ${len} out of 40..130 window`
        );
        for (const field of [step.eyebrow, step.title, step.body, step.tryItHint, ...step.highlights]) {
          assert.doesNotMatch(
            field,
            tourForbiddenRe,
            `Internal code jargon leaked in tour ${key}:${step.id} -> "${field}"`
          );
        }
      }
    }
  });

  it('Test 4 (z8rctf8mzc) — Full-Page New-Tab Dossier Routes across all 4 verticals with zero nested Dossier modals in Career, OET & O-Level hubs', () => {
    const dossierRoutes = [
      {
        page: 'src/app/(student)/career/dossiers/[dossierId]/page.tsx',
        client: 'src/components/features/career/CareerDossierPageClient.tsx',
        hub: 'src/components/features/career/CareerHubClient.tsx',
        hrefPrefix: '/career/dossiers/',
        expectedHubLgModals: 1,
      },
      {
        page: 'src/app/(student)/oet/dossiers/[dossierId]/page.tsx',
        client: 'src/components/features/oet/OetDossierPageClient.tsx',
        hub: 'src/components/features/oet/OetHubClient.tsx',
        hrefPrefix: '/oet/dossiers/',
        expectedHubLgModals: 2,
      },
      {
        page: 'src/app/(student)/olevel/dossiers/[dossierId]/page.tsx',
        client: 'src/components/features/olevel/OlevelDossierPageClient.tsx',
        hub: 'src/components/features/olevel/OlevelHubClient.tsx',
        hrefPrefix: '/olevel/dossiers/',
        expectedHubLgModals: 1,
      },
      {
        page: 'src/app/(student)/ielts/dossiers/[dossierId]/page.tsx',
        client: 'src/components/features/ielts/IeltsDossierPageClient.tsx',
        hub: 'src/components/features/ielts/IeltsHubClient.tsx',
        hrefPrefix: '/ielts/dossiers/',
        expectedHubLgModals: null,
      },
    ] as const;

    for (const r of dossierRoutes) {
      const pageSrc = readRepoFile(r.page);
      const clientSrc = readRepoFile(r.client);
      const hubSrc = readRepoFile(r.hub);

      assert.match(pageSrc, /export const dynamic = 'force-dynamic';/);
      assert.match(pageSrc, /notFound\(\)/);
      assert.match(clientSrc, /className="lesson-node-link"/);
      assert.match(clientSrc, /<SpeakUpCoachAvatar\b/);
      assert.match(clientSrc, /speakEnglishText/);
      assert.doesNotMatch(clientSrc, /<h3[\s>]/i);

      assert.ok(
        hubSrc.includes(r.hrefPrefix),
        `${r.hub} must link to ${r.hrefPrefix}`
      );
      assert.match(
        hubSrc,
        /target="_blank"[\s\S]*?rel="noopener noreferrer"/,
        `${r.hub} must open dossiers in a separate tab cleanly`
      );
      if (r.expectedHubLgModals !== null) {
        assert.equal(
          (hubSrc.match(/<Modal\s+size="lg"/g) ?? []).length,
          r.expectedHubLgModals,
          `${r.hub} must retire its nested Dossier modal`
        );
      }
    }
  });

  it('Test 5 (z8rctf8myr) — Top-Heading + Bottom-Controls 2-Row Simulation & Recall Command Banners across all 4 verticals', () => {
    const bannerSpecs = [
      {
        css: 'src/app/(student)/ielts/ielts.css',
        selector: /\.ielts-mock-header-main,\s*\.ielts-vault-header-top\s*\{[\s\S]*?flex-direction:\s*column;[\s\S]*?align-items:\s*stretch;/,
      },
      {
        css: 'src/app/(student)/oet/oet.css',
        selector: /\.oet-sim-command-top\s*\{[\s\S]*?flex-direction:\s*column;[\s\S]*?align-items:\s*stretch;/,
      },
      {
        css: 'src/app/(student)/career/career.css',
        selector: /\.career-sim-command-top\s*\{[\s\S]*?flex-direction:\s*column;[\s\S]*?align-items:\s*stretch;/,
      },
      {
        css: 'src/app/(student)/olevel/olevel.css',
        selector: /\.olevel-vault-header-main\s*\{[\s\S]*?flex-direction:\s*column;[\s\S]*?align-items:\s*stretch;/,
      },
    ] as const;

    for (const spec of bannerSpecs) {
      const css = readRepoFile(spec.css);
      const waveSlice = css.slice(css.indexOf('WAVE UI-CLICKUP-POLISH'));
      assert.match(waveSlice, spec.selector, `${spec.css} must stack simulation/recall banners top-heading over bottom-controls`);
      assert.match(waveSlice, /border-top:\s*1px solid rgba\(15, 118, 110, 0\.14\);/);
    }
  });

  it('Test 6 — Balanced Braces Across All 5 Stylesheets, globals.css Budget, >= 12px Floor, Zero <h3> Skips & Zero Cobalt/Purple Tokens', () => {
    const stylesheets = [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
      'src/app/(student)/olevel/olevel.css',
    ];
    for (const cssPath of stylesheets) {
      const css = readRepoFile(cssPath);
      const opens = (css.match(/\{/g) ?? []).length;
      const closes = (css.match(/\}/g) ?? []).length;
      assert.equal(opens, closes, `Unbalanced braces in ${cssPath}`);
    }

    const globalsLines = readRepoFile('src/app/globals.css').split('\n').length;
    assert.ok(globalsLines < 14450, `globals.css exceeded 14,450 lines (${globalsLines})`);

    const forbiddenColorRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;

    for (const cssPath of stylesheets.slice(1)) {
      const css = readRepoFile(cssPath);
      const waveSlice = css.slice(css.indexOf('WAVE UI-CLICKUP-POLISH'));
      assert.doesNotMatch(waveSlice, forbiddenColorRe, `Forbidden hex in ${cssPath}`);
      for (const m of waveSlice.matchAll(/font-size\s*:\s*([0-9.]+)(px|rem)/gi)) {
        const val = Number(m[1]);
        const unit = (m[2] ?? '').toLowerCase();
        if (unit === 'px') assert.ok(val >= 12, `Sub-12px font in ${cssPath}: ${m[0]}`);
        if (unit === 'rem') assert.ok(val >= 0.75, `Sub-0.75rem font in ${cssPath}: ${m[0]}`);
      }
    }

    for (const clientPath of [
      'src/components/features/career/CareerDossierPageClient.tsx',
      'src/components/features/oet/OetDossierPageClient.tsx',
      'src/components/features/olevel/OlevelDossierPageClient.tsx',
      'src/components/features/ielts/IeltsDossierPageClient.tsx',
    ]) {
      const src = readRepoFile(clientPath);
      assert.doesNotMatch(src, /<h3[\s>]/i, `Forbidden <h3> in ${clientPath}`);
      assert.doesNotMatch(src, forbiddenColorRe, `Forbidden hex in ${clientPath}`);
      assert.doesNotMatch(src, /\bPrompt\b/, `Forbidden Prompt jargon in ${clientPath}`);
    }
  });
});
