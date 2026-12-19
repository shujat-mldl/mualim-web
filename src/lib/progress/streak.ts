const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

function parseIsoDateToUtcDayNumber(dateStr: string): number | null {
  const match = ISO_DATE_RE.exec(dateStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcMs = Date.UTC(year, month - 1, day);
  const verified = new Date(utcMs);

  if (
    verified.getUTCFullYear() !== year ||
    verified.getUTCMonth() !== month - 1 ||
    verified.getUTCDate() !== day
  ) {
    return null;
  }

  return Math.floor(utcMs / MS_PER_DAY);
}

/**
 * Formats a Date into a YYYY-MM-DD calendar date string in Asia/Karachi (PKT).
 */
export function getTodayDatePkt(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Returns the ISO UTC timestamp for 00:00:00.000 Asia/Karachi (+05:00) of the
 * current PKT calendar day so speaking totals align with PKT daily streaks.
 */
export function getStartOfTodayPktIso(now: Date = new Date()): string {
  return new Date(`${getTodayDatePkt(now)}T00:00:00.000+05:00`).toISOString();
}

/**
 * Computes the student's next PKT (Asia/Karachi) daily streak from YYYY-MM-DD
 * calendar dates:
 * - Same day: preserves streak (at least 1) with changed = false
 * - Consecutive calendar day (+1 day): increments streak by 1 with changed = true
 * - First activity (null) or gap >= 2 days: resets streak to 1 with changed = true
 */
export function computeNextStreak(
  lastActiveDatePkt: string | null,
  todayPkt: string,
  currentStreak: number
): { nextStreak: number; changed: boolean } {
  const safeCurrent = Number.isFinite(currentStreak)
    ? Math.max(0, Math.floor(currentStreak))
    : 0;

  if (!lastActiveDatePkt) {
    return { nextStreak: 1, changed: true };
  }

  const normalizedLast = lastActiveDatePkt.trim();
  const normalizedToday = todayPkt.trim();

  if (normalizedLast === normalizedToday) {
    return { nextStreak: Math.max(1, safeCurrent), changed: false };
  }

  const lastDay = parseIsoDateToUtcDayNumber(normalizedLast);
  const todayDay = parseIsoDateToUtcDayNumber(normalizedToday);

  if (lastDay === null || todayDay === null) {
    return { nextStreak: 1, changed: true };
  }

  const dayDiff = todayDay - lastDay;
  if (dayDiff === 0) {
    return { nextStreak: Math.max(1, safeCurrent), changed: false };
  }
  if (dayDiff === 1) {
    return { nextStreak: Math.max(0, safeCurrent) + 1, changed: true };
  }
  if (dayDiff < 0) {
    return { nextStreak: Math.max(1, safeCurrent), changed: false };
  }

  return { nextStreak: 1, changed: true };
}
