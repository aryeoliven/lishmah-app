import { supabase } from '../lib/supabase';
import { isIosDevice, isRunningStandalone } from '../utils/pwaInstall';

/**
 * From the browser to the home screen app, on an iPhone. The two do not share the sign-in or
 * anything else that is saved, and the app only gets a copy of the browser's cookies when it is
 * added (iOS 17.2 and later). So a cookie carries where the user stopped, and a code that signs
 * the app in once (supabase/functions/app-handoff). Without the cookie, the database still
 * remembers where the user stopped (`get_my_reminder`), and they sign in by themselves.
 */

const COOKIE = 'lishmah_continue';
const HOUR_S = 60 * 60;
const TIMEOUT_MS = 8000;

function writeCookie(value: string, maxAge: number): void {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

function readCookie(): string | null {
  const row = document.cookie.split('; ').find((cookie) => cookie.startsWith(`${COOKIE}=`));
  return row ? row.slice(COOKIE.length + 1) : null;
}

/** Call before showing how to add the app, so the cookie is there when it is copied. Never throws. */
export async function prepareHomeScreenApp(): Promise<void> {
  if (!supabase) return;
  try {
    const { data } = await supabase.functions.invoke<{ code?: string }>('app-handoff', {
      body: { action: 'create' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (data?.code) writeCookie(data.code, HOUR_S);
  } catch {
    // Then the user signs in once in the new app
  }
}

let continuing: Promise<void> | null = null;

/** On the first opening from the home screen: signs in with the code. Never throws. */
export function continueFromBrowser(): Promise<void> {
  continuing ??= signInWithCode();
  return continuing;
}

async function signInWithCode(): Promise<void> {
  if (!supabase || !isIosDevice() || !isRunningStandalone()) return;
  const code = readCookie();
  if (!code || (await supabase.auth.getSession()).data.session) return;
  writeCookie('', 0);
  try {
    const { data } = await supabase.functions.invoke<{ token?: string }>('app-handoff', {
      body: { action: 'redeem', code },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (data?.token) {
      await supabase.auth.verifyOtp({ token_hash: data.token, type: 'magiclink' });
    }
  } catch {
    // The sign-in screen opens as usual
  }
}
