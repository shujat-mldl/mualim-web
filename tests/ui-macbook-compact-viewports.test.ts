import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave UI-MACBOOK — Compact-Laptop, MacBook Air/Pro, 150%-Scaled Windows & Split-View Viewport Remediation', () => {
  it('Test 1 (P0-A & P0-C) — Speaking Studio dynamic dvh flex fit, zero 290px transcript peephole & authoritative post-override <=1120px stack', () => {
    const globalsCss = readRepoFile('src/app/globals.css');

    assert.match(
      globalsCss,
      /\.studio-shell-stack \.studio-workspace-grid\s*\{[\s\S]*?height:\s*calc\(100dvh - var\(--topbar-h\) - 108px\);[\s\S]*?min-height:\s*clamp\(430px,\s*calc\(100dvh - var\(--topbar-h\) - 108px\),\s*560px\);[\s\S]*?align-items:\s*stretch;/
    );
    assert.match(
      globalsCss,
      /\.studio-shell-stack \.studio-conversation-col\s*\{\s*height:\s*100%;\s*min-height:\s*0;\s*\}/
    );
    assert.match(
      globalsCss,
      /\.studio-shell-stack \.studio-mission-rail,\s*\.studio-shell-stack \.studio-rail\s*\{\s*max-height:\s*100%;\s*overflow-y:\s*auto;\s*\}/
    );

    // Artificial 290px peephole removed in favor of dynamic flex stretch
    assert.match(
      globalsCss,
      /\.studio-glass-stream\.transcript-scroll-area\s*\{[\s\S]*?flex:\s*1 1 auto;[\s\S]*?min-height:\s*140px;[\s\S]*?max-height:\s*none;/
    );
    assert.doesNotMatch(
      globalsCss,
      /\.studio-glass-stream\.transcript-scroll-area\s*\{[^}]*max-height:\s*290px;/
    );

    // Authoritative @media (max-width: 1120px) single-column collapse appears AFTER desktop .studio-shell-stack .studio-workspace-grid
    const desktopGridIdx = globalsCss.indexOf(
      '.studio-shell-stack .studio-workspace-grid {'
    );
    const collapseMediaMatch = globalsCss.match(
      /@media \(max-width: 1120px\)\s*\{\s*\.studio-shell-stack \.studio-workspace-grid\s*\{\s*grid-template-columns:\s*1fr;/
    );
    assert.ok(desktopGridIdx > 0, 'Desktop studio workspace grid must exist');
    assert.ok(
      collapseMediaMatch && collapseMediaMatch.index !== undefined,
      '<=1120px single-column collapse rule must exist'
    );
    assert.ok(
      collapseMediaMatch.index > desktopGridIdx,
      '@media (max-width: 1120px) studio single-column collapse must appear AFTER desktop grid rule so it is never shadowed'
    );

    // Short-height desktop compaction rule keeps recording dock visible on 608px-740px laptops
    assert.match(
      globalsCss,
      /@media screen and \(min-width: 1121px\) and \(max-height: 740px\)\s*\{[\s\S]*?\.studio-mic-btn\s*\{\s*width:\s*50px;\s*height:\s*50px;\s*\}/
    );
  });

  it('Test 2 (P0-B) — OET bounded sticky Writing Editor & Reading Document panes with mobile/print resets', () => {
    const oetCss = readRepoFile('src/app/(student)/oet/oet.css');

    assert.match(
      oetCss,
      /\.oet-writing-editor-pane\s*\{[\s\S]*?position:\s*sticky;[\s\S]*?top:\s*76px;[\s\S]*?max-height:\s*calc\(100dvh - 92px\);[\s\S]*?overflow-y:\s*auto;[\s\S]*?overscroll-behavior:\s*contain;/
    );
    assert.match(
      oetCss,
      /\.oet-letter-textarea\s*\{[\s\S]*?min-height:\s*clamp\(220px,\s*36dvh,\s*360px\);/
    );
    assert.match(
      oetCss,
      /\.oet-reading-text-pane\s*\{[\s\S]*?position:\s*sticky;[\s\S]*?top:\s*76px;/
    );
    assert.match(
      oetCss,
      /\.oet-clinical-doc-card\s*\{[\s\S]*?max-height:\s*calc\(100dvh - 204px\);[\s\S]*?min-height:\s*300px;/
    );

    // Verify <=1079px and @media print reset .oet-writing-editor-pane back to static/unbounded
    assert.match(
      oetCss,
      /@media \(max-width: 1079px\)\s*\{[\s\S]*?\.oet-writing-editor-pane\s*\{[\s\S]*?position:\s*static;[\s\S]*?max-height:\s*none;[\s\S]*?overflow-y:\s*visible;/
    );
    assert.match(
      oetCss,
      /@media print\s*\{[\s\S]*?\.oet-writing-editor-pane\s*\{[\s\S]*?position:\s*static !important;[\s\S]*?max-height:\s*none !important;[\s\S]*?overflow-y:\s*visible !important;/
    );
  });

  it('Test 3 (P1-1 & P1-2) — Topbar <=1180px compact Nastaliq Urdu pill, 961px-1120px Split-View breathing room & 821px-1120px 30px-orb connected stepper', () => {
    const globalsCss = readRepoFile('src/app/globals.css');

    // Compact Urdu pill activates at <=1180px
    assert.match(
      globalsCss,
      /@media \(max-width: 1180px\)\s*\{\s*\.urdu-pill-label-full\s*\{\s*display:\s*none;\s*\}\s*\.urdu-pill-label-compact\s*\{\s*display:\s*inline-block;\s*\}\s*\}/
    );

    // 961px-1120px Topbar compaction preserves .topbar-primary-nav visibility down to 961px
    assert.match(
      globalsCss,
      /@media \(min-width: 961px\) and \(max-width: 1120px\)\s*\{[\s\S]*?\.topbar-nav-pill\s*\{[^}]*font-size:\s*12px;[\s\S]*?\.xp-pill-top,\s*\.urdu-hud-pill\s*\{[^}]*font-size:\s*12px;/
    );
    assert.match(
      globalsCss,
      /@media \(min-width: 961px\) and \(max-width: 1120px\) and \(pointer: coarse\)\s*\{[\s\S]*?min-height:\s*44px;/
    );

    // Connected 5-stage stepper compact band across 821px-1120px
    assert.match(
      globalsCss,
      /@media screen and \(min-width: 821px\) and \(max-width: 1120px\)\s*\{[\s\S]*?\.step-node-orb\s*\{\s*width:\s*30px;\s*height:\s*30px;\s*font-size:\s*13px;\s*\}[\s\S]*?\.stepper-filament-track\s*\{\s*top:\s*23px;\s*left:\s*24px;\s*right:\s*24px;\s*\}/
    );
  });

  it('Test 4 (P1-3) — IELTS Reading Mastery, Mock Reading & Dossier Modal viewport-scaled dvh heights', () => {
    const ieltsCss = readRepoFile('src/app/(student)/ielts/ielts.css');

    assert.match(
      ieltsCss,
      /\.ielts-reading-passage-pane,\s*\.ielts-reading-questions-pane\s*\{[\s\S]*?max-height:\s*clamp\(380px,\s*calc\(100dvh - 190px\),\s*760px\);/
    );
    assert.match(
      ieltsCss,
      /\.ielts-mock-reading-passage\s*\{[\s\S]*?max-height:\s*clamp\(380px,\s*calc\(100dvh - 210px\),\s*680px\);[\s\S]*?overscroll-behavior:\s*contain;/
    );
    assert.match(
      ieltsCss,
      /\.ielts-mock-reading-questions\s*\{[\s\S]*?max-height:\s*clamp\(380px,\s*calc\(100dvh - 210px\),\s*680px\);[\s\S]*?overscroll-behavior:\s*contain;/
    );
    assert.doesNotMatch(
      ieltsCss,
      /\.ielts-mock-reading-(?:passage|questions)\s*\{[^}]*max-height:\s*620px;/
    );
    assert.match(
      ieltsCss,
      /\.ielts-dossier-modal-header\s*\{[\s\S]*?max-height:\s*min\(32dvh,\s*250px\);/
    );
    assert.match(
      ieltsCss,
      /@media screen and \(max-height: 760px\)\s*\{\s*\.ielts-dossier-modal-header\s*\{[\s\S]*?max-height:\s*min\(26dvh,\s*190px\);/
    );
  });

  it('Test 5 (P1-4 & P2) — Short-height /login compaction, 392px compact tour dock JS/CSS sync, Career sliders/redline sticky & 2-col Dossier grid', () => {
    const globalsCss = readRepoFile('src/app/globals.css');
    const tourOverlay = readRepoFile(
      'src/components/features/onboarding/ContextualTourOverlay.tsx'
    );
    const careerCss = readRepoFile('src/app/(student)/career/career.css');
    const careerRedline = readRepoFile(
      'src/components/features/career/CareerBehavioralRedlineStudio.tsx'
    );

    // Short-height desktop login compaction
    assert.match(
      globalsCss,
      /@media screen and \(min-width: 981px\) and \(max-height: 760px\)\s*\{[\s\S]*?\.login-card \.form-input\s*\{\s*height:\s*36px;[\s\S]*?\.checkbox-card\.login-lab-guard-card/
    );

    // 392px compact-laptop tour dock in CSS & synced resolveDefaultDockWidth helper in TSX
    assert.match(
      globalsCss,
      /@media screen and \(min-width: 721px\) and \(max-width: 1360px\),\s*screen and \(min-width: 721px\) and \(max-height: 760px\)\s*\{\s*\.contextual-tour-dock\s*\{\s*width:\s*min\(392px,\s*calc\(100vw - 24px\)\);\s*\}\s*\}/
    );
    assert.match(
      tourOverlay,
      /export function resolveDefaultDockWidth\(vw:\s*number,\s*vh:\s*number\):\s*number\s*\{\s*return vw <= 1360 \|\| vh <= 760 \? 392 : 464;\s*\}/
    );
    const resolveCallCount = (
      tourOverlay.match(/resolveDefaultDockWidth\(vw,\s*vh\)/g) ?? []
    ).length;
    assert.ok(
      resolveCallCount >= 3,
      `Expected >= 3 resolveDefaultDockWidth(vw, vh) usages in ContextualTourOverlay.tsx, found ${resolveCallCount}`
    );

    // Cross-Vertical Dossier smooth 3 -> 2 -> 1 progression
    assert.match(
      globalsCss,
      /@media \(max-width: 1140px\)\s*\{\s*\.cross-vertical-dossier-grid\s*\{\s*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);\s*\}\s*\}/
    );
    assert.match(
      globalsCss,
      /@media \(max-width: 720px\)\s*\{\s*\.cross-vertical-dossier-grid\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\);\s*\}\s*\}/
    );

    // Career compact-laptop 3-col sliders + bounded sticky redline editor
    assert.match(
      careerCss,
      /@media \(min-width: 1080px\) and \(max-width: 1320px\)\s*\{\s*\.career-sliders-grid\s*\{\s*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\);\s*\}\s*\}/
    );
    assert.match(
      careerCss,
      /\.career-redline-editor-card\s*\{[\s\S]*?position:\s*sticky;[\s\S]*?top:\s*76px;[\s\S]*?max-height:\s*calc\(100dvh - 92px\);[\s\S]*?overflow-y:\s*auto;/
    );
    assert.match(
      careerCss,
      /\.career-redline-textarea\s*\{\s*min-height:\s*clamp\(180px,\s*32dvh,\s*260px\);\s*\}/
    );
    assert.match(
      careerCss,
      /@media \(max-width: 1079px\)\s*\{[\s\S]*?\.career-redline-editor-card\s*\{[\s\S]*?position:\s*static;[\s\S]*?max-height:\s*none;/
    );
    assert.match(
      careerCss,
      /@media print\s*\{[\s\S]*?\.career-redline-editor-card\s*\{[\s\S]*?position:\s*static !important;[\s\S]*?max-height:\s*none !important;/
    );
    assert.match(careerRedline, /career-redline-editor-card/);
    assert.match(careerRedline, /career-textarea career-redline-textarea/);
  });

  it('Test 6 — Global stylesheet health: balanced braces across all 4 CSS files, globals.css < 14,450 lines, dead login blocks pruned, >=12px floor & zero Cobalt/purple leakage', () => {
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

    const globalsCss = readRepoFile('src/app/globals.css');
    const globalsLineCount = globalsCss.split('\n').length;
    assert.ok(
      globalsLineCount < 14_450,
      `globals.css must remain strictly < 14,450 lines (got ${globalsLineCount})`
    );
    assert.doesNotMatch(globalsCss, /\.speaking-ratio-card\s*\{/);
    assert.doesNotMatch(globalsCss, /\.ratio-bar-multi\s*\{/);
    assert.doesNotMatch(
      globalsCss,
      /\.oet-[a-z0-9_-]+\s*\{|\.career-[a-z0-9_-]+\s*\{/,
      'globals.css must not contain .oet-* or .career-* route selectors'
    );

    const forbiddenPaletteRe =
      /#(?:1D4ED8|2563EB|3B82F6|4F46E5|6366F1|7C3AED|8B5CF6|9333EA|A855F7)\b/i;

    const waveMacbookIdx = globalsCss.indexOf('WAVE UI-MACBOOK');
    assert.ok(waveMacbookIdx > 0, 'globals.css must contain WAVE UI-MACBOOK section');
    const waveMacbookSlice = globalsCss.slice(waveMacbookIdx);

    for (const [label, content] of [
      ['globals.css (WAVE UI-MACBOOK)', waveMacbookSlice],
      ['oet.css', readRepoFile('src/app/(student)/oet/oet.css')],
      ['career.css', readRepoFile('src/app/(student)/career/career.css')],
      [
        'CareerBehavioralRedlineStudio.tsx',
        readRepoFile(
          'src/components/features/career/CareerBehavioralRedlineStudio.tsx'
        ),
      ],
      [
        'ContextualTourOverlay.tsx',
        readRepoFile(
          'src/components/features/onboarding/ContextualTourOverlay.tsx'
        ),
      ],
    ] as const) {
      assert.equal(
        forbiddenPaletteRe.test(content),
        false,
        `${label} must contain zero forbidden Cobalt/purple hex tokens`
      );
    }

    // Verify >= 12px font floor across new Wave UI-MACBOOK slice + full oet.css + full career.css
    for (const [label, cssText] of [
      ['globals.css (WAVE UI-MACBOOK)', waveMacbookSlice],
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
