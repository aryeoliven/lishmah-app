import {
  applyTextEdits,
  getTextEdits,
  type TextEdits,
} from '../i18n/textEdits';
import { LEGAL_DATE_TEXT } from '../i18n/editableTexts';
import { supabase } from '../lib/supabase';

const CACHE_KEY = 'lishmah:text-edits';
const MIN_FETCH_INTERVAL_MS = 60_000;
let lastFetchAt = 0;
/** Counts saves, so that an answer from before a save doesn't undo it */
let saves = 0;

function use(edits: TextEdits): void {
  applyTextEdits(edits);
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(edits));
  } catch {
    // Storage unavailable: the edits are fetched again next time
  }
}

/** Gets the admins' edits and shows them. False when it didn't work. */
export async function refreshTexts(): Promise<boolean> {
  if (!supabase) return false;
  lastFetchAt = Date.now();
  const savesBefore = saves;
  try {
    const { data, error } = await supabase.from('app_texts').select('key, value');
    if (error) return false;
    if (savesBefore !== saves) return true;
    const next: TextEdits = Object.fromEntries(
      data.map((row) => [String(row.key), String(row.value)])
    );
    const current = getTextEdits();
    const changed =
      Object.keys(next).length !== Object.keys(current).length ||
      Object.keys(next).some((key) => next[key] !== current[key]);
    if (changed) use(next);
    return true;
  } catch {
    return false; // offline: the last known texts stay
  }
}

export function initTexts(): void {
  try {
    const cached: unknown = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}');
    if (cached && typeof cached === 'object') {
      applyTextEdits(cached as TextEdits);
    }
  } catch {
    // A broken cache is replaced by the next fetch
  }

  void refreshTexts();
  document.addEventListener('visibilitychange', () => {
    if (
      document.visibilityState === 'visible' &&
      Date.now() - lastFetchAt >= MIN_FETCH_INTERVAL_MS
    ) {
      void refreshTexts();
    }
  });
}

const todayInIsrael = () =>
  new Date().toLocaleDateString('he-IL', { timeZone: 'Asia/Jerusalem' });

/**
 * Admins only. `null` goes back to the text in the code. A change in a legal
 * document, also back to the original, moves the documents' date to today.
 */
export async function saveText(
  key: string,
  value: string | null
): Promise<boolean> {
  if (!supabase) return false;
  const legalDate = key.startsWith('legal.') ? todayInIsrael() : null;
  const updated_at = new Date().toISOString();
  const rows = [
    ...(value === null ? [] : [{ key, value, updated_at }]),
    ...(legalDate
      ? [{ key: LEGAL_DATE_TEXT.path, value: legalDate, updated_at }]
      : []),
  ];
  try {
    if (rows.length) {
      const { data, error } = await supabase
        .from('app_texts')
        .upsert(rows)
        .select('key');
      if (error || data?.length !== rows.length) return false;
    }
    // Asking for the row back: without permission, a delete "succeeds" on nothing
    if (value === null) {
      const { data, error } = await supabase
        .from('app_texts')
        .delete()
        .eq('key', key)
        .select('key');
      if (error || !data?.length) return false;
    }
  } catch {
    return false;
  }

  saves += 1;
  const next = { ...getTextEdits() };
  if (value === null) delete next[key];
  else next[key] = value;
  if (legalDate) next[LEGAL_DATE_TEXT.path] = legalDate;
  use(next);
  return true;
}
