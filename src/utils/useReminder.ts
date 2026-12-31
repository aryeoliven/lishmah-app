import { useCallback, useEffect, useState } from 'react';
import {
  fetchMyReminder,
  logReminderEvent,
  saveReminder,
  type MyReminder,
} from '../services/reminderService';
import { getPushSupport, isPushAllowed, isPushNewlyOff, markPushTold, onReminderOpened } from './push';
import { isRunningStandalone } from './pwaInstall';

/** asked: from the menu or an offer. resumed: back from the home screen. lost: found turned off. */
export type ReminderOpening = 'asked' | 'resumed' | 'lost';

/**
 * The user's reminder, and whether its screen is open. It opens by itself for whoever went to add
 * the app to the home screen in the middle, and has now opened it from there.
 */
export function useReminder(userId: string | null) {
  const [reminder, setReminder] = useState<MyReminder | null>(null);
  const [open, setOpen] = useState<ReminderOpening | null>(null);
  // Turned off in the phone since the last visit. The app shows it when nothing else is on screen.
  const [isLost, setIsLost] = useState(false);
  // A reminder was tapped: the study of the day opens as soon as it can
  const [wantsStudy, setWantsStudy] = useState(false);

  useEffect(() => {
    setReminder(null);
    setOpen(null);
    setIsLost(false);
    setWantsStudy(false);
    if (!userId) return;
    let left = false;
    void fetchMyReminder().then((mine) => {
      if (left || !mine) return;
      setReminder(mine);
      if (mine.resume && isRunningStandalone()) setOpen('resumed');
      // A browser may replace the address it gave, and the phone may be in another time zone now
      if (mine.on && mine.time && getPushSupport() === 'ready' && isPushAllowed()) {
        void saveReminder(mine.time, mine.weekday);
      }
    });
    const stop = onReminderOpened((textId) => {
      setWantsStudy(true);
      void logReminderEvent('opened', textId);
    });
    return () => {
      left = true;
      stop();
    };
  }, [userId]);

  const isOn = reminder?.on === true;
  useEffect(() => {
    if (!isOn) return;
    // An installed app is often not opened again but only comes back to the front
    const look = () => {
      if (document.visibilityState === 'visible') setIsLost(isPushNewlyOff());
    };
    look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [isOn]);

  const openLost = useCallback(() => {
    markPushTold();
    setIsLost(false);
    setOpen('lost');
    void logReminderEvent('lost');
  }, []);
  const studyOpened = useCallback(() => setWantsStudy(false), []);

  return { reminder, setReminder, open, setOpen, isLost, openLost, wantsStudy, studyOpened };
}
