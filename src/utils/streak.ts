export interface StreakUpdateInput {
  currentStreak: number;
  longestStreak: number;
  flamesBalance: number;
  lastStudyDate: string | null;
  todayIsrael?: string;
  shabbatSafeStreak?: boolean;
}

export interface StreakUpdateResult {
  currentStreak: number;
  longestStreak: number;
  flamesBalance: number;
  lastStudyDate: string;
  earnedFlameToday: boolean;
}

/**
 * Computes today's calendar date in Israel timezone (Asia/Jerusalem) formatted YYYY-MM-DD.
 */
export function getTodayIsraelDate(now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jerusalem',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);

    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;

    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback to local calendar components if Intl timeZone is unavailable
  }

  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKeyToUtcMs(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Date.UTC(year, month - 1, day);
}

/**
 * Returns the weekday index (0 = Sunday .. 5 = Friday, 6 = Saturday)
 * for a YYYY-MM-DD calendar date string.
 */
export function getWeekdayFromDateKey(dateKey: string): number | null {
  const utcMs = parseDateKeyToUtcMs(dateKey);
  if (utcMs === null) return null;
  return new Date(utcMs).getUTCDay();
}

/**
 * Returns today's Israel weekday index (0 = Sunday .. 6 = Saturday).
 */
export function getTodayIsraelWeekday(now: Date = new Date()): number {
  const todayKey = getTodayIsraelDate(now);
  return getWeekdayFromDateKey(todayKey) ?? now.getDay();
}

/**
 * Exact calendar-day gap between two YYYY-MM-DD strings (immune to DST 23h/25h shifts).
 */
export function getCalendarDayDiff(
  fromDateKey: string,
  toDateKey: string
): number | null {
  const fromMs = parseDateKeyToUtcMs(fromDateKey);
  const toMs = parseDateKeyToUtcMs(toDateKey);
  if (fromMs === null || toMs === null) return null;
  return Math.round((toMs - fromMs) / 86_400_000);
}

/**
 * Evaluates Shabbat-safe daily streak & separate spendable Flame wallet update:
 * - Same day (lastStudyDate === todayIsrael): no change to streak or flames.
 * - First completed aliyah of a new day:
 *   - diffDays === 1 => consecutive (currentStreak + 1)
 *   - diffDays === 2 AND lastStudyDate was Friday (5) AND todayIsrael is Sunday (0)
 *     AND shabbatSafeStreak === true => Shabbat-safe consecutive (currentStreak + 1)
 *   - Otherwise => 1
 *   - Increments flamesBalance + 1 and updates longestStreak = max(longestStreak, newStreak).
 */
export function calculateShabbatSafeStreak(
  input: StreakUpdateInput
): StreakUpdateResult {
  const {
    currentStreak,
    longestStreak,
    flamesBalance,
    lastStudyDate,
    todayIsrael = getTodayIsraelDate(),
    shabbatSafeStreak = true,
  } = input;

  if (lastStudyDate === todayIsrael) {
    return {
      currentStreak,
      longestStreak: Math.max(longestStreak, currentStreak),
      flamesBalance,
      lastStudyDate: todayIsrael,
      earnedFlameToday: false,
    };
  }

  let newStreak = 1;

  if (lastStudyDate) {
    const diffDays = getCalendarDayDiff(lastStudyDate, todayIsrael);
    const prevWeekday = getWeekdayFromDateKey(lastStudyDate);
    const todayWeekday = getWeekdayFromDateKey(todayIsrael);

    if (diffDays === 1) {
      newStreak = Math.max(1, currentStreak + 1);
    } else if (
      diffDays === 2 &&
      prevWeekday === 5 &&
      todayWeekday === 0 &&
      shabbatSafeStreak
    ) {
      // Skipped day was Saturday (Shabbat) — streak is protected!
      newStreak = Math.max(1, currentStreak + 1);
    } else {
      newStreak = 1;
    }
  }

  const newLongestStreak = Math.max(longestStreak, newStreak);
  const newFlamesBalance = flamesBalance + 1;

  return {
    currentStreak: newStreak,
    longestStreak: newLongestStreak,
    flamesBalance: newFlamesBalance,
    lastStudyDate: todayIsrael,
    earnedFlameToday: true,
  };
}
