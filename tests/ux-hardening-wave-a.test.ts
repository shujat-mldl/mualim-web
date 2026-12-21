import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import {
  ACTIVE_MEDIA_PING_EVENT,
  dispatchActiveMediaPing,
  subscribeActiveMediaPing,
} from '../src/lib/events/student-events.ts';
import {
  TRANSCRIBE_UPLOAD_TIMEOUT_MS,
  isAbortTimeoutError,
  resolveApiClientError,
  resolveNetworkCatchError,
} from '../src/lib/ui/api-client-error.ts';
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

  it('student-events.ts exports active-media ping event contracts', () => {
    assert.equal(ACTIVE_MEDIA_PING_EVENT, 'mualim:active-media-ping');
    assert.equal(typeof dispatchActiveMediaPing, 'function');
    assert.equal(typeof subscribeActiveMediaPing, 'function');
  });

  it('AppShell, Modal, SharedLabGuard, recorder, tts, Sidebar, and Toast enforce F2, F4, F7, and F15', () => {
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
    assert.match(sidebar, /label:\s*'1-on-1 AI Coach'/);
    assert.match(sidebar, /label:\s*'Speaking Feedback'/);
    assert.match(sidebar, /label:\s*'Vocabulary Flashcards'/);
    assert.match(sidebar, /label:\s*'Sound & Stress Gym'/);
    assert.match(sidebar, /label:\s*'Skill Gym'/);

    assert.match(toast, /minWidth:\s*'36px'/);
    assert.match(toast, /minHeight:\s*'36px'/);
  });

  it('TodayStudioClient keeps compact above-the-fold Guided Mission + Unit Context Bar + full-width Lesson Spine with zero Band 3, Today Vocab, Analytics Sheet, or Cobalt', () => {
    const today = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );

    assert.match(today, /today-unit-selector-wrap/);
    assert.match(today, /data-tour="today-unit-selector"/);
    assert.match(today, /today-quick-launch-bar/);
    assert.match(today, /today-spine-expand-btn/);
    assert.match(today, /badge-stage-prominent/);
    assert.doesNotMatch(today, /today-unit-context-bar/);
    assert.match(today, /className="mualim-card today-lesson-spine-card"/);
    assert.doesNotMatch(today, /today-band-3/);
    assert.doesNotMatch(today, /today-vocab-card/);
    assert.doesNotMatch(today, /today-mission-urdu-wrap/);
    assert.doesNotMatch(today, /today-readiness-box/);
    assert.doesNotMatch(today, /Unit Overview/);
    assert.doesNotMatch(today, /today-analytics-sheet/);
    assert.doesNotMatch(today, /<SpeakingGoalRing\b/);
    assert.doesNotMatch(today, /<WeeklySpeakingChart\b/);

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

describe('Audit Wave A (F-01..F-05): IELTS Exam Safety, M7 Dialog Focus Trap, URL Filter Sync & 401/429 Recovery', () => {
  it('resolveApiClientError, isAbortTimeoutError & resolveNetworkCatchError handle 401, 429, fallback, and AbortError cleanly', () => {
    assert.equal(TRANSCRIBE_UPLOAD_TIMEOUT_MS, 25_000);

    const err401 = resolveApiClientError({
      status: 401,
      payloadError: 'Unauthorized',
      fallbackMessage: 'Fallback',
    });
    assert.equal(err401.isSessionExpired, true);
    assert.equal(err401.isRateLimited, false);
    assert.equal(err401.retryAfterSec, null);
    assert.match(err401.message, /school-lab session expired/i);
    assert.match(err401.message, /\/login/);

    const err429Seconds = resolveApiClientError({
      status: 429,
      retryAfterHeader: '45',
      fallbackMessage: 'Fallback',
    });
    assert.equal(err429Seconds.isSessionExpired, false);
    assert.equal(err429Seconds.isRateLimited, true);
    assert.equal(err429Seconds.retryAfterSec, 45);
    assert.match(err429Seconds.message, /45 seconds/);

    const err429Minutes = resolveApiClientError({
      status: 429,
      retryAfterHeader: '120',
      fallbackMessage: 'Fallback',
    });
    assert.equal(err429Minutes.isRateLimited, true);
    assert.equal(err429Minutes.retryAfterSec, 120);
    assert.match(err429Minutes.message, /about 2 minutes/);

    const err429Payload = resolveApiClientError({
      status: 429,
      retryAfterHeader: '30',
      payloadError: 'Custom server cooldown message',
      fallbackMessage: 'Fallback',
    });
    assert.equal(err429Payload.message, 'Custom server cooldown message');
    assert.equal(err429Payload.retryAfterSec, 30);

    const err500 = resolveApiClientError({
      status: 500,
      payloadError: '  ',
      fallbackMessage: 'Fallback error message',
    });
    assert.equal(err500.isSessionExpired, false);
    assert.equal(err500.isRateLimited, false);
    assert.equal(err500.retryAfterSec, null);
    assert.equal(err500.message, 'Fallback error message');

    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';
    assert.equal(isAbortTimeoutError(abortErr), true);
    assert.equal(isAbortTimeoutError(new Error('Network fail')), false);
    assert.equal(isAbortTimeoutError('AbortError'), false);

    assert.match(
      resolveNetworkCatchError(abortErr, 'Generic fallback'),
      /timed out after 25 seconds/i
    );
    assert.equal(
      resolveNetworkCatchError(new Error('offline'), 'Generic fallback'),
      'Generic fallback'
    );
  });

  it('SpeakingStudioClient routes non-OK HTTP statuses through resolveApiClientError', () => {
    const speakingStudio = readRepoFile(
      'src/components/features/speaking/SpeakingStudioClient.tsx'
    );
    assert.match(speakingStudio, /resolveApiClientError/);
    const matches = speakingStudio.match(/resolveApiClientError\(/g) ?? [];
    assert.ok(
      matches.length >= 4,
      'SpeakingStudioClient should route session, turn, transcribe, and feedback errors through resolveApiClientError'
    );
  });

  it('IeltsMockSimulatorClient enforces 25s AbortController, retained voice-blob Retry Upload, resolveApiClientError, and beforeunload guard', () => {
    const mockSim = readRepoFile(
      'src/components/features/ielts/IeltsMockSimulatorClient.tsx'
    );
    assert.match(mockSim, /TRANSCRIBE_UPLOAD_TIMEOUT_MS/);
    assert.match(mockSim, /new AbortController\(\)/);
    assert.match(mockSim, /signal:\s*controller\.signal/);
    assert.match(mockSim, /failedRecordingsByPromptId/);
    assert.match(mockSim, /Retry Upload/);
    assert.match(mockSim, /resolveApiClientError\(/);
    assert.match(mockSim, /hasUnsavedExamProgress/);
    assert.match(mockSim, /addEventListener\('beforeunload'/);
    assert.match(mockSim, /removeEventListener\('beforeunload'/);
  });

  it('IeltsSpeakingMasteryStudio enforces 25s AbortController, retained voice-blob Retry Upload, and resolveApiClientError', () => {
    const ieltsSpeaking = readRepoFile(
      'src/components/features/ielts/IeltsSpeakingMasteryStudio.tsx'
    );
    assert.match(ieltsSpeaking, /TRANSCRIBE_UPLOAD_TIMEOUT_MS/);
    assert.match(ieltsSpeaking, /new AbortController\(\)/);
    assert.match(ieltsSpeaking, /signal:\s*controller\.signal/);
    assert.match(ieltsSpeaking, /failedRecordingsByPromptId/);
    assert.match(ieltsSpeaking, /Retry Upload/);
    assert.match(ieltsSpeaking, /resolveApiClientError\(/);
  });

  it('IeltsHubClient and /ielts page implement M7 dossier focus containment, scroll lock, and URL filter sync without useSearchParams', () => {
    const ieltsHub = readRepoFile(
      'src/components/features/ielts/IeltsHubClient.tsx'
    );
    const ieltsPage = readRepoFile('src/app/(student)/ielts/page.tsx');

    assert.match(ieltsHub, /'ielts-dossier-modal'/);
    assert.match(ieltsHub, /pushOverlay\(overlayId\)/);
    assert.match(ieltsHub, /removeOverlay\(overlayId\)/);
    assert.match(ieltsHub, /isTopmostOverlay\(overlayId\)/);
    assert.match(ieltsHub, /getActiveOverlayCount\(\) === 0/);
    assert.match(ieltsHub, /document\.body\.style\.overflow = 'hidden'/);
    assert.match(ieltsHub, /dossierDialogRef/);
    assert.match(ieltsHub, /dossierPreviousFocusRef/);
    assert.match(ieltsHub, /event\.key === 'Tab'/);
    assert.match(ieltsHub, /router\.replace\(/);
    assert.doesNotMatch(ieltsHub, /\buseSearchParams\b/);

    assert.match(ieltsPage, /searchParams\?:/);
    assert.match(ieltsPage, /initialTrackViewScope/);
  });

  it('ProgressUnitList and /progress page hydrate initialStageFilter from server searchParams and sync via router.replace without useSearchParams', () => {
    const progressList = readRepoFile(
      'src/components/features/progress/ProgressUnitList.tsx'
    );
    const progressPage = readRepoFile('src/app/(student)/progress/page.tsx');

    assert.match(progressList, /initialStageFilter/);
    assert.match(progressList, /router\.replace\(/);
    assert.match(progressList, /\/progress\?stage=/);
    assert.doesNotMatch(progressList, /\buseSearchParams\b/);

    assert.match(progressPage, /searchParams\?:/);
    assert.match(progressPage, /initialStageFilter=\{parsedStage\}/);
  });
});
