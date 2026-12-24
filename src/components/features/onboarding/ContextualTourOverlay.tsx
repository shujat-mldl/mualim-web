'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ArrowLeft,
  GripHorizontal,
  Loader2,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { SpeakUpCoachAvatar } from '@/components/ui/SpeakUpCoachAvatar';
import { UrduGloss } from '@/components/ui/UrduGloss';
import {
  subscribeCloseContextualGuide,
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
  computeVisibleSpotlightRect,
  getOnboardingTourForRoute,
  resolveActiveOnboardingTourKey,
  selectLeastOverlappingDockPlacement,
  type DockPlacement,
  type OnboardingRouteKey,
  type OnboardingTourStep,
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

export {
  computeLeaderArrowGeometry,
  computeVisibleSpotlightRect,
  selectLeastOverlappingDockPlacement,
};

interface ContextualTourOverlayProps {
  pathname: string;
  student: StudentShellProfile;
  urduSupport: boolean;
  liveFluencyXp: number;
  onOpenChange?: (isOpen: boolean) => void;
}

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

function getVisibleWorkspaceTop(): number {
  if (typeof document === 'undefined') return 76;
  const topbarBottom =
    document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 68;
  return Math.round(Math.max(0, topbarBottom) + 8);
}

function pickUppermostVisibleTourStepIndex(
  steps: readonly OnboardingTourStep[],
  visibleTopFloor: number,
  viewportHeight: number
): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 0;
  }
  if (window.scrollY <= 24) {
    return 0;
  }

  let bestIndex = -1;
  let bestVisibleTop = Number.POSITIVE_INFINITY;
  const visibleBottomCeil = Math.max(visibleTopFloor + 40, viewportHeight - 24);

  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    if (!step) continue;

    let el: Element | null = null;
    try {
      el = document.querySelector(step.targetSelector);
      if (!el && step.fallbackSelector) {
        el = document.querySelector(step.fallbackSelector);
      }
    } catch {
      el = null;
    }
    if (!el) continue;

    const bounds = el.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) continue;

    const visTop = Math.max(bounds.top, visibleTopFloor);
    const visBottom = Math.min(bounds.bottom, visibleBottomCeil);
    if (visBottom - visTop >= 28 && visTop < bestVisibleTop) {
      bestVisibleTop = visTop;
      bestIndex = i;
    }
  }

  return bestIndex >= 0 ? bestIndex : 0;
}

export function resolveDefaultDockWidth(vw: number, vh: number): number {
  return vw <= 1360 || vh <= 760 ? 392 : 464;
}

function clampDockPosition(
  left: number,
  top: number,
  dockEl: HTMLElement | null,
  vw: number,
  vh: number
): { left: number; top: number } {
  const w =
    dockEl && dockEl.offsetWidth > 0
      ? dockEl.offsetWidth
      : Math.min(resolveDefaultDockWidth(vw, vh), Math.max(260, vw - 24));
  const h =
    dockEl && dockEl.offsetHeight > 0
      ? dockEl.offsetHeight
      : Math.min(180, Math.max(148, vh - 104));
  return {
    left: Math.min(Math.max(12, left), Math.max(12, vw - w - 12)),
    top: Math.min(Math.max(12, top), Math.max(12, vh - h - 12)),
  };
}

function buildCandidateDockBoxes(
  dockEl: HTMLElement | null,
  vw: number,
  vh: number,
  visibleTopFloor: number
): Record<DockPlacement, RectBox> {
  const width =
    dockEl && dockEl.offsetWidth > 0
      ? dockEl.offsetWidth
      : Math.min(resolveDefaultDockWidth(vw, vh), Math.max(260, vw - 24));
  const height =
    dockEl && dockEl.offsetHeight > 0
      ? dockEl.offsetHeight
      : Math.min(180, Math.max(148, vh - visibleTopFloor - 36));

  const topAnchor = Math.max(78, visibleTopFloor + 10);
  const bottomAnchor = Math.max(topAnchor, vh - 18 - height);

  if (vw < 760) {
    const mobileWidth = Math.max(240, vw - 24);
    const mobileTop = Math.max(70, visibleTopFloor + 4);
    const mobileBottom = Math.max(mobileTop, vh - 12 - height);
    return {
      'bottom-right': { top: mobileBottom, left: 12, width: mobileWidth, height },
      'bottom-left': { top: mobileBottom, left: 12, width: mobileWidth, height },
      'top-right': { top: mobileTop, left: 12, width: mobileWidth, height },
      'top-left': { top: mobileTop, left: 12, width: mobileWidth, height },
    };
  }

  return {
    'bottom-right': {
      top: bottomAnchor,
      left: Math.max(20, vw - 20 - width),
      width,
      height,
    },
    'bottom-left': {
      top: bottomAnchor,
      left: 20,
      width,
      height,
    },
    'top-right': {
      top: topAnchor,
      left: Math.max(20, vw - 20 - width),
      width,
      height,
    },
    'top-left': {
      top: topAnchor,
      left: 20,
      width,
      height,
    },
  };
}

export function ContextualTourOverlay({
  pathname,
  student,
  urduSupport,
  liveFluencyXp,
  onOpenChange,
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
  const [dragPosition, setDragPosition] = useState<{
    left: number;
    top: number;
    pathname: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [reanchorNonce, setReanchorNonce] = useState(0);
  const shouldScrollTargetRef = useRef(false);
  const dockRef = useRef<HTMLElement | null>(null);
  const dragPositionRef = useRef<{
    left: number;
    top: number;
    pathname: string;
  } | null>(null);
  const dragSessionRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const activeDragPos =
    dragPosition && dragPosition.pathname === pathname ? dragPosition : null;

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

  const isEffectivelyOpen = Boolean(
    isOpen && tour && currentStep && currentStepKey
  );

  useEffect(() => {
    onOpenChange?.(isEffectivelyOpen);
  }, [isEffectivelyOpen, onOpenChange]);

  useEffect(() => {
    return () => {
      onOpenChange?.(false);
    };
  }, [onOpenChange]);

  // Clear all session-only onboarding state on sign-out so zero-progress learners
  // always receive contextual onboarding again on every subsequent sign-in.
  useEffect(() => {
    return subscribeLabSignOut(() => {
      stopSpeechPlayback();
      clearAllOnboardingSessionState();
      dragCleanupRef.current?.();
      dragPositionRef.current = null;
      setDragPosition(null);
      setTourControl(null);
    });
  }, []);

  // Always release active window drag listeners if the overlay unmounts mid-drag
  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
    };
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

      const routeTour = getOnboardingTourForRoute(currentRouteKey);
      const visibleTopFloor = getVisibleWorkspaceTop();
      const scrolledDown =
        typeof window !== 'undefined' && window.scrollY > 24;

      if (detail.restart === true) {
        shouldScrollTargetRef.current = true;
        setTourControl({
          routeKey: currentRouteKey,
          mode: 'manual-open',
          stepIndex: 0,
        });
        return;
      }

      const nextUppermostIdx = pickUppermostVisibleTourStepIndex(
        routeTour.steps,
        visibleTopFloor,
        typeof window !== 'undefined' ? window.innerHeight : 800
      );
      shouldScrollTargetRef.current = !scrolledDown;
      setTourControl((prev) => ({
        routeKey: currentRouteKey,
        mode: 'manual-open',
        stepIndex:
          detail.restart === false && prev?.routeKey === currentRouteKey
            ? prev.stepIndex
            : nextUppermostIdx,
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

  // Listen for explicit "Guide" button toggle-to-close while the tour is active
  useEffect(() => {
    return subscribeCloseContextualGuide(() => {
      handleDismiss();
    });
  }, [handleDismiss]);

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

  const handleResetPosition = useCallback(() => {
    dragCleanupRef.current?.();
    dragPositionRef.current = null;
    setDragPosition(null);
    setReanchorNonce((prev) => prev + 1);
  }, []);

  const handleDockPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const targetEl = event.target instanceof Element ? event.target : null;
    if (
      targetEl &&
      targetEl.closest(
        'button, a, input, select, textarea, [role="button"], .contextual-tour-body-wrap'
      )
    ) {
      return;
    }
    const dockEl = dockRef.current;
    if (!dockEl) return;

    dragCleanupRef.current?.();

    const rect = dockEl.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;

    dragSessionRef.current = {
      pointerId: event.pointerId,
      offsetX,
      offsetY,
    };
    setIsDragging(true);

    let hasMoved = false;
    let dragRafId: number | null = null;
    let latestClientX = startX;
    let latestClientY = startY;

    const applyDragFrame = () => {
      dragRafId = null;
      const session = dragSessionRef.current;
      if (!session || !hasMoved) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const currentDockEl = dockRef.current;
      const clamped = clampDockPosition(
        latestClientX - session.offsetX,
        latestClientY - session.offsetY,
        currentDockEl,
        vw,
        vh
      );
      const nextPos = {
        left: clamped.left,
        top: clamped.top,
        pathname,
      };
      dragPositionRef.current = nextPos;
      setDragPosition(nextPos);
      setSpotlightState((prev) =>
        prev
          ? {
              ...prev,
              dockRect: {
                top: clamped.top,
                left: clamped.left,
                width:
                  currentDockEl && currentDockEl.offsetWidth > 0
                    ? currentDockEl.offsetWidth
                    : prev.dockRect?.width ?? resolveDefaultDockWidth(vw, vh),
                height:
                  currentDockEl && currentDockEl.offsetHeight > 0
                    ? currentDockEl.offsetHeight
                    : prev.dockRect?.height ?? 180,
              },
              viewportWidth: vw,
              viewportHeight: vh,
            }
          : prev
      );
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || moveEvent.pointerId !== session.pointerId) return;
      latestClientX = moveEvent.clientX;
      latestClientY = moveEvent.clientY;
      if (!hasMoved) {
        if (Math.hypot(latestClientX - startX, latestClientY - startY) < 3) {
          return;
        }
        hasMoved = true;
      }
      if (dragRafId === null) {
        dragRafId = window.requestAnimationFrame(applyDragFrame);
      }
    };

    const finishDrag = (endEvent: PointerEvent) => {
      const session = dragSessionRef.current;
      if (session && endEvent.pointerId !== session.pointerId) return;
      if (dragRafId !== null) {
        window.cancelAnimationFrame(dragRafId);
        dragRafId = null;
      }
      if (hasMoved && session) {
        latestClientX = endEvent.clientX;
        latestClientY = endEvent.clientY;
        applyDragFrame();
      }
      dragSessionRef.current = null;
      setIsDragging(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      dragCleanupRef.current = null;
    };

    dragCleanupRef.current = () => {
      if (dragRafId !== null) {
        window.cancelAnimationFrame(dragRafId);
        dragRafId = null;
      }
      dragSessionRef.current = null;
      setIsDragging(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      dragCleanupRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
  };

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

      const visibleWorkspaceTop = getVisibleWorkspaceTop();
      const candidates = buildCandidateDockBoxes(
        dockEl,
        vw,
        vh,
        visibleWorkspaceTop
      );

      const extraObstacles: RectBox[] = [];
      for (const selector of [
        '[data-tour="lesson-transport"]',
        '[data-tour="lesson-stepper"]',
        '[data-tour="step4-mode-tabs"]',
        '[data-tour="studio-mode-switch"]',
      ]) {
        const obsEl = document.querySelector(selector);
        if (!obsEl || obsEl === target || (target && obsEl.contains(target))) {
          continue;
        }
        const ob = obsEl.getBoundingClientRect();
        if (
          ob.width > 0 &&
          ob.height > 0 &&
          ob.bottom > visibleWorkspaceTop &&
          ob.top < vh
        ) {
          extraObstacles.push({
            top: ob.top,
            left: ob.left,
            width: ob.width,
            height: ob.height,
          });
        }
      }

      const resolveMeasuredDockRect = (placement: DockPlacement): RectBox => {
        const savedDrag = dragPositionRef.current;
        if (savedDrag && savedDrag.pathname === pathname) {
          const clamped = clampDockPosition(
            savedDrag.left,
            savedDrag.top,
            dockEl,
            vw,
            vh
          );
          if (
            Math.round(clamped.left) !== Math.round(savedDrag.left) ||
            Math.round(clamped.top) !== Math.round(savedDrag.top)
          ) {
            const nextSaved = {
              left: clamped.left,
              top: clamped.top,
              pathname,
            };
            dragPositionRef.current = nextSaved;
            setDragPosition(nextSaved);
          }
          return {
            top: clamped.top,
            left: clamped.left,
            width:
              dockEl && dockEl.offsetWidth > 0
                ? dockEl.offsetWidth
                : Math.min(
                    resolveDefaultDockWidth(vw, vh),
                    Math.max(260, vw - 24)
                  ),
            height:
              dockEl && dockEl.offsetHeight > 0
                ? dockEl.offsetHeight
                : Math.min(180, Math.max(148, vh - visibleWorkspaceTop - 36)),
          };
        }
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
        return candidates[placement];
      };

      if (!target) {
        const placement = selectLeastOverlappingDockPlacement(
          null,
          candidates,
          vw,
          extraObstacles
        );
        setSpotlightState({
          stepKey: currentStepKey,
          rect: null,
          dockRect: resolveMeasuredDockRect(placement),
          dockPlacement: placement,
          viewportWidth: vw,
          viewportHeight: vh,
        });
        return;
      }

      const bounds = target.getBoundingClientRect();

      if (shouldScrollTargetRef.current) {
        shouldScrollTargetRef.current = false;
        const visibleOverlapHeight =
          Math.min(bounds.bottom, vh - 48) -
          Math.max(bounds.top, visibleWorkspaceTop);
        const needsScroll =
          visibleOverlapHeight < 44 ||
          bounds.bottom < visibleWorkspaceTop + 36 ||
          bounds.top > vh - 56;
        if (needsScroll && typeof target.scrollIntoView === 'function') {
          const prefersReduced =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'nearest',
            inline: 'nearest',
          });
        }
      }

      const clampedSpotlight = computeVisibleSpotlightRect(
        {
          top: bounds.top,
          left: bounds.left,
          width: bounds.width,
          height: bounds.height,
        },
        vw,
        vh,
        visibleWorkspaceTop,
        8
      );

      const dockPlacement = selectLeastOverlappingDockPlacement(
        clampedSpotlight,
        candidates,
        vw,
        extraObstacles
      );
      const dockRect = resolveMeasuredDockRect(dockPlacement);

      setSpotlightState({
        stepKey: currentStepKey,
        rect: clampedSpotlight,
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
  }, [isOpen, currentStep, currentStepKey, pathname, reanchorNonce]);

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

  const guideSpeechText = `${currentStep.title}. ${currentStep.body}`.trim();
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
        className={`contextual-tour-dock dock-${dockPlacement}${
          activeDragPos ? ' is-custom-pos' : ''
        }${isDragging ? ' is-dragging' : ''}`}
        style={
          activeDragPos
            ? {
                left: `${Math.round(activeDragPos.left)}px`,
                top: `${Math.round(activeDragPos.top)}px`,
                right: 'auto',
                bottom: 'auto',
              }
            : undefined
        }
        onPointerDown={handleDockPointerDown}
      >
        <div className="contextual-tour-head">
          <div className="contextual-tour-identity">
            <SpeakUpCoachAvatar
              size={30}
              variant="natural"
              isSpeaking={isGuideAudioPlaying}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="contextual-tour-badge-row">
                <span className="contextual-tour-gold-badge">
                  <Sparkles size={11} aria-hidden="true" />
                  <span>
                    {tour.tourBadge} · Step {activeStepIndex + 1} of{' '}
                    {totalSteps}
                  </span>
                </span>
              </div>
              <h2 className="contextual-tour-title">{currentStep.title}</h2>
            </div>
          </div>

          <div className="contextual-tour-head-actions">
            <span className="contextual-tour-grip-icon" title="Drag to move">
              <GripHorizontal size={14} aria-hidden="true" />
              <span className="sr-only">Drag to move</span>
            </span>

            {activeDragPos !== null ? (
              <button
                type="button"
                className="contextual-tour-reset-pos-btn"
                aria-label="Reset guide position"
                title="Snap guide back to default corner"
                onClick={handleResetPosition}
              >
                <RotateCcw size={13} aria-hidden="true" />
              </button>
            ) : null}

            <button
              type="button"
              className="contextual-tour-close-btn"
              aria-label="Close page guide"
              title="Minimize guide for this session"
              onClick={handleDismiss}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Color-graded slim 4px progress bar */}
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
          <p className="contextual-tour-body">{currentStep.body}</p>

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
                    size={12}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  <span>Loading…</span>
                </>
              ) : isGuideAudioPlaying ? (
                <>
                  <Square size={12} aria-hidden="true" />
                  <span>Stop Audio</span>
                </>
              ) : (
                <>
                  <Volume2 size={12} aria-hidden="true" />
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
                <ArrowLeft size={12} aria-hidden="true" />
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
