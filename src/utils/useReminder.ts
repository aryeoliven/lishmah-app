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
  isPushOff,
  isReminderQuiet,
  markPushTold,
  markQuietAsked,
  noteReminderSent,
  onReminderOpened,
} from './push';
import { isRunningStandalone } from './pwaInstall';

/**
 * Chrome on Android keeps its own note of whether the phone lets it notify, and corrects it a
 * little after the user is back from the phone's settings. So we look again a few times.
 */
const LOOKS_MS = [0, 1000, 3000, 8000, 20_000];
const SURE_AFTER_MS = 3000;

/**
 * asked: from the menu or an offer. first: offered by itself after the first study. resumed: back
 * from the home screen. lost: the whole browser's notifications were found turned off. left: only
 * ours were, so there is something to learn. quiet: none is ever tapped, so we ask if they arrive.
 */
export type ReminderOpening = 'asked' | 'first' | 'resumed' | 'lost' | 'left' | 'quiet';

/** This phone goes on getting the reminders: its address or its time zone may have changed */
async function keepThisPhone({ on, time, weekday }: MyReminder): Promise<void> {
  if (!on || !time || getPushSupport() !== 'ready' || !isPushAllowed() || isPushOff()) return;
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
  const [lost, setLost] = useState<'lost' | 'left' | 'quiet' | null>(null);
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
      if (mine.on && mine.sentToday) noteReminderSent();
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
    const look = async (wait: number) => {
      if (document.visibilityState !== 'visible') return;
      // Turned on again is believed only after a while: the first answer may be an old one
      if (isPushBack() ? wait >= SURE_AFTER_MS : !isPhoneKept.current) {
        isPhoneKept.current = true;
        void keepThisPhone(reminder);
      }
      let found: typeof lost = null;
      if (isPushNewlyOff()) found = (await isOnlyOursOff()) ? 'left' : 'lost';
      else if (isReminderQuiet()) found = 'quiet';
      if (!left) setLost(found);
    };
    let timers: number[] = [];
    const stopLooking = () => timers.forEach((timer) => window.clearTimeout(timer));
    const onShow = () => {
      stopLooking();
      timers = LOOKS_MS.map((wait) => window.setTimeout(() => void look(wait), wait));
    };
    onShow();
    // Coming back from the settings over a split screen changes only the focus
    document.addEventListener('visibilitychange', onShow);
    window.addEventListener('focus', onShow);
    return () => {
      left = true;
      stopLooking();
      document.removeEventListener('visibilitychange', onShow);
      window.removeEventListener('focus', onShow);
    };
  }, [reminder]);

  const openLost = useCallback(() => {
    setLost(null);
    setOpen(lost);
    if (lost === 'quiet') {
      markQuietAsked();
      return;
    }
    markPushTold();
    void logReminderEvent('lost');
  }, [lost]);
  const studyOpened = useCallback(() => setWantsStudy(false), []);

  return { reminder, setReminder, isLoaded, open, setOpen, lost, openLost, wantsStudy, studyOpened };
}
