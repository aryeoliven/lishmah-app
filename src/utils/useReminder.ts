import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchMyReminder,
  logReminderEvent,
  saveReminder,
  type MyReminder,
} from '../services/reminderService';
import {
  getPushSupport,
  isOnlyOursOff,
  isPushAllowed,
  isPushBack,
  isPushNewlyOff,
  markPushTold,
  onReminderOpened,
} from './push';
import { isRunningStandalone } from './pwaInstall';

/**
 * asked: from the menu or an offer. resumed: back from the home screen. lost: the whole browser's
 * notifications were found turned off. left: only ours were, so there is something to learn.
 */
export type ReminderOpening = 'asked' | 'resumed' | 'lost' | 'left';

/** This phone goes on getting the reminders: its address or its time zone may have changed */
async function keepThisPhone({ on, time, weekday }: MyReminder): Promise<void> {
  if (!on || !time || getPushSupport() !== 'ready' || !isPushAllowed()) return;
  if (isPushBack()) void logReminderEvent('regained');
  await saveReminder(time, weekday);
}

/**
 * The user's reminder, and whether its screen is open. It opens by itself for whoever went to add
 * the app to the home screen in the middle, and has now opened it from there.
 */
export function useReminder(userId: string | null) {
  const [reminder, setReminder] = useState<MyReminder | null>(null);
  // Answered, or there is no connection to ask
  const [isLoaded, setIsLoaded] = useState(false);
  const [open, setOpen] = useState<ReminderOpening | null>(null);
  // Turned off in the phone since the last visit. The app shows it when nothing else is on screen.
  const [lost, setLost] = useState<'lost' | 'left' | null>(null);
  // Once in every opening, and again whenever they are turned back on in the phone
  const isPhoneKept = useRef(false);
  // A reminder was tapped: the study of the day opens as soon as it can
  const [wantsStudy, setWantsStudy] = useState(false);

  useEffect(() => {
    setReminder(null);
    setIsLoaded(false);
    setOpen(null);
    setLost(null);
    setWantsStudy(false);
    if (!userId) return;
    let left = false;
    void fetchMyReminder().then((mine) => {
      if (left) return;
      setIsLoaded(true);
      if (!mine) return;
      setReminder(mine);
      isPhoneKept.current = !mine.on;
      if (mine.resume && isRunningStandalone()) setOpen('resumed');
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

  useEffect(() => {
    if (!reminder?.on) return;
    // An installed app is often not opened again but only comes back to the front
    let left = false;
    const look = async () => {
      if (document.visibilityState !== 'visible') return;
      if (!isPhoneKept.current || isPushBack()) {
        isPhoneKept.current = true;
        void keepThisPhone(reminder);
      }
      const found = isPushNewlyOff() ? ((await isOnlyOursOff()) ? 'left' : 'lost') : null;
      if (!left) setLost(found);
    };
    const onShow = () => void look();
    onShow();
    document.addEventListener('visibilitychange', onShow);
    return () => {
      left = true;
      document.removeEventListener('visibilitychange', onShow);
    };
  }, [reminder]);

  const openLost = useCallback(() => {
    markPushTold();
    setLost(null);
    setOpen(lost);
    void logReminderEvent('lost');
  }, [lost]);
  const studyOpened = useCallback(() => setWantsStudy(false), []);

  return { reminder, setReminder, isLoaded, open, setOpen, lost, openLost, wantsStudy, studyOpened };
}
