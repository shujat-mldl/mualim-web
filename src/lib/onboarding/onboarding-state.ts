export const SESSION_TOUR_PREFIX = 'mualim_tour_session_v1:';
export const SESSION_QUEST_DISMISSED_PREFIX = 'mualim_first_steps_session_v1:';
export const SESSION_SUBGUIDE_PREFIX = 'mualim_subguide_session_v1:';

const onboardingListeners = new Set<() => void>();
let onboardingRevision = 0;
let latchedPreviewPathname: string | null = null;

function emitOnboardingChange(): void {
  onboardingRevision += 1;
  for (const listener of onboardingListeners) {
    try {
      listener();
    } catch {
      // Ignore subscriber errors so session state updates stay resilient.
    }
  }
}

export function subscribeOnboardingState(listener: () => void): () => void {
  onboardingListeners.add(listener);
  return () => {
    onboardingListeners.delete(listener);
  };
}

export function getOnboardingRevision(): number {
  return onboardingRevision;
}

export function getServerOnboardingRevision(): number {
  return 0;
}

function getSafeSessionStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function buildRouteTourKey(studentId: string, routeKey: string): string {
  return `${SESSION_TOUR_PREFIX}${studentId}:${routeKey}`;
}

function buildStarterQuestKey(studentId: string): string {
  return `${SESSION_QUEST_DISMISSED_PREFIX}${studentId}`;
}

function buildSubGuideKey(studentId: string, guideKey: string): string {
  return `${SESSION_SUBGUIDE_PREFIX}${studentId}:${guideKey}`;
}

/**
 * Checks whether the contextual tour for a specific route has been dismissed
 * during the current browser sitting only (sessionStorage-backed).
 */
export function isRouteTourDismissedInSession(
  studentId: string,
  routeKey: string
): boolean {
  const storage = getSafeSessionStorage();
  if (!storage || !studentId || !routeKey) return false;
  try {
    return storage.getItem(buildRouteTourKey(studentId, routeKey)) === '1';
  } catch {
    return false;
  }
}

/**
 * Marks a route's contextual tour as dismissed for the current sitting only.
 * Never persisted permanently so zero-progress learners always receive
 * guided onboarding again on every subsequent sign-in.
 */
export function dismissRouteTourForSession(
  studentId: string,
  routeKey: string
): void {
  const storage = getSafeSessionStorage();
  if (!storage || !studentId || !routeKey) return;
  try {
    storage.setItem(buildRouteTourKey(studentId, routeKey), '1');
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
  emitOnboardingChange();
}

/**
 * Clears the current-sitting dismissal for a route tour so clicking "Guide"
 * replays the walkthrough cleanly.
 */
export function resetRouteTourInSession(
  studentId: string,
  routeKey: string
): void {
  const storage = getSafeSessionStorage();
  if (!storage || !studentId || !routeKey) return;
  try {
    storage.removeItem(buildRouteTourKey(studentId, routeKey));
  } catch {
    // Ignore storage access errors.
  }
  emitOnboardingChange();
}

export function isStarterQuestDismissedInSession(studentId: string): boolean {
  const storage = getSafeSessionStorage();
  if (!storage || !studentId) return false;
  try {
    return storage.getItem(buildStarterQuestKey(studentId)) === '1';
  } catch {
    return false;
  }
}

export function dismissStarterQuestForSession(studentId: string): void {
  const storage = getSafeSessionStorage();
  if (!storage || !studentId) return;
  try {
    storage.setItem(buildStarterQuestKey(studentId), '1');
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
  emitOnboardingChange();
}

/**
 * Checks whether an inline progressive sub-guide has been hidden during the
 * current browser sitting only (sessionStorage-backed).
 */
export function isSubGuideDismissedInSession(
  studentId: string,
  guideKey: string
): boolean {
  const storage = getSafeSessionStorage();
  if (!storage || !studentId || !guideKey) return false;
  try {
    return storage.getItem(buildSubGuideKey(studentId, guideKey)) === '1';
  } catch {
    return false;
  }
}

/**
 * Hides an inline progressive sub-guide for the current sitting only.
 * Cleared on sign-out so zero-progress learners always receive coaching again.
 */
export function dismissSubGuideForSession(
  studentId: string,
  guideKey: string
): void {
  const storage = getSafeSessionStorage();
  if (!storage || !studentId || !guideKey) return;
  try {
    storage.setItem(buildSubGuideKey(studentId, guideKey), '1');
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
  emitOnboardingChange();
}

/**
 * Removes every onboarding dismissal marker from sessionStorage on sign-out,
 * guaranteeing that returning zero-progress students always see the full
 * guided walkthrough again on their next login.
 */
export function clearAllOnboardingSessionState(): void {
  const storage = getSafeSessionStorage();
  if (storage) {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < storage.length; i += 1) {
        const key = storage.key(i);
        if (
          key &&
          (key.startsWith(SESSION_TOUR_PREFIX) ||
            key.startsWith(SESSION_QUEST_DISMISSED_PREFIX) ||
            key.startsWith(SESSION_SUBGUIDE_PREFIX))
        ) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        storage.removeItem(key);
      }
    } catch {
      // Ignore storage access errors.
    }
  }
  latchedPreviewPathname = null;
  emitOnboardingChange();
}

export interface AutoOpenContextualTourParams {
  isTeacherRoute: boolean;
  role?: 'student' | 'teacher' | 'coordinator' | 'mualim_staff' | 'super_admin';
  hasZeroProgress: boolean;
  forcePreview: boolean;
  dismissedInSession: boolean;
}

/**
 * Pure policy predicate determining whether a page's contextual spotlight tour
 * should open automatically on entry.
 */
export function shouldAutoOpenContextualTour(
  params: AutoOpenContextualTourParams
): boolean {
  return (
    !params.isTeacherRoute &&
    params.role !== 'teacher' &&
    params.role !== 'coordinator' &&
    params.role !== 'mualim_staff' &&
    params.role !== 'super_admin' &&
    (params.hasZeroProgress || params.forcePreview) &&
    !params.dismissedInSession
  );
}

/**
 * Client-side helper to detect deterministic `?onboarding=1` preview override.
 * Latches the active pathname so same-route query updates (such as selecting a
 * study unit or switching tabs) do not unexpectedly close an active preview,
 * while automatically clearing on navigation to another route or sign-out.
 */
export function isOnboardingPreviewQueryActive(): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  try {
    const pathname = window.location.pathname;
    const hasPreviewParam =
      new URLSearchParams(window.location.search).get('onboarding') === '1';
    if (hasPreviewParam) {
      latchedPreviewPathname = pathname;
      return true;
    }
    if (latchedPreviewPathname !== null) {
      if (latchedPreviewPathname === pathname) {
        return true;
      }
      latchedPreviewPathname = null;
    }
    return false;
  } catch {
    return false;
  }
}
