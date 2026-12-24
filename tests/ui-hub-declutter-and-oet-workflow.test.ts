import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave UI-HUB-DECLUTTER — Minimalist Hero Command Bars (SS1–SS3) & In-Workflow OET Study Prescription + Score Verifier (SS4)', () => {
  it('Test 1 (SS1–SS3) — Decluttered 2-line Hero Command Bars across OET, IELTS, and Career with single solid-gold CTA & conditional ghost baseline pill', () => {
    const oetHub = readRepoFile('src/components/features/oet/OetHubClient.tsx');
    const ieltsHub = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    const careerHub = readRepoFile(
      'src/components/features/career/CareerHubClient.tsx'
    );

    // OET Hero: no uppercase eyebrow crest above <h1>, concise title, no studentFirstName in focus row, single gold CTA + conditional ghost baseline
    const oetHeroSlice =
      oetHub.match(
        /<header className="oet-hero-banner"[\s\S]*?<\/header>/
      )?.[0] ?? '';
    assert.ok(oetHeroSlice.length > 0, 'OET hero banner must exist');
    assert.doesNotMatch(oetHeroSlice, /oet-gold-crest/);
    assert.match(oetHeroSlice, /<h1 className="oet-hero-title">OET Healthcare Studio<\/h1>/);
    assert.doesNotMatch(oetHeroSlice, /studentFirstName/);
    assert.equal(
      (oetHeroSlice.match(/className="world-ielts-hero-pill"/g) ?? []).length,
      1,
      'OET hero must render strictly ONE solid-gold primary CTA pill'
    );
    assert.match(
      oetHeroSlice,
      /!triageCompletedAt && !liveTriageEval[\s\S]*?className="hero-ghost-action-pill"/
    );

    // Career Hero: no uppercase eyebrow crest above <h1>, concise title, no studentFirstName in focus row, single gold CTA + conditional ghost baseline
    const careerHeroSlice =
      careerHub.match(
        /<section[\s\S]*?className="career-hero-banner"[\s\S]*?<\/section>/
      )?.[0] ?? '';
    assert.ok(careerHeroSlice.length > 0, 'Career hero banner must exist');
    assert.doesNotMatch(careerHeroSlice, /career-gold-crest/);
    assert.match(
      careerHeroSlice,
      /<h1 className="career-hero-title">\s*Career &amp; Interview Studio\s*<\/h1>/
    );
    assert.doesNotMatch(careerHeroSlice, /studentFirstName/);
    assert.equal(
      (careerHeroSlice.match(/className="world-ielts-hero-pill"/g) ?? []).length,
      1,
      'Career hero must render strictly ONE solid-gold primary CTA pill'
    );
    assert.match(
      careerHeroSlice,
      /!diagnosticCompletedAt && !diagnosticEvaluation[\s\S]*?className="hero-ghost-action-pill"/
    );

    // IELTS Hero: zero eyebrow badges above <h1>, single solid-gold CTA + conditional ghost baseline, open-access copy inside right .world-map-overall-box
    const ieltsHeroSlice =
      ieltsHub.match(
        /<section className="ielts-hero">[\s\S]*?<\/section>/
      )?.[0] ?? '';
    assert.ok(ieltsHeroSlice.length > 0, 'IELTS hero section must exist');
    const beforeIeltsH1 = ieltsHeroSlice.slice(
      0,
      ieltsHeroSlice.indexOf('<h1 className="ielts-hero-title">')
    );
    assert.doesNotMatch(
      beforeIeltsH1,
      /ielts-hero-badges|Band 6\.0/,
      'IELTS hero must not render eyebrow badges above <h1>'
    );
    assert.equal(
      (ieltsHeroSlice.match(/className="world-ielts-hero-pill"/g) ?? []).length,
      1,
      'IELTS hero must render strictly ONE solid-gold primary CTA pill'
    );
    assert.match(
      ieltsHeroSlice,
      /!triageEvaluation && !triageCompletedAt[\s\S]*?className="hero-ghost-action-pill"/
    );
    const ieltsOverallBox =
      ieltsHeroSlice.match(
        /<div className="world-map-overall-box">[\s\S]*?<div\s+className="progress-track"/
      )?.[0] ?? '';
    assert.match(ieltsOverallBox, /data-tour="ielts-advisory-banner"/);
    assert.match(ieltsOverallBox, /100% Open Access — Nothing Is Locked/);
    assert.match(ieltsOverallBox, /live 5-stage/);
  });

  it('Test 2 (SS4) — OET Regulator Score & Clubbing Verifier co-located with Regulator Selector + mirrored in Stage 8; Study Prescription moved into Guided Path Bar above O1–O8', () => {
    const oetHub = readRepoFile('src/components/features/oet/OetHubClient.tsx');

    // Score & Clubbing Verifier co-located inside .oet-compact-reg-group alongside <select id="oetRegulatorSelect">
    const controlsSection =
      oetHub.match(
        /<section className="oet-controls-card is-compact"[\s\S]*?<\/section>/
      )?.[0] ?? '';
    assert.ok(controlsSection.length > 0);
    assert.match(
      controlsSection,
      /className="oet-compact-reg-group"[\s\S]*?id="oetRegulatorSelect"[\s\S]*?data-tour="oet-regulator-checker"/
    );
    assert.match(controlsSection, /id="oet-score-checker-panel"/);
    assert.match(controlsSection, /className="oet-regulator-live-strip"/);

    // Study Prescription decoupled completely from .oet-controls-card into #oet-guided-path-bar directly above .oet-modules-stack
    assert.doesNotMatch(
      controlsSection,
      /data-tour="oet-diagnostic-triage"/,
      'oet-diagnostic-triage must be decoupled from the regulator policy card'
    );
    const guidedIdx = oetHub.indexOf('id="oet-guided-path-bar"');
    const modulesIdx = oetHub.indexOf('className="oet-modules-stack"');
    assert.ok(guidedIdx > 0, '#oet-guided-path-bar must exist');
    assert.ok(
      guidedIdx < modulesIdx,
      '#oet-guided-path-bar must appear directly above .oet-modules-stack'
    );
    const guidedSection = oetHub.slice(guidedIdx, modulesIdx);
    assert.match(guidedSection, /data-tour="oet-diagnostic-triage"/);
    assert.match(guidedSection, /className="oet-priority-path-chip"/);
    assert.match(guidedSection, /Your Priority Path:/);

    // Mirrored inside Stage 8 (O8 Mock Arena)
    assert.match(oetHub, /className="oet-o8-clubbing-strip"/);
    assert.match(oetHub, /Test Mock \/ 2-Sitting Clubbing Scores/);
  });

  it('Test 3 — Inline ★ Priority #N diagnostic lesson & stage highlighting in OET (O1–O6) and Career (C1–C6)', () => {
    const oetHub = readRepoFile('src/components/features/oet/OetHubClient.tsx');
    const careerHub = readRepoFile(
      'src/components/features/career/CareerHubClient.tsx'
    );

    assert.match(oetHub, /const prescribedByLessonId = useMemo/);
    assert.match(oetHub, /★ \{modPrescribedCount\} Prescribed/);
    assert.match(oetHub, /★ Priority #\{prescribedItem\.priorityRank\}/);
    assert.match(oetHub, /is-prescribed-priority/);
    assert.match(oetHub, /className="oet-prescribed-note"/);

    assert.match(careerHub, /const prescribedByLessonId = useMemo/);
    assert.match(careerHub, /★ \{modPrescribedCount\} Priority/);
    assert.match(careerHub, /★ Priority #\{prescribedItem\.priorityRank\}/);
    assert.match(careerHub, /is-prescribed-priority/);
  });

  it('Test 4 — Preserved Spotlight Tour landmarks, IELTS quick-jump bar & exact <Modal size="lg"> counts', () => {
    const ieltsHub = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    const oetHub = readRepoFile('src/components/features/oet/OetHubClient.tsx');
    const careerHub = readRepoFile(
      'src/components/features/career/CareerHubClient.tsx'
    );
    const tourRegistry = readRepoFile('src/lib/onboarding/tour-registry.ts');

    assert.match(ieltsHub, /className="ielts-quick-jump-bar"/);
    assert.equal((oetHub.match(/<Modal\s+size="lg"/g) ?? []).length, 3);
    assert.equal((careerHub.match(/<Modal\s+size="lg"/g) ?? []).length, 2);

    for (const [hubSrc, selector] of [
      [ieltsHub, 'ielts-advisory-banner'],
      [ieltsHub, 'ielts-track-switcher'],
      [ieltsHub, 'ielts-module-grid'],
      [oetHub, 'oet-hub-hero'],
      [oetHub, 'oet-track-controls'],
      [oetHub, 'oet-diagnostic-triage'],
      [oetHub, 'oet-regulator-checker'],
      [oetHub, 'oet-modules-list'],
      [careerHub, 'career-hub-hero'],
      [careerHub, 'career-track-controls'],
      [careerHub, 'career-diagnostic-intake'],
      [careerHub, 'career-bar-simulator'],
      [careerHub, 'career-modules-list'],
    ] as const) {
      assert.ok(
        hubSrc.includes(`data-tour="${selector}"`),
        `Hub component must preserve data-tour="${selector}"`
      );
      if (
        selector !== 'oet-diagnostic-triage' &&
        selector !== 'career-bar-simulator'
      ) {
        assert.ok(
          tourRegistry.includes(`[data-tour="${selector}"]`),
          `tour-registry.ts must reference [data-tour="${selector}"]`
        );
      }
    }
  });

  it('Test 5 — CSS brace balance, globals.css < 14,450 lines, zero <h3> heading skips, >= 12px floor & zero Cobalt/purple hex tokens', () => {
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

    const globalsLines = readRepoFile('src/app/globals.css').split('\n').length;
    assert.ok(
      globalsLines < 14_450,
      `globals.css must stay strictly < 14,450 lines (got ${globalsLines})`
    );

    const forbiddenPaletteRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;

    for (const tsxPath of [
      'src/components/features/oet/OetHubClient.tsx',
      'src/components/features/ielts/IeltsHubClient.tsx',
      'src/components/features/career/CareerHubClient.tsx',
    ]) {
      const src = readRepoFile(tsxPath);
      assert.doesNotMatch(
        src,
        /<h3\b/i,
        `${tsxPath} must contain zero <h3> heading skips`
      );
      assert.equal(
        forbiddenPaletteRe.test(src),
        false,
        `${tsxPath} must contain zero forbidden Cobalt/purple hex tokens`
      );
    }

    const ieltsCss = readRepoFile('src/app/(student)/ielts/ielts.css');
    const ieltsDeclutterSlice = ieltsCss.slice(
      ieltsCss.search(/Wave UI-HUB-DECLUTTER/i)
    );
    assert.ok(ieltsDeclutterSlice.length > 0);

    for (const [label, cssText] of [
      ['ielts.css (Wave UI-HUB-DECLUTTER)', ieltsDeclutterSlice],
      ['oet.css', readRepoFile('src/app/(student)/oet/oet.css')],
      ['career.css', readRepoFile('src/app/(student)/career/career.css')],
    ] as const) {
      assert.equal(
        forbiddenPaletteRe.test(cssText),
        false,
        `${label} must contain zero forbidden Cobalt/purple hex tokens`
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
