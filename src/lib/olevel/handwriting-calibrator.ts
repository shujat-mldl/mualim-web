/**
 * Pure, SSR-safe Handwritten Words-Per-Line Density Calibrator bridging
 * on-screen digital practice with physical Cambridge 8mm-ruled A4 answer
 * booklets (Paper 1 Q3a <=150w, Paper 2 Directed 250–350w & Composition 350–450w).
 */

export const OLEVEL_HANDWRITING_WPL_KEY =
  'mualim_olevel_handwriting_wpl_v1' as const;

export const DEFAULT_HANDWRITTEN_WORDS_PER_LINE = 9.0;

export interface OlevelHandwritingStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface OlevelHandwrittenLineBudget {
  wordsPerLine: number;
  currentEstimatedLines: number;
  ceilingEstimatedLines: number;
  remainingEstimatedLines: number;
  isOverLineBudget: boolean;
  summaryBadgeLabel: string;
  examTipLabel: string;
}

/**
 * Clamps handwritten words-per-line density into [5.0, 15.0], rounded to the
 * nearest 0.5, defaulting safely to 9.0 for NaN or non-finite values.
 */
export function clampHandwrittenWordsPerLine(raw: number): number {
  if (!Number.isFinite(raw)) {
    return DEFAULT_HANDWRITTEN_WORDS_PER_LINE;
  }
  const clamped = Math.min(15.0, Math.max(5.0, raw));
  return Math.round(clamped * 2) / 2;
}

/**
 * Computes calibrated words-per-line density from a candidate's physical
 * 3-line handwritten sample count (e.g. 27 words across 3 lines -> 9.0 w/line).
 */
export function computeWordsPerLineFromThreeLineSample(
  totalWordsAcrossThreeLines: number
): number {
  if (!Number.isFinite(totalWordsAcrossThreeLines) || totalWordsAcrossThreeLines <= 0) {
    return DEFAULT_HANDWRITTEN_WORDS_PER_LINE;
  }
  return clampHandwrittenWordsPerLine(totalWordsAcrossThreeLines / 3);
}

/**
 * Translates digital word counts and target ceilings into physical Cambridge
 * 8mm A4 booklet line budgets and a practical margin-tick pacing tip.
 */
export function estimateHandwrittenLineBudget(input: {
  currentWordCount: number;
  targetCeilingWords: number;
  wordsPerLine?: number;
}): OlevelHandwrittenLineBudget {
  const wpl = clampHandwrittenWordsPerLine(
    input.wordsPerLine ?? DEFAULT_HANDWRITTEN_WORDS_PER_LINE
  );
  const safeCurrent = Math.max(0, Number.isFinite(input.currentWordCount) ? input.currentWordCount : 0);
  const safeCeiling = Math.max(1, Number.isFinite(input.targetCeilingWords) ? input.targetCeilingWords : 150);

  const currentEstimatedLines = Math.round((safeCurrent / wpl) * 10) / 10;
  const ceilingEstimatedLines = Math.round((safeCeiling / wpl) * 10) / 10;
  const remainingEstimatedLines = Math.max(
    0,
    Math.round((ceilingEstimatedLines - currentEstimatedLines) * 10) / 10
  );
  const isOverLineBudget = safeCurrent > safeCeiling;
  const wplLabel = Number.isInteger(wpl) ? `${wpl}` : wpl.toFixed(1);

  return {
    wordsPerLine: wpl,
    currentEstimatedLines,
    ceilingEstimatedLines,
    remainingEstimatedLines,
    isOverLineBudget,
    summaryBadgeLabel: `~${currentEstimatedLines.toFixed(1)} / ${ceilingEstimatedLines.toFixed(1)} handwritten lines (@ ${wplLabel}w/line)`,
    examTipLabel: `Exam-hall cue: mark a light pencil tick at ~Line ${Math.floor(ceilingEstimatedLines)} in your Cambridge A4 answer booklet before writing (${safeCeiling}w target @ ${wplLabel}w/line).`,
  };
}

function resolveBrowserStorage(
  storage?: OlevelHandwritingStorageLike | null
): OlevelHandwritingStorageLike | null {
  if (storage !== undefined) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSavedWordsPerLine(
  storage?: OlevelHandwritingStorageLike | null
): number {
  const store = resolveBrowserStorage(storage);
  if (!store) return DEFAULT_HANDWRITTEN_WORDS_PER_LINE;
  try {
    const raw = store.getItem(OLEVEL_HANDWRITING_WPL_KEY);
    if (!raw) return DEFAULT_HANDWRITTEN_WORDS_PER_LINE;
    const parsed = Number.parseFloat(raw);
    return clampHandwrittenWordsPerLine(parsed);
  } catch {
    return DEFAULT_HANDWRITTEN_WORDS_PER_LINE;
  }
}

export function saveWordsPerLine(
  wpl: number,
  storage?: OlevelHandwritingStorageLike | null
): number {
  const normalized = clampHandwrittenWordsPerLine(wpl);
  const store = resolveBrowserStorage(storage);
  if (!store) return normalized;
  try {
    store.setItem(OLEVEL_HANDWRITING_WPL_KEY, String(normalized));
  } catch {
    // Graceful no-op under private-browsing quota limits.
  }
  return normalized;
}

export function clearSavedWordsPerLine(
  storage?: OlevelHandwritingStorageLike | null
): void {
  const store = resolveBrowserStorage(storage);
  if (!store) return;
  try {
    store.removeItem(OLEVEL_HANDWRITING_WPL_KEY);
  } catch {
    // Safe no-op.
  }
}
