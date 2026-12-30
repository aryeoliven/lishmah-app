import { supabase } from '../lib/supabase';
import type { FeedbackScreen, FirstStudyAnswers } from '../types';

export const FEEDBACK_MIN_CHARS = 2;
export const FEEDBACK_MAX_CHARS = 1000;

/** Saves one feedback message. The date is set by the database. */
export async function sendFeedbackToCloud(input: {
  userId: string;
  screen: FeedbackScreen;
  message: string;
  firstStudy?: FirstStudyAnswers;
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
      ...(input.firstStudy && {
        liked: input.firstStudy.liked,
        learning_way: input.firstStudy.way,
      }),
    });
    return !error;
  } catch {
    return false;
  }
}
