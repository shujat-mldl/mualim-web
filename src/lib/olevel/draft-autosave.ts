/**
 * Client-safe, SSR-safe debounced local draft auto-save helpers for O-Level
 * lesson studios and OB8 mock paper simulators.
 * Only keys prefixed with OLEVEL_DRAFT_STORAGE_PREFIX are read or removed so
 * Shared Lab sign-out cleans O-Level drafts without disturbing unrelated storage.
 */

export const OLEVEL_DRAFT_STORAGE_PREFIX = 'mualim_olevel_draft_v1:' as const;

export interface OlevelDraftStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  readonly length: number;
  key: (index: number) => string | null;
}

export interface OlevelDraftEnvelope<T> {
  savedAt: string;
  payload: T;
}

function getDefaultBrowserStorage(): OlevelDraftStorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function buildOlevelLessonDraftKey(lessonId: string): string {
  return `${OLEVEL_DRAFT_STORAGE_PREFIX}lesson:${lessonId.trim()}`;
}

export function buildOlevelMockDraftKey(slotId: string, formId: string): string {
  return `${OLEVEL_DRAFT_STORAGE_PREFIX}mock:${slotId.trim()}:${formId.trim()}`;
}

export function saveOlevelDraftSnapshot<T>(
  key: string,
  payload: T,
  storage?: OlevelDraftStorageLike | null
): boolean {
  if (!key.startsWith(OLEVEL_DRAFT_STORAGE_PREFIX)) return false;
  const target = storage === undefined ? getDefaultBrowserStorage() : storage;
  if (!target) return false;
  try {
    const envelope: OlevelDraftEnvelope<T> = {
      savedAt: new Date().toISOString(),
      payload,
    };
    target.setItem(key, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function loadOlevelDraftSnapshot<T>(
  key: string,
  storage?: OlevelDraftStorageLike | null
): OlevelDraftEnvelope<T> | null {
  if (!key.startsWith(OLEVEL_DRAFT_STORAGE_PREFIX)) return null;
  const target = storage === undefined ? getDefaultBrowserStorage() : storage;
  if (!target) return null;
  try {
    const raw = target.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      typeof (parsed as Record<string, unknown>).savedAt !== 'string' ||
      !('payload' in (parsed as Record<string, unknown>))
    ) {
      return null;
    }
    const obj = parsed as { savedAt: string; payload: T };
    return {
      savedAt: obj.savedAt,
      payload: obj.payload,
    };
  } catch {
    return null;
  }
}

export function removeOlevelDraftSnapshot(
  key: string,
  storage?: OlevelDraftStorageLike | null
): void {
  if (!key.startsWith(OLEVEL_DRAFT_STORAGE_PREFIX)) return;
  const target = storage === undefined ? getDefaultBrowserStorage() : storage;
  if (!target) return;
  try {
    target.removeItem(key);
  } catch {
    // Ignore storage access errors in private/restricted browser contexts.
  }
}

export function clearAllOlevelDraftSnapshots(
  storage?: OlevelDraftStorageLike | null
): number {
  const target = storage === undefined ? getDefaultBrowserStorage() : storage;
  if (!target) return 0;
  try {
    const keysToRemove: string[] = [];
    for (let idx = 0; idx < target.length; idx += 1) {
      const k = target.key(idx);
      if (k && k.startsWith(OLEVEL_DRAFT_STORAGE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      target.removeItem(k);
    }
    return keysToRemove.length;
  } catch {
    return 0;
  }
}
