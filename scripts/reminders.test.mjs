import assert from 'node:assert/strict';
import test from 'node:test';
import {
  aliyotLeft,
  isRestDay,
  isTime,
  isWeeklyDay,
  nextReminder,
  parashaKey,
  sendMinute,
  sunset,
} from '../supabase/functions/send-reminders/schedule.ts';
import { chooseReminder, fill, isDue } from '../supabase/functions/send-reminders/choose.ts';
import { PUSH_TEXTS } from '../src/i18n/reminderTexts.ts';

const hasStudyLeft = (...args) => aliyotLeft(...args).length > 0;

const IL = 'Asia/Jerusalem';
const NY = 'America/New_York';
const at = (iso) => new Date(iso);
const near = (actual, expected, slack = 6) =>
  assert.ok(Math.abs(actual - expected) <= slack, `${actual} is not near ${expected}`);

test('sunset is close to the published one', () => {
  near(sunset(at('2026-12-25T10:00Z'), IL), 16 * 60 + 40);
  near(sunset(at('2026-06-19T10:00Z'), IL), 19 * 60 + 47);
  near(sunset(at('2026-12-25T15:00Z'), 'Europe/London'), 15 * 60 + 55);
  near(sunset(at('2026-12-25T15:00Z'), NY), 16 * 60 + 33);
  near(sunset(at('2026-12-25T02:00Z'), 'Australia/Sydney'), 20 * 60 + 6);
  assert.equal(sunset(at('2026-12-25T10:00Z'), 'Arctic/Longyearbyen'), null);
  assert.ok(sunset(at('2026-12-25T10:00Z'), 'Asia/Calcutta') !== null);
});

test('a regular day keeps the chosen hour', () => {
  assert.equal(sendMinute(at('2026-12-29T10:00Z'), '20:30', IL), 20 * 60 + 30);
});

test('Friday keeps an hour before Shabbat, and moves a later one back', () => {
  const friday = at('2026-12-25T06:00Z');
  assert.equal(sendMinute(friday, '13:00', IL), 13 * 60);
  near(sendMinute(friday, '20:30', IL), 15 * 60 + 10);
  near(sendMinute(at('2026-06-19T06:00Z'), '20:30', IL), 18 * 60 + 17);
  assert.equal(sendMinute(at('2026-12-25T10:00Z'), '20:30', 'Arctic/Longyearbyen'), 12 * 60);
});

test('nothing on Shabbat, by the date of the user', () => {
  assert.equal(sendMinute(at('2026-12-26T10:00Z'), '13:00', IL), null);
  // Already Shabbat in Israel, still Friday morning in New York
  assert.equal(sendMinute(at('2026-12-25T15:00Z'), '13:00', NY), 13 * 60);
  // Already Sunday in Israel, still Shabbat in New York
  assert.equal(sendMinute(at('2026-12-26T23:00Z'), '20:30', NY), null);
});

test('holidays, with a second day outside Israel', () => {
  // Rosh Hashana, Yom Kippur, Sukkot and Shemini Atzeret 5787; Pesach and Shavuot 5787
  for (const day of ['2026-09-12', '2026-09-13', '2026-09-21', '2026-09-26', '2026-10-03', '2027-04-22', '2027-04-28', '2027-06-11']) {
    assert.ok(isRestDay(at(`${day}T00:00Z`), IL), day);
  }
  for (const day of ['2026-09-27', '2026-10-04', '2027-04-23', '2027-04-29']) {
    assert.ok(!isRestDay(at(`${day}T00:00Z`), IL), day);
    assert.ok(isRestDay(at(`${day}T00:00Z`), NY), day);
  }
  // Hanukkah and Purim are regular days
  assert.ok(!isRestDay(at('2026-12-08T00:00Z'), IL));
  assert.ok(!isRestDay(at('2027-03-23T00:00Z'), IL));
  // Yom Kippur eve
  near(sendMinute(at('2026-09-20T08:00Z'), '20:30', IL), 17 * 60 + 10, 10);
});

test('no reminder after the study of the day', () => {
  const tuesday = at('2026-12-29T18:31Z');
  const done = (parasha, aliyah, when) => ({ parasha, aliyah, at: when });
  assert.ok(hasStudyLeft(tuesday, [done('shemot', 2, '2026-12-28T10:00Z')], 'shemot'));
  assert.ok(!hasStudyLeft(tuesday, [done('shemot', 3, '2026-12-29T10:00Z')], 'shemot'));
  // Learned ahead, the week before
  assert.ok(!hasStudyLeft(tuesday, [done('shemot', 3, '2026-12-24T10:00Z')], 'shemot'));
  // An aliyah of another parasha
  assert.ok(hasStudyLeft(tuesday, [done('vayechi', 3, '2026-12-29T10:00Z')], 'shemot'));
  const friday = at('2027-01-01T06:00Z');
  const six = done('shemot', 6, '2027-01-01T05:00Z');
  assert.ok(hasStudyLeft(friday, [six], 'shemot'));
  assert.ok(!hasStudyLeft(friday, [six, { ...six, aliyah: 7 }], 'shemot'));
});

test('when the parasha is not known, what was completed since Sunday counts', () => {
  const tuesday = at('2026-12-29T18:31Z');
  const third = (when) => [{ parasha: 'x', aliyah: 3, at: when }];
  assert.ok(!hasStudyLeft(tuesday, third('2026-12-27T00:30Z'), null));
  assert.ok(hasStudyLeft(tuesday, third('2026-12-26T21:00Z'), null));
});

test('the same parasha key as the app', () => {
  assert.equal(parashaKey('Parashat Vayishlach'), 'vayishlach');
  assert.equal(parashaKey("Sh'lach"), 'shlach');
  assert.equal(parashaKey('Nitzavim-Vayeilech'), 'nitzavim-vayeilech');
});

test('only from the chosen hour, and for an hour', () => {
  assert.ok(!isTime(at('2026-12-29T18:29Z'), '20:30', IL));
  assert.ok(isTime(at('2026-12-29T19:29Z'), '20:30', IL));
  assert.ok(!isTime(at('2026-12-29T19:30Z'), '20:30', IL));
});

test('once a week: the chosen day, or the day before a holiday', () => {
  assert.ok(isWeeklyDay(at('2027-01-01T06:00Z'), 5, IL));
  assert.ok(!isWeeklyDay(at('2026-12-31T06:00Z'), 5, IL));
  // The seventh day of Pesach 5787 is a Wednesday
  assert.ok(isWeeklyDay(at('2027-04-27T06:00Z'), 3, IL));
  assert.ok(!isWeeklyDay(at('2027-04-28T06:00Z'), 3, IL));
  // A chosen Sunday is not brought forward from the Shabbat before it
  assert.ok(!isWeeklyDay(at('2027-01-01T06:00Z'), 0, IL));
  assert.ok(isWeeklyDay(at('2027-01-03T06:00Z'), 0, IL));
});

test('the settings screen shows the next one', () => {
  const thursday = at('2026-12-31T08:00Z');
  assert.deepEqual(nextReminder(thursday, '20:30', null, IL, false), { daysAhead: 0, weekday: 4, time: '20:30' });
  assert.equal(nextReminder(thursday, '20:30', null, IL, true).daysAhead, 1);
  // After Shabbat has begun, Friday's hour moves back
  assert.match(nextReminder(thursday, '20:30', null, IL, true).time, /^15:/);
  assert.equal(nextReminder(thursday, '09:00', null, IL, false).daysAhead, 1);
  assert.equal(nextReminder(at('2027-01-01T15:00Z'), '20:30', null, IL, false).weekday, 0);
  assert.deepEqual(nextReminder(thursday, '10:00', 3, IL, false), { daysAhead: 6, weekday: 3, time: '10:00' });
});

const SHEMOT = { key: 'shemot', hebrew: 'שמות' };
const TUESDAY = at('2026-12-29T18:31Z');
const daysAgo = (days, from = TUESDAY) => new Date(from.getTime() - days * 86_400_000).toISOString();
const person = (more = {}) => ({
  time: '20:30', zone: IL, weekday: null, onSince: daysAgo(100), lastText: null,
  lastSentAt: daysAgo(1), lastStudyAt: daysAgo(1), streak: 0, groupToday: 0, done: [], ...more,
});
/** Every text that can come out */
const all = (who, now = TUESDAY, parasha = SHEMOT) => {
  const ids = new Set();
  for (let i = 0; i < 40; i++) ids.add(chooseReminder(now, person(who), parasha, () => (i % 20) / 20)?.id ?? null);
  return [...ids].sort();
};

test('a text for each situation', () => {
  assert.deepEqual(all(), ['daily', 'fixed', 'fixedTimes', 'whenFree', 'worldToCome']);
  assert.deepEqual(all({ lastSentAt: null }), ['first']);
  assert.deepEqual(all({ streak: 5, groupToday: 3 }), ['group', 'streak']);
  assert.ok(!all({ streak: 5, lastText: 'streak' }).includes('streak'));
  assert.deepEqual(all({ groupToday: 1, lastText: 'daily' }), ['fixed', 'fixedTimes', 'whenFree', 'worldToCome']);
  assert.deepEqual(all({ lastStudyAt: daysAgo(2) }), ['allGood', 'ifNotNow', 'neverMind']);
  assert.deepEqual(all({ lastStudyAt: daysAgo(5) }), ['knocking', 'notHurt', 'notToFinish', 'onkelos', 'whereAreYou']);
  assert.deepEqual(all({ done: [{ parasha: 'shemot', aliyah: 3, at: daysAgo(0) }] }), [null]);
});

test('Shabbat is not a missed day, and Sunday opens the parasha', () => {
  const sunday = at('2026-12-27T18:31Z');
  assert.deepEqual(all({ lastStudyAt: '2026-12-25T10:00Z' }, sunday), ['newParasha']);
  // Friday was missed: nothing about "yesterday", which was Shabbat
  assert.deepEqual(all({ lastStudyAt: '2026-12-24T10:00Z' }, sunday), ['neverMind', 'whenFree', 'worldToCome']);
});

test('one aliyah to the end of the parasha', () => {
  const friday = at('2027-01-01T11:01Z');
  const done = [1, 2, 3, 4, 5, 6].map((aliyah) => ({ parasha: 'shemot', aliyah, at: '2026-12-31T10:00Z' }));
  const choice = chooseReminder(friday, person({ done, lastStudyAt: '2026-12-31T10:00Z' }), SHEMOT);
  assert.equal(choice.id, 'almost');
  assert.equal(fill(PUSH_TEXTS.almost.body, choice.values), 'נשאר רק שביעי, וסיימת את פרשת שמות.');
});

test('fewer reminders after a quiet week, one last after a month, and again after a study', () => {
  assert.deepEqual(all({ lastStudyAt: daysAgo(9) }), [null]);
  const quiet = { lastStudyAt: daysAgo(13), lastSentAt: daysAgo(7) };
  assert.deepEqual(all(quiet), ['eaten', 'longTime', 'past', 'savedPlace']);
  assert.deepEqual(all({ lastStudyAt: daysAgo(34), lastSentAt: daysAgo(7) }), ['last']);
  assert.deepEqual(all({ lastStudyAt: daysAgo(50), lastSentAt: daysAgo(16), lastText: 'last' }), [null]);
  assert.ok(!all({ lastStudyAt: daysAgo(1), lastSentAt: daysAgo(16), lastText: 'last' }).includes(null));
  // Turned on again, without a study yet
  assert.ok(!all({ lastStudyAt: daysAgo(50), onSince: daysAgo(1), lastText: 'last' }).includes(null));
});

test('once a week: until everything that is open was studied', () => {
  const friday = at('2027-01-01T08:01Z');
  const weekly = (more) => ({ weekday: 5, time: '10:00', lastStudyAt: '2026-12-25T10:00Z', lastSentAt: '2026-12-25T08:00Z', ...more });
  assert.ok(isDue(friday, person(weekly())));
  assert.ok(!isDue(at('2026-12-31T08:01Z'), person(weekly())));
  assert.deepEqual(all(weekly(), friday), ['weekly', 'weeklyQuote']);
  assert.deepEqual(all(weekly({ lastStudyAt: '2026-12-18T10:00Z' }), friday), ['weeklyMissed']);
  const done = [2, 3, 4, 5, 6, 7].map((aliyah) => ({ parasha: 'shemot', aliyah, at: '2026-12-31T10:00Z' }));
  assert.ok(!all(weekly({ done }), friday).includes(null));
  assert.deepEqual(all(weekly({ done: [...done, { ...done[0], aliyah: 1 }] }), friday), [null]);
});

test('without the parasha, no text is sent with a hole in it', () => {
  const cases = [{}, { lastSentAt: null }, { lastStudyAt: daysAgo(5) }, { lastStudyAt: daysAgo(13), lastSentAt: daysAgo(7) }, { weekday: 2 }, { streak: 4, groupToday: 2 }];
  for (const parasha of [null, SHEMOT]) {
    for (const who of cases) {
      for (let i = 0; i < 10; i++) {
        const { id, values } = chooseReminder(TUESDAY, person(who), parasha, () => i / 10);
        assert.doesNotMatch(fill(PUSH_TEXTS[id].title + PUSH_TEXTS[id].body, values), /[{}]/, id);
      }
    }
  }
});

test('an hour just before midnight goes out in the last run of the day', () => {
  assert.ok(isTime(at('2026-12-29T21:55Z'), '23:58', IL));
  assert.ok(!isTime(at('2026-12-29T22:00Z'), '23:58', IL));
});

test('chosen after the reminder of Friday already went out: begins with the next one', () => {
  const now = at('2027-01-01T13:20Z');
  assert.ok(isDue(now, person({ time: '20:30' })));
  assert.ok(!isDue(now, person({ time: '20:30', onSince: '2027-01-01T13:16:00Z' })));
});

test('once a week keeps coming when a holiday moves it a day earlier', () => {
  const thursday = at('2027-01-07T08:01Z');
  const who = { weekday: 5, lastStudyAt: '2026-12-10T10:00Z', lastSentAt: '2027-01-01T08:00Z' };
  assert.ok(chooseReminder(thursday, person(who), SHEMOT));
});

test('titles are short: newer Android phones show only about ten letters of them', () => {
  for (const [id, { title }] of Object.entries(PUSH_TEXTS)) {
    assert.ok(title.length <= 10 && !title.includes('{'), `${id}: ${title}`);
  }
});
