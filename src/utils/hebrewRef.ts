import { toHebrewNumeral } from './hebrewNum';

const BOOK_NAMES_HE: Record<string, string> = {
  genesis: 'בראשית',
  exodus: 'שמות',
  leviticus: 'ויקרא',
  numbers: 'במדבר',
  deuteronomy: 'דברים',
};

/**
 * Turns a Sefaria Torah reference into Hebrew.
 *   "Genesis 1:1-6:8"   -> "בראשית א', א' – ו', ח'"
 *   "Genesis 37:1-11"   -> "בראשית ל"ז, א' – י"א"
 *   "Genesis 1:1"       -> "בראשית א', א'"
 * Anything it does not recognise is returned as is, so nothing breaks.
 */
export function formatHebrewTorahRef(ref: string): string {
  const trimmed = ref.trim();
  const match = trimmed.match(
    /^([A-Za-z]+)\s+(\d+):(\d+)(?:\s*[-–]\s*(?:(\d+):)?(\d+))?$/
  );
  if (!match) return trimmed;

  const [, bookEn, chapStart, verseStart, chapEnd, verseEnd] = match;
  const book = BOOK_NAMES_HE[bookEn.toLowerCase()];
  if (!book) return trimmed;

  const he = (n: string) => toHebrewNumeral(Number(n));
  const start = `${he(chapStart)}, ${he(verseStart)}`;

  if (!verseEnd) {
    return `${book} ${start}`;
  }
  if (chapEnd && chapEnd !== chapStart) {
    return `${book} ${start} – ${he(chapEnd)}, ${he(verseEnd)}`;
  }
  return `${book} ${start} – ${he(verseEnd)}`;
}
