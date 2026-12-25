import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

describe('Wave UI-PRE-V3 — Pre-Vertical-3 UI Polish (SS1 Multi-Tone Icons, SS2 IELTS & Beyond Trigger, SS3 Scrollable Modals, SS4 Minimalist /login Hero)', () => {
  it('Test 1 (SS1) — Multi-tone tactile Daylight Game Studio icon medallions across all 11 Topbar dropdown items', () => {
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const globalsCss = readRepoFile('src/app/globals.css');

    assert.match(
      topbar,
      /export type DropdownIconTone = 'emerald' \| 'gold' \| 'teal' \| 'amber';/
    );

    const speakingBlock =
      topbar.match(
        /export const SPEAKING_DROPDOWN_ITEMS:\s*DomainDropdownItem\[\]\s*=\s*\[([\s\S]*?)\];/
      )?.[1] ?? '';
    const practiceBlock =
      topbar.match(
        /export const PRACTICE_DROPDOWN_ITEMS:\s*DomainDropdownItem\[\]\s*=\s*\[([\s\S]*?)\];/
      )?.[1] ?? '';
    const examsBlock =
      topbar.match(
        /export const EXAMS_DROPDOWN_ITEMS:\s*DomainDropdownItem\[\]\s*=\s*\[([\s\S]*?)\];/
      )?.[1] ?? '';

    const speakingTones = [...speakingBlock.matchAll(/tone:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );
    const practiceTones = [...practiceBlock.matchAll(/tone:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );
    const examsTones = [...examsBlock.matchAll(/tone:\s*'([^']+)'/g)].map(
      (m) => m[1]
    );

    assert.deepEqual(speakingTones, ['emerald', 'gold', 'teal']);
    assert.deepEqual(practiceTones, ['emerald', 'amber', 'gold', 'teal']);
    assert.deepEqual(examsTones, ['gold', 'teal', 'emerald', 'amber']);

    // All 3 dropdown renders use toned medallion + size={18} strokeWidth={2.2}
    const toneClassMatches = topbar.match(
      /className=\{`topbar-dropdown-item-icon tone-\$\{item\.tone\}`\}/g
    );
    assert.equal(toneClassMatches?.length, 3);
    const iconMatches = topbar.match(
      /<Icon size=\{18\} strokeWidth=\{2\.2\} \/>/g
    );
    assert.equal(iconMatches?.length, 3);

    // All 4 tone classes + active override exist in globals.css
    for (const selector of [
      /\.topbar-dropdown-item-icon\.tone-emerald\s*\{/,
      /\.topbar-dropdown-item-icon\.tone-gold\s*\{/,
      /\.topbar-dropdown-item-icon\.tone-teal\s*\{/,
      /\.topbar-dropdown-item-icon\.tone-amber\s*\{/,
      /\.topbar-dropdown-item:hover:not\(\.active\)\s+\.topbar-dropdown-item-icon\s*\{/,
      /\.topbar-dropdown-item\.active\s+\.topbar-dropdown-item-icon\s*\{/,
    ]) {
      assert.match(globalsCss, selector);
    }
  });

  it('Test 2 (SS2) — Topbar umbrella trigger renamed to "IELTS & Beyond" while preserving 6-item PRIMARY_NAV_ITEMS and zero unbuilt vertical leaks', () => {
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');

    assert.match(topbar, /<span>IELTS &amp; Beyond<\/span>/);
    assert.match(topbar, /aria-label="IELTS & Beyond"/);

    // 6-item PRIMARY_NAV_ITEMS contract remains intact
    const primaryNavMatch = topbar.match(
      /const PRIMARY_NAV_ITEMS:\s*PrimaryNavItem\[\]\s*=\s*\[([\s\S]*?)\];/
    );
    assert.ok(primaryNavMatch);
    assert.equal(
      (primaryNavMatch[1]!.match(/label:\s*'[^']+'/g) ?? []).length,
      6
    );

    // EXAMS_DROPDOWN_ITEMS keeps exact 4 graduated items (IELTS -> OET -> Career -> O-Level & Board)
    const examsBlock =
      topbar.match(
        /export const EXAMS_DROPDOWN_ITEMS:\s*DomainDropdownItem\[\]\s*=\s*\[([\s\S]*?)\];/
      )?.[1] ?? '';
    assert.deepEqual(
      [...examsBlock.matchAll(/label:\s*'([^']+)'/g)].map((m) => m[1]),
      ['IELTS', 'OET Healthcare', 'Career & Interviews', 'O-Level & Board']
    );
    assert.deepEqual(
      [...examsBlock.matchAll(/href:\s*'([^']+)'/g)].map((m) => m[1]),
      ['/ielts', '/oet', '/career', '/olevel']
    );

    // Zero premature unbuilt vertical leaks
    assert.doesNotMatch(topbar, /\/pte\b|\/duolingo\b|Coming\s+Soon/i);
  });

  it('Test 3 (SS3) — Universal scrollable modals across shared <Modal>, OET/Career Hub size="lg" modals, and custom IELTS modals', () => {
    const modalTsx = readRepoFile('src/components/ui/Modal.tsx');
    const globalsCss = readRepoFile('src/app/globals.css');
    const oetHub = readRepoFile('src/components/features/oet/OetHubClient.tsx');
    const careerHub = readRepoFile(
      'src/components/features/career/CareerHubClient.tsx'
    );
    const ieltsCss = readRepoFile('src/app/(student)/ielts/ielts.css');

    // Shared Modal semantic scrollable layout + a11y heading lock
    assert.match(modalTsx, /size\?:\s*'md'\s*\|\s*'lg'/);
    assert.match(modalTsx, /className="modal-backdrop"/);
    assert.match(modalTsx, /modal-card-lg/);
    assert.match(modalTsx, /className="modal-header"/);
    assert.match(modalTsx, /<h2 id=\{titleId\} className="modal-title">/);
    assert.match(modalTsx, /className="modal-body"/);
    assert.match(modalTsx, /className="modal-footer"/);

    // globals.css capped-height flex-column + scrollable .modal-body
    assert.match(
      globalsCss,
      /\.modal-card\s*\{[\s\S]*?max-height:\s*min\(90dvh,\s*calc\(100vh - 28px\)\);[\s\S]*?display:\s*flex;[\s\S]*?flex-direction:\s*column;[\s\S]*?overflow:\s*hidden;/
    );
    assert.match(globalsCss, /\.modal-card\.modal-card-lg\s*\{\s*max-width:\s*720px;\s*\}/);
    assert.match(
      globalsCss,
      /\.modal-body\s*\{[\s\S]*?flex:\s*1 1 auto;[\s\S]*?min-height:\s*0;[\s\S]*?overflow-y:\s*auto;[\s\S]*?overscroll-behavior:\s*contain;/
    );

    // OET Hub (2: Idiom Decoder + Clinical Diagnostic) & Career Hub (1: Diagnostic) modals opt into size="lg" (Dossiers graduated to dedicated new-tab full pages)
    assert.equal((oetHub.match(/<Modal\s+size="lg"/g) ?? []).length, 2);
    assert.equal((careerHub.match(/<Modal\s+size="lg"/g) ?? []).length, 1);

    // Custom IELTS dossier & diagnostic modals enforce min-height: 0 + overflow-y: auto
    assert.match(
      ieltsCss,
      /\.ielts-dossier-modal-body\s*\{[\s\S]*?min-height:\s*0;[\s\S]*?overflow-y:\s*auto;[\s\S]*?overscroll-behavior:\s*contain;/
    );
    assert.match(
      ieltsCss,
      /\.ielts-triage-modal-body\s*\{[\s\S]*?min-height:\s*0;[\s\S]*?overflow-y:\s*auto;[\s\S]*?overscroll-behavior:\s*contain;/
    );
  });

  it('Test 4 (SS4) — Minimalist, uncluttered, whole-platform /login hero without IELTS-only branding while preserving all auth & E2E contracts', () => {
    const loginPage = readRepoFile('src/app/(auth)/login/page.tsx');

    // Whole-platform 3-pillar architecture + compact 2-mode speaking strip
    assert.match(loginPage, /className="login-pillars-list"/);
    assert.equal(
      (loginPage.match(/className="login-pillar-row"/g) ?? []).length,
      3
    );
    assert.match(loginPage, /24-Unit Spoken Fluency Path/);
    assert.match(loginPage, /Academic, Healthcare &amp; Hiring Studios/);
    assert.match(loginPage, /Diagnostic &amp; Spaced Recall Engine/);
    assert.match(loginPage, /className="login-feature-grid"/);

    // Removed IELTS-only clutter & visual-stage divider
    assert.doesNotMatch(loginPage, /login-feature-tile-ielts/);
    assert.doesNotMatch(loginPage, /login-ielts-cap-grid/);
    assert.doesNotMatch(loginPage, /IELTS Band 7\.5\+/);
    assert.doesNotMatch(loginPage, /Two Ways to Speak Every Period/);

    // Preserved E2E illustration contracts & auth security contracts
    assert.match(loginPage, /alt="3D AI English Coach mascot"/);
    assert.match(
      loginPage,
      /alt="Two classmates practicing English side by side"/
    );
    assert.match(loginPage, /normalizeStudentLoginEmail/);
    assert.match(loginPage, /shouldSkipBlurSchoolVerify/);
    assert.match(loginPage, /inFlightVerifyRef/);
    assert.match(loginPage, /new AbortController\(\)/);
  });

  it('Test 5 — CSS line budget (< 14,450), balanced braces across all 4 stylesheets, >=12px floor, route CSS isolation, and zero Cobalt/purple tokens', () => {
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
    const globalsLines = globalsCss.split('\n').length;
    assert.ok(
      globalsLines < 14_450,
      `globals.css must stay strictly < 14,450 lines after pruning retired login-ielts styles (got ${globalsLines})`
    );
    assert.doesNotMatch(
      globalsCss,
      /\.oet-[a-z0-9_-]+\s*\{|\.career-[a-z0-9_-]+\s*\{/,
      'globals.css must not contain .oet-* or .career-* route rules'
    );

    // Zero Cobalt or purple tokens in Topbar.tsx, Modal.tsx, login/page.tsx, and new CSS blocks
    const forbiddenPaletteRe =
      /#(?:1D4ED8|2563EB|3B82F6|7C3AED|8B5CF6|9333EA)\b/i;
    for (const relPath of [
      'src/components/layout/Topbar.tsx',
      'src/components/ui/Modal.tsx',
      'src/app/(auth)/login/page.tsx',
    ]) {
      assert.equal(
        forbiddenPaletteRe.test(readRepoFile(relPath)),
        false,
        `${relPath} must contain zero Cobalt/purple hex tokens`
      );
    }

    // Verify new CSS slices obey >= 12px floor & zero Cobalt/purple
    const pillarsSlice =
      globalsCss.match(/\.login-pillars-list\s*\{[\s\S]*?\.login-mode-card-desc\s*\{[\s\S]*?\}/)?.[0] ??
      '';
    const modalSlice =
      globalsCss.match(/\.modal-backdrop\s*\{[\s\S]*?\.modal-footer\s*\{[\s\S]*?\}/)?.[0] ??
      '';
    const dropdownSlice =
      globalsCss.match(/\.topbar-dropdown-item-icon\s*\{[\s\S]*?\.topbar-dropdown-item\.active \.topbar-dropdown-item-icon\s*\{[\s\S]*?\}/)?.[0] ??
      '';

    for (const [name, slice] of [
      ['login-pillars', pillarsSlice],
      ['modal', modalSlice],
      ['dropdown-medallions', dropdownSlice],
    ] as const) {
      assert.ok(slice.length > 0, `Expected non-empty CSS block for ${name}`);
      assert.equal(
        forbiddenPaletteRe.test(slice),
        false,
        `Forbidden Cobalt/purple hex token found in ${name} CSS block`
      );
      for (const m of slice.matchAll(/font-size\s*:\s*([0-9.]+)(px|rem)/gi)) {
        const val = Number(m[1]);
        const unit = (m[2] ?? '').toLowerCase();
        if (unit === 'px') {
          assert.ok(val >= 12, `Sub-12px font-size in ${name}: ${m[0]}`);
        } else if (unit === 'rem') {
          assert.ok(val >= 0.75, `Sub-0.75rem font-size in ${name}: ${m[0]}`);
        }
      }
    }
  });
});
