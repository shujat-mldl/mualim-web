import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave UI-UNITS-B — "Units" Sub-Page Unification Across All 9 IELTS, OET & Career Lesson, Simulation & Vault Pages', () => {
  it('Test 1 — Unified "Units" .lesson-stage-header across all 3 Lesson Workspaces (IELTS, OET, Career)', () => {
    const workspaces = [
      {
        name: 'IELTS',
        path: 'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx',
      },
      {
        name: 'OET',
        path: 'src/components/features/oet/OetLessonWorkspaceClient.tsx',
      },
      {
        name: 'Career',
        path: 'src/components/features/career/CareerLessonWorkspaceClient.tsx',
      },
    ] as const;

    for (const ws of workspaces) {
      const src = readRepoFile(ws.path);
      assert.match(
        src,
        /className="lesson-stage-header"/,
        `${ws.name} lesson workspace must render crisp daylight .lesson-stage-header`
      );
      assert.match(
        src,
        /className="lesson-node-link"/,
        `${ws.name} lesson workspace must render rounded .lesson-node-link back-pill`
      );
      assert.match(
        src,
        /className="lesson-stage-heading"/,
        `${ws.name} lesson workspace must render <h1 className="lesson-stage-heading">`
      );
      assert.match(
        src,
        /badge-stage-prominent/,
        `${ws.name} lesson workspace must render .badge-stage-prominent module pill`
      );
      assert.match(
        src,
        /getProgressTone\(/,
        `${ws.name} lesson workspace must use dynamic getProgressTone completion pills`
      );
      assert.match(
        src,
        /of 5 Stages Completed/,
        `${ws.name} lesson workspace must display "{N} of 5 Stages Completed" badge`
      );
    }

    // Legacy dark banners removed from OET and Career lesson workspaces
    const oetLesson = readRepoFile(
      'src/components/features/oet/OetLessonWorkspaceClient.tsx'
    );
    const careerLesson = readRepoFile(
      'src/components/features/career/CareerLessonWorkspaceClient.tsx'
    );
    assert.doesNotMatch(oetLesson, /className="oet-hero-banner"/);
    assert.doesNotMatch(careerLesson, /className="career-hero-banner"/);
  });

  it('Test 2 — Signature Connected Filament 5-Stage Orb Stepper across all 3 Lesson Workspaces', () => {
    const steppers = [
      {
        name: 'IELTS',
        path: 'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx',
        tour: 'ielts-five-stage-stepper',
      },
      {
        name: 'OET',
        path: 'src/components/features/oet/OetLessonWorkspaceClient.tsx',
        tour: 'oet-lesson-stepper',
      },
      {
        name: 'Career',
        path: 'src/components/features/career/CareerLessonWorkspaceClient.tsx',
        tour: 'career-lesson-stepper',
      },
    ] as const;

    for (const s of steppers) {
      const src = readRepoFile(s.path);
      assert.match(
        src,
        /stepper stepper-connected/,
        `${s.name} workspace must render .stepper.stepper-connected`
      );
      assert.match(
        src,
        /className="stepper-filament-track"/,
        `${s.name} workspace must render .stepper-filament-track`
      );
      assert.match(
        src,
        /className="stepper-filament-fill"/,
        `${s.name} workspace must render .stepper-filament-fill`
      );
      assert.match(
        src,
        /step-btn step-node-btn/,
        `${s.name} workspace must render .step-btn.step-node-btn stage buttons`
      );
      assert.match(
        src,
        /step-node-orb/,
        `${s.name} workspace must render 38x38 circular .step-node-orb indicators`
      );
      assert.match(
        src,
        /'✓ Done'/,
        `${s.name} workspace stepper must display '✓ Done' status label when completed`
      );
      assert.ok(
        src.includes(`data-tour="${s.tour}"`),
        `${s.name} workspace must preserve data-tour="${s.tour}"`
      );
      assert.match(
        src,
        /ArrowRight/,
        `${s.name} workspace stepper must support ArrowRight/ArrowLeft/Home/End keyboard navigation`
      );
    }
  });

  it('Test 3 — Daylight "Units" Command Headers across all 6 Simulation & Spaced Recall Vault Sub-Pages', () => {
    const sixPages = [
      'src/components/features/ielts/IeltsRecallVaultClient.tsx',
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx',
      'src/components/features/oet/OetRecallVaultClient.tsx',
      'src/components/features/oet/OetMockSimulatorClient.tsx',
      'src/components/features/career/CareerRecallVaultClient.tsx',
      'src/components/features/career/CareerHiringLoopSimulatorClient.tsx',
    ];

    for (const pagePath of sixPages) {
      const src = readRepoFile(pagePath);
      assert.match(
        src,
        /className="lesson-node-link"/,
        `${pagePath} must render unified .lesson-node-link top back-pill`
      );
      assert.match(
        src,
        /<SpeakUpCoachAvatar\b/,
        `${pagePath} must render <SpeakUpCoachAvatar /> identity`
      );
    }

    // OET & Career Recall Vaults use circular 44x44 SVG retention rings & retire dark hero walls
    const oetVault = readRepoFile(
      'src/components/features/oet/OetRecallVaultClient.tsx'
    );
    const oetMock = readRepoFile(
      'src/components/features/oet/OetMockSimulatorClient.tsx'
    );
    const careerVault = readRepoFile(
      'src/components/features/career/CareerRecallVaultClient.tsx'
    );
    const careerLoop = readRepoFile(
      'src/components/features/career/CareerHiringLoopSimulatorClient.tsx'
    );

    assert.match(oetVault, /viewBox="0 0 52 52"/);
    assert.match(oetVault, /oet-vault-kpi-ribbon/);
    assert.doesNotMatch(oetVault, /className="oet-hero-banner"/);
    assert.doesNotMatch(oetMock, /className="oet-hero-banner"/);
    assert.match(oetMock, /oet-sim-clock-box is-daylight/);

    assert.match(careerVault, /viewBox="0 0 52 52"/);
    assert.match(careerVault, /career-vault-kpi-ribbon/);
    assert.doesNotMatch(careerVault, /className="career-hero-banner"/);
    assert.doesNotMatch(careerVault, /className="career-hero-kpi-row"/);
    assert.doesNotMatch(careerLoop, /className="career-hero-banner"/);
    assert.match(careerLoop, /career-sim-clock-box is-daylight/);

    // IELTS Recall & Mock preserve strict E2E bounding-box & child-selector contracts
    const ieltsVault = readRepoFile(
      'src/components/features/ielts/IeltsRecallVaultClient.tsx'
    );
    const ieltsMock = readRepoFile(
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx'
    );
    assert.match(ieltsVault, /className="mualim-card ielts-vault-unified-card"/);
    assert.match(ieltsVault, /className="ielts-vault-header-top"/);
    assert.match(ieltsMock, /className="ielts-mock-header-main"/);
  });

  it('Test 4 — Preserved Spotlight Tour landmarks & deep domain wiring across all 9 sub-pages', () => {
    const ieltsLesson = readRepoFile(
      'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx'
    );
    const ieltsVault = readRepoFile(
      'src/components/features/ielts/IeltsRecallVaultClient.tsx'
    );
    const ieltsMock = readRepoFile(
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx'
    );
    const oetLesson = readRepoFile(
      'src/components/features/oet/OetLessonWorkspaceClient.tsx'
    );
    const oetVault = readRepoFile(
      'src/components/features/oet/OetRecallVaultClient.tsx'
    );
    const oetMock = readRepoFile(
      'src/components/features/oet/OetMockSimulatorClient.tsx'
    );
    const careerLesson = readRepoFile(
      'src/components/features/career/CareerLessonWorkspaceClient.tsx'
    );
    const careerVault = readRepoFile(
      'src/components/features/career/CareerRecallVaultClient.tsx'
    );
    const careerLoop = readRepoFile(
      'src/components/features/career/CareerHiringLoopSimulatorClient.tsx'
    );

    for (const landmark of [
      'ielts-five-stage-stepper',
      'ielts-lesson-bridges',
      'ielts-eli5-card',
      'ielts-mastery-stage',
      'ielts-recall-stage',
    ]) {
      assert.ok(
        ieltsLesson.includes(landmark),
        `IeltsLessonWorkspaceClient must preserve data-tour="${landmark}"`
      );
    }
    assert.ok(
      (ieltsLesson.match(/urduSupport=\{urduSupport\}/g) ?? []).length >= 4,
      'IeltsLessonWorkspaceClient must continue passing urduSupport={urduSupport} to all 4 studios'
    );

    for (const landmark of [
      'ielts-sim-header',
      'ielts-sim-papers',
      'ielts-sim-workspace',
      'ielts-sim-scorecard',
    ]) {
      assert.ok(
        ieltsVault.includes(landmark),
        `IeltsRecallVaultClient must preserve data-tour="${landmark}"`
      );
      assert.ok(
        ieltsMock.includes(landmark),
        `IeltsMockSimulatorClient must preserve data-tour="${landmark}"`
      );
    }

    assert.ok(oetLesson.includes('oet-stage-workspace'));
    for (const landmark of ['oet-sim-header', 'oet-sim-nav', 'oet-sim-workspace']) {
      assert.ok(oetVault.includes(landmark));
      assert.ok(oetMock.includes(landmark));
    }

    assert.ok(careerLesson.includes('career-stage-workspace'));
    assert.ok(careerLesson.includes('evaluateCareerSpokenPitch'));
    for (const landmark of [
      'career-sim-header',
      'career-sim-nav',
      'career-sim-workspace',
    ]) {
      assert.ok(careerVault.includes(landmark));
      assert.ok(careerLoop.includes(landmark));
    }
    assert.ok(careerLoop.includes('crossRoundDuplicateReport'));
  });

  it('Test 5 — CSS brace balance, >= 12px floor, zero <h3> heading skips in OET/Career sub-pages & zero Cobalt/purple palette tokens', () => {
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

    const forbiddenPaletteRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;

    const allNineTsx = [
      'src/components/features/ielts/IeltsLessonWorkspaceClient.tsx',
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx',
      'src/components/features/ielts/IeltsRecallVaultClient.tsx',
      'src/components/features/oet/OetLessonWorkspaceClient.tsx',
      'src/components/features/oet/OetMockSimulatorClient.tsx',
      'src/components/features/oet/OetRecallVaultClient.tsx',
      'src/components/features/career/CareerLessonWorkspaceClient.tsx',
      'src/components/features/career/CareerHiringLoopSimulatorClient.tsx',
      'src/components/features/career/CareerRecallVaultClient.tsx',
    ];

    for (const tsxPath of allNineTsx) {
      const src = readRepoFile(tsxPath);
      assert.equal(
        forbiddenPaletteRe.test(src),
        false,
        `${tsxPath} must contain zero Cobalt/purple hex tokens`
      );
    }

    // Zero <h3> heading skips across all 6 OET & Career sub-page clients
    for (const tsxPath of allNineTsx.slice(3)) {
      const src = readRepoFile(tsxPath);
      assert.doesNotMatch(
        src,
        /<h3\b/i,
        `${tsxPath} must contain zero <h3> heading skips`
      );
    }

    // Check Wave UI-UNITS-B block in ielts.css + full oet.css + full career.css
    const ieltsCss = readRepoFile('src/app/(student)/ielts/ielts.css');
    const waveBIdx = ieltsCss.search(/Wave UI-UNITS-B/i);
    assert.ok(
      waveBIdx > 0,
      'ielts.css must contain the Wave UI-UNITS-B stylesheet section'
    );
    const ieltsWaveBSlice = ieltsCss.slice(waveBIdx);

    for (const [label, cssText] of [
      ['ielts.css (Wave UI-UNITS-B)', ieltsWaveBSlice],
      ['oet.css', readRepoFile('src/app/(student)/oet/oet.css')],
      ['career.css', readRepoFile('src/app/(student)/career/career.css')],
    ] as const) {
      assert.equal(
        forbiddenPaletteRe.test(cssText),
        false,
        `${label} must contain zero Cobalt/purple hex tokens`
      );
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
