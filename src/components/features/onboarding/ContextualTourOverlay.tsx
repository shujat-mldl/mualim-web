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
  getOnboardingTourForRoute,
  resolveOnboardingRouteKey,
  type OnboardingRouteKey,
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

interface ContextualTourOverlayProps {
  pathname: string;
  student: StudentShellProfile;
  urduSupport: boolean;
  liveFluencyXp: number;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

type DockPlacement = 'bottom-right' | 'bottom-left' | 'top-right';

interface SpotlightSnapshot {
  stepKey: string;
  rect: SpotlightRect | null;
  dockPlacement: DockPlacement;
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
  const currentRouteKey = resolveOnboardingRouteKey(pathname);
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
      if (detail.routeKey && detail.routeKey !== currentRouteKey) return;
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

  // Live non-blocking spotlight measurement with ResizeObserver + scroll/resize sync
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

      if (target !== observedEl) {
        if (observer && observedEl) {
          observer.unobserve(observedEl);
        }
        observedEl = target;
        if (observer && target) {
          observer.observe(target);
        }
      }

      if (!target) {
        setSpotlightState({
          stepKey: currentStepKey,
          rect: null,
          dockPlacement: 'bottom-right',
        });
        return;
      }

      const bounds = target.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      if (shouldScrollTargetRef.current) {
        shouldScrollTargetRef.current = false;
        const outsideComfortBand = bounds.top < 84 || bounds.bottom > vh - 84;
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

      const dockHeight = (dockRef.current?.offsetHeight ?? 430) + 32;
      const dockWidth = (dockRef.current?.offsetWidth ?? 380) + 40;

      const resolveDockPlacement = (
        targetBounds: DOMRect | null
      ): DockPlacement => {
        if (vw < 720) {
          if (targetBounds && targetBounds.bottom > vh - dockHeight) {
            return 'top-right';
          }
          return 'bottom-right';
        }
        if (
          targetBounds &&
          targetBounds.bottom > vh - dockHeight &&
          targetBounds.right > vw - dockWidth
        ) {
          return 'bottom-left';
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

      const isVisible =
        bounds.width > 0 &&
        bounds.height > 0 &&
        bounds.bottom > 4 &&
        bounds.top < vh - 4 &&
        bounds.right > 4 &&
        bounds.left < vw - 4;

      if (!isVisible) {
        setSpotlightState({
          stepKey: currentStepKey,
          rect: null,
          dockPlacement: resolveDockPlacement(null),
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

      setSpotlightState({
        stepKey: currentStepKey,
        rect: { top, left, width, height },
        dockPlacement,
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
  const dockPlacement: DockPlacement =
    activeSpotlight?.dockPlacement ?? 'bottom-right';

  const progressPct = Math.round(((activeStepIndex + 1) / totalSteps) * 100);
  const progressTone = getProgressTone(progressPct);
  const isFirstStep = activeStepIndex === 0;
  const isLastStep = activeStepIndex === totalSteps - 1;

  const guideSpeechText =
    `${currentStep.title}. ${currentStep.body} ${currentStep.tryItHint}`.trim();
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
