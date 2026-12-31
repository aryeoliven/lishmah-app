import { supabase } from '../lib/supabase';
import type { AdminReminderStats } from '../types';
import { getPushKeys, isPushConfigured, subscribeToPush, unsubscribeFromPush } from '../utils/push';

/** On a weak connection, a reminder that was tapped does not wait longer to open the study */
const TIMEOUT_MS = 5000;

export interface MyReminder {
  on: boolean;
  /** HH:MM, also after reminders were turned off; null before the first time */
  time: string | null;
  /** 0 is Sunday; null is every day */
  weekday: number | null;
  /** One was already sent today */
  sentToday: boolean;
  /** Asked for an email when the app has notifications of its own */
  waitsForApp: boolean;
  /** Went to add the app to the home screen, and did not come back to finish */
  resume: boolean;
}

/** What the app reports. The database writes the rest by itself. */
export type ReminderEvent =
  | 'offer'
  | 'home_screen'
  | 'resumed'
  | 'blocked'
  | 'opened'
  | 'lost'
  | 'regained';

/** Null when unknown: signed out, offline, or before reminders are set up. */
export async function fetchMyReminder(): Promise<MyReminder | null> {
  if (!supabase || !isPushConfigured) return null;
  try {
    const { data, error } = await supabase
      .rpc('get_my_reminder')
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    return error ? null : (data as MyReminder);
  } catch {
    return null;
  }
}

/** Turns reminders on for this phone, after the user agreed. Returns false when not saved. */
export async function saveReminder(time: string, weekday: number | null): Promise<boolean> {
  if (!supabase) return false;
  try {
    const subscription = await subscribeToPush();
    const { p256dh, auth } = getPushKeys(subscription);
    const { error } = await supabase.rpc('save_reminder', {
      p_time: time,
      p_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      p_endpoint: subscription.endpoint,
      p_p256dh: p256dh,
      p_auth: auth,
      p_weekday: weekday,
    });
    return !error;
  } catch {
    return false;
  }
}

/** Turns reminders off on all the user's phones. Returns false when not saved. */
export async function stopReminder(): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.rpc('stop_reminder');
    if (error) return false;
    await unsubscribeFromPush().catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

/** Before signing out: this phone stops getting the user's reminders. Never throws. */
export async function forgetThisPhone(): Promise<void> {
  if (!supabase || !isPushConfigured) return;
  try {
    const endpoint = await unsubscribeFromPush();
    if (endpoint) await supabase.rpc('forget_push', { p_endpoint: endpoint });
  } catch {
    // The browser already let go, or will be cleaned on the next reminder
  }
}

/** Counts a step for the admin panel. Never throws. */
export async function logReminderEvent(kind: ReminderEvent, textId?: string): Promise<void> {
  if (!supabase || !isPushConfigured) return;
  try {
    await supabase.rpc('log_reminder_event', {
      p_kind: kind,
      p_text: textId || null,
    });
  } catch {
    // Offline: this step is not counted
  }
}

/** Joins or leaves the list for the email about notifications of our own. False when not saved. */
export async function setAppNotify(on: boolean): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.rpc('set_app_notify', { p_on: on });
    return !error;
  } catch {
    return false;
  }
}

/** Addresses of everyone on that list. Admins only. */
export async function fetchAppNotifyEmails(): Promise<string[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('get_app_notify_emails');
    return error ? null : (data as string[]);
  } catch {
    return null;
  }
}

/** Dates are YYYY-MM-DD, inclusive; null means no limit. Admins only. */
export async function fetchAdminReminders(params: {
  p_from: string | null;
  p_to: string | null;
  p_include_admins: boolean;
}): Promise<AdminReminderStats | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_admin_reminders', params);
  return error ? null : (data as AdminReminderStats);
}
