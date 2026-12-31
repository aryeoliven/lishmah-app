import { supabase } from '../lib/supabase';
import type { AdminUsage, LearningWay, StudyLiked, UsageDevice } from '../types';
import { isRunningStandalone } from '../utils/pwaInstall';
import { getVisitOrigin } from '../utils/visitOrigin';
import { fetchAdminReminders } from './reminderService';

const MIN_LOG_INTERVAL_MS = 10 * 60_000;
let lastLog: { userId: string; at: number } | null = null;

export function getDevice(): UsageDevice {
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

/** Counts one opening of the About screen. Never throws. */
export async function logAboutOpen(userId: string): Promise<void> {
  if (!supabase) return;
  try {
    // No .select(): users may add a row but not read the table
    await supabase.from('about_opens').insert({ user_id: userId });
  } catch {
    // Offline: this opening is not counted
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
    const params = {
      p_from: input.from,
      p_to: input.to,
      p_include_admins: input.includeAdmins,
    };
    const [usage, about, firstStudy, reminders, deleted] = await Promise.all([
      supabase.rpc('get_admin_usage', params),
      supabase.rpc('get_admin_about_usage', params),
      supabase.from('feedback').select('id, liked, learning_way').not('liked', 'is', null),
      fetchAdminReminders(params),
      supabase.rpc('get_admin_deleted_accounts', { p_from: input.from, p_to: input.to }),
    ]);
    if (usage.error || !usage.data) return null;
    const data = usage.data as Omit<AdminUsage, 'about' | 'deletedAccounts' | 'firstStudy' | 'reminders'>;
    // The chosen dates and people are already applied to the feedback list
    const shown = new Set(data.feedback.map((item) => item.id));
    return {
      ...data,
      firstStudy: firstStudy.error
        ? null
        : firstStudy.data
            .filter((row) => shown.has(row.id as string))
            .map((row) => ({
              liked: row.liked as StudyLiked,
              way: row.learning_way as LearningWay | null,
            })),
      about: about.error ? null : (about.data as AdminUsage['about']),
      deletedAccounts: deleted.error ? null : (deleted.data as number),
      reminders,
    };
  } catch {
    return null;
  }
}
