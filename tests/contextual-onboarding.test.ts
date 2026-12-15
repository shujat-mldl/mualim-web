import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';
import { computeHasZeroLearningProgress } from '../src/lib/dashboard/metrics.ts';
import {
  clearAllOnboardingSessionState,
  dismissRouteTourForSession,
  dismissStarterQuestForSession,
  dismissSubGuideForSession,
  getOnboardingRevision,
  isRouteTourDismissedInSession,
  isStarterQuestDismissedInSession,
  isSubGuideDismissedInSession,
  resetRouteTourInSession,
  SESSION_QUEST_DISMISSED_PREFIX,
  SESSION_SUBGUIDE_PREFIX,
  SESSION_TOUR_PREFIX,
  shouldAutoOpenContextualTour,
  subscribeOnboardingState,
} from '../src/lib/onboarding/onboarding-state.ts';
import {
  getOnboardingTourForRoute,
  ONBOARDING_ROUTE_KEYS,
  ONBOARDING_TOUR_REGISTRY,
  resolveOnboardingRouteKey,
  type OnboardingRouteKey,
} from '../src/lib/onboarding/tour-registry.ts';

const ROOT = resolve(import.meta.dirname, '..');

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

function createMockSessionStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('Phase 1 — Contextual Onboarding, Zero-Progress Truth & Interactive Spotlight System', () => {
  it('computeHasZeroLearningProgress returns true for zero-progress students regardless of prior logins or placement and false on any progress or staff role', () => {
    const zeroStudent = {
      role: 'student' as const,
      hasLessonProgress: false,
      practicedVocabCount: 0,
      completedSpeakingSessionsCount: 0,
      totalVerifiedSpeakingSec: 0,
      verifiedSpeakingTurnsCount: 0,
      evaluatedWritingCount: 0,
    };

    assert.equal(computeHasZeroLearningProgress(zeroStudent), true);
    // Undefined role defaults to student treatment
    assert.equal(
      computeHasZeroLearningProgress({ ...zeroStudent, role: undefined }),
      true
    );

    // Any single learning signal immediately flips hasZeroProgress to false
    assert.equal(
      computeHasZeroLearningProgress({ ...zeroStudent, hasLessonProgress: true }),
      false
    );
    assert.equal(
      computeHasZeroLearningProgress({ ...zeroStudent, practicedVocabCount: 1 }),
      false
    );
    assert.equal(
      computeHasZeroLearningProgress({
        ...zeroStudent,
        completedSpeakingSessionsCount: 1,
      }),
      false
    );
    assert.equal(
      computeHasZeroLearningProgress({
        ...zeroStudent,
        totalVerifiedSpeakingSec: 12,
      }),
      false
    );
    assert.equal(
      computeHasZeroLearningProgress({
        ...zeroStudent,
        verifiedSpeakingTurnsCount: 1,
      }),
      false
    );
    assert.equal(
      computeHasZeroLearningProgress({ ...zeroStudent, evaluatedWritingCount: 1 }),
      false
    );

    // Staff roles never trigger zero-progress student onboarding
    assert.equal(
      computeHasZeroLearningProgress({ ...zeroStudent, role: 'teacher' }),
      false
    );
    assert.equal(
      computeHasZeroLearningProgress({ ...zeroStudent, role: 'coordinator' }),
      false
    );

    // Verify loader.ts exports and wires computeHasZeroLearningProgress into both branches without created_at gating
    const loaderSource = readRepoFile('src/lib/dashboard/loader.ts');
    assert.match(loaderSource, /export\s+\{\s*computeHasZeroLearningProgress\s*\}/);
    const callMatches = loaderSource.match(/computeHasZeroLearningProgress\(/g);
    assert.ok(
      callMatches && callMatches.length >= 2,
      'loader.ts must compute hasZeroProgress in both dev-preview and live Supabase branches'
    );
    assert.doesNotMatch(
      loaderSource,
      /created_at/,
      'loader.ts must never gate onboarding on account created_at'
    );
  });

  it('shouldAutoOpenContextualTour & sessionStorage store guarantee repeat-login visibility and zero localStorage persistence', () => {
    assert.equal(
      shouldAutoOpenContextualTour({
        isTeacherRoute: false,
        role: 'student',
        hasZeroProgress: true,
        forcePreview: false,
        dismissedInSession: false,
      }),
      true
    );

    assert.equal(
      shouldAutoOpenContextualTour({
        isTeacherRoute: false,
        role: 'student',
        hasZeroProgress: false,
        forcePreview: true,
        dismissedInSession: false,
      }),
      true
    );

    assert.equal(
      shouldAutoOpenContextualTour({
        isTeacherRoute: false,
        role: 'student',
        hasZeroProgress: true,
        forcePreview: false,
        dismissedInSession: true,
      }),
      false
    );

    assert.equal(
      shouldAutoOpenContextualTour({
        isTeacherRoute: false,
        role: 'student',
        hasZeroProgress: false,
        forcePreview: false,
        dismissedInSession: false,
      }),
      false
    );

    assert.equal(
      shouldAutoOpenContextualTour({
        isTeacherRoute: true,
        role: 'student',
        hasZeroProgress: true,
        forcePreview: true,
        dismissedInSession: false,
      }),
      false
    );

    assert.equal(
      shouldAutoOpenContextualTour({
        isTeacherRoute: false,
        role: 'teacher',
        hasZeroProgress: true,
        forcePreview: true,
        dismissedInSession: false,
      }),
      false
    );

    assert.equal(
      shouldAutoOpenContextualTour({
        isTeacherRoute: false,
        role: 'coordinator',
        hasZeroProgress: true,
        forcePreview: true,
        dismissedInSession: false,
      }),
      false
    );

    // Exercise sessionStorage-only lifecycle with mocked window.sessionStorage
    const originalWindow = globalThis.window;
    const mockSessionStorage = createMockSessionStorage();
    mockSessionStorage.setItem('unrelated_session_key', 'keep');

    Object.defineProperty(globalThis, 'window', {
      value: { sessionStorage: mockSessionStorage },
      configurable: true,
      writable: true,
    });

    let notifications = 0;
    const unsubscribe = subscribeOnboardingState(() => {
      notifications += 1;
    });

    try {
      const startRevision = getOnboardingRevision();
      assert.equal(isRouteTourDismissedInSession('stu-1', 'today'), false);

      dismissRouteTourForSession('stu-1', 'today');
      assert.equal(isRouteTourDismissedInSession('stu-1', 'today'), true);
      assert.equal(
        mockSessionStorage.getItem(`${SESSION_TOUR_PREFIX}stu-1:today`),
        '1'
      );

      resetRouteTourInSession('stu-1', 'today');
      assert.equal(isRouteTourDismissedInSession('stu-1', 'today'), false);

      dismissRouteTourForSession('stu-1', 'lesson');
      dismissStarterQuestForSession('stu-1');
      assert.equal(isRouteTourDismissedInSession('stu-1', 'lesson'), true);
      assert.equal(isStarterQuestDismissedInSession('stu-1'), true);
      assert.equal(
        mockSessionStorage.getItem(`${SESSION_QUEST_DISMISSED_PREFIX}stu-1`),
        '1'
      );

      // Sign-out clears every onboarding session marker while preserving unrelated keys
      clearAllOnboardingSessionState();
      assert.equal(isRouteTourDismissedInSession('stu-1', 'lesson'), false);
      assert.equal(isStarterQuestDismissedInSession('stu-1'), false);
      assert.equal(
        mockSessionStorage.getItem('unrelated_session_key'),
        'keep'
      );
      assert.ok(getOnboardingRevision() > startRevision);
      assert.ok(notifications >= 4);
    } finally {
      unsubscribe();
      if (originalWindow === undefined) {
        delete (globalThis as { window?: Window }).window;
      } else {
        Object.defineProperty(globalThis, 'window', {
          value: originalWindow,
          configurable: true,
          writable: true,
        });
      }
    }

    // Strict source audit: ZERO localStorage usage in onboarding-state.ts
    const stateSource = readRepoFile('src/lib/onboarding/onboarding-state.ts');
    assert.match(stateSource, /window\.sessionStorage/);
    assert.doesNotMatch(
      stateSource,
      /localStorage\.setItem|\blocalStorage\b/,
      'onboarding-state.ts must strictly use sessionStorage and never localStorage'
    );
  });

  it('tour-registry.ts defines all 10 student route tours, resolves every pathname accurately, and populates rich English + Urdu steps', () => {
    const expectedKeys: OnboardingRouteKey[] = [
      'today',
      'learning-path',
      'unit-overview',
      'lesson',
      'speaking-studio',
      'vocabulary',
      'skill-gym',
      'feedback',
      'progress',
      'placement',
    ];

    assert.deepEqual([...ONBOARDING_ROUTE_KEYS], expectedKeys);
    assert.equal(Object.keys(ONBOARDING_TOUR_REGISTRY).length, 10);

    // Pathname routing coverage
    assert.equal(resolveOnboardingRouteKey('/dashboard'), 'today');
    assert.equal(resolveOnboardingRouteKey('/dashboard?unit=u2'), 'today');
    assert.equal(resolveOnboardingRouteKey('/learning-path'), 'learning-path');
    assert.equal(
      resolveOnboardingRouteKey('/learning-path?stage=Foundation'),
      'learning-path'
    );
    assert.equal(resolveOnboardingRouteKey('/units/u1'), 'unit-overview');
    assert.equal(resolveOnboardingRouteKey('/lessons/u1-l1'), 'lesson');
    assert.equal(
      resolveOnboardingRouteKey('/speaking-studio'),
      'speaking-studio'
    );
    assert.equal(
      resolveOnboardingRouteKey('/speaking-studio?mode=partner'),
      'speaking-studio'
    );
    assert.equal(
      resolveOnboardingRouteKey('/practice/vocabulary'),
      'vocabulary'
    );
    assert.equal(
      resolveOnboardingRouteKey('/practice/writing-grammar'),
      'skill-gym'
    );
    assert.equal(resolveOnboardingRouteKey('/feedback/sess-123'), 'feedback');
    assert.equal(resolveOnboardingRouteKey('/progress'), 'progress');
    assert.equal(resolveOnboardingRouteKey('/placement'), 'placement');

    // Non-student / teacher routes map to null
    assert.equal(resolveOnboardingRouteKey('/teacher'), null);
    assert.equal(resolveOnboardingRouteKey('/teacher/analytics'), null);
    assert.equal(resolveOnboardingRouteKey('/login'), null);
    assert.equal(resolveOnboardingRouteKey('/'), null);

    // Every single tour & step must carry rich, non-empty instructional content + Urdu script
    for (const key of expectedKeys) {
      const tour = getOnboardingTourForRoute(key);
      assert.equal(tour.routeKey, key);
      assert.ok(tour.tourTitle.trim().length >= 8);
      assert.ok(tour.tourBadge.trim().length >= 4);
      assert.ok(
        tour.steps.length >= 3 && tour.steps.length <= 4,
        `${key} tour must have 3-4 concise steps`
      );

      const seenIds = new Set<string>();
      for (const step of tour.steps) {
        assert.ok(step.id.trim().length > 0);
        assert.equal(
          seenIds.has(step.id),
          false,
          `Duplicate step id ${step.id} in ${key}`
        );
        seenIds.add(step.id);

        assert.ok(step.eyebrow.trim().length > 0);
        assert.ok(step.title.trim().length > 0);
        assert.ok(step.body.trim().length >= 40);
        assert.ok(step.tryItHint.trim().length >= 15);
        assert.ok(step.targetSelector.trim().length > 0);
        assert.match(
          step.urduBody,
          /[\u0600-\u06FF]/,
          `Step ${step.id} in ${key} must include natural Urdu script`
        );
      }
    }
  });

  it('enforces hygiene, zero Cobalt, non-blocking spotlight pointer-events, overlay-stack isolation, and semantic h2 headings', () => {
    const forbiddenExamTokens = [
      'N' + 'CP',
      'IG' + 'CSE',
      'CE' + 'FR',
      'Grade' + ' 9',
      'Grade' + ' 10',
      'Mat' + 'ric',
    ];
    const forbiddenExamRegex = new RegExp(
      `\\b(${forbiddenExamTokens.join('|')})\\b`
    );
    const mindMapRegex = new RegExp(
      `${'spider' + '-web'}|${'constell' + 'ation'}`,
      'i'
    );
    const playerRegex = new RegExp(`\\b${'play' + 'ers?'}\\b`, 'i');
    const staleAiDrillRegex = /Generate Fresh AI|AI Fresh Drill/;
    const cobaltRegex = /#1D4ED8|#2563EB|--cobalt-|\bcobalt\b/i;

    const onboardingFiles = [
      'src/lib/onboarding/onboarding-state.ts',
      'src/lib/onboarding/tour-registry.ts',
      'src/components/features/onboarding/ContextualTourOverlay.tsx',
      'src/components/features/onboarding/FirstStepsQuestCard.tsx',
      'src/components/features/onboarding/LessonStepProgressiveGuide.tsx',
      'src/components/features/onboarding/SpeakingStudioProgressiveGuide.tsx',
      'src/components/features/onboarding/PracticeLabProgressiveGuide.tsx',
      'src/components/layout/Topbar.tsx',
    ];

    for (const file of onboardingFiles) {
      const content = readRepoFile(file);
      assert.doesNotMatch(
        content,
        cobaltRegex,
        `${file} must contain ZERO Cobalt tokens or strings`
      );
      assert.doesNotMatch(
        content,
        forbiddenExamRegex,
        `${file} must contain ZERO forbidden exam/grade strings`
      );
      assert.doesNotMatch(
        content,
        mindMapRegex,
        `${file} must contain ZERO obsolete mind-map strings`
      );
      assert.doesNotMatch(
        content,
        playerRegex,
        `${file} must use Student/Classmate instead of obsolete player terms`
      );
      assert.doesNotMatch(
        content,
        staleAiDrillRegex,
        `${file} must not reference stale Generate Fresh AI labels`
      );
    }

    // ContextualTourOverlay non-modal & accessibility contracts
    const overlaySource = readRepoFile(
      'src/components/features/onboarding/ContextualTourOverlay.tsx'
    );
    assert.match(overlaySource, /role="region"/);
    assert.match(overlaySource, /aria-label="Interactive page guide"/);
    assert.match(overlaySource, /<h2\b/);
    assert.doesNotMatch(overlaySource, /<h3\b/);
    assert.doesNotMatch(
      overlaySource,
      /pushOverlay/,
      'ContextualTourOverlay must remain non-modal and never call pushOverlay'
    );
    assert.doesNotMatch(
      overlaySource,
      /document\.body\.style\.overflow/,
      'ContextualTourOverlay must never lock page scroll'
    );
    assert.match(
      overlaySource,
      /getActiveOverlayCount\(\)\s*>\s*0/,
      'ContextualTourOverlay must yield Escape to active modals/drawers'
    );
    assert.match(overlaySource, /subscribeLabSignOut/);
    assert.match(overlaySource, /clearAllOnboardingSessionState/);
    assert.match(overlaySource, /getProgressTone/);

    // FirstStepsQuestCard semantic heading & session-only contracts
    const starterCardSource = readRepoFile(
      'src/components/features/onboarding/FirstStepsQuestCard.tsx'
    );
    assert.match(starterCardSource, /<h2\b/);
    assert.doesNotMatch(starterCardSource, /<h3\b/);
    assert.match(starterCardSource, /dispatchOpenContextualGuide/);
    assert.match(starterCardSource, /dismissStarterQuestForSession/);
    assert.match(starterCardSource, /Start 4-Step Page Tour/);

    // Topbar & AppShell wiring
    const topbarSource = readRepoFile('src/components/layout/Topbar.tsx');
    assert.match(topbarSource, /className="guide-hud-pill"/);
    assert.match(topbarSource, /aria-label="Open page guide"/);
    assert.match(topbarSource, /data-tour="topbar-urdu-xp"/);

    const appShellSource = readRepoFile('src/components/layout/AppShell.tsx');
    assert.match(appShellSource, /<ContextualTourOverlay\b/);
    assert.match(appShellSource, /dispatchOpenContextualGuide/);

    // CSS non-blocking spotlight ring + print hiding
    const cssSource = readRepoFile('src/app/globals.css');
    assert.match(
      cssSource,
      /\.tour-spotlight-ring\s*\{[^}]*pointer-events:\s*none;/,
      '.tour-spotlight-ring must enforce pointer-events: none'
    );
    assert.match(
      cssSource,
      /@media\s+print\s*\{[\s\S]*\.progressive-subguide-strip,[\s\S]*\.tour-spotlight-ring,[\s\S]*\.contextual-tour-dock,[\s\S]*\.first-steps-quest-card,[\s\S]*\.guide-hud-pill\s*\{[\s\S]*display:\s*none !important;/,
      'Onboarding chrome and progressive sub-guides must be hidden in @media print'
    );
  });

  it('Phase 2: preserves zero-progress onboarding after +30 XP placement bonus, enforces session-only sub-guide dismissals, and audits all 3 progressive sub-guides', () => {
    // 1. Placement-XP edge case regression check: must compare liveFluencyXp <= student.fluencyXp (not === 0)
    const overlaySource = readRepoFile(
      'src/components/features/onboarding/ContextualTourOverlay.tsx'
    );
    const starterCardSource = readRepoFile(
      'src/components/features/onboarding/FirstStepsQuestCard.tsx'
    );

    assert.match(
      overlaySource,
      /Boolean\(student\.hasZeroProgress\)\s*&&\s*liveFluencyXp\s*<=\s*student\.fluencyXp/,
      'ContextualTourOverlay must keep onboarding active when a zero-progress student has placement bonus XP'
    );
    assert.doesNotMatch(
      overlaySource,
      /liveFluencyXp\s*===\s*0/,
      'ContextualTourOverlay must not drop zero-progress onboarding at placement XP > 0'
    );

    assert.match(
      starterCardSource,
      /Boolean\(student\.hasZeroProgress\)\s*&&\s*liveFluencyXp\s*<=\s*student\.fluencyXp/,
      'FirstStepsQuestCard must keep starter quest visible when a zero-progress student has placement bonus XP'
    );
    assert.doesNotMatch(
      starterCardSource,
      /liveFluencyXp\s*===\s*0/,
      'FirstStepsQuestCard must not drop zero-progress starter quest at placement XP > 0'
    );

    // 2. Session-only sub-guide dismissal lifecycle (zero localStorage calls)
    const originalWindow = globalThis.window;
    const mockSessionStorage = createMockSessionStorage();
    let localStorageAccessed = false;
    const trappingLocalStorage = new Proxy(
      {},
      {
        get() {
          localStorageAccessed = true;
          throw new Error('localStorage must never be accessed by onboarding-state');
        },
      }
    );

    Object.defineProperty(globalThis, 'window', {
      value: {
        sessionStorage: mockSessionStorage,
        localStorage: trappingLocalStorage,
      },
      configurable: true,
      writable: true,
    });

    try {
      assert.equal(isSubGuideDismissedInSession('stu-2', 'lesson-steps'), false);
      assert.equal(
        isSubGuideDismissedInSession('stu-2', 'speaking-studio-live'),
        false
      );

      dismissSubGuideForSession('stu-2', 'lesson-steps');
      dismissSubGuideForSession('stu-2', 'speaking-studio-live');
      assert.equal(isSubGuideDismissedInSession('stu-2', 'lesson-steps'), true);
      assert.equal(
        isSubGuideDismissedInSession('stu-2', 'speaking-studio-live'),
        true
      );
      assert.equal(
        mockSessionStorage.getItem(`${SESSION_SUBGUIDE_PREFIX}stu-2:lesson-steps`),
        '1'
      );

      clearAllOnboardingSessionState();
      assert.equal(isSubGuideDismissedInSession('stu-2', 'lesson-steps'), false);
      assert.equal(
        isSubGuideDismissedInSession('stu-2', 'speaking-studio-live'),
        false
      );
      assert.equal(localStorageAccessed, false);
    } finally {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: Window }).window;
      } else {
        Object.defineProperty(globalThis, 'window', {
          value: originalWindow,
          configurable: true,
          writable: true,
        });
      }
    }

    // 3. Audit all 3 Phase 2 progressive sub-guides for semantic h2, UrduGloss, TTS, non-modal & hygiene contracts
    const subGuideFiles = [
      'src/components/features/onboarding/LessonStepProgressiveGuide.tsx',
      'src/components/features/onboarding/SpeakingStudioProgressiveGuide.tsx',
      'src/components/features/onboarding/PracticeLabProgressiveGuide.tsx',
    ];

    for (const file of subGuideFiles) {
      const source = readRepoFile(file);
      assert.match(source, /<h2\b/, `${file} must use semantic <h2> headings`);
      assert.doesNotMatch(
        source,
        /<h3\b/,
        `${file} must not render orphan <h3> headings`
      );
      assert.match(
        source,
        /<UrduGloss\b/,
        `${file} must wire Nastaliq <UrduGloss /> support`
      );
      assert.match(
        source,
        /speakEnglishText\(/,
        `${file} must wire TTS speakEnglishText() support`
      );
      assert.match(
        source,
        /dismissSubGuideForSession/,
        `${file} must dismiss strictly via sessionStorage sub-guide helpers`
      );
      assert.match(
        source,
        /isSubGuideDismissedInSession/,
        `${file} must read sessionStorage sub-guide dismissal state`
      );
      assert.match(
        source,
        /subscribeLabSignOut/,
        `${file} must reset local state on mualim:signout`
      );
      assert.doesNotMatch(
        source,
        /pushOverlay|document\.body\.style\.overflow|localStorage/,
        `${file} must stay non-modal, non-scroll-locking, and zero-localStorage`
      );
    }

    // 4. Verify rock-solid [data-tour="..."] selectors across lesson, studio, practice & feedback tours
    const registrySource = readRepoFile('src/lib/onboarding/tour-registry.ts');
    for (const dataTour of [
      'lesson-stepper',
      'lesson-stage-shell',
      'lesson-transport',
      'studio-mode-switch',
      'studio-audio-controls',
      'studio-stage',
      'vocab-unit-filter',
      'vocab-view-switcher',
      'vocab-stage',
      'gym-unit-filter',
      'gym-mode-tabs',
      'gym-view-switcher',
      'gym-fresh-drill',
      'feedback-rubric',
      'feedback-filter',
      'feedback-coaching-card',
    ]) {
      assert.ok(
        registrySource.includes(`[data-tour="${dataTour}"]`),
        `tour-registry.ts must reference [data-tour="${dataTour}"]`
      );
    }
  });
});
