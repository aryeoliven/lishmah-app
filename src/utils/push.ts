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
  if (!('serviceWorker' in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager?.getSubscription();
  if (!subscription) return null;
  await subscription.unsubscribe();
  return subscription.endpoint;
}

let openedByReminder = false;

/** Before the app renders: remembers that a reminder opened it, and cleans the address */
export function captureReminderOpening(): void {
  const url = new URL(window.location.href);
  if (url.searchParams.get('from') !== 'reminder') return;
  openedByReminder = true;
  url.searchParams.delete('from');
  window.history.replaceState(window.history.state, '', url);
}

/** Runs once for every reminder that was tapped: the one that opened the app, and later ones */
export function onReminderOpened(count: () => void): () => void {
  if (openedByReminder) {
    openedByReminder = false;
    count();
  }
  const { serviceWorker } = navigator;
  if (!serviceWorker) return () => undefined;
  const listen = (event: MessageEvent) => {
    if (event.data?.type === 'reminder-opened') count();
  };
  serviceWorker.addEventListener('message', listen);
  return () => serviceWorker.removeEventListener('message', listen);
}
