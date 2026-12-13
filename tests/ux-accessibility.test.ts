import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
} from '../src/lib/speech/tts.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('Wave 1 — UX Accessibility & Design Token Contracts', () => {
  it('globals.css enforces 15px base typography, Guardrail Crimson AAA tokens, contrast fixes, skip link, keyboard tooltips, BiDi isolation, and reduced motion', () => {
    const css = readRepoFile('src/app/globals.css');

    // 15px base typography with 1.55 line-height
    assert.match(
      css,
      /html,\s*body\s*\{[^}]*font-size:\s*15px;[^}]*line-height:\s*1\.55;/
    );

    // True high-contrast Guardrail Crimson Red tokens
    assert.match(css, /--crimson-700:\s*#991B1B;/);
    assert.match(css, /--crimson-600:\s*#B91C1C;/);
    assert.match(css, /--crimson-200:\s*#FECACA;/);
    assert.match(css, /--crimson-50:\s*#FEF2F2;/);
    assert.match(css, /\.btn-danger\s*\{[^}]*color:\s*var\(--crimson-700\);/);

    // High-contrast .nav-section-title on Midnight Navy sidebar
    assert.match(
      css,
      /\.nav-section-title\s*\{[^}]*font-size:\s*11px;[^}]*color:\s*#94A3B8;/
    );

    // .skip-link visible on keyboard focus
    assert.match(css, /\.skip-link\s*\{/);
    assert.match(
      css,
      /\.skip-link:focus,\s*\.skip-link:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--cobalt-600\);/
    );

    // Collapsed rail tooltips respond to both hover and keyboard focus-visible
    assert.match(
      css,
      /\.sidebar\.collapsed:not\(\.mobile-open\)\s+\.nav-item:is\(:hover,\s*:focus-visible\)::after/
    );

    // Urdu BiDi isolation rules
    assert.match(
      css,
      /\.urdu-gloss-text\s*\{[^}]*unicode-bidi:\s*isolate;/
    );
    assert.match(
      css,
      /\.urdu-gloss-tag\s*\{[^}]*direction:\s*ltr;[^}]*unicode-bidi:\s*isolate;/
    );
    assert.doesNotMatch(css, /\.urdu-gloss::after\s*\{/);

    // Mobile off-screen sidebar is hidden from keyboard Tab and hit-testing until opened
    assert.match(
      css,
      /@media\s*\(max-width:\s*960px\)\s*\{[\s\S]*\.sidebar:not\(\.mobile-open\)\s*\{[^}]*visibility:\s*hidden;[^}]*pointer-events:\s*none;/
    );

    // Comprehensive prefers-reduced-motion support
    assert.match(
      css,
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*animation-duration:\s*0\.01ms !important;[\s\S]*transition-duration:\s*0\.01ms !important;[\s\S]*scroll-behavior:\s*auto !important;/
    );
  });

  it('AppShell.tsx renders the Skip to main content link and main landmark target', () => {
    const appShell = readRepoFile('src/components/layout/AppShell.tsx');

    assert.match(
      appShell,
      /<a\s+href="#main-content"\s+className="skip-link">\s*Skip to main content\s*<\/a>/
    );
    assert.match(
      appShell,
      /<main[\s\S]*id="main-content"[\s\S]*tabIndex=\{-1\}/
    );
    assert.match(appShell, /document\.body\.style\.overflow\s*=\s*'hidden'/);
  });

  it('Sidebar.tsx exposes aria-label on collapsed rail links while keeping .nav-label intact', () => {
    const sidebar = readRepoFile('src/components/layout/Sidebar.tsx');

    assert.match(
      sidebar,
      /aria-label=\{showCompactMark \? item\.tooltip : undefined\}/
    );
    assert.match(sidebar, /<span className="nav-label">\{item\.label\}<\/span>/);
    assert.match(sidebar, /aria-label="Expand navigation labels"/);
  });

  it('Modal.tsx links dialog via aria-labelledby to an h2 heading and locks body scroll', () => {
    const modal = readRepoFile('src/components/ui/Modal.tsx');

    assert.match(modal, /useId\(\)/);
    assert.match(modal, /aria-labelledby=\{titleId\}/);
    assert.match(modal, /<h2\s+id=\{titleId\}/);
    assert.doesNotMatch(modal, /<h3\b/);
    assert.match(modal, /document\.body\.style\.overflow\s*=\s*'hidden'/);
  });

  it('UrduGloss.tsx isolates Urdu text in <bdi> and hides decorative URDU tag from screen readers', () => {
    const urduGloss = readRepoFile('src/components/ui/UrduGloss.tsx');

    assert.match(
      urduGloss,
      /<bdi className="urdu-gloss-text">\{text\}<\/bdi>/
    );
    assert.match(
      urduGloss,
      /<span className="urdu-gloss-tag" dir="ltr" aria-hidden="true">[\s\S]*URDU[\s\S]*<\/span>/
    );
  });

  it('tts.ts exports observable playback state helpers and resets to idle on stopSpeechPlayback()', () => {
    assert.equal(typeof speakEnglishText, 'function');
    assert.equal(typeof getTtsPlaybackSnapshot, 'function');
    assert.equal(typeof subscribeTtsPlayback, 'function');
    assert.equal(typeof stopSpeechPlayback, 'function');

    let notifications = 0;
    const unsubscribe = subscribeTtsPlayback(() => {
      notifications += 1;
    });

    try {
      stopSpeechPlayback();
      assert.deepEqual(getTtsPlaybackSnapshot(), {
        phase: 'idle',
        activeText: null,
      });
      // Calling stopSpeechPlayback when already idle should not emit redundant updates
      assert.equal(notifications, 0);
    } finally {
      unsubscribe();
    }
  });
});
