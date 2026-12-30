import { useEffect, useState } from 'react';
import {
  fetchMyReminder,
  logReminderEvent,
  saveReminder,
  type MyReminder,
} from '../services/reminderService';
import { getPushSupport, onReminderOpened } from './push';
import { isRunningStandalone } from './pwaInstall';

/**
 * The user's daily reminder, and whether its screen is open. It opens by itself for whoever went
 * to add the app to the home screen in the middle, and has now opened it from there.
 */
export function useReminder(userId: string | null) {
  const [reminder, setReminder] = useState<MyReminder | null>(null);
  const [open, setOpen] = useState<'asked' | 'resumed' | null>(null);

  useEffect(() => {
    setReminder(null);
    setOpen(null);
    if (!userId) return;
    let left = false;
    void fetchMyReminder().then((mine) => {
      if (left || !mine) return;
      setReminder(mine);
      if (mine.resume && isRunningStandalone()) setOpen('resumed');
      // A browser may replace the address it gave, and the phone may be in another time zone now
      if (mine.on && mine.time && getPushSupport() === 'ready' && Notification.permission === 'granted') {
        void saveReminder(mine.time);
      }
    });
    const stop = onReminderOpened(() => void logReminderEvent('opened'));
    return () => {
      left = true;
      stop();
    };
  }, [userId]);

  return { reminder, setReminder, open, setOpen };
}
