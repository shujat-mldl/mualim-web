import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  ACTIVE_MEDIA_PING_EVENT,
  dispatchActiveMediaPing,
  dispatchSpeakingMinutesUpdate,
  SPEAKING_MINUTES_UPDATE_EVENT,
  subscribeActiveMediaPing,
  subscribeSpeakingMinutesUpdate,
} from '../src/lib/events/student-events.ts';
import {
  getActiveOverlayCount,
  isTopmostOverlay,
  pushOverlay,
  removeOverlay,
  resetOverlayStackForTests,
} from '../src/lib/ui/overlay-stack.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

describe('UX Hardening Wave A — Overlay Stack, Media/Speaking Event Bus & Shell/Auth/Print Contracts', () => {
  it('overlay-stack.ts coordinates 3 stacked layers, topmost checks, re-push, and out-of-order removals deterministically', () => {
    resetOverlayStackForTests();
    assert.equal(getActiveOverlayCount(), 0);
    assert.equal(isTopmostOverlay('drawer'), false);

    pushOverlay('drawer');
    assert.equal(getActiveOverlayCount(), 1);
    assert.equal(isTopmostOverlay('drawer'), true);

    pushOverlay('analytics-sheet');
    pushOverlay('lab-warning-modal');
    assert.equal(getActiveOverlayCount(), 3);
    assert.equal(isTopmostOverlay('drawer'), false);
    assert.equal(isTopmostOverlay('analytics-sheet'), false);
    assert.equal(isTopmostOverlay('lab-warning-modal'), true);

    // Out-of-order removal of middle overlay leaves topmost intact
    removeOverlay('analytics-sheet');
    assert.equal(getActiveOverlayCount(), 2);
    assert.equal(isTopmostOverlay('lab-warning-modal'), true);

    // Re-pushing existing overlay promotes it to top without duplicating
    pushOverlay('drawer');
    assert.equal(getActiveOverlayCount(), 2);
    assert.equal(isTopmostOverlay('drawer'), true);
    assert.equal(isTopmostOverlay('lab-warning-modal'), false);

    removeOverlay('drawer');
    assert.equal(getActiveOverlayCount(), 1);
    assert.equal(isTopmostOverlay('lab-warning-modal'), true);

    removeOverlay('lab-warning-modal');
    assert.equal(getActiveOverlayCount(), 0);
    assert.equal(isTopmostOverlay('lab-warning-modal'), false);
  });

  it('student-events.ts exports live speaking-minutes and active-media ping event contracts', () => {
    assert.equal(SPEAKING_MINUTES_UPDATE_EVENT, 'mualim:speaking-minutes-update');
    assert.equal(ACTIVE_MEDIA_PING_EVENT, 'mualim:active-media-ping');
    assert.equal(typeof dispatchSpeakingMinutesUpdate, 'function');
    assert.equal(typeof subscribeSpeakingMinutesUpdate, 'function');
    assert.equal(typeof dispatchActiveMediaPing, 'function');
    assert.equal(typeof subscribeActiveMediaPing, 'function');
  });

  it('AppShell, Modal, SharedLabGuard, recorder, tts, Sidebar, and Toast enforce F2, F4, F7, F10, and F15', () => {
    const appShell = readRepoFile('src/components/layout/AppShell.tsx');
    const modal = readRepoFile('src/components/ui/Modal.tsx');
    const guard = readRepoFile('src/components/layout/SharedLabGuard.tsx');
    const sidebar = readRepoFile('src/components/layout/Sidebar.tsx');
    const toast = readRepoFile('src/components/ui/Toast.tsx');
    const recorder = readRepoFile('src/lib/audio/recorder.ts');
    const tts = readRepoFile('src/lib/speech/tts.ts');

    assert.match(appShell, /stopSpeechPlayback\(\)/);
    assert.match(appShell, /pushOverlay\(drawerOverlayId\)/);
    assert.match(appShell, /'app-shell-drawer'/);
    assert.match(appShell, /isTopmostOverlay\(drawerOverlayId\)/);
    assert.match(appShell, /subscribeSpeakingMinutesUpdate/);

    assert.match(modal, /pushOverlay\(overlayId\)/);
    assert.match(modal, /isTopmostOverlay\(overlayId\)/);
    assert.match(modal, /getActiveOverlayCount\(\) === 0/);

    assert.match(guard, /subscribeActiveMediaPing/);
    assert.match(recorder, /dispatchActiveMediaPing/);
    assert.match(tts, /dispatchActiveMediaPing/);
    assert.doesNotMatch(
      tts,
      /from\s+['"]@\//,
      'tts.ts must keep relative imports for direct Node --test execution'
    );

    assert.match(sidebar, /label:\s*'Today'/);
    assert.match(sidebar, /label:\s*'Speaking Studio'/);
    assert.match(sidebar, /label:\s*'Skill Gym'/);
    assert.match(sidebar, /label:\s*'Vocabulary Deck'/);

    assert.match(toast, /minWidth:\s*'36px'/);
    assert.match(toast, /minHeight:\s*'36px'/);
  });

  it('TodayStudioClient implements focus trap, overlay-stack, BiDi bdi isolation, live speaking sync, removes duplicate SpeakingGoalRing, and has zero Cobalt', () => {
    const today = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );

    assert.match(today, /'today-analytics-sheet'/);
    assert.match(today, /pushOverlay\(overlayId\)/);
    assert.match(today, /isTopmostOverlay\(overlayId\)/);
    assert.match(today, /analyticsDialogRef/);
    assert.match(today, /analyticsTriggerRef/);
    assert.match(today, /<bdi className="urdu-gloss-text">\{item\.urdu\}<\/bdi>/);
    assert.match(today, /subscribeSpeakingMinutesUpdate/);
    assert.doesNotMatch(today, /<SpeakingGoalRing\b/);

    const cobaltPattern = /#1D4ED8|--cobalt-|\bcobalt\b/i;
    assert.doesNotMatch(
      today,
      cobaltPattern,
      'TodayStudioClient.tsx must contain ZERO Cobalt strings'
    );
  });

  it('Login, Placement, Loading skeleton, and Error/NotFound routes enforce F3, F7, F10, F11, F18, and zero Cobalt in Auth/Banner', () => {
    const login = readRepoFile('src/app/(auth)/login/page.tsx');
    const banner = readRepoFile(
      'src/components/features/placement/PlacementInviteBanner.tsx'
    );
    const placement = readRepoFile(
      'src/components/features/placement/PlacementDiagnosticClient.tsx'
    );
    const loading = readRepoFile('src/app/(student)/loading.tsx');
    const errorPage = readRepoFile('src/app/(student)/error.tsx');
    const notFound = readRepoFile('src/app/not-found.tsx');
    const feedbackPage = readRepoFile(
      'src/app/(student)/feedback/[sessionId]/page.tsx'
    );

    const cobaltPattern = /#1D4ED8|--cobalt-|\bcobalt\b/i;
    assert.match(login, /AbortController/);
    assert.match(login, /ArrowLeft/);
    assert.match(login, /ArrowRight/);
    assert.match(login, /tabIndex=\{authMode === 'signin' \? 0 : -1\}/);
    assert.doesNotMatch(login, cobaltPattern);

    assert.match(banner, /AbortController/);
    assert.doesNotMatch(banner, cobaltPattern);

    assert.match(placement, /AbortController/);
    assert.match(placement, /dispatchSpeakingMinutesUpdate/);

    assert.match(loading, /today-studio-shell/);
    assert.match(loading, /today-band-1/);
    assert.match(loading, /today-band-2/);

    assert.match(errorPage, /Back to Today/);
    assert.match(errorPage, /top navigation menu/);
    assert.match(notFound, /Back to Today/);
    assert.match(feedbackPage, /Back to Today/);
  });

  it('globals.css enforces dark-hero focus dual-ring, dark-glass segmented, 36px hit targets, and @media print', () => {
    const css = readRepoFile('src/app/globals.css');

    assert.match(css, /@media\s+print\s*\{/);
    assert.match(css, /outline:\s*2px solid #FFFFFF;[\s\S]*?box-shadow:\s*0 0 0 5px var\(--cobalt-600\);/);
    assert.match(css, /\.vocab-studio-hero \.segmented[\s\S]*?\.world-map-hero \.segmented/);
    assert.match(css, /\.topbar-nav-pill,[\s\S]*?min-height:\s*36px;/);
    assert.match(css, /\.today-vocab-open-link\s*\{[^}]*width:\s*36px;[^}]*height:\s*36px;/);
    assert.match(css, /\.table-scroll\s*\{[^}]*overflow:\s*visible !important;/);

    const forbiddenTokens = [
      'N' + 'CP',
      'IG' + 'CSE',
      'CE' + 'FR',
      'Grade' + ' 9',
      'Grade' + ' 10',
      'Mat' + 'ric',
    ];
    const forbiddenRegex = new RegExp(`\\b(${forbiddenTokens.join('|')})\\b`);
    assert.doesNotMatch(css, forbiddenRegex);
  });
});
