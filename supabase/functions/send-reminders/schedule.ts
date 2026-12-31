import { ZONE_CITIES } from './zones.ts';

/**
 * When a daily reminder goes out. No network and no database here: tested by
 * `npm run test:reminders`.
 *
 * Never on Shabbat or on a holiday. On the day before, an hour that falls too close to the
 * evening moves back. A time zone is not a place, so the sunset is the one of its main city, and
 * the margin covers the distance to the rest of the zone.
 */

const BEFORE_SUNSET_MIN = 90;
/** A zone without a city, or a day without a sunset */
const FALLBACK_CUTOFF_MIN = 12 * 60;
/** A run that was late or missed still sends, but not hours later */
const WINDOW_MIN = 60;
/** The last run before midnight: a later hour would fall into the next day, and never be sent */
const LAST_RUN_MIN = 23 * 60 + 55;
const DAY_MS = 86_400_000;

/** The Hebrew month and day of the holidays, and of the second day outside Israel */
const HOLIDAYS = ['Tishri 1', 'Tishri 2', 'Tishri 10', 'Tishri 15', 'Tishri 22', 'Nisan 15', 'Nisan 21', 'Sivan 6'];
const HOLIDAYS_ABROAD = ['Tishri 16', 'Tishri 23', 'Nisan 16', 'Nisan 22', 'Sivan 7'];
const ISRAEL_ZONES = ['Asia/Jerusalem', 'Israel', 'Asia/Tel_Aviv', 'Asia/Hebron', 'Asia/Gaza'];

const cities = new Map(
  ZONE_CITIES.trim().split(/\s+/).map((row) => {
    const [zone, place] = row.split(':');
    return [zone, place.split(',').map(Number) as [number, number]];
  })
);

const hebrewDate = new Intl.DateTimeFormat('en-u-ca-hebrew', {
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

/** The clock on the wall in a zone, as if it were UTC */
function wallClock(now: Date, zone: string): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return new Date(Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute')));
}

/** Shabbat or a holiday, by the daytime of a date */
export function isRestDay(day: Date, zone: string): boolean {
  if (day.getUTCDay() === 6) return true;
  const parts = hebrewDate.formatToParts(day);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  const name = `${get('month')} ${get('day')}`;
  return (
    HOLIDAYS.includes(name) || (!ISRAEL_ZONES.includes(zone) && HOLIDAYS_ABROAD.includes(name))
  );
}

/** Minutes after midnight on the wall clock, or null where the sun does not set that day */
export function sunset(now: Date, zone: string): number | null {
  const city = cities.get(zone);
  if (!city) return null;
  const [latitude, longitude] = city;
  const rad = Math.PI / 180;
  const wall = wallClock(now, zone);
  const dayOfYear = (wall.getTime() - Date.UTC(wall.getUTCFullYear(), 0, 1)) / DAY_MS;
  const g = ((2 * Math.PI) / 365) * dayOfYear;
  // The usual short formulas of NOAA, good to a minute or two
  const equation =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const declination =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosHour =
    Math.cos(90.833 * rad) / (Math.cos(latitude * rad) * Math.cos(declination)) -
    Math.tan(latitude * rad) * Math.tan(declination);
  if (cosHour < -1 || cosHour > 1) return null;
  const utc = 720 - 4 * longitude - equation + 4 * (Math.acos(cosHour) / rad);
  const offset = Math.round((wall.getTime() - now.getTime()) / 60_000);
  return Math.round(utc + offset);
}

/** The minute of the day in which today's reminder goes out, or null when there is none */
export function sendMinute(now: Date, time: string, zone: string): number | null {
  const today = wallClock(now, zone);
  if (isRestDay(today, zone)) return null;
  const [hours, minutes] = time.split(':').map(Number);
  const chosen = Math.min(hours * 60 + minutes, LAST_RUN_MIN);
  if (!isRestDay(new Date(today.getTime() + DAY_MS), zone)) return chosen;
  const evening = sunset(now, zone);
  const cutoff = evening === null ? FALLBACK_CUTOFF_MIN : evening - BEFORE_SUNSET_MIN;
  // A round hour, as the job runs every 5 minutes and the settings screen shows it
  return Math.min(chosen, Math.floor(cutoff / 5) * 5);
}

/**
 * Whether today's reminder goes out now. `since` is when this hour was chosen: on a Friday the
 * reminder may already have moved to before it, and then it begins with the next one.
 */
export function isTime(now: Date, time: string, zone: string, since?: Date): boolean {
  const at = sendMinute(now, time, zone);
  if (at === null) return false;
  const wall = wallClock(now, zone);
  const late = wall.getUTCHours() * 60 + wall.getUTCMinutes() - at;
  if (late < 0 || late >= WINDOW_MIN) return false;
  return since === undefined || since.getTime() <= now.getTime() - late * 60_000;
}

/**
 * Whether a weekly reminder belongs to today. When the chosen day is a holiday, it comes on the
 * last regular day before it.
 */
export function isWeeklyDay(now: Date, weekday: number, zone: string): boolean {
  const today = wallClock(now, zone);
  const ahead = (weekday - today.getUTCDay() + 7) % 7;
  if (isRestDay(today, zone)) return false;
  for (let i = 1; i <= ahead; i++) {
    if (!isRestDay(new Date(today.getTime() + i * DAY_MS), zone)) return false;
  }
  return true;
}

/** When the next one comes, for the settings screen: 0 is today. Null when nothing is near. */
export function nextReminder(
  now: Date,
  time: string,
  weekday: number | null,
  zone: string,
  notToday: boolean
): { daysAhead: number; weekday: number; time: string } | null {
  const wall = wallClock(now, zone);
  for (let daysAhead = 0; daysAhead <= 21; daysAhead++) {
    const day = new Date(now.getTime() + daysAhead * DAY_MS);
    const minute = sendMinute(day, time, zone);
    if (minute === null || (weekday !== null && !isWeeklyDay(day, weekday, zone))) continue;
    if (daysAhead === 0 && (notToday || minute <= wall.getUTCHours() * 60 + wall.getUTCMinutes())) {
      continue;
    }
    const two = (value: number) => String(value).padStart(2, '0');
    return {
      daysAhead,
      weekday: wallClock(day, zone).getUTCDay(),
      time: `${two(Math.floor(minute / 60))}:${two(minute % 60)}`,
    };
  }
  return null;
}

/** Midnight of a moment's day in Israel: the app's day, for everyone */
export function israelDay(moment: Date): Date {
  return new Date(wallClock(moment, 'Asia/Jerusalem').setUTCHours(0, 0, 0, 0));
}

export interface Completed {
  parasha: string;
  aliyah: number;
  /** ISO time */
  at: string;
}

/**
 * The aliyot that are open and still wait: today's, or for a weekly reminder all of the week's.
 * The app's day is the day in Israel, for everyone. `parasha` is this week's; when it is not
 * known, whatever was completed since Sunday counts.
 */
export function aliyotLeft(
  now: Date,
  done: Completed[],
  parasha: string | null,
  wholeWeek = false
): number[] {
  const today = israelDay(now);
  const day = today.getUTCDay();
  const isThisWeek = (item: Completed) =>
    parasha !== null
      ? item.parasha === parasha
      : (today.getTime() - israelDay(new Date(item.at)).getTime()) / DAY_MS <= day;
  const completed = done.filter(isThisWeek).map((item) => item.aliyah);
  const last = day >= 5 ? 7 : day + 1;
  const first = wholeWeek ? 1 : day >= 5 ? 6 : last;
  return [1, 2, 3, 4, 5, 6, 7].filter((n) => n >= first && n <= last && !completed.includes(n));
}

/** The same key as `normalizeParashaKey` in src/services/sefaria.ts */
export function parashaKey(englishTitle: string): string {
  return englishTitle
    .trim()
    .replace(/^par(a)?shat\s+/i, '')
    .replace(/['’ʼ`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
