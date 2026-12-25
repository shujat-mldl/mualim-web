import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave UI-UNITS-A — "All Units" Design Unification Across /ielts, /oet, and /career Hubs', () => {
  it('Test 1 — Shared "All Units" Hero Command Bar parity across /ielts, /oet, and /career hubs', () => {
    const hubs = [
      {
        name: 'IELTS',
        path: 'src/components/features/ielts/IeltsHubClient.tsx',
      },
      {
        name: 'OET',
        path: 'src/components/features/oet/OetHubClient.tsx',
      },
      {
        name: 'Career',
        path: 'src/components/features/career/CareerHubClient.tsx',
      },
    ] as const;

    for (const hub of hubs) {
      const src = readRepoFile(hub.path);
      assert.match(
        src,
        /<SpeakUpCoachAvatar\b/,
        `${hub.name} hub must render SpeakUpCoachAvatar in the compact Hero Command Bar`
      );
      assert.match(
        src,
        /viewBox="0 0 52 52"/,
        `${hub.name} hub must render the 40x40 circular SVG hero mastery ring (viewBox="0 0 52 52")`
      );
      assert.match(
        src,
        /role="progressbar"/,
        `${hub.name} hub must render an accessible hero progressbar`
      );
      assert.match(
        src,
        /'roadmap'\s*\|\s*'structured'/,
        `${hub.name} hub must support Map ('roadmap') & Syllabus ('structured') dual view modes`
      );
      assert.match(
        src,
        /<span>Map<\/span>/,
        `${hub.name} hub must render the "Map" segmented switcher pill`
      );
      assert.match(
        src,
        /<span>Syllabus<\/span>/,
        `${hub.name} hub must render the "Syllabus" segmented switcher pill`
      );
      assert.match(
        src,
        /'Expand All'/,
        `${hub.name} hub must render inline "Expand All" control`
      );
      assert.match(
        src,
        /'Collapse All'/,
        `${hub.name} hub must render inline "Collapse All" control`
      );
    }

    // Legacy heavy KPI grids and disconnected module toolbars retired from OET & Career
    const oetHub = readRepoFile('src/components/features/oet/OetHubClient.tsx');
    const careerHub = readRepoFile(
      'src/components/features/career/CareerHubClient.tsx'
    );
    assert.doesNotMatch(oetHub, /className="oet-hero-kpi-row"/);
    assert.doesNotMatch(oetHub, /className="oet-modules-toolbar"/);
    assert.doesNotMatch(careerHub, /className="career-hero-kpi-row"/);
    assert.doesNotMatch(careerHub, /className="career-modules-toolbar"/);
  });

  it('Test 2 — Signature Stage Command Accordions (52x52 SVG rings, Explore/Hide medallions, smart single-stage default & collapsed Quick-Continue)', () => {
    const ieltsHub = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    const oetHub = readRepoFile('src/components/features/oet/OetHubClient.tsx');
    const careerHub = readRepoFile(
      'src/components/features/career/CareerHubClient.tsx'
    );

    assert.match(ieltsHub, /firstIncompleteSkillModuleId/);
    assert.match(oetHub, /firstIncompleteOetModuleId/);
    assert.match(careerHub, /firstIncompleteCareerModuleId/);

    for (const [name, src] of [
      ['IELTS', ieltsHub],
      ['OET', oetHub],
      ['Career', careerHub],
    ] as const) {
      assert.match(
        src,
        /viewBox="0 0 48 48"/,
        `${name} hub must render 52x52 circular SVG Stage Mastery Rings (viewBox="0 0 48 48")`
      );
      assert.match(
        src,
        /'Explore'/,
        `${name} hub stage accordion must display "Explore" chevron medallion label`
      );
      assert.match(
        src,
        /'Hide'/,
        `${name} hub stage accordion must display "Hide" chevron medallion label`
      );
      assert.match(
        src,
        /Continue\s+Unit\s+\{(?:mod\.stageNumber|stageNum)\}/,
        `${name} hub collapsed active stage must render sibling "Continue Unit {N}" quick action`
      );
    }

    // Route stylesheets define 5px colored top borders & stage themes
    const ieltsCss = readRepoFile('src/app/(student)/ielts/ielts.css');
    const oetCss = readRepoFile('src/app/(student)/oet/oet.css');
    const careerCss = readRepoFile('src/app/(student)/career/career.css');

    assert.match(ieltsCss, /border-top:\s*5px solid var\(--ielts-stage-accent/);
    assert.match(oetCss, /border-top:\s*5px solid var\(--oet-stage-accent/);
    assert.match(
      careerCss,
      /border-top:\s*5px solid var\(--career-stage-accent/
    );
  });

  it('Test 3 — Dual Map (2-column 46x46 SVG Ring Quest Cards + 5-segment progress + STAGE MASTERY footer) & Syllabus (today-step-dots rows) parity', () => {
    const specs = [
      {
        name: 'IELTS',
        path: 'src/components/features/ielts/IeltsHubClient.tsx',
        segmentClass: 'ielts-stage-segments',
        questCardClass: 'ielts-quest-card',
      },
      {
        name: 'OET',
        path: 'src/components/features/oet/OetHubClient.tsx',
        segmentClass: 'oet-stage-segments',
        questCardClass: 'oet-quest-card',
      },
      {
        name: 'Career',
        path: 'src/components/features/career/CareerHubClient.tsx',
        segmentClass: 'career-stage-segments',
        questCardClass: 'career-quest-card',
      },
    ] as const;

    for (const spec of specs) {
      const src = readRepoFile(spec.path);
      assert.match(
        src,
        /viewBox="0 0 46 46"/,
        `${spec.name} Map view must render 46x46 circular SVG quest rings`
      );
      assert.ok(
        src.includes(spec.questCardClass),
        `${spec.name} Map view must render tactile ${spec.questCardClass} cards`
      );
      assert.ok(
        src.includes(spec.segmentClass),
        `${spec.name} Map view must render 5-segment progress bar (${spec.segmentClass})`
      );
      assert.match(
        src,
        /STAGE MASTERY/,
        `${spec.name} expanded modules must render bottom "STAGE MASTERY" footer bar`
      );
      assert.match(
        src,
        /structured-lesson-row/,
        `${spec.name} Syllabus view must render structured-lesson-row items`
      );
      assert.match(
        src,
        /today-step-dots/,
        `${spec.name} Syllabus view must render 5-dot inline today-step-dots progress indicators`
      );
      assert.match(
        src,
        /params\.set\('view',\s*'structured'\)/,
        `${spec.name} hub must sync Syllabus view mode with ?view=structured URL param`
      );
      assert.match(
        src,
        /params\.get\('view'\)\s*===\s*'structured'/,
        `${spec.name} hub must restore Syllabus view mode from URL search params`
      );
    }
  });

  it('Test 4 — Above-the-fold collapsible tool drawers and preserved Spotlight Tour landmarks & modals', () => {
    const ieltsHub = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    const oetHub = readRepoFile('src/components/features/oet/OetHubClient.tsx');
    const careerHub = readRepoFile(
      'src/components/features/career/CareerHubClient.tsx'
    );

    // Default-collapsed drawers keep M1 / O1 / C1 immediately above the fold
    assert.match(
      ieltsHub,
      /const \[triageExpanded,\s*setTriageExpanded\] = useState<boolean>\(false\);/
    );
    assert.match(
      oetHub,
      /const \[triageDrawerOpen,\s*setTriageDrawerOpen\] = useState\(false\);/
    );
    assert.match(
      oetHub,
      /const \[checkerOpen,\s*setCheckerOpen\] = useState\(false\);/
    );
    assert.match(
      careerHub,
      /const \[diagnosticDrawerOpen,\s*setDiagnosticDrawerOpen\] = useState\(false\);/
    );
    assert.match(
      careerHub,
      /const \[workbenchOpen,\s*setWorkbenchOpen\] = useState\(false\);/
    );

    // Zero feature loss: Diagnostic Triage, CV Bullet-to-STAR Analyzer, and size="lg" Modals remain wired
    assert.match(ieltsHub, /IELTS_DIAGNOSTIC_TRIAGE_ITEMS/);
    assert.match(ieltsHub, /40 live 5-stage|authoredSkillLessons\} live 5-stage/);
    assert.match(careerHub, /analyzeResumeBulletsToStar/);
    assert.equal((oetHub.match(/<Modal\s+size="lg"/g) ?? []).length, 2);
    assert.equal((careerHub.match(/<Modal\s+size="lg"/g) ?? []).length, 1);

    // All Spotlight Tour data-tour landmarks preserved across all 3 hubs
    for (const landmark of [
      'ielts-advisory-banner',
      'ielts-track-switcher',
      'ielts-module-grid',
      'ielts-spiral-bridges',
    ]) {
      assert.ok(
        ieltsHub.includes(landmark),
        `Missing IELTS Spotlight Tour landmark: ${landmark}`
      );
    }
    for (const landmark of [
      'oet-hub-hero',
      'oet-track-controls',
      'oet-diagnostic-triage',
      'oet-regulator-checker',
      'oet-modules-list',
    ]) {
      assert.ok(
        oetHub.includes(landmark),
        `Missing OET Spotlight Tour landmark: ${landmark}`
      );
    }
    for (const landmark of [
      'career-hub-hero',
      'career-track-controls',
      'career-diagnostic-intake',
      'career-bar-simulator',
      'career-modules-list',
    ]) {
      assert.ok(
        careerHub.includes(landmark),
        `Missing Career Spotlight Tour landmark: ${landmark}`
      );
    }
  });

  it('Test 5 — CSS brace balance, >= 12px typography floor, zero <h3> heading skips, and zero Cobalt/purple hex tokens', () => {
    const stylesheets = [
      'src/app/globals.css',
      'src/app/(student)/ielts/ielts.css',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
    ];

    for (const cssPath of stylesheets) {
      const css = readRepoFile(cssPath);
      const opens = (css.match(/\{/g) ?? []).length;
      const closes = (css.match(/\}/g) ?? []).length;
      assert.equal(
        opens,
        closes,
        `Unbalanced CSS braces in ${cssPath}: {=${opens} vs }=${closes}`
      );
    }

    // Zero <h3> heading skips across all 3 unified hub TSX files
    for (const tsxPath of [
      'src/components/features/ielts/IeltsHubClient.tsx',
      'src/components/features/oet/OetHubClient.tsx',
      'src/components/features/career/CareerHubClient.tsx',
    ]) {
      const tsx = readRepoFile(tsxPath);
      assert.doesNotMatch(
        tsx,
        /<h3\b/,
        `${tsxPath} must not contain <h3> heading skips`
      );
    }

    const forbiddenPaletteRe =
      /#(?:1D4ED8|2563EB|3B82F6|7C3AED|8B5CF6|9333EA)\b/i;

    for (const relPath of [
      'src/components/features/ielts/IeltsHubClient.tsx',
      'src/components/features/oet/OetHubClient.tsx',
      'src/components/features/career/CareerHubClient.tsx',
      'src/app/(student)/oet/oet.css',
      'src/app/(student)/career/career.css',
    ]) {
      assert.equal(
        forbiddenPaletteRe.test(readRepoFile(relPath)),
        false,
        `${relPath} must contain zero Cobalt/purple hex tokens`
      );
    }

    // Check Wave UI-UNITS-A block in ielts.css + full oet.css + full career.css for >= 12px floor & zero Cobalt/purple
    const ieltsCss = readRepoFile('src/app/(student)/ielts/ielts.css');
    const ieltsWaveIdx = ieltsCss.search(/Wave UI-UNITS-A/i);
    assert.ok(
      ieltsWaveIdx > 0,
      'ielts.css must contain the Wave UI-UNITS-A unified hub stylesheet section'
    );
    const ieltsWaveSlice = ieltsCss.slice(ieltsWaveIdx);
    assert.equal(
      forbiddenPaletteRe.test(ieltsWaveSlice),
      false,
      'Wave UI-UNITS-A block in ielts.css must contain zero Cobalt/purple hex tokens'
    );

    for (const [label, cssText] of [
      ['ielts.css (Wave UI-UNITS-A)', ieltsWaveSlice],
      ['oet.css', readRepoFile('src/app/(student)/oet/oet.css')],
      ['career.css', readRepoFile('src/app/(student)/career/career.css')],
    ] as const) {
      for (const m of cssText.matchAll(/font-size\s*:\s*([0-9.]+)(px|rem)/gi)) {
        const val = Number(m[1]);
        const unit = (m[2] ?? '').toLowerCase();
        if (unit === 'px') {
          assert.ok(val >= 12, `Sub-12px font-size in ${label}: ${m[0]}`);
        } else if (unit === 'rem') {
          assert.ok(val >= 0.75, `Sub-0.75rem font-size in ${label}: ${m[0]}`);
        }
      }
    }
  });
});
