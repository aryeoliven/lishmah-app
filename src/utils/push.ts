import { isIosDevice, isRunningStandalone } from './pwaInstall';

/** Public by design: the browser needs it to agree to our notifications. See supabase/functions/README.md. */
const PUBLIC_KEY = import.meta.env.VITE_PUSH_PUBLIC_KEY?.trim() ?? '';

/** Without the key nothing about reminders is shown */
export const isPushConfigured = PUBLIC_KEY !== '';

/**
 * ready: can ask, or was already allowed. home-screen: an iPhone gives notifications only to an
 * app on the home screen. blocked: refused once, and only the phone's settings can change it.
 */
export type PushSupport = 'ready' | 'home-screen' | 'blocked' | 'unsupported';

export function getPushSupport(): PushSupport {
  // First, because in the browser an iPhone does not even have the rest
  if (isIosDevice() && !isRunningStandalone()) return 'home-screen';
  if (!('Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator)) {
    return 'unsupported';
  }
  return Notification.permission === 'denied' ? 'blocked' : 'ready';
}

const PUSH_KEY = 'lishmah:push';

/**
 * What this phone remembers: 'on' once notifications were agreed to on it, 'told' after we said
 * that they are off now, and 'silent' when the browser says they are allowed but the user saw that
 * nothing arrives. A phone that never agreed has nothing, and is not asked about it.
 */
function remembered(): string | null {
  try {
    return localStorage.getItem(PUSH_KEY);
  } catch {
    return null;
  }
}

function remember(value: 'on' | 'told' | 'silent' | null): void {
  try {
    if (value) localStorage.setItem(PUSH_KEY, value);
    else localStorage.removeItem(PUSH_KEY);
  } catch {
    // Private mode: this phone will not notice when they are turned off
  }
}

export const isPushAllowed = (): boolean =>
  'Notification' in window && Notification.permission === 'granted';

/**
 * Notifications were turned off on this phone. When the whole browser is off in the phone's
 * settings it may still answer "allowed" (seen in Chrome on a Samsung, 31.12.2026), and then only
 * the user can tell: see `isReminderQuiet` and `sendTrial`.
 */
export const isPushOff = (): boolean =>
  'Notification' in window &&
  (remembered() === 'silent' ||
    (Notification.permission !== 'granted' &&
      (Notification.permission === 'denied' || remembered() !== null)));

/** Off since the last time we looked, and the user was not told yet */
export const isPushNewlyOff = (): boolean => isPushOff() && remembered() === 'on';
/** The user knows that they are off, by our finding or by their own answer */
export const markPushTold = (): void => remember(isPushAllowed() ? 'silent' : 'told');
/** Allowed again after we said they were off: the phone needs a new address */
export const isPushBack = (): boolean => isPushAllowed() && remembered() === 'told';

const QUIET_KEY = 'lishmah:push-quiet';
const QUIET_DAYS = 2;
/** After asking once, this many more days of silence before asking again */
const REST_DAYS = 30;
const today = () => new Date().toLocaleDateString('en-CA');

/** The days on which a reminder was sent and the app was opened, but not from the reminder */
function readQuiet(): { days: number; last: string } {
  try {
    const [days, last] = (localStorage.getItem(QUIET_KEY) ?? '').split('|');
    return { days: Number(days) || 0, last: last ?? '' };
  } catch {
    return { days: 0, last: '' };
  }
}

function writeQuiet(days: number): void {
  try {
    localStorage.setItem(QUIET_KEY, `${days}|${today()}`);
  } catch {
    // Private mode: this phone is not asked whether they arrive
  }
}

/** Call when the app opens after today's reminder was sent. Counts a day once. */
export function noteReminderSent(): void {
  const { days, last } = readQuiet();
  if (last !== today()) writeQuiet(days + 1);
}

/** Sent again and again, and never tapped: maybe they do not arrive at all */
export const isReminderQuiet = (): boolean =>
  isPushAllowed() && remembered() === 'on' && readQuiet().days >= QUIET_DAYS;
export const markQuietAsked = (): void => writeQuiet(-REST_DAYS);

/** Shows a notification from this phone itself, so the user can see whether they appear */
export async function sendTrial(title: string, body: string): Promise<void> {
  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  await registration.showNotification(title, {
    body,
    icon: '/icons/icon-192.png',
    lang: 'he',
    dir: 'rtl',
    // sw.js knows it by this name: a tap on it does not count as a reminder
    tag: 'trial',
  });
}

/**
 * The browser by name, so the explanation speaks about the one in the user's hand. `app` is how
 * the phone's settings call it. The order matters: most browsers also call themselves Chrome.
 */
const BROWSERS = [
  { id: 'other', app: '', mark: /Vivaldi|YaBrowser|DuckDuckGo|Ddg\/|UCBrowser|MiuiBrowser|HuaweiBrowser|; wv\)/ },
  { id: 'samsung', app: 'Samsung Internet', mark: /SamsungBrowser/ },
  { id: 'edge', app: 'Edge', mark: /Edg(A|iOS)?\// },
  { id: 'opera', app: 'Opera', mark: /OPR\// },
  { id: 'firefox', app: 'Firefox', mark: /Firefox\// },
  { id: 'chrome', app: 'Chrome', mark: /Chrome\// },
  { id: 'safari', app: 'Safari', mark: /Safari\// },
] as const;
type Browser = (typeof BROWSERS)[number];

export function getBrowser(): Pick<Browser, 'id' | 'app'> {
  // Brave hides behind Chrome's name everywhere but here
  const found = 'brave' in navigator ? null : BROWSERS.find((b) => b.mark.test(navigator.userAgent));
  return found ?? BROWSERS[0];
}

/** Where the notifications are turned on: each place has another way there */
export type PushPlace = 'iphone' | 'androidApp' | 'chrome' | 'androidBrowser' | 'browser';
export function getPushPlace(): PushPlace {
  if (isIosDevice()) return 'iphone';
  if (!/Android/i.test(navigator.userAgent)) return 'browser';
  const { id } = getBrowser();
  // Firefox puts only a shortcut on the home screen: the notifications stay its own
  if (isRunningStandalone() && id !== 'firefox') return 'androidApp';
  return id === 'chrome' ? 'chrome' : 'androidBrowser';
}

/**
 * Of notifications that are off: only ours, or the whole browser's. Browsers do not say, but when
 * a site is blocked they drop the address they gave it, and when all of the browser is off in the
 * phone's settings the address stays. An app on the home screen has a switch of its own.
 */
export async function isOnlyOursOff(): Promise<boolean> {
  if (!('Notification' in window) || Notification.permission !== 'denied') return false;
  const place = getPushPlace();
  if (place === 'iphone' || place === 'androidApp') return true;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    return registration !== undefined && (await registration.pushManager.getSubscription()) === null;
  } catch {
    return false;
  }
}

/** The phone's own question. An iPhone shows it only right after a tap, so call this first. */
export async function askForNotifications(): Promise<boolean> {
  return (await Notification.requestPermission()) === 'granted';
}

function keyBytes(): Uint8Array {
  const base64 = PUBLIC_KEY.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

export async function subscribeToPush(): Promise<PushSubscription> {
  // The app registers it only after the mountain is loaded, which may not have happened yet
  await navigator.serviceWorker.register('/sw.js');
  const { pushManager } = await navigator.serviceWorker.ready;
  const options = { userVisibleOnly: true, applicationServerKey: keyBytes() };
  remember('on');
  try {
    return await pushManager.subscribe(options);
  } catch (error) {
    // Agreed to an older key: begin again with this one
    const old = await pushManager.getSubscription();
    if (!old) throw error;
    await old.unsubscribe();
    return pushManager.subscribe(options);
  }
}

export function getPushKeys(subscription: PushSubscription): { p256dh: string; auth: string } {
  const { p256dh, auth } = subscription.toJSON().keys ?? {};
  if (!p256dh || !auth) throw new Error('No keys');
  return { p256dh, auth };
}

/** Returns the address that was let go, or null when there was none */
export async function unsubscribeFromPush(): Promise<string | null> {
  remember(null);
  if (!('serviceWorker' in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager?.getSubscription();
  if (!subscription) return null;
  await subscription.unsubscribe();
  return subscription.endpoint;
}

/** The id of the text that was tapped, or '' when it had none */
let openedByReminder: string | null = null;

/** Before the app renders: remembers that a reminder opened it, and cleans the address */
export function captureReminderOpening(): void {
  const url = new URL(window.location.href);
  if (url.searchParams.get('from') !== 'reminder') return;
  openedByReminder = url.searchParams.get('text') ?? '';
  url.searchParams.delete('from');
  url.searchParams.delete('text');
  window.history.replaceState(window.history.state, '', url);
}

/** Runs once for every reminder that was tapped: the one that opened the app, and later ones */
export function onReminderOpened(onOpen: (textId: string) => void): () => void {
  const open = (textId: string) => {
    // It arrived
    writeQuiet(0);
    onOpen(textId);
  };
  if (openedByReminder !== null) {
    open(openedByReminder);
    openedByReminder = null;
  }
  const { serviceWorker } = navigator;
  if (!serviceWorker) return () => undefined;
  const listen = (event: MessageEvent) => {
    if (event.data?.type === 'reminder-opened') open(event.data.text ?? '');
  };
  serviceWorker.addEventListener('message', listen);
  return () => serviceWorker.removeEventListener('message', listen);
}
