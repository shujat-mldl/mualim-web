export const FLUENCY_XP_UPDATE_EVENT = 'mualim:fluency-xp-update';
export const LAB_SIGNOUT_EVENT = 'mualim:signout';
export const URDU_SUPPORT_UPDATE_EVENT = 'mualim:urdu-support-update';
export const ACTIVE_MEDIA_PING_EVENT = 'mualim:active-media-ping';
export const OPEN_CONTEXTUAL_GUIDE_EVENT = 'mualim:open-contextual-guide';
export const CLOSE_CONTEXTUAL_GUIDE_EVENT = 'mualim:close-contextual-guide';

export interface FluencyXpUpdateDetail {
  delta?: number;
  newTotalXp?: number;
}

export interface UrduSupportUpdateDetail {
  enabled: boolean;
}

export interface OpenContextualGuideDetail {
  routeKey?: string;
  restart?: boolean;
}

/**
 * Broadcasts an immediate Fluency XP update to the AppShell Topbar
 * so earned speaking/retry XP appears without waiting for a server refresh.
 */
export function dispatchFluencyXpUpdate(detail: FluencyXpUpdateDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<FluencyXpUpdateDetail>(FLUENCY_XP_UPDATE_EVENT, {
      detail,
    })
  );
}

export function subscribeFluencyXpUpdate(
  handler: (detail: FluencyXpUpdateDetail) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<FluencyXpUpdateDetail>;
    if (customEvent.detail) {
      handler(customEvent.detail);
    }
  };

  window.addEventListener(FLUENCY_XP_UPDATE_EVENT, listener);
  return () => window.removeEventListener(FLUENCY_XP_UPDATE_EVENT, listener);
}

/**
 * Broadcasts an immediate shared-lab sign-out signal so active audio recorders,
 * cached blobs, and speech synthesis stop deterministically before redirect.
 */
export function dispatchLabSignOut(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(LAB_SIGNOUT_EVENT));
}

export function subscribeLabSignOut(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  window.addEventListener(LAB_SIGNOUT_EVENT, handler);
  return () => window.removeEventListener(LAB_SIGNOUT_EVENT, handler);
}

/**
 * Broadcasts an immediate global Urdu support toggle across the Daylight topbar,
 * Today's Studio, and workspace views so Nastaliq glosses update live.
 */
export function dispatchUrduSupportUpdate(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<UrduSupportUpdateDetail>(URDU_SUPPORT_UPDATE_EVENT, {
      detail: { enabled },
    })
  );
}

export function subscribeUrduSupportUpdate(
  handler: (enabled: boolean) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<UrduSupportUpdateDetail>;
    if (customEvent.detail && typeof customEvent.detail.enabled === 'boolean') {
      handler(customEvent.detail.enabled);
    }
  };

  window.addEventListener(URDU_SUPPORT_UPDATE_EVENT, listener);
  return () => window.removeEventListener(URDU_SUPPORT_UPDATE_EVENT, listener);
}

/**
 * Signals active voice recording or coach TTS playback so Shared Lab Mode
 * resets the inactivity timer while a student is actively speaking or listening.
 */
export function dispatchActiveMediaPing(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ACTIVE_MEDIA_PING_EVENT));
}

export function subscribeActiveMediaPing(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  window.addEventListener(ACTIVE_MEDIA_PING_EVENT, handler);
  return () => window.removeEventListener(ACTIVE_MEDIA_PING_EVENT, handler);
}

/**
 * Broadcasts an explicit student request to open or restart the interactive
 * contextual spotlight tour for the current screen (or a specific route key).
 */
export function dispatchOpenContextualGuide(
  detail: OpenContextualGuideDetail = {}
): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<OpenContextualGuideDetail>(OPEN_CONTEXTUAL_GUIDE_EVENT, {
      detail,
    })
  );
}

export function subscribeOpenContextualGuide(
  handler: (detail: OpenContextualGuideDetail) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<
      OpenContextualGuideDetail | undefined
    >;
    handler(customEvent.detail ?? {});
  };

  window.addEventListener(OPEN_CONTEXTUAL_GUIDE_EVENT, listener);
  return () =>
    window.removeEventListener(OPEN_CONTEXTUAL_GUIDE_EVENT, listener);
}

/**
 * Broadcasts an explicit student request to close/dismiss the currently active
 * interactive contextual spotlight tour (e.g. clicking the blinking Topbar Guide button).
 */
export function dispatchCloseContextualGuide(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CLOSE_CONTEXTUAL_GUIDE_EVENT));
}

export function subscribeCloseContextualGuide(
  handler: () => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  window.addEventListener(CLOSE_CONTEXTUAL_GUIDE_EVENT, handler);
  return () =>
    window.removeEventListener(CLOSE_CONTEXTUAL_GUIDE_EVENT, handler);
}
