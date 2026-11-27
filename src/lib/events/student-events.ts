export const FLUENCY_XP_UPDATE_EVENT = 'mualim:fluency-xp-update';
export const LAB_SIGNOUT_EVENT = 'mualim:signout';

export interface FluencyXpUpdateDetail {
  delta?: number;
  newTotalXp?: number;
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
