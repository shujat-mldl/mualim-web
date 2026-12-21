import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  dispatchFluencyXpUpdate,
  subscribeFluencyXpUpdate,
} from '../src/lib/events/student-events.ts';
import { getStartOfTodayPktIso } from '../src/lib/progress/streak.ts';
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

  it('TodayStudioClient and Progress page use semantic h2 headings and progressbar semantics while orphan dashboard cards stay pruned', () => {
    const todayStudio = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const progressPage = readRepoFile('src/app/(student)/progress/page.tsx');

    assert.match(todayStudio, /<h2\b/, 'TodayStudioClient must use semantic <h2>');
    assert.match(progressPage, /<h2\b/, 'progress/page.tsx must use semantic <h2>');
    assert.match(progressPage, /role="progressbar"/);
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

  it('TeacherAnalyticsClient syncs URL filter params via router.replace, uses semantic .teacher-table-scroll touch scrolling, and contains zero cobalt strings', () => {
    const teacher = readRepoFile(
      'src/components/features/teacher/TeacherAnalyticsClient.tsx'
    );
    const css = readRepoFile('src/app/globals.css');

    assert.match(teacher, /router\.replace\(/);
    assert.match(teacher, /teacher-table-scroll/);
    assert.match(css, /\.teacher-table-scroll\s*\{[^}]*-webkit-overflow-scrolling:\s*touch;/);
    assert.doesNotMatch(teacher, /#1D4ED8|--cobalt-|\bcobalt\b/i);
  });
});

function walkTsxFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsxFiles(full));
    } else if (entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

describe('Audit Wave B (F-06..F-09 & F-11..F-15): Mobile Floors, 12px Type, WAI-ARIA Keys & Sequential Headings', () => {
  it('enforces a strict 12px minimum font-size floor across globals.css, ielts.css, and all active TSX files', () => {
    const css = (
      readRepoFile('src/app/globals.css') +
      '\n' +
      readRepoFile('src/app/(student)/ielts/ielts.css')
    ).replace(
      /\/\*[\s\S]*?\*\//g,
      ''
    );
    const sub12Css = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].filter(
      (m) => m[1] !== undefined && parseFloat(m[1]) < 12
    );
    assert.deepEqual(
      sub12Css.map((m) => m[0]),
      [],
      'globals.css must have zero font-size declarations below 12px'
    );

    const tsxFiles = walkTsxFiles(resolve(ROOT, 'src'));
    const sub12Tsx: string[] = [];
    for (const filePath of tsxFiles) {
      const content = readFileSync(filePath, 'utf8');
      for (const m of content.matchAll(
        /fontSize:\s*['"](\d+(?:\.\d+)?)px['"]/g
      )) {
        if (m[1] !== undefined && parseFloat(m[1]) < 12) {
          sub12Tsx.push(`${filePath}: ${m[0]}`);
        }
      }
    }
    assert.deepEqual(
      sub12Tsx,
      [],
      'Active TSX files must have zero inline fontSize below 12px'
    );
  });

  it('globals.css and ielts.css define 16px mobile input no-zoom floor, :focus-visible cobalt rings, 44px coarse touch targets, 100dvh fallbacks, and reduced-motion diff highlight', () => {
    const css =
      readRepoFile('src/app/globals.css') +
      '\n' +
      readRepoFile('src/app/(student)/ielts/ielts.css');

    // F-09: :focus-visible high-contrast keyboard focus ring on form controls
    assert.match(
      css,
      /\.form-input:focus-visible,[\s\S]*?\.mualim-textarea:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--cobalt-600\);/
    );

    // F-11 & F-14: 16px mobile input no-zoom floor & .today-unit-select anti-overflow
    assert.match(
      css,
      /@media\s*\(max-width:\s*768px\)\s*\{[\s\S]*?\.ielts-sculpted-select\s*\{[^}]*font-size:\s*16px;/
    );
    assert.match(
      css,
      /@media\s*\(max-width:\s*768px\)\s*\{[\s\S]*?\.today-unit-select\s*\{[^}]*min-width:\s*0;[^}]*width:\s*100%;/
    );

    // F-13: coarse-pointer 44px touch targets (preserving desktop 36px rule)
    assert.match(
      css,
      /@media\s*\(pointer:\s*coarse\)\s*\{[\s\S]*?\.today-vocab-open-link,[\s\S]*?min-width:\s*44px;[\s\S]*?min-height:\s*44px;/
    );

    // F-14: progressive 100dvh fallbacks
    const dvhMatches = css.match(/100dvh/g) ?? [];
    assert.ok(
      dvhMatches.length >= 8,
      `Expected at least 8 progressive 100dvh rules, found ${dvhMatches.length}`
    );

    // F-08: static reduced-motion fallback for .is-just-added
    assert.match(
      css,
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\.ielts-preview-lesson-chip\.is-just-added,[\s\S]*?\.ielts-lesson-card\.is-just-added\s*\{[^}]*border-color:\s*#D97706 !important;[^}]*background-color:\s*#FFFBEB !important;/
    );
  });

  it('Topbar.tsx implements ArrowDown, ArrowUp, Home, End, and Escape focus-restore on domain dropdown menus and keeps nav visible down to 961px', () => {
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const css = readRepoFile('src/app/globals.css');

    assert.match(topbar, /triggerButtonRefs/);
    assert.match(topbar, /menuContainerRefs/);
    assert.match(topbar, /event\.key\s*===\s*'ArrowDown'/);
    assert.match(topbar, /event\.key\s*===\s*'ArrowUp'/);
    assert.match(topbar, /event\.key\s*===\s*'Home'/);
    assert.match(topbar, /event\.key\s*===\s*'End'/);
    assert.match(topbar, /event\.key\s*===\s*'Escape'/);
    assert.match(topbar, /triggerButtonRefs\.current\[[^\]]+\]\?\.focus\(\)/);

    const media1199Match = css.match(
      /@media\s*\(max-width:\s*1199px\)\s*\{([\s\S]*?)\n\}/
    );
    assert.ok(media1199Match, 'Expected @media (max-width: 1199px) block in globals.css');
    assert.doesNotMatch(
      media1199Match[1]!,
      /\.topbar-primary-nav\s*\{[^}]*display:\s*none;/,
      '@media (max-width: 1199px) must NOT hide .topbar-primary-nav'
    );
    assert.match(
      css,
      /@media\s*\(max-width:\s*960px\)\s*\{[\s\S]*?\.topbar-primary-nav\s*\{\s*display:\s*none;\s*\}/
    );
  });

  it('IeltsHubClient.tsx wires M7 Dossier tablist roving focus, tabpanel linkage, and touch-visible lesson titles', () => {
    const hub = readRepoFile('src/components/features/ielts/IeltsHubClient.tsx');

    assert.match(hub, /aria-controls="ielts-dossier-panel-collocations"/);
    assert.match(hub, /role="tabpanel"/);
    assert.match(hub, /aria-labelledby=\{`ielts-dossier-tab-\$\{dossierTab\}`\}/);
    assert.match(hub, /event\.key\s*===\s*'ArrowRight'/);
    assert.match(hub, /event\.key\s*===\s*'ArrowLeft'/);
    assert.match(
      hub,
      /aria-label=\{`\$\{formatLinkedLessonChip\(lid\)\}: \$\{lessonTitleById\[lid\] \?\? lid\}`\}/
    );
    assert.match(
      hub,
      /\{lessonTitleById\[lid\] \? ` · \$\{lessonTitleById\[lid\]\}` : ''\}/
    );
  });

  it('zero skipped <h4> headings remain in the 4 IELTS sub-studio components', () => {
    const studios = [
      'src/components/features/ielts/IeltsListeningMasteryStudio.tsx',
      'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx',
      'src/components/features/ielts/IeltsTask1VisualCanvas.tsx',
      'src/components/features/ielts/IeltsWritingMasteryStudio.tsx',
    ];

    for (const studio of studios) {
      const source = readRepoFile(studio);
      assert.doesNotMatch(
        source,
        /<h4[\s>]/i,
        `${studio} must not contain skipped <h4> headings`
      );
      assert.match(
        source,
        /<h3[\s>]/i,
        `${studio} must use sequential <h3> headings`
      );
    }
  });
});

describe('Audit Wave C (F-10 & F-16..F-26): A4 Print TRF, Urdu + Typo-Tolerant Search, PKT Midnight, BroadcastChannel & Orphaned Cleanup', () => {
  it('deletes all orphaned legacy dashboard components cleanly', () => {
    for (const dead of [
      'src/components/features/dashboard/HeroLessonCard.tsx',
      'src/components/features/dashboard/SpeakingWarmUpCard.tsx',
      'src/components/features/dashboard/AssignmentsRetriesCard.tsx',
      'src/components/features/dashboard/CompetenciesCard.tsx',
      'src/components/features/dashboard/StageProgressBar.tsx',
      'src/components/features/onboarding/FirstStepsQuestCard.tsx',
      'src/components/ui/MilestonePlaceholder.tsx',
    ]) {
      assert.equal(
        existsSync(resolve(ROOT, dead)),
        false,
        `Orphaned legacy file must be deleted: ${dead}`
      );
    }
  });

  it('aligns speaking session daily cutoff to Asia/Karachi (PKT) midnight via getStartOfTodayPktIso', () => {
    // 2026-12-19T21:30:00.000Z === 2026-12-20T02:30:00+05:00 in Lahore/Karachi
    // Start of 2026-12-20 PKT is 2026-12-19T19:00:00.000Z
    assert.equal(
      getStartOfTodayPktIso(new Date('2026-12-19T21:30:00.000Z')),
      '2026-12-19T19:00:00.000Z'
    );

    const loader = readRepoFile('src/lib/speaking/loader.ts');
    assert.match(loader, /getStartOfTodayPktIso/);
    assert.match(loader, /\.gte\('started_at',\s*getStartOfTodayPktIso\(\)\)/);
    assert.doesNotMatch(loader, /startOfToday\.setHours\(0,\s*0,\s*0,\s*0\)/);
  });

  it('VocabularyLabClient.tsx supports Nastaliq Urdu gloss search and 1-edit-distance ESL typo fallback', () => {
    const vocab = readRepoFile(
      'src/components/features/practice/VocabularyLabClient.tsx'
    );

    assert.match(vocab, /export function isWithinOneEditDistance\(/);
    assert.match(vocab, /card\.urdu!\.includes\(rawTrimmed\)/);
    assert.match(vocab, /isWithinOneEditDistance\(q,\s*w\)/);
    assert.match(vocab, /placeholder="Search word, Urdu, or example\.\.\."/);

    // Evaluate the exact exported helper logic in isolation
    const fnMatch = vocab.match(
      /function isDamerauLevenshteinAtMostOne[\s\S]*?export function isWithinOneEditDistance[\s\S]*?\n\}/
    );
    assert.ok(fnMatch, 'isWithinOneEditDistance definition must be present');
    const jsBody = fnMatch[0]
      .replace(/:\s*string/g, '')
      .replace(/:\s*boolean/g, '')
      .replace(/^export\s+/m, '');
    const isWithinOneEditDistance = new Function(
      `${jsBody}\nreturn isWithinOneEditDistance;`
    )() as (a: string, b: string) => boolean;

    assert.equal(isWithinOneEditDistance('etikette', 'etiquette'), true);
    assert.equal(isWithinOneEditDistance('verfy', 'verify'), true);
    assert.equal(isWithinOneEditDistance('recieve', 'receive'), true);
    assert.equal(isWithinOneEditDistance('planet', 'verify'), false);
  });

  it('student-events.ts wires cross-tab BroadcastChannel sync safely for Node/SSR', () => {
    const events = readRepoFile('src/lib/events/student-events.ts');

    assert.match(events, /const HUD_SYNC_CHANNEL_NAME = 'mualim_hud_sync';/);
    assert.match(events, /typeof BroadcastChannel === 'undefined'/);
    assert.match(events, /new BroadcastChannel\(HUD_SYNC_CHANNEL_NAME\)/);
    assert.match(events, /senderId !== TAB_INSTANCE_ID/);

    // Calling dispatch/subscribe in Node (window === undefined) must not throw
    assert.doesNotThrow(() => {
      dispatchFluencyXpUpdate({ delta: 5 });
      const unsub = subscribeFluencyXpUpdate(() => {});
      unsub();
    });
  });

  it('globals.css locks light color-scheme, forced-colors, tabular timers, and A4 print resets while PrintReportButton is wired into Progress and IELTS M8 TRF', () => {
    const css = readRepoFile('src/app/globals.css');
    const progressList = readRepoFile(
      'src/components/features/progress/ProgressUnitList.tsx'
    );
    const mockSim = readRepoFile(
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx'
    );
    const printBtn = readRepoFile('src/components/ui/PrintReportButton.tsx');

    assert.match(css, /:root\s*\{[^}]*color-scheme:\s*light;/);
    assert.match(
      css,
      /@media\s*\(forced-colors:\s*active\)\s*\{[\s\S]*?border:\s*1px solid CanvasText;/
    );
    assert.match(
      css,
      /\.listen-repeat-timer,[\s\S]*?\.today-stat-pill\s*\{[^}]*font-variant-numeric:\s*tabular-nums;/
    );
    assert.match(
      css,
      /@media print\s*\{[\s\S]*?\.today-unified-command-card,[\s\S]*?\.ielts-hero,[\s\S]*?\.ielts-mock-trf/
    );
    assert.match(printBtn, /window\.print\(\)/);
    assert.match(printBtn, /print-hide/);
    assert.match(progressList, /<PrintReportButton\b/);
    assert.match(mockSim, /<PrintReportButton\b/);
  });

  it('pins .toLocaleString("en-US") across XP counters and unifies Learning Path route label + compact zero-progress banner', () => {
    const topbar = readRepoFile('src/components/layout/Topbar.tsx');
    const today = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    const progress = readRepoFile('src/app/(student)/progress/page.tsx');
    const banner = readRepoFile(
      'src/components/features/placement/PlacementInviteBanner.tsx'
    );

    for (const [name, src] of [
      ['Topbar.tsx', topbar],
      ['TodayStudioClient.tsx', today],
      ['progress/page.tsx', progress],
    ] as const) {
      assert.match(
        src,
        /\.toLocaleString\('en-US'\)/,
        `${name} must pin .toLocaleString('en-US')`
      );
      assert.doesNotMatch(
        src,
        /\.toLocaleString\(\s*\)/,
        `${name} must not contain bare .toLocaleString()`
      );
    }

    assert.match(
      topbar,
      /if \(pathname\.startsWith\('\/learning-path'\)\) return 'All Units';/
    );
    assert.doesNotMatch(topbar, /Quest Learning Path/);
    assert.match(banner, /compact\?:\s*boolean;/);
    assert.match(today, /compact=\{Boolean\(student\.hasZeroProgress\)\}/);
  });
});
