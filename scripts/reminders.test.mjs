import assert from 'node:assert/strict';
import test from 'node:test';
import {
  hasStudyLeft,
  isRestDay,
  isTime,
  parashaKey,
  sendMinute,
  sunset,
} from '../supabase/functions/send-reminders/schedule.ts';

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
