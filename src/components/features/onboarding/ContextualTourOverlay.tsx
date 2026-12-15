'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  subscribeLabSignOut,
  subscribeOpenContextualGuide,
} from '@/lib/events/student-events';
import {
  clearAllOnboardingSessionState,
  dismissRouteTourForSession,
  getOnboardingRevision,
  getServerOnboardingRevision,
  isOnboardingPreviewQueryActive,
  isRouteTourDismissedInSession,
  resetRouteTourInSession,
  shouldAutoOpenContextualTour,
  subscribeOnboardingState,
} from '@/lib/onboarding/onboarding-state';
import {
  computeLeaderArrowGeometry,
  getOnboardingTourForRoute,
  resolveActiveOnboardingTourKey,
  type OnboardingRouteKey,
  type RectBox,
} from '@/lib/onboarding/tour-registry';
import {
  getTtsPlaybackSnapshot,
  speakEnglishText,
  stopSpeechPlayback,
  subscribeTtsPlayback,
  type TtsPlaybackSnapshot,
} from '@/lib/speech/tts';
import { getActiveOverlayCount } from '@/lib/ui/overlay-stack';
import { getProgressTone } from '@/lib/ui/progress-tone';
import type { StudentShellProfile } from '@/types/domain';

export { computeLeaderArrowGeometry };

interface ContextualTourOverlayProps {
  pathname: string;
  student: StudentShellProfile;
  urduSupport: boolean;
  liveFluencyXp: number;
}

type DockPlacement = 'bottom-right' | 'bottom-left' | 'top-right';

interface SpotlightSnapshot {
  stepKey: string;
  rect: RectBox | null;
  dockRect: RectBox | null;
  dockPlacement: DockPlacement;
  viewportWidth: number;
  viewportHeight: number;
}

interface TourControlState {
  routeKey: OnboardingRouteKey;
  mode: 'manual-open' | 'dismissed' | 'auto-stepping';
  stepIndex: number;
}

const SERVER_TTS_SNAPSHOT: TtsPlaybackSnapshot = {
  phase: 'idle',
  activeText: null,
};

function getServerTtsSnapshot(): TtsPlaybackSnapshot {
  return SERVER_TTS_SNAPSHOT;
}

const subscribeHydration = () => () => {};

function getClientHydratedSnapshot(): boolean {
  return true;
}

function getServerHydratedSnapshot(): boolean {
  return false;
}

function subscribePreviewQuery(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('popstate', callback);
  return () => window.removeEventListener('popstate', callback);
}

function getClientPreviewQuerySnapshot(): boolean {
  return isOnboardingPreviewQueryActive();
}

function getServerPreviewQuerySnapshot(): boolean {
  return false;
}

function readWorkspaceDomContextSnapshot(): string {
  if (typeof document === 'undefined') return '||';
  const studioMode =
    document
      .querySelector('[data-studio-mode]')
      ?.getAttribute('data-studio-mode') ?? '';
  const lessonStep =
    document
      .querySelector('[data-active-lesson-step]')
      ?.getAttribute('data-active-lesson-step') ?? '';
  const step4Tab =
    document
      .querySelector('[data-step4-tab]')
      ?.getAttribute('data-step4-tab') ?? '';
  return `${studioMode}|${lessonStep}|${step4Tab}`;
}

function subscribeWorkspaceDomContext(callback: () => void): () => void {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
    return () => {};
  }

  let lastValue = readWorkspaceDomContextSnapshot();

  const observer = new MutationObserver(() => {
    const nextValue = readWorkspaceDomContextSnapshot();
    if (nextValue !== lastValue) {
      lastValue = nextValue;
      callback();
    }
  });

  observer.observe(document.body, {
    attributes: true,
    attributeFilter: [
      'data-studio-mode',
      'data-active-lesson-step',
      'data-step4-tab',
    ],
    childList: true,
    subtree: true,
  });

  return () => observer.disconnect();
}

function getClientWorkspaceDomContextSnapshot(): string {
  return readWorkspaceDomContextSnapshot();
}

function getServerWorkspaceDomContextSnapshot(): string {
  return '||';
}

function parseWorkspaceDomContext(snapshot: string): {
  studioMode: 'coach' | 'partner' | null;
  lessonStep: number | null;
  step4Tab: 'grammar' | 'writing' | null;
} {
  const [rawStudio = '', rawStep = '', rawStep4Tab = ''] = snapshot.split('|');
  const studioMode =
    rawStudio === 'partner'
      ? 'partner'
      : rawStudio === 'coach'
        ? 'coach'
        : null;
  const parsedStep = rawStep ? Number.parseInt(rawStep, 10) : Number.NaN;
  const lessonStep =
    Number.isInteger(parsedStep) && parsedStep >= 1 && parsedStep <= 5
      ? parsedStep
      : null;
  const step4Tab =
    rawStep4Tab === 'writing'
      ? 'writing'
      : rawStep4Tab === 'grammar'
        ? 'grammar'
        : null;
  return { studioMode, lessonStep, step4Tab };
}

function estimateDockBox(
  placement: DockPlacement,
  dockEl: HTMLElement | null,
  vw: number,
  vh: number
): RectBox {
  if (dockEl && dockEl.classList.contains(`dock-${placement}`)) {
    const r = dockEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return {
        top: r.top,
        left: r.left,
        width: r.width,
        height: r.height,
      };
    }
  }

  const width =
    dockEl && dockEl.offsetWidth > 0
      ? dockEl.offsetWidth
      : Math.min(392, Math.max(260, vw - 24));
  const height =
    dockEl && dockEl.offsetHeight > 0
      ? dockEl.offsetHeight
      : Math.min(440, Math.max(240, vh - 104));

  if (vw <= 720) {
    if (placement === 'top-right') {
      return { top: 70, left: 12, width: vw - 24, height };
    }
    return { top: Math.max(70, vh - 12 - height), left: 12, width: vw - 24, height };
  }

  if (placement === 'bottom-left') {
    return { top: Math.max(78, vh - 20 - height), left: 20, width, height };
  }
  if (placement === 'top-right') {
    return { top: 78, left: Math.max(16, vw - 16 - width), width, height };
  }
  return {
    top: Math.max(78, vh - 20 - height),
    left: Math.max(20, vw - 20 - width),
    width,
    height,
  };
}

export function ContextualTourOverlay({
  pathname,
  student,
  urduSupport,
  liveFluencyXp,
}: ContextualTourOverlayProps) {
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    getClientHydratedSnapshot,
    getServerHydratedSnapshot
  );

  const onboardingRevision = useSyncExternalStore(
    subscribeOnboardingState,
    getOnboardingRevision,
    getServerOnboardingRevision
  );

  const forcePreview = useSyncExternalStore(
    subscribePreviewQuery,
    getClientPreviewQuerySnapshot,
    getServerPreviewQuerySnapshot
  );

  const workspaceDomSnapshot = useSyncExternalStore(
    subscribeWorkspaceDomContext,
    getClientWorkspaceDomContextSnapshot,
    getServerWorkspaceDomContextSnapshot
  );

  const ttsSnapshot = useSyncExternalStore(
    subscribeTtsPlayback,
    getTtsPlaybackSnapshot,
    getServerTtsSnapshot
  );

  const [tourControl, setTourControl] = useState<TourControlState | null>(null);
  const [spotlightState, setSpotlightState] =
    useState<SpotlightSnapshot | null>(null);
  const shouldScrollTargetRef = useRef(false);
  const dockRef = useRef<HTMLElement | null>(null);

  const isTeacherRoute = pathname.startsWith('/teacher');
  const currentSearch =
    isHydrated && typeof window !== 'undefined' ? window.location.search : '';
  const domContext = isHydrated
    ? parseWorkspaceDomContext(workspaceDomSnapshot)
    : { studioMode: null, lessonStep: null, step4Tab: null };
  const currentRouteKey = resolveActiveOnboardingTourKey(pathname, {
    studioMode: domContext.studioMode,
    lessonStep: domContext.lessonStep,
    step4Tab: domContext.step4Tab,
    search: currentSearch,
  });
  const tour = currentRouteKey
    ? getOnboardingTourForRoute(currentRouteKey)
    : null;

  // Auto-open for zero-progress students until they earn new learning XP beyond their
  // starting XP (preserving onboarding even after a +30 XP placement bonus) or dismiss for this sitting
  const effectiveHasZeroProgress =
    Boolean(student.hasZeroProgress) && liveFluencyXp <= student.fluencyXp;

  // Reading onboardingRevision keeps sessionStorage dismissal reactive
  const dismissedInSession =
    isHydrated && currentRouteKey !== null && onboardingRevision >= 0
      ? isRouteTourDismissedInSession(student.id, currentRouteKey)
      : false;

  const autoOpen =
    isHydrated &&
    tour !== null &&
    shouldAutoOpenContextualTour({
      isTeacherRoute,
      role: student.role,
      hasZeroProgress: effectiveHasZeroProgress,
      forcePreview,
      dismissedInSession,
    });

  const matchingControl =
    currentRouteKey && tourControl?.routeKey === currentRouteKey
      ? tourControl
      : null;

  const isOpen =
    isHydrated &&
    tour !== null &&
    (matchingControl?.mode === 'manual-open' ||
      (matchingControl?.mode !== 'dismissed' && autoOpen));

  const totalSteps = tour?.steps.length ?? 0;
  const activeStepIndex =
    matchingControl && totalSteps > 0
      ? Math.min(Math.max(0, matchingControl.stepIndex), totalSteps - 1)
      : 0;
  const currentStep = tour?.steps[activeStepIndex] ?? null;
  const currentStepKey =
    currentRouteKey && currentStep
      ? `${currentRouteKey}:${currentStep.id}`
      : null;

  // Clear all session-only onboarding state on sign-out so zero-progress learners
  // always receive contextual onboarding again on every subsequent sign-in.
  useEffect(() => {
    return subscribeLabSignOut(() => {
      stopSpeechPlayback();
      clearAllOnboardingSessionState();
      setTourControl(null);
    });
  }, []);

  // Listen for explicit "Guide" button or starter-quest tour triggers
  useEffect(() => {
    return subscribeOpenContextualGuide((detail) => {
      if (!currentRouteKey) return;
      const matchesRequestedRoute =
        !detail.routeKey ||
        detail.routeKey === currentRouteKey ||
        (detail.routeKey === 'lesson' &&
          currentRouteKey.startsWith('lesson')) ||
        (detail.routeKey === 'speaking-studio' &&
          currentRouteKey === 'speaking-partner');
      if (!matchesRequestedRoute) return;
      stopSpeechPlayback();
      resetRouteTourInSession(student.id, currentRouteKey);
      shouldScrollTargetRef.current = true;
      setTourControl((prev) => ({
        routeKey: currentRouteKey,
        mode: 'manual-open',
        stepIndex:
          detail.restart === false && prev?.routeKey === currentRouteKey
            ? prev.stepIndex
            : 0,
      }));
    });
  }, [currentRouteKey, student.id]);

  const handleDismiss = useCallback(() => {
    if (!currentRouteKey) return;
    stopSpeechPlayback();
    dismissRouteTourForSession(student.id, currentRouteKey);
    setTourControl({
      routeKey: currentRouteKey,
      mode: 'dismissed',
      stepIndex: 0,
    });
  }, [currentRouteKey, student.id]);

  const handleStepTo = useCallback(
    (nextIdx: number) => {
      if (!currentRouteKey || totalSteps === 0) return;
      stopSpeechPlayback();
      shouldScrollTargetRef.current = true;
      const clamped = Math.min(Math.max(0, nextIdx), totalSteps - 1);
      setTourControl((prev) => ({
        routeKey: currentRouteKey,
        mode:
          prev?.routeKey === currentRouteKey && prev.mode === 'manual-open'
            ? 'manual-open'
            : 'auto-stepping',
        stepIndex: clamped,
      }));
    },
    [currentRouteKey, totalSteps]
  );

  // Escape minimizes the floating guide ONLY when no modal/drawer owns the overlay stack
  useEffect(() => {
    if (!isOpen || !currentRouteKey) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (getActiveOverlayCount() > 0) return;
      event.preventDefault();
      handleDismiss();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentRouteKey, handleDismiss]);

  // Live non-blocking spotlight + SVG leader arrow measurement with ResizeObserver & scroll/resize sync
  useEffect(() => {
    if (!isOpen || !currentStep || !currentStepKey) return;

    let cancelled = false;
    let rafId: number | null = null;
    let settleTimer: number | null = null;
    let observer: ResizeObserver | null = null;
    let observedEl: Element | null = null;

    const resolveTarget = (): Element | null => {
      try {
        const primary = document.querySelector(currentStep.targetSelector);
        if (primary) return primary;
        if (currentStep.fallbackSelector) {
          return document.querySelector(currentStep.fallbackSelector);
        }
      } catch {
        // Ignore invalid selector edge cases gracefully.
      }
      return null;
    };

    const measure = () => {
      if (cancelled) return;
      const target = resolveTarget();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dockEl = dockRef.current;

      if (target !== observedEl) {
        if (observer && observedEl) {
          observer.unobserve(observedEl);
        }
        observedEl = target;
        if (observer && target) {
          observer.observe(target);
        }
      }

      const dockHeight = (dockEl?.offsetHeight ?? 430) + 32;
      const dockWidth = (dockEl?.offsetWidth ?? 392) + 40;

      const resolveDockPlacement = (
        targetBounds: DOMRect | null
      ): DockPlacement => {
        if (vw < 860) {
          if (targetBounds && targetBounds.bottom > vh - dockHeight) {
            return 'top-right';
          }
          return 'bottom-right';
        }

        if (targetBounds) {
          const targetCenterX = targetBounds.left + targetBounds.width / 2;
          const isTargetOnRight =
            targetCenterX > vw * 0.52 || targetBounds.right > vw - 450;
          if (isTargetOnRight) {
            return 'bottom-left';
          }
          if (
            targetBounds.bottom > vh - dockHeight &&
            targetBounds.right > vw - dockWidth
          ) {
            return 'bottom-left';
          }
        }

        const transportEl = document.querySelector(
          '[data-tour="lesson-transport"]'
        );
        if (transportEl) {
          const tb = transportEl.getBoundingClientRect();
          const overlapsBottomRight =
            tb.width > 0 &&
            tb.height > 0 &&
            tb.top < vh - 12 &&
            tb.bottom > vh - dockHeight &&
            tb.right > vw - dockWidth;
          if (overlapsBottomRight) {
            return 'bottom-left';
          }
        }
        return 'bottom-right';
      };

      if (!target) {
        const placement = resolveDockPlacement(null);
        setSpotlightState({
          stepKey: currentStepKey,
          rect: null,
          dockRect: estimateDockBox(placement, dockEl, vw, vh),
          dockPlacement: placement,
          viewportWidth: vw,
          viewportHeight: vh,
        });
        return;
      }

      const bounds = target.getBoundingClientRect();

      if (shouldScrollTargetRef.current) {
        shouldScrollTargetRef.current = false;
        const outsideComfortBand = bounds.top < 88 || bounds.bottom > vh - 88;
        if (outsideComfortBand && typeof target.scrollIntoView === 'function') {
          const prefersReduced =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'center',
            inline: 'nearest',
          });
        }
      }

      const isVisible =
        bounds.width > 0 &&
        bounds.height > 0 &&
        bounds.bottom > 4 &&
        bounds.top < vh - 4 &&
        bounds.right > 4 &&
        bounds.left < vw - 4;

      if (!isVisible) {
        const placement = resolveDockPlacement(null);
        setSpotlightState({
          stepKey: currentStepKey,
          rect: null,
          dockRect: estimateDockBox(placement, dockEl, vw, vh),
          dockPlacement: placement,
          viewportWidth: vw,
          viewportHeight: vh,
        });
        return;
      }

      const pad = 8;
      const left = Math.max(4, bounds.left - pad);
      const top = Math.max(4, bounds.top - pad);
      const right = Math.min(vw - 4, bounds.right + pad);
      const bottom = Math.min(vh - 4, bounds.bottom + pad);
      const width = Math.max(24, right - left);
      const height = Math.max(24, bottom - top);

      const dockPlacement = resolveDockPlacement(bounds);
      const dockRect = estimateDockBox(dockPlacement, dockEl, vw, vh);

      setSpotlightState({
        stepKey: currentStepKey,
        rect: { top, left, width, height },
        dockRect,
        dockPlacement,
        viewportWidth: vw,
        viewportHeight: vh,
      });
    };

    const scheduleMeasure = () => {
      if (cancelled) return;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measure();
      });
    };

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        scheduleMeasure();
      });
      if (dockRef.current) {
        observer.observe(dockRef.current);
      }
    }

    scheduleMeasure();
    settleTimer = window.setTimeout(scheduleMeasure, 340);

    window.addEventListener('scroll', scheduleMeasure, true);
    window.addEventListener('resize', scheduleMeasure, { passive: true });

    return () => {
      cancelled = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
      }
      window.removeEventListener('scroll', scheduleMeasure, true);
      window.removeEventListener('resize', scheduleMeasure);
      if (observer) {
        observer.disconnect();
      }
    };
  }, [isOpen, currentStep, currentStepKey, pathname]);

  if (!isOpen || !tour || !currentStep || !currentStepKey) {
    return null;
  }

  const activeSpotlight =
    spotlightState && spotlightState.stepKey === currentStepKey
      ? spotlightState
      : null;
  const spotlightRect = activeSpotlight?.rect ?? null;
  const dockRect = activeSpotlight?.dockRect ?? null;
  const dockPlacement: DockPlacement =
    activeSpotlight?.dockPlacement ?? 'bottom-right';

  const leaderArrow =
    spotlightRect && dockRect && activeSpotlight
      ? computeLeaderArrowGeometry({
          dock: dockRect,
          target: spotlightRect,
          viewportWidth: activeSpotlight.viewportWidth,
          viewportHeight: activeSpotlight.viewportHeight,
        })
      : null;

  const progressPct = Math.round(((activeStepIndex + 1) / totalSteps) * 100);
  const progressTone = getProgressTone(progressPct);
  const isFirstStep = activeStepIndex === 0;
  const isLastStep = activeStepIndex === totalSteps - 1;

  const highlightsSpeech =
    currentStep.highlights.length > 0
      ? `${currentStep.highlights.join('. ')}.`
      : '';
  const guideSpeechText =
    `${currentStep.title}. ${currentStep.body} ${highlightsSpeech} ${currentStep.tryItHint}`.trim();
  const isGuideAudioLoading =
    ttsSnapshot.phase === 'loading' &&
    ttsSnapshot.activeText === guideSpeechText;
  const isGuideAudioPlaying =
    ttsSnapshot.phase === 'playing' &&
    ttsSnapshot.activeText === guideSpeechText;
  const isGuideAudioActive = isGuideAudioLoading || isGuideAudioPlaying;

  const handleToggleGuideAudio = () => {
    if (isGuideAudioActive) {
      stopSpeechPlayback();
      return;
    }
    speakEnglishText(guideSpeechText, 0.95);
  };

  return (
    <>
      {spotlightRect ? (
        <div
          className="tour-spotlight-ring"
          aria-hidden="true"
          style={{
            top: `${Math.round(spotlightRect.top)}px`,
            left: `${Math.round(spotlightRect.left)}px`,
            width: `${Math.round(spotlightRect.width)}px`,
            height: `${Math.round(spotlightRect.height)}px`,
          }}
        />
      ) : null}

      {leaderArrow && activeSpotlight ? (
        <>
          <div
            className={`tour-target-pointer-tag is-${leaderArrow.beakPosition}`}
            aria-hidden="true"
            style={{
              top: `${Math.round(leaderArrow.beakTop)}px`,
              left: `${Math.round(leaderArrow.beakLeft)}px`,
            }}
          >
            <Sparkles size={12} aria-hidden="true" />
            <span>Step {activeStepIndex + 1} · Focus Here</span>
          </div>

          <svg
            className="tour-leader-arrow-svg"
            aria-hidden="true"
            viewBox={`0 0 ${activeSpotlight.viewportWidth} ${activeSpotlight.viewportHeight}`}
          >
            <path
              d={leaderArrow.pathD}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={7}
              strokeLinecap="round"
              opacity={0.92}
            />
            <path
              className="tour-leader-arrow-path"
              d={leaderArrow.pathD}
              fill="none"
              stroke="#D97706"
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeDasharray="9 6"
            />
            <circle
              cx={leaderArrow.startX}
              cy={leaderArrow.startY}
              r={6}
              fill="#F59E0B"
              stroke="#FFFFFF"
              strokeWidth={2.5}
            />
            <polygon
              points={leaderArrow.arrowPolygonPoints}
              fill="#D97706"
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeLinejoin="round"
            />
          </svg>
        </>
      ) : null}

      <aside
        ref={dockRef}
        role="region"
        aria-label="Interactive page guide"
        className={`contextual-tour-dock dock-${dockPlacement}`}
      >
        <div className="contextual-tour-head">
          <div className="contextual-tour-identity">
            <SpeakUpCoachAvatar
              size={46}
              variant="natural"
              isSpeaking={isGuideAudioPlaying}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="contextual-tour-badge-row">
                <span className="contextual-tour-gold-badge">
                  <Sparkles size={12} aria-hidden="true" />
                  <span>
                    {tour.tourBadge} · Step {activeStepIndex + 1} of{' '}
                    {totalSteps}
                  </span>
                </span>
              </div>
              <h2 className="contextual-tour-title">{currentStep.title}</h2>
            </div>
          </div>

          <button
            type="button"
            className="contextual-tour-close-btn"
            aria-label="Close page guide"
            title="Minimize guide for this session"
            onClick={handleDismiss}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Color-graded 6px progress bar */}
        <div
          className="contextual-tour-progress-track"
          role="progressbar"
          aria-label={`${tour.tourTitle} progress`}
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-valuenow={activeStepIndex + 1}
        >
          <div
            className={progressTone.fillClass}
            style={{ width: progressTone.barWidthCss, height: '100%' }}
          />
        </div>

        <div className="contextual-tour-body-wrap">
          <div className="contextual-tour-eyebrow">{currentStep.eyebrow}</div>
          <p className="contextual-tour-body">{currentStep.body}</p>

          {currentStep.highlights.length > 0 ? (
            <ul className="contextual-tour-highlights">
              {currentStep.highlights.map((item) => (
                <li key={item} className="contextual-tour-highlight-item">
                  <CheckCircle2
                    size={14}
                    aria-hidden="true"
                    className="contextual-tour-highlight-icon"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="contextual-tour-try-strip">
            <Lightbulb
              size={15}
              aria-hidden="true"
              style={{ flexShrink: 0, marginTop: '2px', color: '#B45309' }}
            />
            <div>
              <span className="contextual-tour-try-label">Try It Now: </span>
              <span>{currentStep.tryItHint}</span>
            </div>
          </div>

          {urduSupport ? (
            <div className="contextual-tour-urdu-wrap">
              <UrduGloss text={currentStep.urduBody} />
            </div>
          ) : null}
        </div>

        <div className="contextual-tour-footer">
          <div className="contextual-tour-footer-left">
            <button
              type="button"
              className={`contextual-tour-audio-btn ${isGuideAudioActive ? 'is-active' : ''}`}
              aria-pressed={isGuideAudioActive}
              onClick={handleToggleGuideAudio}
            >
              {isGuideAudioLoading ? (
                <>
                  <Loader2
                    size={14}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  <span>Loading…</span>
                </>
              ) : isGuideAudioPlaying ? (
                <>
                  <Square size={13} aria-hidden="true" />
                  <span>Stop Audio</span>
                </>
              ) : (
                <>
                  <Volume2 size={14} aria-hidden="true" />
                  <span>Hear Guide</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="contextual-tour-skip-btn"
              onClick={handleDismiss}
            >
              Skip Guide
            </button>
          </div>

          <div className="contextual-tour-footer-right">
            {!isFirstStep ? (
              <button
                type="button"
                className="contextual-tour-back-btn"
                onClick={() => handleStepTo(activeStepIndex - 1)}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Back</span>
              </button>
            ) : null}

            {isLastStep ? (
              <button
                type="button"
                className="contextual-tour-primary-btn"
                onClick={handleDismiss}
              >
                <span>Finish Guide ✓</span>
              </button>
            ) : (
              <button
                type="button"
                className="contextual-tour-primary-btn"
                onClick={() => handleStepTo(activeStepIndex + 1)}
              >
                <span>Next Step →</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
