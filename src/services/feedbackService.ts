import { HE } from '../i18n/he';
import { supabase } from '../lib/supabase';
import type { AdminFeedbackItem, FeedbackScreen } from '../types';

export const FEEDBACK_MIN_CHARS = 2;
export const FEEDBACK_MAX_CHARS = 1000;

/** Saves one feedback message. The date is set by the database. */
export async function sendFeedbackToCloud(input: {
  userId: string;
  screen: FeedbackScreen;
  message: string;
}): Promise<boolean> {
  if (!supabase) return false;

  const message = input.message.trim();
  if (
    message.length < FEEDBACK_MIN_CHARS ||
    message.length > FEEDBACK_MAX_CHARS
  ) {
    return false;
  }

  try {
    // No .select(): users may add feedback but not read the table
    const { error } = await supabase.from('feedback').insert({
      user_id: input.userId,
      screen: input.screen,
      message,
    });
    return !error;
  } catch {
    return false;
  }
}

/** Newest feedback first. Only admins get rows. Returns null when loading fails. */
export async function fetchAdminFeedback(): Promise<
  AdminFeedbackItem[] | null
> {
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('feedback')
      .select('id, screen, message, created_at, profiles(display_name)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) return null;

    return (data as Record<string, unknown>[]).map((raw) => {
      const profile = (
        Array.isArray(raw.profiles) ? raw.profiles[0] : raw.profiles
      ) as { display_name?: string } | null | undefined;
      return {
        id: raw.id as string,
        screen: raw.screen as FeedbackScreen,
        message: raw.message as string,
        createdAt: raw.created_at as string,
        authorName:
          profile?.display_name?.trim() || HE.account.defaultReaderName,
      };
    });
  } catch {
    return null;
  }
}
