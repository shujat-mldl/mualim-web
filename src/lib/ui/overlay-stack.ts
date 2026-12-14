/**
 * Topmost overlay coordinator for stacked dialogs, drawers, and modals.
 * Ensures Escape key handling, Tab focus traps, and body scroll-lock restoration
 * apply strictly to the topmost active overlay layer.
 */
const activeOverlayIds: string[] = [];

export function pushOverlay(id: string): void {
  const existingIdx = activeOverlayIds.indexOf(id);
  if (existingIdx !== -1) {
    activeOverlayIds.splice(existingIdx, 1);
  }
  activeOverlayIds.push(id);
}

export function removeOverlay(id: string): void {
  const existingIdx = activeOverlayIds.indexOf(id);
  if (existingIdx !== -1) {
    activeOverlayIds.splice(existingIdx, 1);
  }
}

export function isTopmostOverlay(id: string): boolean {
  return (
    activeOverlayIds.length > 0 &&
    activeOverlayIds[activeOverlayIds.length - 1] === id
  );
}

export function getActiveOverlayCount(): number {
  return activeOverlayIds.length;
}

export function resetOverlayStackForTests(): void {
  activeOverlayIds.length = 0;
}
