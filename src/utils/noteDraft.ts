/**
 * The idea on the parasha that is being written, kept on this device until it is
 * published, so a failed publish or closing the app loses nothing.
 */
interface NoteDraft {
  chavuraId: string;
  parashaKey: string;
  /** The published idea that is being edited, or `null` for a new one */
  noteId: string | null;
  text: string;
}
export type NoteDraftPlace = Omit<NoteDraft, 'text'>;

const storageKey = (userId: string) => `lishmah:note-draft:${userId}`;

export function readNoteDraft(userId: string, place: NoteDraftPlace): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(userId)) ?? 'null') as NoteDraft | null;
    return saved &&
      saved.chavuraId === place.chavuraId &&
      saved.parashaKey === place.parashaKey &&
      saved.noteId === place.noteId &&
      typeof saved.text === 'string'
      ? saved.text
      : null;
  } catch {
    return null;
  }
}

/** One draft for each user: the last one written. An empty text forgets it. */
export function saveNoteDraft(userId: string, place: NoteDraftPlace, text: string): void {
  try {
    if (text.trim()) {
      localStorage.setItem(storageKey(userId), JSON.stringify({ ...place, text }));
    } else {
      localStorage.removeItem(storageKey(userId));
    }
  } catch {
    // No room: the text stays in the open window only
  }
}
