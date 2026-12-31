import type { User } from '@supabase/supabase-js';
import type { NavTab, UserProgress } from '../types';
import { startFirstStudy } from './firstStudy';
import { readOnboarding, type SignUpReason } from './onboarding';
import {
  clearGuestProgress,
  getBestQuizPearls,
  hasUserOnDevice,
  loadUserProgress,
  readGuestProgress,
  saveUserProgress,
} from './storage';
import { joinStreaks } from './streak';
import { adoptGuestPlaces } from './studyPlace';

/**
 * Using the app without an account. What is studied stays on this phone, under a key of its own,
 * and moves to the account at the first sign-in.
 */
const GUEST_KEY = 'lishmah:guest';
const OFFER_KEY = 'lishmah:guest-offer';
const RETURN_KEY = 'lishmah:sign-up-return';

const read = (store: Storage, key: string): string | null => {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
};
const write = (store: Storage, key: string, value: string | null): void => {
  try {
    if (value === null) store.removeItem(key);
    else store.setItem(key, value);
  } catch {
    // Private mode: asked again next time
  }
};

/** Chose to go in without an account, here or in the browser this home screen app was added from */
export function isGuest(): boolean {
  if (read(localStorage, GUEST_KEY) !== null) return true;
  const onboarding = readOnboarding();
  return Boolean(onboarding?.finished && !onboarding.linked && !hasUserOnDevice());
}
export const setGuest = (on: boolean): void => write(localStorage, GUEST_KEY, on ? '1' : null);

/** The offer to sign up comes after these studies, and then stops */
const OFFER_AFTER = [1, 3, 7];

export function noteGuestStudy(progress: UserProgress): void {
  const count = Object.values(progress.parashaProgress)
    .flatMap((steps) => Object.values(steps))
    .filter((step) => step.completed).length;
  if (OFFER_AFTER.includes(count)) write(localStorage, OFFER_KEY, String(count));
}

/** After which study to offer an account now, if at all. Returned only once. */
export function takeGuestOffer(): number | null {
  const count = Number(read(localStorage, OFFER_KEY));
  write(localStorage, OFFER_KEY, null);
  return count || null;
}

/** Where to go on after signing in. Google takes the user out of the app and back. */
export interface SignUpReturn {
  tab: NavTab;
  reason: SignUpReason;
  createChavura?: boolean;
}
export const saveSignUpReturn = (to: SignUpReturn): void =>
  write(sessionStorage, RETURN_KEY, JSON.stringify(to));
export function takeSignUpReturn(): SignUpReturn | null {
  const saved = read(sessionStorage, RETURN_KEY);
  write(sessionStorage, RETURN_KEY, null);
  try {
    return JSON.parse(saved ?? 'null') as SignUpReturn | null;
  } catch {
    return null;
  }
}

/**
 * Moves what was studied without an account into the account that signed in. Call before its
 * progress is loaded. The pearls are not moved: the database counts them from the aliyot.
 */
export function adoptGuest(user: User): void {
  setGuest(false);
  write(localStorage, OFFER_KEY, null);
  const guest = readGuestProgress();
  if (!guest) return;

  const mine = loadUserProgress(user.id);
  const parashaProgress = { ...mine.parashaProgress };
  for (const [parasha, steps] of Object.entries(guest.parashaProgress)) {
    const joined = { ...parashaProgress[parasha] };
    for (const [key, step] of Object.entries(steps)) {
      const had = joined[Number(key)];
      if (!had?.completed || getBestQuizPearls(step) > getBestQuizPearls(had)) {
        joined[Number(key)] = step;
      }
    }
    parashaProgress[parasha] = joined;
  }
  saveUserProgress(
    {
      ...mine,
      ...joinStreaks(mine, guest),
      xp: mine.xp + guest.xp,
      parashaProgress,
      // Whoever already studied here signed in has settings of their own
      ...(mine.lastStudyDate === null && {
        translationMode: guest.translationMode,
        showTaamim: guest.showTaamim,
        fontSizeStep: guest.fontSizeStep,
      }),
    },
    user.id
  );
  adoptGuestPlaces(user.id);
  clearGuestProgress();

  // The offers after the first studies are for new accounts only
  const onboarding = readOnboarding();
  const since = onboarding?.startedAt ?? Date.now() - 60 * 60_000;
  if (Date.parse(user.created_at) < since - 60_000) return;
  if (onboarding?.hour) startFirstStudy(user.id, 'reminder');
  else if (onboarding?.hour === null) startFirstStudy(user.id, 'wait-feedback');
  else if (guest.lastStudyDate) startFirstStudy(user.id, 'reminder');
}
