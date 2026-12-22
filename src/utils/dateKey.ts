/** Helpers for YYYY-MM-DD calendar days. */

export function formatDateKey(key: string, withYear = true): string {
  const [year, month, day] = key.split('-').map(Number);
  return withYear
    ? `${day}.${month}.${String(year).slice(2)}`
    : `${day}.${month}`;
}

export function addDays(key: string, days: number): string {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}
