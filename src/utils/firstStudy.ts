/**
 * What opens by itself after the first studies of a user, one thing after each study: the offer of
 * reminders, then our questions, then the invite screen.
 * Kept on the device, so closing the app early does not lose the turn.
 */
export type FirstStudyPopup = 'reminder' | 'feedback' | 'invite';
/** Waiting for another study before the next one opens. 'wait-second-study' is from before reminders. */
type Stage = FirstStudyPopup | 'wait-feedback' | 'wait-second-study';

const storageKey = (userId: string) => `lishmah:first-study:${userId}`;

function writeStage(userId: string, stage: Stage | null): boolean {
  try {
    if (stage) localStorage.setItem(storageKey(userId), stage);
    else localStorage.removeItem(storageKey(userId));
    return true;
  } catch {
    return false;
  }
}

function readStage(userId: string): string | null {
  try {
    return localStorage.getItem(storageKey(userId));
  } catch {
    return null;
  }
}

/** A new account that began without one. 'wait-feedback' for whoever did not want reminders. */
export function startFirstStudy(userId: string, stage: 'reminder' | 'wait-feedback'): void {
  if (!readStage(userId)) writeStage(userId, stage);
}

/** Call when an aliyah is completed. */
export function noteStudyCompleted(userId: string, isFirstStudy: boolean): void {
  const stage = readStage(userId);
  if (isFirstStudy && !stage) writeStage(userId, 'reminder');
  else if (stage === 'wait-feedback') writeStage(userId, 'feedback');
  else if (stage === 'wait-second-study') writeStage(userId, 'invite');
}

/**
 * What should open now, if anything. Each one is returned only once. Whoever has reminders already,
 * or cannot get them, goes straight to the questions.
 */
export function takeFirstStudyPopup(
  userId: string,
  canOfferReminder: boolean
): FirstStudyPopup | null {
  const stage = readStage(userId);
  const popup = stage === 'reminder' && !canOfferReminder ? 'feedback' : stage;
  if (popup !== 'reminder' && popup !== 'feedback' && popup !== 'invite') return null;
  const next = { reminder: 'wait-feedback', feedback: 'wait-second-study', invite: null } as const;
  // If it cannot be marked as shown, it would come back every time
  return writeStage(userId, next[popup]) ? popup : null;
}
