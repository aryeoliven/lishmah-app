const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
const HUNDREDS = ['', 'ק', 'ר', 'ש', 'ת'];

/**
 * Converts a positive integer (1..499) into standard Hebrew gematria
 * with traditional geresh (א') for single letters and gershayim (י"ב, ל"ז, ט"ו, ט"ז) for multi-letter numbers.
 */
export function toHebrewNumeral(num: number): string {
  if (num <= 0 || num >= 500) {
    return String(num);
  }

  let n = Math.floor(num);
  const parts: string[] = [];

  const h = Math.floor(n / 100);
  if (h > 0) {
    parts.push(HUNDREDS[h]);
    n %= 100;
  }

  if (n === 15) {
    parts.push('ט', 'ו');
  } else if (n === 16) {
    parts.push('ט', 'ז');
  } else {
    const t = Math.floor(n / 10);
    const o = n % 10;
    if (t > 0) parts.push(TENS[t]);
    if (o > 0) parts.push(ONES[o]);
  }

  const letters = parts.join('');
  if (letters.length === 1) {
    return `${letters}'`;
  }
  return `${letters.slice(0, -1)}"${letters.slice(-1)}`;
}
