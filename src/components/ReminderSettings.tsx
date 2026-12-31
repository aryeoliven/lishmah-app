import { useEffect, useState } from 'react';
import { HE } from '../i18n/he';
import { playClick } from '../utils/sound';
import { Chip, HourField } from './ui';

export interface ReminderPlan {
  /** HH:MM */
  time: string;
  /** 0 is Sunday; null is every day */
  weekday: number | null;
}

const WEEKDAYS = [0, 1, 2, 3, 4, 5] as const;
/** Friday: only then are all the aliyot of the week open */
const DEFAULT_WEEKDAY = 5;
export const DEFAULT_TIME = '20:30';
/** In the evening of Friday it is already Shabbat */
const DEFAULT_WEEKLY_TIME = '10:00';

const dayName = (weekday: number): string =>
  HE.reminders.days[weekday as (typeof WEEKDAYS)[number]];

/** "Every day at 20:30", inside a sentence or under the row of the menu */
export const describePlan = ({ time, weekday }: ReminderPlan): string =>
  weekday === null
    ? HE.reminders.everyDay(time)
    : HE.reminders.everyWeek(dayName(weekday), time);

/** When the next one comes. The rules (Shabbat, holidays) are the server's own file. */
function useNextReminder({ time, weekday }: ReminderPlan, notToday: boolean): string {
  const T = HE.reminders;
  const [text, setText] = useState('');
  useEffect(() => {
    let left = false;
    void import('../../supabase/functions/send-reminders/schedule')
      .then(({ nextReminder }) => {
        if (left) return;
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const next = nextReminder(new Date(), time, weekday, zone, notToday);
        if (!next) return setText('');
        const when =
          next.daysAhead === 0
            ? T.nextToday
            : next.daysAhead === 1
              ? T.nextTomorrow
              : T.nextDay(dayName(next.weekday));
        setText(T.next(when, next.time));
      })
      // Offline: the rest of the screen works without it
      .catch(() => undefined);
    return () => {
      left = true;
    };
  }, [T, time, weekday, notToday]);
  return text;
}

interface ReminderPlanFieldsProps {
  plan: ReminderPlan;
  onChange: (plan: ReminderPlan) => void;
  /** Already sent or studied today */
  notToday: boolean;
}

/** How often, on which day and at what hour */
export function ReminderPlanFields({ plan, onChange, notToday }: ReminderPlanFieldsProps) {
  const T = HE.reminders;
  const next = useNextReminder(plan, notToday);
  const isWeekly = plan.weekday !== null;
  const choose = (weekday: number | null) => {
    playClick();
    onChange({ ...plan, weekday });
  };
  const chooseWeekly = () => {
    if (isWeekly) return;
    playClick();
    onChange({
      time: plan.time === DEFAULT_TIME ? DEFAULT_WEEKLY_TIME : plan.time,
      weekday: DEFAULT_WEEKDAY,
    });
  };
  return (
    <>
      <div role="group" aria-label={T.frequencyAria} className="mt-5 grid grid-cols-2 gap-2">
        <Chip selected={!isWeekly} onClick={() => choose(null)}>
          {T.daily}
        </Chip>
        <Chip selected={isWeekly} onClick={chooseWeekly}>
          {T.weekly}
        </Chip>
      </div>
      {isWeekly && (
        <div role="group" aria-label={T.dayAria} className="mt-2 grid grid-cols-6 gap-2">
          {WEEKDAYS.map((day) => (
            <Chip
              key={day}
              className="!px-0"
              aria-label={T.days[day]}
              selected={plan.weekday === day}
              onClick={() => choose(day)}
            >
              {T.dayLetters[day]}
            </Chip>
          ))}
        </div>
      )}
      <div className="mt-4">
        <HourField
          label={T.hourAria}
          value={plan.time}
          onChange={(time) => onChange({ ...plan, time })}
        />
      </div>
      <p role="status" className="mt-3 min-h-[24px] text-16 text-ink-soft">
        {next}
      </p>
    </>
  );
}
