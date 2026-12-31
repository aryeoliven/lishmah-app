import { PUSH_TEXTS, type PushTextId } from '../../../src/i18n/reminderTexts.ts';
import { aliyotLeft, israelDay, isRestDay, isTime, isWeeklyDay, type Completed } from './schedule.ts';

/**
 * Whether someone gets a reminder now, and which one. No network and no database here: tested by
 * `npm run test:reminders`.
 */

const DAY_MS = 86_400_000;
const ISRAEL = 'Asia/Jerusalem';
/** After this many days without study: once a week, whatever was chosen */
const QUIET_WEEK = 8;
/** One last reminder, and then nothing until the next study */
const QUIET_MONTH = 30;
const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שביעי'];

const REGULAR: PushTextId[] = ['daily', 'worldToCome', 'fixedTimes', 'fixed', 'whenFree'];
const MISSED_DAY: PushTextId[] = ['allGood', 'ifNotNow', 'neverMind'];
const MISSED_DAYS: PushTextId[] = ['onkelos', 'notHurt', 'whereAreYou', 'notToFinish', 'knocking'];
const MISSED_WEEK: PushTextId[] = ['eaten', 'longTime', 'savedPlace', 'past'];
const WEEKLY: PushTextId[] = ['weekly', 'weeklyQuote'];

export interface Person {
  time: string;
  zone: string;
  /** 0 is Sunday, null is every day */
  weekday: number | null;
  onSince: string;
  lastText: string | null;
  lastSentAt: string | null;
  lastStudyAt: string | null;
  streak: number;
  /** Others from the group who learned today */
  groupToday: number;
  done: Completed[];
}

export interface Parasha {
  key: string;
  hebrew: string;
}

export interface Choice {
  id: PushTextId;
  values: Record<string, string>;
}

/** By the clock alone, before asking which parasha it is */
export const isDue = (now: Date, person: Person): boolean =>
  isTime(now, person.time, person.zone, new Date(person.onSince)) &&
  (person.weekday === null || isWeeklyDay(now, person.weekday, person.zone));

export function chooseReminder(
  now: Date,
  person: Person,
  parasha: Parasha | null,
  random: () => number = Math.random
): Choice | null {
  const isWeekly = person.weekday !== null;
  const left = aliyotLeft(now, person.done, parasha?.key ?? null, isWeekly);
  if (left.length === 0) return null;

  const today = israelDay(now);
  const daysSince = (iso: string) => (today.getTime() - israelDay(new Date(iso)).getTime()) / DAY_MS;
  const quiet = Math.min(daysSince(person.onSince), ...(person.lastStudyAt ? [daysSince(person.lastStudyAt)] : []));
  // The full days in between. Shabbat and holidays are not missed.
  const missed = Array.from({ length: Math.max(0, quiet - 1) }, (_, i) => i + 1).filter(
    (ago) => !isRestDay(new Date(today.getTime() - ago * DAY_MS), ISRAEL)
  );

  const isQuiet = quiet >= QUIET_WEEK;
  // Once a week is already the rhythm, and before a holiday it may come after six days
  if (isQuiet && !isWeekly && person.lastSentAt && daysSince(person.lastSentAt) < 7) return null;
  if (quiet >= QUIET_MONTH && person.lastText === 'last') return null;

  const values: Record<string, string> = {
    יום: DAY_NAMES[left[0] - 1],
    ...(parasha && { פרשה: parasha.hebrew }),
  };
  const isPossible = (id: PushTextId) =>
    [...(PUSH_TEXTS[id].title + PUSH_TEXTS[id].body).matchAll(/\{([^{}]+)\}/g)].every(
      ([, token]) => token === 'מספר' || token in values
    );
  /** Not the one from last time, unless it is the only one */
  const pick = (ids: PushTextId[], more: Record<string, string> = {}): Choice => {
    const possible = ids.filter(isPossible);
    const fresh = possible.filter((id) => id !== person.lastText);
    const from = fresh.length > 0 ? fresh : possible.length > 0 ? possible : (['fixedTimes'] as PushTextId[]);
    return { id: from[Math.floor(random() * from.length)], values: { ...values, ...more } };
  };

  if (quiet >= QUIET_MONTH) return pick(['last']);
  if (!person.lastSentAt && isPossible('first')) return pick(['first']);
  if (isWeekly) return pick(isQuiet ? ['weeklyMissed'] : WEEKLY);
  if (isQuiet) return pick(MISSED_WEEK);
  if (missed.length >= 3) return pick(MISSED_DAYS);
  // Two of them speak about yesterday
  if (missed.length > 0) return pick(missed[0] === 1 ? MISSED_DAY : ['neverMind', 'worldToCome', 'whenFree']);

  const completed = parasha ? new Set(person.done.filter((d) => d.parasha === parasha.key).map((d) => d.aliyah)) : null;
  if (completed?.size === 6) return pick(['almost']);
  if (today.getUTCDay() === 0 && isPossible('newParasha')) return pick(['newParasha']);

  // Good news alternates with the regular texts, or it would be the same one every day
  const good: Choice[] = [];
  if (person.groupToday >= 2) good.push(pick(['group'], { מספר: String(person.groupToday) }));
  if (person.streak >= 3) good.push(pick(['streak'], { מספר: String(person.streak) }));
  const wasGood = person.lastText === 'group' || person.lastText === 'streak';
  return good.length > 0 && !wasGood ? good[Math.floor(random() * good.length)] : pick(REGULAR);
}

export const fill = (text: string, values: Record<string, string>): string =>
  text.replace(/\{([^{}]+)\}/g, (whole, token: string) => values[token] ?? whole);
