import type { QuizQuestion, StepNumber } from '../types';

/**
 * Where the user stopped in each aliyah, so leaving in the middle loses nothing.
 * Kept on this device only.
 */
export interface ReadingPlace {
  stage: 'reading';
  round: 1 | 2;
  verseId: string;
}
export interface QuizPlace {
  stage: 'quiz';
  /** The same questions, because each quiz is put together anew */
  questions: QuizQuestion[];
  /** The question to open; after the last one, only the result is left */
  next: number;
  pearls: number;
}
export type StudyPlace = ReadingPlace | QuizPlace;

type Places = Record<string, StudyPlace & { at: number }>;

/** Two parashot. The aliyah that was left longest ago is forgotten first. */
const MAX_PLACES = 14;

const storageKey = (userId: string | null) => `lishmah:study-place:${userId ?? 'guest'}`;
const placeKey = (parashaId: string, step: StepNumber) => `${parashaId}:${step}`;

function readAll(userId: string | null): Places {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? '{}');
    return saved && typeof saved === 'object' ? (saved as Places) : {};
  } catch {
    return {};
  }
}

export function readStudyPlace(
  userId: string | null,
  parashaId: string,
  step: StepNumber
): StudyPlace | null {
  const place = readAll(userId)[placeKey(parashaId, step)];
  if (place?.stage === 'reading') return place;
  if (place?.stage === 'quiz' && Array.isArray(place.questions) && place.questions.length > 0) {
    return place;
  }
  return null;
}

/** After signing in: the places that were kept without an account */
export function adoptGuestPlaces(userId: string): void {
  try {
    const joined = { ...readAll(null), ...readAll(userId) };
    localStorage.setItem(storageKey(userId), JSON.stringify(joined));
    localStorage.removeItem(storageKey(null));
  } catch {
    // Only the place is lost, not what was studied
  }
}

/** `null` forgets the place: the aliyah opens from its beginning. */
export function saveStudyPlace(
  userId: string | null,
  parashaId: string,
  step: StepNumber,
  place: StudyPlace | null
): void {
  const places = readAll(userId);
  delete places[placeKey(parashaId, step)];
  if (place) places[placeKey(parashaId, step)] = { ...place, at: Date.now() };
  const latest = Object.entries(places)
    .sort(([, a], [, b]) => b.at - a.at)
    .slice(0, MAX_PLACES);
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(Object.fromEntries(latest)));
  } catch {
    // No room: the study goes on, and only the place is not kept
  }
}
