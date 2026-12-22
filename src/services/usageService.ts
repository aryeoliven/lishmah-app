import { supabase } from '../lib/supabase';
import type { AdminUsage, UsageDevice } from '../types';
import { isRunningStandalone } from '../utils/pwaInstall';
import { getVisitOrigin } from '../utils/visitOrigin';

const MIN_LOG_INTERVAL_MS = 10 * 60_000;
let lastLog: { userId: string; at: number } | null = null;

function getDevice(): UsageDevice {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android';
  // An iPad presents itself as a Mac, but with a touch screen
  const isIpad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/.test(ua) || isIpad ? 'ios' : 'desktop';
}

/** The database decides what counts as a separate visit. Never throws. */
export async function logVisit(userId: string): Promise<void> {
  if (!supabase) return;
  const now = Date.now();
  if (lastLog?.userId === userId && now - lastLog.at < MIN_LOG_INTERVAL_MS) {
    return;
  }
  lastLog = { userId, at: now };

  try {
    const { error } = await supabase.rpc('log_visit', {
      p_device: getDevice(),
      p_installed: isRunningStandalone(),
      p_origin: getVisitOrigin(),
    });
    if (error) lastLog = null;
  } catch {
    lastLog = null; // offline: try again next time
  }
}

/** Dates are YYYY-MM-DD, inclusive; null means no limit. Admins only. */
export async function fetchAdminUsage(input: {
  from: string | null;
  to: string | null;
  includeAdmins: boolean;
}): Promise<AdminUsage | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('get_admin_usage', {
      p_from: input.from,
      p_to: input.to,
      p_include_admins: input.includeAdmins,
    });
    return error ? null : (data as AdminUsage | null);
  } catch {
    return null;
  }
}
