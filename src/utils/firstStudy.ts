/**
 * What opens by itself after the first studies of a user, one thing each time:
 * our questions after the first study, and the invite screen after the second.
 * Kept on the device, so closing the app early does not lose the turn.
 */
type Stage = 'feedback' | 'wait-second-study' | 'invite';
export type FirstStudyPopup = 'feedback' | 'invite';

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

/** Call when an aliyah is completed. */
export function noteStudyCompleted(userId: string, isFirstStudy: boolean): void {
  if (isFirstStudy) writeStage(userId, 'feedback');
  else if (readStage(userId) === 'wait-second-study') writeStage(userId, 'invite');
}

/** What should open now, if anything. Each one is returned only once. */
export function takeFirstStudyPopup(userId: string): FirstStudyPopup | null {
  const stage = readStage(userId);
  if (stage !== 'feedback' && stage !== 'invite') return null;
  // If it cannot be marked as shown, it would come back every time
  return writeStage(userId, stage === 'feedback' ? 'wait-second-study' : null)
    ? stage
    : null;
}
