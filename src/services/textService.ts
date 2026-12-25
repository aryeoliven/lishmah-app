import {
  applyTextEdits,
  getTextEdits,
  type TextEdits,
} from '../i18n/textEdits';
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

/** Admins only. `null` goes back to the text in the code. */
export async function saveText(
  key: string,
  value: string | null
): Promise<boolean> {
  if (!supabase) return false;
  try {
    const table = supabase.from('app_texts');
    // Asking for the row back: without permission, a delete "succeeds" on nothing
    const { data, error } =
      value === null
        ? await table.delete().eq('key', key).select('key')
        : await table
            .upsert({ key, value, updated_at: new Date().toISOString() })
            .select('key');
    if (error || !data?.length) return false;
  } catch {
    return false;
  }

  saves += 1;
  const next = { ...getTextEdits() };
  if (value === null) delete next[key];
  else next[key] = value;
  use(next);
  return true;
}
