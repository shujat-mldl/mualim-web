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
  it('globals.css enforces 17px readable base typography, Guardrail Crimson AAA tokens, contrast fixes, skip link, keyboard tooltips, BiDi isolation, and reduced motion', () => {
    const css = readRepoFile('src/app/globals.css');

    // 17px readable high-contrast base typography with 1.6 line-height
    assert.match(
      css,
      /html,\s*body\s*\{[^}]*font-size:\s*17px;[^}]*line-height:\s*1\.6;/
    );

    // True high-contrast Guardrail Crimson Red tokens
    assert.match(css, /--crimson-700:\s*#991B1B;/);
    assert.match(css, /--crimson-600:\s*#B91C1C;/);
    assert.match(css, /--crimson-200:\s*#FECACA;/);
    assert.match(css, /--crimson-50:\s*#FEF2F2;/);
    assert.match(css, /\.btn-danger\s*\{[^}]*color:\s*var\(--crimson-700\);/);

    // High-contrast .nav-section-title on Daylight Game-Studio drawer
    assert.match(
      css,
      /\.nav-section-title\s*\{[^}]*font-size:\s*12px;[^}]*color:\s*#065F46;/
    );

    // Tactile custom dropdown icon badge strips native browser select arrows and stays non-blocking
    assert.match(
      css,
      /\.select-chevron-badge\s*\{[^}]*pointer-events:\s*none;/
    );
    assert.match(
      css,
      /select\.form-select\s*\{[^}]*appearance:\s*none;/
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

  it('Sidebar.tsx exposes aria-label on collapsed rail links, renders Daylight nav-icon-tile & SpeakUpCoachAvatar, and removes avatar-circle initials', () => {
    const sidebar = readRepoFile('src/components/layout/Sidebar.tsx');

    assert.match(
      sidebar,
      /aria-label=\{showCompactMark \? item\.tooltip : undefined\}/
    );
    assert.match(sidebar, /<span className="nav-label">\{item\.label\}<\/span>/);
    assert.match(sidebar, /aria-label="Expand navigation labels"/);
    assert.match(sidebar, /nav-icon-tile/);
    assert.match(sidebar, /SpeakUpCoachAvatar/);
    assert.doesNotMatch(sidebar, /student\.initials/);
    assert.doesNotMatch(sidebar, /avatar-circle/);
  });

  it('TodayStudioClient, VocabularyLabClient, and WritingGrammarLabClient render tactile .select-chevron-badge with ChevronDown', () => {
    const files = [
      'src/components/features/today/TodayStudioClient.tsx',
      'src/components/features/practice/VocabularyLabClient.tsx',
      'src/components/features/practice/WritingGrammarLabClient.tsx',
    ];

    for (const file of files) {
      const source = readRepoFile(file);
      assert.match(
        source,
        /select-chevron-badge/,
        `${file} must render .select-chevron-badge`
      );
      assert.match(
        source,
        /<ChevronDown\b/,
        `${file} must render <ChevronDown /> inside .select-chevron-badge`
      );
    }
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

describe('Wave 2 — Auth, Dashboard Data Viz, URL State & Progressbar Contracts', () => {
  it('login/page.tsx renders .skip-link, Show/Hide password aria-label, studentIdHint wiring, and zero cobalt strings', () => {
    const login = readRepoFile('src/app/(auth)/login/page.tsx');

    assert.match(
      login,
      /<a\s+href="#login-form-panel"\s+className="skip-link">\s*Skip to sign-in form\s*<\/a>/
    );
    assert.match(login, /id="login-form-panel"/);
    assert.match(
      login,
      /aria-label=\{showPassword \? 'Hide password' : 'Show password'\}/
    );
    assert.match(login, /aria-describedby="studentIdHint"/);
    assert.match(login, /id="studentIdHint"/);
    assert.match(login, /id="loginFormError"/);
    assert.doesNotMatch(login, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });

  it('Dashboard cards use semantic h2 headings (zero skipped h3 headings) and progressbar semantics', () => {
    const assignments = readRepoFile(
      'src/components/features/dashboard/AssignmentsRetriesCard.tsx'
    );
    const warmup = readRepoFile(
      'src/components/features/dashboard/SpeakingWarmUpCard.tsx'
    );
    const competencies = readRepoFile(
      'src/components/features/dashboard/CompetenciesCard.tsx'
    );

    for (const [label, source] of [
      ['AssignmentsRetriesCard', assignments],
      ['SpeakingWarmUpCard', warmup],
      ['CompetenciesCard', competencies],
    ] as const) {
      assert.match(source, /<h2\b/, `${label} must use semantic <h2>`);
      assert.doesNotMatch(
        source,
        /<h3\b/,
        `${label} must not skip heading levels with <h3>`
      );
    }

    assert.match(competencies, /role="progressbar"/);
  });

  it('LearningPathClient syncs viewMode (?view=structured) and uses h2 unit headings without opacity: 0.74', () => {
    const lp = readRepoFile(
      'src/components/features/learning-path/LearningPathClient.tsx'
    );

    assert.match(lp, /params\.set\('view', 'structured'\)/);
    assert.match(lp, /router\.replace\(/);
    assert.match(lp, /<h2\b/);
    assert.doesNotMatch(lp, /<h3\b/);
    assert.doesNotMatch(lp, /opacity:\s*0\.74/);
    assert.match(lp, /role="progressbar"/);
  });

  it('TeacherAnalyticsClient syncs URL filter params via router.replace and contains zero cobalt strings', () => {
    const teacher = readRepoFile(
      'src/components/features/teacher/TeacherAnalyticsClient.tsx'
    );

    assert.match(teacher, /router\.replace\(/);
    assert.match(teacher, /WebkitOverflowScrolling:\s*'touch'/);
    assert.doesNotMatch(teacher, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });
});
