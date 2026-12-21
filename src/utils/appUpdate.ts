/**
 * Silent auto-update.
 *
 * An installed app (PWA) is often resumed from memory instead of reloaded,
 * so it keeps running an old build after a deploy. Whenever the app starts
 * or comes back to the foreground, it compares its own build id with
 * /version.json on the server. If a newer build exists, it reloads itself.
 * No prompt is ever shown.
 *
 * Safety rules:
 * - Never in the middle of learning or a quiz: the reload waits for the
 *   next time the app is opened while the user is on a regular screen.
 * - Never in a loop: each new build id is tried once per session.
 * - Offline or any error: do nothing, the app keeps working as is.
 */

const RELOAD_GUARD_KEY = 'lishmah:reloaded-for-build';
const MIN_CHECK_INTERVAL_MS = 60_000;

let isBusy: () => boolean = () => false;
let lastCheckAt = 0;
let checking = false;

/** The app tells us when a reload would interrupt the user (study, quiz). */
export function setAppBusyCheck(check: () => boolean): void {
  isBusy = check;
}

async function fetchLatestBuildId(): Promise<string | null> {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (
      data &&
      typeof data === 'object' &&
      'buildId' in data &&
      typeof (data as { buildId: unknown }).buildId === 'string'
    ) {
      return (data as { buildId: string }).buildId;
    }
    return null;
  } catch {
    return null;
  }
}

function alreadyTried(buildId: string): boolean {
  try {
    return sessionStorage.getItem(RELOAD_GUARD_KEY) === buildId;
  } catch {
    return false;
  }
}

function markTried(buildId: string): void {
  try {
    sessionStorage.setItem(RELOAD_GUARD_KEY, buildId);
  } catch {
    // Storage unavailable: the once-per-build guard is best effort
  }
}

async function checkForUpdate(force = false): Promise<void> {
  if (checking) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  const now = Date.now();
  if (!force && now - lastCheckAt < MIN_CHECK_INTERVAL_MS) return;

  checking = true;
  lastCheckAt = now;
  try {
    const latest = await fetchLatestBuildId();
    if (!latest || latest === __APP_BUILD_ID__) return;
    if (alreadyTried(latest)) return;
    if (isBusy()) return; // try again next time the app is opened

    markTried(latest);
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      await registration?.update();
    } catch {
      // A failed worker update does not block the reload
    }
    window.location.reload();
  } finally {
    checking = false;
  }
}

export function initAutoUpdate(): void {
  if (!import.meta.env.PROD) return;

  void checkForUpdate(true);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkForUpdate();
    }
  });

  // Page restored from the back/forward cache
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) void checkForUpdate(true);
  });
}
