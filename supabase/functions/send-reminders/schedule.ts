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
  const chosen = hours * 60 + minutes;
  if (!isRestDay(new Date(today.getTime() + DAY_MS), zone)) return chosen;
  const evening = sunset(now, zone);
  return Math.min(chosen, evening === null ? FALLBACK_CUTOFF_MIN : evening - BEFORE_SUNSET_MIN);
}

/** Whether today's reminder goes out now */
export function isTime(now: Date, time: string, zone: string): boolean {
  const at = sendMinute(now, time, zone);
  if (at === null) return false;
  const wall = wallClock(now, zone);
  const minute = wall.getUTCHours() * 60 + wall.getUTCMinutes();
  return minute >= at && minute < at + WINDOW_MIN;
}

export interface Completed {
  parasha: string;
  aliyah: number;
  /** ISO time */
  at: string;
}

/**
 * Whether the aliyah of today still waits. The app's day is the day in Israel, for everyone.
 * `parasha` is this week's; when it is not known, whatever was completed since Sunday counts.
 */
export function hasStudyLeft(now: Date, done: Completed[], parasha: string | null): boolean {
  const day = wallClock(now, 'Asia/Jerusalem').getUTCDay();
  const isThisWeek = (item: Completed) =>
    parasha !== null
      ? item.parasha === parasha
      : (wallClock(now, 'Asia/Jerusalem').setUTCHours(0, 0, 0, 0) -
          wallClock(new Date(item.at), 'Asia/Jerusalem').setUTCHours(0, 0, 0, 0)) / DAY_MS <= day;
  const completed = done.filter(isThisWeek).map((item) => item.aliyah);
  const today = day >= 5 ? [6, 7] : [day + 1];
  return today.some((aliyah) => !completed.includes(aliyah));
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
