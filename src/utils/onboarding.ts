import type { TranslationMode } from '../types';
import { APP_ADDRESS, PREVIOUS_ADDRESS } from '../data/appAddress';
import { getPendingJoinCode } from '../services/chavuraService';
import { hasUserOnDevice } from './storage';
import { getTodayIsraelDate } from './streak';

/**
 * The onboarding of whoever opens the app for the first time, and what this phone remembers of it.
 * Two versions run against each other (an A/B test): short, three screens, and long, five.
 * `onboardingService.ts` sends the counts, without anything that says who it is.
 */
export type OnboardingVariant = 'short' | 'long';

/** What was pressed when going to sign up */
export type SignUpReason =
  | 'onboarding'
  | 'menu'
  | 'study'
  | 'pearls'
  | 'chest'
  | 'reminder'
  | 'chavura'
  | 'invite'
  | 'shop';

export interface OnboardingState {
  /** A random number, which says nothing about who it is */
  id: string;
  variant: OnboardingVariant;
  /** False when everyone gets the same version: not part of the comparison */
  random: boolean;
  startedAt: number;
  /** The furthest screen, from 1 */
  step: number;
  finished: boolean;
  commentary?: Extract<TranslationMode, 'rashi' | 'onkelos'>;
  /** HH:MM, or null for no reminders */
  hour?: string | null;
  from?: SignUpReason;
  /** Aliyot completed without an account, by day */
  studied: Record<string, number>;
  /** Signed up, and the database knows it: from then on the account counts */
  linked?: boolean;
}

const KEY = 'lishmah:onboarding';
const YEAR_S = 365 * 24 * 60 * 60;

function parse(raw: string | null | undefined): OnboardingState | null {
  try {
    const state = JSON.parse(raw ?? 'null') as OnboardingState | null;
    return state?.id && (state.variant === 'short' || state.variant === 'long')
      ? { ...state, studied: state.studied ?? {} }
      : null;
  } catch {
    return null;
  }
}

/**
 * Also in a cookie: an iPhone copies only cookies to the app on the home screen, and without it
 * the same person would go through the onboarding again and be counted twice.
 */
export function readOnboarding(): OnboardingState | null {
  try {
    const saved = parse(localStorage.getItem(KEY));
    if (saved) return saved;
    const cookie = document.cookie.split('; ').find((row) => row.startsWith('lishmah_onboarding='));
    return cookie ? parse(decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1))) : null;
  } catch {
    return null;
  }
}

export function saveOnboarding(state: OnboardingState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    // What was studied stays out: it is not in the other app either
    const value = encodeURIComponent(JSON.stringify({ ...state, studied: {} }));
    document.cookie = `lishmah_onboarding=${value}; Path=/; Max-Age=${YEAR_S}; SameSite=Lax${secure}`;
  } catch {
    // Private mode: the onboarding may open again next time
  }
}

export function updateOnboarding(change: Partial<OnboardingState>): OnboardingState | null {
  const state = readOnboarding();
  if (!state) return null;
  const next = { ...state, ...change };
  saveOnboarding(next);
  return next;
}

export function startOnboarding(split: 'both' | OnboardingVariant): OnboardingState {
  const saved = readOnboarding();
  if (saved) return saved;
  const state: OnboardingState = {
    id: crypto.randomUUID(),
    variant: split === 'both' ? (Math.random() < 0.5 ? 'short' : 'long') : split,
    random: split === 'both',
    startedAt: Date.now(),
    step: 1,
    finished: false,
    studied: {},
  };
  saveOnboarding(state);
  return state;
}

/** An aliyah was completed without an account */
export function noteGuestStudyDay(): void {
  const state = readOnboarding();
  if (!state) return;
  const today = getTodayIsraelDate();
  updateOnboarding({
    studied: { ...state.studied, [today]: (state.studied[today] ?? 0) + 1 },
  });
}

/**
 * Only for new people. Whoever had an account on this phone signs in, and whoever was invited to
 * a chavura came for something specific.
 */
export function needsOnboarding(): boolean {
  return !readOnboarding()?.finished && !hasUserOnDevice() && !getPendingJoinCode();
}

/** `?onboarding=short` or `long` opens a version just to look at it: nothing is saved or counted */
export function readOnboardingPreview(): OnboardingVariant | null {
  const wanted = new URLSearchParams(window.location.search).get('onboarding');
  return wanted === 'short' || wanted === 'long' ? wanted : null;
}

/** A test address of the app writes to the same database, and stays out of the statistics */
export const isTestAddress = (): boolean =>
  ![APP_ADDRESS, PREVIOUS_ADDRESS].includes(window.location.origin);
