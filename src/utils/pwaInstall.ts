export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

type InstallListener = () => void;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;
/** On this phone's home screen, though the page is open in the browser */
let installed = false;
const listeners = new Set<InstallListener>();

function notifyListeners(): void {
  listeners.forEach((cb) => cb());
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const displayStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  );
  return displayStandalone || iosStandalone;
}

export function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(window.navigator.userAgent || '') ||
    // An iPad presents itself as a Mac, but with a touch screen
    (window.navigator.platform === 'MacIntel' &&
      window.navigator.maxTouchPoints > 1)
  );
}

/**
 * How the app gets to the home screen from here: the browser's own question, or steps to follow.
 * Null when it is already there, or on a computer that does not offer it. Any other phone has a
 * way: browsers do not offer the question again after it was refused, and some never do.
 */
export function getInstallWay(): 'prompt' | 'guide' | null {
  if (typeof window === 'undefined' || isRunningStandalone()) return null;
  if (deferredPrompt) return 'prompt';
  if (installed) return null;
  return isIosDevice() || /Android/i.test(window.navigator.userAgent) ? 'guide' : null;
}

/**
 * Chrome on Android tells whether the app is installed now, so after it is removed the answer is no
 * again. It finds the app through `related_applications` in the manifest. An iPhone never tells.
 */
async function checkInstalled(): Promise<void> {
  const nav = window.navigator as Navigator & {
    getInstalledRelatedApps?: () => Promise<unknown[]>;
  };
  if (!nav.getInstalledRelatedApps) return;
  try {
    const found = (await nav.getInstalledRelatedApps()).length > 0;
    if (found === installed) return;
    installed = found;
    notifyListeners();
  } catch {
    // Not known: adding it stays on offer
  }
}

export function initPwaInstallListener(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installed = true;
    notifyListeners();
  });

  void checkInstalled();
  // It may have been added or removed while the user was away
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void checkInstalled();
  });
}

export function subscribePwaInstall(listener: InstallListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDeferredInstallPrompt(): BeforeInstallPromptEvent | null {
  return deferredPrompt;
}

export async function triggerNativeInstallPrompt(): Promise<boolean> {
  if (!deferredPrompt) return false;
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  notifyListeners();

  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    return choice.outcome === 'accepted';
  } catch {
    return false;
  }
}
