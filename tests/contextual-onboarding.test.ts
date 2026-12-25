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
  computeLeaderArrowGeometry,
  getOnboardingTourForRoute,
  ONBOARDING_ROUTE_KEYS,
  ONBOARDING_TOUR_REGISTRY,
  resolveActiveOnboardingTourKey,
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

  it('tour-registry.ts defines all 30 student route & lesson sub-beat tours (including Listening Quests, 2-Up Partner, IELTS Studio, M8 Simulations, OET Healthcare Hub/Lesson/Simulation, Career Hub/Lesson/Simulation, O-Level & Board Hub/Lesson/Simulation, and all 6 inside-lesson steps), resolves every pathname & studio/lesson context accurately, and populates rich highlights + Urdu steps', () => {
    const expectedKeys: OnboardingRouteKey[] = [
      'today',
      'learning-path',
      'unit-overview',
      'lesson',
      'lesson-step-1',
      'lesson-step-2',
      'lesson-step-3',
      'lesson-step-4-grammar',
      'lesson-step-4-writing',
      'lesson-step-5',
      'speaking-studio',
      'speaking-partner',
      'vocabulary',
      'skill-gym',
      'listening',
      'feedback',
      'progress',
      'placement',
      'ielts-hub',
      'ielts-lesson',
      'ielts-simulation',
      'oet-hub',
      'oet-lesson',
      'oet-simulation',
      'career-hub',
      'career-lesson',
      'career-simulation',
      'olevel-hub',
      'olevel-lesson',
      'olevel-simulation',
    ];

    assert.deepEqual([...ONBOARDING_ROUTE_KEYS], expectedKeys);
    assert.equal(Object.keys(ONBOARDING_TOUR_REGISTRY).length, 30);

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
      resolveActiveOnboardingTourKey('/lessons/u1-l1'),
      'lesson-step-1'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/lessons/u1-l1', { lessonStep: 1 }),
      'lesson-step-1'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/lessons/u1-l1', { lessonStep: 2 }),
      'lesson-step-2'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/lessons/u1-l1', { lessonStep: 3 }),
      'lesson-step-3'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/lessons/u1-l1', { search: '?step=3' }),
      'lesson-step-3'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/lessons/u1-l1', {
        lessonStep: 4,
        step4Tab: 'grammar',
      }),
      'lesson-step-4-grammar'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/lessons/u1-l1', {
        lessonStep: 4,
        step4Tab: 'writing',
      }),
      'lesson-step-4-writing'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/lessons/u1-l1', { lessonStep: 5 }),
      'lesson-step-5'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/lessons/u1-l1', {
        lessonStep: 2,
        search: '?step=5',
      }),
      'lesson-step-2'
    );
    assert.equal(
      resolveOnboardingRouteKey('/speaking-studio'),
      'speaking-studio'
    );
    assert.equal(
      resolveOnboardingRouteKey('/speaking-studio?mode=partner'),
      'speaking-studio'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/speaking-studio', {
        studioMode: 'partner',
      }),
      'speaking-partner'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/speaking-studio', {
        search: '?mode=partner',
      }),
      'speaking-partner'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/speaking-studio', {
        studioMode: 'coach',
        search: '?mode=partner',
      }),
      'speaking-studio'
    );
    assert.equal(
      resolveActiveOnboardingTourKey('/dashboard', { studioMode: 'partner' }),
      'today'
    );
    assert.equal(
      resolveOnboardingRouteKey('/practice/vocabulary'),
      'vocabulary'
    );
    assert.equal(
      resolveOnboardingRouteKey('/practice/writing-grammar'),
      'skill-gym'
    );
    assert.equal(
      resolveOnboardingRouteKey('/practice/listening'),
      'listening'
    );
    assert.equal(resolveOnboardingRouteKey('/feedback/sess-123'), 'feedback');
    assert.equal(resolveOnboardingRouteKey('/progress'), 'progress');
    assert.equal(resolveOnboardingRouteKey('/placement'), 'placement');
    assert.equal(resolveOnboardingRouteKey('/ielts'), 'ielts-hub');
    assert.equal(
      resolveOnboardingRouteKey('/ielts/lessons/ielts-m1-l1'),
      'ielts-lesson'
    );
    assert.equal(
      resolveOnboardingRouteKey('/ielts/simulations/ielts-m8-s2'),
      'ielts-simulation'
    );
    assert.equal(resolveOnboardingRouteKey('/oet'), 'oet-hub');
    assert.equal(
      resolveOnboardingRouteKey('/oet/lessons/o1-l1'),
      'oet-lesson'
    );
    assert.equal(
      resolveOnboardingRouteKey('/oet/simulations/o8-m1'),
      'oet-simulation'
    );
    assert.equal(
      resolveOnboardingRouteKey('/oet/simulations/o8-m2'),
      'oet-simulation'
    );
    assert.equal(resolveOnboardingRouteKey('/career'), 'career-hub');
    assert.equal(
      resolveOnboardingRouteKey('/career/lessons/c1-l1'),
      'career-lesson'
    );
    assert.equal(
      resolveOnboardingRouteKey('/career/simulations/c8-m1'),
      'career-simulation'
    );
    assert.equal(
      resolveOnboardingRouteKey('/career/simulations/c8-m2'),
      'career-simulation'
    );
    assert.equal(resolveOnboardingRouteKey('/olevel'), 'olevel-hub');
    assert.equal(
      resolveOnboardingRouteKey('/olevel/lessons/ob1-l1'),
      'olevel-lesson'
    );
    assert.equal(
      resolveOnboardingRouteKey('/olevel/simulations/ob8-m1'),
      'olevel-simulation'
    );
    assert.equal(
      resolveOnboardingRouteKey('/olevel/simulations/ob8-m2'),
      'olevel-simulation'
    );

    // Non-student / teacher routes map to null
    assert.equal(resolveOnboardingRouteKey('/teacher'), null);
    assert.equal(resolveOnboardingRouteKey('/teacher/analytics'), null);
    assert.equal(resolveOnboardingRouteKey('/login'), null);
    assert.equal(resolveOnboardingRouteKey('/'), null);

    // Explicit deep-coverage step counts for enhanced & inside-lesson tours
    assert.equal(getOnboardingTourForRoute('today').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('unit-overview').steps.length, 6);
    assert.equal(getOnboardingTourForRoute('lesson').steps.length, 5);
    assert.equal(getOnboardingTourForRoute('lesson-step-1').steps.length, 5);
    assert.equal(getOnboardingTourForRoute('lesson-step-2').steps.length, 5);
    assert.equal(getOnboardingTourForRoute('lesson-step-3').steps.length, 5);
    assert.equal(
      getOnboardingTourForRoute('lesson-step-4-grammar').steps.length,
      5
    );
    assert.equal(
      getOnboardingTourForRoute('lesson-step-4-writing').steps.length,
      4
    );
    assert.equal(getOnboardingTourForRoute('lesson-step-5').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('speaking-studio').steps.length, 5);
    assert.equal(getOnboardingTourForRoute('speaking-partner').steps.length, 5);
    assert.equal(getOnboardingTourForRoute('ielts-hub').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('ielts-lesson').steps.length, 5);
    assert.equal(getOnboardingTourForRoute('ielts-simulation').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('oet-hub').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('oet-lesson').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('oet-simulation').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('career-hub').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('career-lesson').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('career-simulation').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('olevel-hub').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('olevel-lesson').steps.length, 4);
    assert.equal(getOnboardingTourForRoute('olevel-simulation').steps.length, 4);

    // Verify Full Sheet ('sheet') is default grammar layout in both Lesson Step 4 and Skill Gym
    const grammarTabsSource = readRepoFile(
      'src/components/features/lesson/GrammarWritingTabs.tsx'
    );
    const skillGymSource = readRepoFile(
      'src/components/features/practice/WritingGrammarLabClient.tsx'
    );
    assert.match(
      grammarTabsSource,
      /useState<'deck'\s*\|\s*'sheet'>\(\s*'sheet'\s*\)/,
      'GrammarWritingTabs must default grammarViewMode to Full Sheet ("sheet")'
    );
    assert.match(
      skillGymSource,
      /useState<'deck'\s*\|\s*'sheet'>\(\s*'sheet'\s*\)/,
      'WritingGrammarLabClient must default grammarViewMode to Full Sheet ("sheet")'
    );

    // Every single tour & step must carry rich instructional content, >= 2 highlights + Urdu script
    for (const key of expectedKeys) {
      const tour = getOnboardingTourForRoute(key);
      assert.equal(tour.routeKey, key);
      assert.ok(tour.tourTitle.trim().length >= 8);
      assert.ok(tour.tourBadge.trim().length >= 4);
      assert.ok(
        tour.steps.length >= 3 && tour.steps.length <= 7,
        `${key} tour must have 3-7 focused steps`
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
        assert.ok(
          Array.isArray(step.highlights) && step.highlights.length >= 2,
          `Step ${step.id} in ${key} must include at least 2 scannable highlights`
        );
        for (const bullet of step.highlights) {
          assert.ok(
            bullet.trim().length >= 12,
            `Highlight bullet in ${key}:${step.id} must be descriptive`
          );
        }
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
    assert.match(overlaySource, /handleDockPointerDown/);
    assert.match(overlaySource, /Drag to move/);
    assert.match(overlaySource, /Reset guide position/);

    // First-time learner banner card removed from TodayStudioClient to keep Today hero immediately above the fold
    const todayStudioSource = readRepoFile(
      'src/components/features/today/TodayStudioClient.tsx'
    );
    assert.doesNotMatch(todayStudioSource, /FirstStepsQuestCard/);

    // Topbar & AppShell wiring
    const topbarSource = readRepoFile('src/components/layout/Topbar.tsx');
    assert.match(topbarSource, /isGuideActive\?: boolean/);
    assert.match(topbarSource, /guide-hud-pill\$\{isGuideActive \? ' is-active' : ''\}/);
    assert.match(topbarSource, /aria-pressed=\{isGuideActive\}/);
    assert.match(topbarSource, /'Close active page guide'/);
    assert.match(topbarSource, /'Open page guide'/);
    assert.match(topbarSource, /data-tour="topbar-urdu-xp"/);

    const appShellSource = readRepoFile('src/components/layout/AppShell.tsx');
    assert.match(appShellSource, /<ContextualTourOverlay\b/);
    assert.match(appShellSource, /dispatchOpenContextualGuide/);
    assert.match(appShellSource, /dispatchCloseContextualGuide/);

    // CSS non-blocking spotlight ring, SVG leader arrow, pointer beak, pinned sticky footer & print hiding
    const cssSource = readRepoFile('src/app/globals.css');
    assert.match(
      cssSource,
      /@keyframes\s+guide-pill-blink/,
      'globals.css must define @keyframes guide-pill-blink for the active Guide button'
    );
    assert.match(
      cssSource,
      /\.tour-spotlight-ring\s*\{[^}]*pointer-events:\s*none;/,
      '.tour-spotlight-ring must enforce pointer-events: none'
    );
    assert.match(
      cssSource,
      /\.tour-leader-arrow-svg\s*\{[^}]*pointer-events:\s*none;/,
      '.tour-leader-arrow-svg must enforce pointer-events: none'
    );
    assert.match(
      cssSource,
      /\.tour-target-pointer-tag\s*\{[^}]*pointer-events:\s*none;/,
      '.tour-target-pointer-tag must enforce pointer-events: none'
    );
    assert.match(
      cssSource,
      /\.contextual-tour-dock\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;[^}]*overflow:\s*hidden;/,
      '.contextual-tour-dock must use flex column layout with pinned header/footer'
    );
    assert.match(
      cssSource,
      /\.contextual-tour-body-wrap\s*\{[^}]*overflow-y:\s*auto;/,
      '.contextual-tour-body-wrap must scroll independently inside the pinned dock'
    );
    assert.match(
      cssSource,
      /@media\s+print\s*\{[\s\S]*\.tour-leader-arrow-svg,[\s\S]*\.tour-target-pointer-tag,[\s\S]*\.progressive-subguide-strip,[\s\S]*\.tour-spotlight-ring,[\s\S]*\.contextual-tour-dock,[\s\S]*\.guide-hud-pill\s*\{[\s\S]*display:\s*none !important;/,
      'Onboarding chrome, leader arrow, pointer beak, and progressive sub-guides must be hidden in @media print'
    );
  });

  it('Phase 2: preserves zero-progress onboarding after +30 XP placement bonus, enforces session-only sub-guide dismissals, and audits all 3 progressive sub-guides', () => {
    // 1. Placement-XP edge case regression check: must compare liveFluencyXp <= student.fluencyXp (not === 0)
    const overlaySource = readRepoFile(
      'src/components/features/onboarding/ContextualTourOverlay.tsx'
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

    // 4. Verify rock-solid [data-tour="..."] selectors across today, unit, lesson, studio, partner, practice & feedback tours
    const registrySource = readRepoFile('src/lib/onboarding/tour-registry.ts');
    for (const dataTour of [
      'today-mission-hero',
      'today-unit-selector',
      'today-lesson-spine',
      'unit-stage-strip',
      'unit-checkpoint-banner',
      'unit-objectives-vocab',
      'lesson-stepper',
      'lesson-stage-shell',
      'lesson-transport',
      'lesson-coach-dock',
      'step1-pass-criteria',
      'step1-mission-briefing',
      'step1-spot-slip',
      'step1-warmup-stage',
      'step2-pass-criteria',
      'step2-beat-tabs',
      'step2-stress-spotlight',
      'step2-connected-speech',
      'step3-pass-criteria',
      'step3-cue-tabs',
      'step3-starter-frame',
      'step3-target-words',
      'step3-rehearsal-stage',
      'step4-mode-tabs',
      'step4-grammar-criteria',
      'step4-layout-toolbar',
      'step4-grammar-questions',
      'step4-grammar-footer',
      'step4-writing-criteria',
      'step4-writing-sidebar',
      'step4-writing-editor',
      'step4-writing-actions',
      'step5-milestone-banner',
      'step5-studio-handoff',
      'step5-metrics-grid',
      'step5-next-steps',
      'studio-coach-spotlight',
      'studio-audio-controls',
      'studio-stage',
      'partner-arena-header',
      'partner-name-inputs',
      'partner-rounds-strip',
      'partner-active-baton',
      'partner-pair-lobby',
      'vocab-unit-filter',
      'vocab-view-switcher',
      'vocab-stage',
      'gym-unit-filter',
      'gym-mode-tabs',
      'gym-view-switcher',
      'gym-fresh-drill',
      'listening-unit-filter',
      'listening-audio-stage',
      'listening-comprehension',
      'listening-summary-mic',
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

  it('computeLeaderArrowGeometry computes curved SVG paths, arrowheads, and top/bottom pointer beaks across all 4 cardinal placements', () => {
    const vw = 1280;
    const vh = 800;

    // 1. Target to the left of dock (dock bottom-right, target left-hand card)
    const leftOfDock = computeLeaderArrowGeometry({
      dock: { top: 340, left: 868, width: 392, height: 440 },
      target: { top: 240, left: 40, width: 620, height: 320 },
      viewportWidth: vw,
      viewportHeight: vh,
    });
    assert.ok(leftOfDock);
    assert.match(leftOfDock.pathD, /^M\s+[\d.-]+\s+[\d.-]+\s+C\s+/);
    assert.equal(leftOfDock.arrowPolygonPoints.trim().split(/\s+/).length, 3);
    assert.ok(leftOfDock.startX > leftOfDock.endX);
    assert.equal(leftOfDock.beakPosition, 'top');

    // 2. Target to the right of dock (dock bottom-left, target right-hand card)
    const rightOfDock = computeLeaderArrowGeometry({
      dock: { top: 340, left: 20, width: 392, height: 440 },
      target: { top: 240, left: 740, width: 480, height: 340 },
      viewportWidth: vw,
      viewportHeight: vh,
    });
    assert.ok(rightOfDock);
    assert.match(rightOfDock.pathD, /^M\s+[\d.-]+\s+[\d.-]+\s+C\s+/);
    assert.equal(rightOfDock.arrowPolygonPoints.trim().split(/\s+/).length, 3);
    assert.ok(rightOfDock.startX < rightOfDock.endX);
    assert.equal(rightOfDock.beakPosition, 'top');

    // 3. Target above dock (dock bottom-right, target near top -> beak below target)
    const aboveDock = computeLeaderArrowGeometry({
      dock: { top: 380, left: 840, width: 392, height: 400 },
      target: { top: 82, left: 860, width: 360, height: 64 },
      viewportWidth: vw,
      viewportHeight: vh,
    });
    assert.ok(aboveDock);
    assert.match(aboveDock.pathD, /^M\s+[\d.-]+\s+[\d.-]+\s+C\s+/);
    assert.ok(aboveDock.startY > aboveDock.endY);
    assert.equal(aboveDock.beakPosition, 'bottom');

    // 4. Target below dock (dock top-right on compact viewport, target below)
    const belowDock = computeLeaderArrowGeometry({
      dock: { top: 70, left: 12, width: 366, height: 280 },
      target: { top: 440, left: 20, width: 350, height: 140 },
      viewportWidth: 390,
      viewportHeight: 844,
    });
    assert.ok(belowDock);
    assert.match(belowDock.pathD, /^M\s+[\d.-]+\s+[\d.-]+\s+C\s+/);
    assert.ok(belowDock.startY < belowDock.endY);
    assert.equal(belowDock.beakPosition, 'top');

    // 5. Degenerate zero-dimension rect returns null safely
    assert.equal(
      computeLeaderArrowGeometry({
        dock: { top: 0, left: 0, width: 0, height: 400 },
        target: { top: 100, left: 100, width: 200, height: 100 },
        viewportWidth: vw,
        viewportHeight: vh,
      }),
      null
    );
  });
});
