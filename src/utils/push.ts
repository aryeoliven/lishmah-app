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
 * What this phone remembers: 'on' once notifications were agreed to on it, and 'told' after we
 * said that they are off now. A phone that never agreed has nothing, and is not asked about it.
 */
function remembered(): string | null {
  try {
    return localStorage.getItem(PUSH_KEY);
  } catch {
    return null;
  }
}

function remember(value: 'on' | 'told' | null): void {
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
 * Notifications were turned off on this phone, for the app or for the whole browser. By its code,
 * Chrome on Android reports both the same way; other browsers may not report the second.
 */
export const isPushOff = (): boolean =>
  'Notification' in window &&
  Notification.permission !== 'granted' &&
  (Notification.permission === 'denied' || remembered() !== null);

/** Off since the last time we looked, and the user was not told yet */
export const isPushNewlyOff = (): boolean => isPushOff() && remembered() === 'on';
export const markPushTold = (): void => remember('told');
/** Allowed again after we said they were off: the phone needs a new address */
export const isPushBack = (): boolean => isPushAllowed() && remembered() === 'told';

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
export function onReminderOpened(open: (textId: string) => void): () => void {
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
