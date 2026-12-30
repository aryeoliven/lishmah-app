import {
  FALLBACK_CALENDAR,
  getFallbackVerses,
  stripTaamim,
} from '../data/fallbackParasha';
import type {
  ParashaCalendarData,
  StepDefinition,
  StepNumber,
  VerseData,
} from '../types';
import { getTodayIsraelDate } from '../utils/streak';

const CALENDAR_CACHE_KEY = 'kavius_calendar_v3';
const STEP_CACHE_PREFIX = 'kavius_step_v3_';
const ARCHIVE_CACHE_PREFIX = 'kavius_archive_v1_';
const CALENDAR_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours

/**
 * Normalizes Sefaria's English Parasha title into a clean ASCII slug
 * shared consistently across Sefaria, localStorage, and Supabase
 * (e.g., "Parashat Vayishlach" -> "vayishlach").
 */
export function normalizeParashaKey(englishTitle: string): string {
  const cleaned = englishTitle
    .trim()
    .replace(/^parashat\s+/i, '')
    .replace(/^parshat\s+/i, '')
    .replace(/['’ʼ`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'bereshit';
}

interface SefariaCalendarItem {
  title?: { en?: string; he?: string };
  displayValue?: { en?: string; he?: string };
  ref?: string;
  url?: string;
  extraDetails?: {
    aliyot?: string[];
  };
}

interface SefariaCalendarsResponse {
  calendar_items?: SefariaCalendarItem[];
}

interface SefariaTextResponse {
  he?: unknown;
  text?: unknown;
  sections?: (number | string)[];
  toSections?: (number | string)[];
}

function fetchWithTimeout(url: string, timeoutMs = 9000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { signal: controller.signal }).finally(() => {
    window.clearTimeout(timer);
  });
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&thinsp;/gi, ' ')
    .replace(/&ensp;/gi, ' ')
    .replace(/&emsp;/gi, ' ')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}

export function sanitizeSefariaHtml(
  raw: string,
  options?: { isRashi?: boolean }
): string {
  if (!raw || typeof raw !== 'string') return '';

  let text = raw;

  // Remove inline Sefaria footnotes before stripping tags so footnote prose isn't glued into text
  text = text.replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, '');
  text = text.replace(
    /<i\s+[^>]*class=["'][^"']*footnote[^"']*["'][^>]*>[\s\S]*?<\/i>/gi,
    ''
  );

  if (options?.isRashi) {
    text = text.replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, (_match, inner: string) => {
      const cleaned = inner.trim();
      if (!cleaned) return '';
      if (/[.:–\-—]$/.test(cleaned)) {
        return `${cleaned} `;
      }
      return `${cleaned} – `;
    });
  }

  text = text.replace(/<br\s*\/?>/gi, ' ');
  text = text.replace(/<[^>]+>/g, '');
  text = decodeHtmlEntities(text);

  // Strip Torah parasha break markers such as {פ} or {ס}
  text = text.replace(/\{[פס]\}/g, '');

  return text.replace(/\s+/g, ' ').trim();
}

function normalizeTextChapters(rawField: unknown, expectedMultiChapter: boolean): string[][] {
  if (typeof rawField === 'string') {
    return [[rawField]];
  }
  if (!Array.isArray(rawField)) {
    return [];
  }
  if (rawField.length === 0) {
    return [];
  }

  // Check if already 2D array of chapter arrays
  if (expectedMultiChapter || Array.isArray(rawField[0])) {
    return rawField.map((chapter) => {
      if (Array.isArray(chapter)) {
        return chapter.map((v) => (typeof v === 'string' ? v : ''));
      }
      return typeof chapter === 'string' ? [chapter] : [];
    });
  }

  // 1D array of verses within a single chapter
  return [rawField.map((v) => (typeof v === 'string' ? v : ''))];
}

function normalizeRashiChapters(
  rawField: unknown,
  isSingleVerseRef: boolean,
  isMultiChapterRef: boolean
): string[][][] {
  if (!Array.isArray(rawField) || rawField.length === 0) {
    return [];
  }

  if (isSingleVerseRef) {
    // 1D array of comment strings for a single verse
    if (typeof rawField[0] === 'string') {
      return [[rawField.map((c) => (typeof c === 'string' ? c : ''))]];
    }
  }

  if (isMultiChapterRef) {
    // 3D array: chapter -> verse -> comments[]
    return rawField.map((chap) => {
      if (!Array.isArray(chap)) return [];
      return chap.map((verseComments) => {
        if (Array.isArray(verseComments)) {
          return verseComments.map((c) => (typeof c === 'string' ? c : ''));
        }
        return typeof verseComments === 'string' ? [verseComments] : [];
      });
    });
  }

  // Single-chapter range: 2D array verse -> comments[]
  return [
    rawField.map((verseComments) => {
      if (Array.isArray(verseComments)) {
        return verseComments.map((c) => (typeof c === 'string' ? c : ''));
      }
      return typeof verseComments === 'string' ? [verseComments] : [];
    }),
  ];
}

function formatConciseRashi(comments: string[] | undefined): string {
  if (!comments || comments.length === 0) return '';

  for (const rawComment of comments) {
    const cleaned = stripTaamim(sanitizeSefariaHtml(rawComment, { isRashi: true }));
    if (cleaned.length > 0) {
      if (cleaned.length <= 340) {
        return cleaned;
      }
      // Trim cleanly at nearest sentence or clause boundary
      const slice = cleaned.slice(0, 320);
      const lastPeriod = Math.max(slice.lastIndexOf('.'), slice.lastIndexOf(':'));
      if (lastPeriod > 150) {
        return slice.slice(0, lastPeriod + 1);
      }
      const lastSpace = slice.lastIndexOf(' ');
      return `${slice.slice(0, lastSpace > 120 ? lastSpace : 320)}...`;
    }
  }

  return '';
}

function cleanParashaHebrewTitle(rawTitle: string): string {
  return rawTitle
    .replace(/^פרשת\s+/u, '')
    .replace(/^פָּרָשַׁת\s+/u, '')
    .trim();
}

function parseCalendarPayloadToParasha(
  data: SefariaCalendarsResponse,
  strictRegularOnly: boolean
): ParashaCalendarData | null {
  const items = data.calendar_items ?? [];

  const regularItem = items.find(
    (item) =>
      item.title?.en === 'Parashat Hashavua' || item.title?.he === 'פרשת השבוע'
  );

  const parashaItem = strictRegularOnly
    ? regularItem
    : regularItem ??
      items.find(
        (item) =>
          Array.isArray(item.extraDetails?.aliyot) &&
          (item.extraDetails?.aliyot?.length ?? 0) >= 7
      );

  const aliyot = parashaItem?.extraDetails?.aliyot;
  if (!parashaItem || !Array.isArray(aliyot) || aliyot.length < 7) {
    return null;
  }

  const heName = cleanParashaHebrewTitle(
    parashaItem.displayValue?.he || FALLBACK_CALENDAR.hebrewName
  );
  const enName = parashaItem.displayValue?.en || 'Bereshit';
  const fullRef = parashaItem.ref || `${aliyot[0]}-${aliyot[6]}`;
  const parashaId = normalizeParashaKey(enName);

  const steps: StepDefinition[] = [
    { stepNumber: 1, refs: [aliyot[0]], isFridayCluster: false, xpReward: 50 },
    { stepNumber: 2, refs: [aliyot[1]], isFridayCluster: false, xpReward: 50 },
    { stepNumber: 3, refs: [aliyot[2]], isFridayCluster: false, xpReward: 50 },
    { stepNumber: 4, refs: [aliyot[3]], isFridayCluster: false, xpReward: 50 },
    { stepNumber: 5, refs: [aliyot[4]], isFridayCluster: false, xpReward: 50 },
    { stepNumber: 6, refs: [aliyot[5]], isFridayCluster: true, xpReward: 65 },
    { stepNumber: 7, refs: [aliyot[6]], isFridayCluster: true, xpReward: 80 },
  ];

  return {
    parashaId,
    hebrewName: heName,
    englishName: enName,
    fullRef,
    steps,
    fetchedAt: Date.now(),
    isFallback: false,
  };
}

export async function fetchWeeklyParasha(): Promise<ParashaCalendarData> {
  let cached: ParashaCalendarData | null = null;
  try {
    const raw = localStorage.getItem(CALENDAR_CACHE_KEY);
    if (raw) {
      cached = JSON.parse(raw) as ParashaCalendarData;
      if (
        cached &&
        !cached.isFallback &&
        cached.steps?.length === 7 &&
        Date.now() - cached.fetchedAt < CALENDAR_TTL_MS
      ) {
        return cached;
      }
    }
  } catch {
    cached = null;
  }

  try {
    const res = await fetchWithTimeout('https://www.sefaria.org/api/calendars?diaspora=0');
    if (!res.ok) {
      throw new Error(`Sefaria calendar HTTP ${res.status}`);
    }
    const data = (await res.json()) as SefariaCalendarsResponse;
    const result = parseCalendarPayloadToParasha(data, false);
    if (!result) {
      throw new Error('Missing Parashat Hashavua or 7 aliyot');
    }

    try {
      localStorage.setItem(CALENDAR_CACHE_KEY, JSON.stringify(result));
    } catch {
      // Ignore storage quota issues
    }

    return result;
  } catch {
    if (cached && !cached.isFallback && cached.steps?.length === 7) {
      return cached;
    }
    return FALLBACK_CALENDAR;
  }
}

export interface CachedParashaArchive {
  items: ParashaCalendarData[];
  nextWeekOffset: number;
  reachedEnd: boolean;
}

export function loadCachedParashaArchive(
  currentWeekParashaId: string
): CachedParashaArchive | null {
  try {
    const raw = localStorage.getItem(
      `${ARCHIVE_CACHE_PREFIX}${currentWeekParashaId}`
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedParashaArchive;
    if (
      parsed &&
      Array.isArray(parsed.items) &&
      typeof parsed.nextWeekOffset === 'number'
    ) {
      return parsed;
    }
  } catch {
    // Ignore malformed cache
  }
  return null;
}

export function saveCachedParashaArchive(
  currentWeekParashaId: string,
  archive: CachedParashaArchive
): void {
  try {
    localStorage.setItem(
      `${ARCHIVE_CACHE_PREFIX}${currentWeekParashaId}`,
      JSON.stringify(archive)
    );
  } catch {
    // Ignore storage quota issues
  }
}

/** The parasha read `weeks` weeks from now (negative: back). Null for a holiday week or no network. */
async function fetchParashaWeeksAway(weeks: number): Promise<ParashaCalendarData | null> {
  const [year, month, day] = getTodayIsraelDate().split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day) + weeks * 7 * 86_400_000);
  const url = `https://www.sefaria.org/api/calendars?diaspora=0&year=${date.getUTCFullYear()}&month=${
    date.getUTCMonth() + 1
  }&day=${date.getUTCDate()}`;

  try {
    const res = await fetchWithTimeout(url, 8500);
    if (!res.ok) return null;
    return parseCalendarPayloadToParasha((await res.json()) as SefariaCalendarsResponse, true);
  } catch {
    return null;
  }
}

/** The parasha after the current one, for whoever finished it. Holiday weeks are skipped. */
export async function fetchNextParasha(
  currentWeekParashaId: string
): Promise<ParashaCalendarData | null> {
  for (let weeks = 1; weeks <= 4; weeks++) {
    const found = await fetchParashaWeeksAway(weeks);
    if (found && found.parashaId !== currentWeekParashaId) return found;
  }
  return null;
}

/**
 * Steps strictly BACKWARD from today's Israel date in 7-day intervals
 * (never allowing forward browsing past the current week), fetching `weeksToScan`
 * past weeks in parallel via Promise.all, skipping holiday-only weeks, and deduplicating by parashaId.
 */
export async function fetchPastParashiotBatch(options: {
  currentWeekParashaId: string;
  existingItems: ParashaCalendarData[];
  startWeekOffset: number;
  weeksToScan?: number;
}): Promise<CachedParashaArchive> {
  const {
    currentWeekParashaId,
    existingItems,
    startWeekOffset,
    weeksToScan = 8,
  } = options;

  // Enforce strict backward-only offset >= 1
  const safeStartOffset = Math.max(1, Math.floor(startWeekOffset));
  const offsets = Array.from(
    { length: weeksToScan },
    (_, idx) => safeStartOffset + idx
  );

  const fetchedResults = await Promise.all(
    offsets.map((weekOffset) => fetchParashaWeeksAway(-weekOffset))
  );

  const seenKeys = new Set<string>([
    currentWeekParashaId,
    ...existingItems.map((item) => item.parashaId),
  ]);

  const combined = [...existingItems];
  for (const candidate of fetchedResults) {
    if (!candidate || seenKeys.has(candidate.parashaId)) continue;
    seenKeys.add(candidate.parashaId);
    combined.push(candidate);
  }

  const nextWeekOffset = safeStartOffset + weeksToScan;
  // A full Torah cycle is ~54 weeks; stop paginating past ~60 weeks
  const reachedEnd = nextWeekOffset > 58;

  const updated: CachedParashaArchive = {
    items: combined,
    nextWeekOffset,
    reachedEnd,
  };

  saveCachedParashaArchive(currentWeekParashaId, updated);
  return updated;
}

function parseRefBounds(ref: string): {
  startChap: number;
  startVerse: number;
  endChap: number;
  endVerse: number;
} {
  // Matches e.g. "Genesis 41:53-42:18" or "Genesis 37:1-11" or "Genesis 1:1"
  const spanFull = ref.match(/(\d+):(\d+)\s*-\s*(\d+):(\d+)/);
  if (spanFull) {
    return {
      startChap: Number(spanFull[1]),
      startVerse: Number(spanFull[2]),
      endChap: Number(spanFull[3]),
      endVerse: Number(spanFull[4]),
    };
  }
  const spanSameChap = ref.match(/(\d+):(\d+)\s*-\s*(\d+)/);
  if (spanSameChap) {
    const ch = Number(spanSameChap[1]);
    return {
      startChap: ch,
      startVerse: Number(spanSameChap[2]),
      endChap: ch,
      endVerse: Number(spanSameChap[3]),
    };
  }
  const single = ref.match(/(\d+):(\d+)/);
  if (single) {
    const ch = Number(single[1]);
    const v = Number(single[2]);
    return { startChap: ch, startVerse: v, endChap: ch, endVerse: v };
  }
  return { startChap: 1, startVerse: 1, endChap: 1, endVerse: 1 };
}

async function fetchSingleAliyahRef(ref: string): Promise<Omit<VerseData, 'indexInStep'>[]> {
  const encodedRef = encodeURI(ref.trim());
  const torahUrl = `https://www.sefaria.org/api/texts/${encodedRef}?context=0&pad=0`;
  const onkelosUrl = `https://www.sefaria.org/api/texts/Onkelos_${encodedRef}?context=0&pad=0`;
  const rashiUrl = `https://www.sefaria.org/api/texts/Rashi_on_${encodedRef}?context=0&pad=0`;

  const [torahRes, onkelosRes, rashiRes] = await Promise.all([
    fetchWithTimeout(torahUrl),
    fetchWithTimeout(onkelosUrl).catch(() => null),
    fetchWithTimeout(rashiUrl).catch(() => null),
  ]);

  if (!torahRes.ok) {
    throw new Error(`Failed Torah text fetch: ${torahRes.status}`);
  }

  const torahData = (await torahRes.json()) as SefariaTextResponse;
  const onkelosData =
    onkelosRes && onkelosRes.ok
      ? ((await onkelosRes.json().catch(() => null)) as SefariaTextResponse | null)
      : null;
  const rashiData =
    rashiRes && rashiRes.ok
      ? ((await rashiRes.json().catch(() => null)) as SefariaTextResponse | null)
      : null;

  const refBounds = parseRefBounds(ref);
  const startChap = Number(torahData.sections?.[0] ?? refBounds.startChap);
  const startVerse = Number(torahData.sections?.[1] ?? refBounds.startVerse);
  const endChap = Number(torahData.toSections?.[0] ?? refBounds.endChap ?? startChap);

  const isMultiChapter = endChap > startChap;

  const heChapters = normalizeTextChapters(torahData.he, isMultiChapter);
  const enChapters = normalizeTextChapters(torahData.text, isMultiChapter);

  const onkStartChap = Number(onkelosData?.sections?.[0] ?? startChap);
  const onkStartVerse = Number(
    onkelosData?.sections?.[1] ?? (onkStartChap === startChap ? startVerse : 1)
  );
  const onkEndChap = Number(onkelosData?.toSections?.[0] ?? onkStartChap);
  const onkChapters = onkelosData
    ? normalizeTextChapters(onkelosData.he, onkEndChap > onkStartChap)
    : [];

  const rashiStartChap = Number(rashiData?.sections?.[0] ?? startChap);
  const rashiStartVerse = Number(
    rashiData?.sections?.[1] ?? (rashiStartChap === startChap ? startVerse : 1)
  );
  const rashiEndChap = Number(rashiData?.toSections?.[0] ?? rashiStartChap);
  const rashiEndVerse = Number(rashiData?.toSections?.[1] ?? rashiStartVerse);
  const rashiChapters = rashiData
    ? normalizeRashiChapters(
        rashiData.he,
        rashiEndChap === rashiStartChap && rashiEndVerse === rashiStartVerse,
        rashiEndChap > rashiStartChap
      )
    : [];

  const verses: Omit<VerseData, 'indexInStep'>[] = [];

  for (let cIdx = 0; cIdx < heChapters.length; cIdx++) {
    const chapVerses = heChapters[cIdx];
    const chapNum = startChap + cIdx;
    const chapFirstVerse = cIdx === 0 ? startVerse : 1;

    for (let vIdx = 0; vIdx < chapVerses.length; vIdx++) {
      const rawHe = chapVerses[vIdx];
      if (!rawHe || !rawHe.trim()) continue;

      const verseNum = chapFirstVerse + vIdx;
      const heWithTaamim = sanitizeSefariaHtml(rawHe);
      const heClean = stripTaamim(heWithTaamim);

      const rawEn = enChapters[cIdx]?.[vIdx] ?? '';
      const english = sanitizeSefariaHtml(rawEn);

      // Align Onkelos by exact (chapNum, verseNum)
      let onkWithTaamim = '';
      const onkChapIdx = chapNum - onkStartChap;
      if (onkChapIdx >= 0 && onkChapIdx < onkChapters.length) {
        const onkVerseIdx =
          onkChapIdx === 0 ? verseNum - onkStartVerse : verseNum - 1;
        if (onkVerseIdx >= 0) {
          onkWithTaamim = sanitizeSefariaHtml(
            onkChapters[onkChapIdx]?.[onkVerseIdx] ?? ''
          );
        }
      }
      const onkClean = stripTaamim(onkWithTaamim);

      // Align Rashi by exact (chapNum, verseNum)
      let rashi = '';
      const rashiChapIdx = chapNum - rashiStartChap;
      if (rashiChapIdx >= 0 && rashiChapIdx < rashiChapters.length) {
        const rashiVerseIdx =
          rashiChapIdx === 0 ? verseNum - rashiStartVerse : verseNum - 1;
        if (rashiVerseIdx >= 0) {
          rashi = formatConciseRashi(rashiChapters[rashiChapIdx]?.[rashiVerseIdx]);
        }
      }

      verses.push({
        id: `${chapNum}:${verseNum}`,
        chapter: chapNum,
        verseNumber: verseNum,
        hebrewWithTaamim: heWithTaamim,
        hebrewClean: heClean,
        onkelosWithTaamim: onkWithTaamim,
        onkelosClean: onkClean,
        rashi,
        english,
      });
    }
  }

  return verses;
}

export async function fetchStepVerses(
  parasha: ParashaCalendarData,
  stepNumber: StepNumber
): Promise<VerseData[]> {
  if (parasha.isFallback) {
    return getFallbackVerses();
  }

  const cacheKey = `${STEP_CACHE_PREFIX}${parasha.parashaId}_${stepNumber}`;
  try {
    const cachedRaw = localStorage.getItem(cacheKey);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw) as VerseData[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupted cache entry
  }

  const stepDef = parasha.steps.find((s) => s.stepNumber === stepNumber);
  if (!stepDef || stepDef.refs.length === 0) {
    return getFallbackVerses();
  }

  try {
    const batches = await Promise.all(
      stepDef.refs.map((ref) => fetchSingleAliyahRef(ref))
    );

    const seen = new Set<string>();
    const combined: VerseData[] = [];
    for (const batch of batches) {
      for (const verse of batch) {
        if (seen.has(verse.id)) continue;
        seen.add(verse.id);
        combined.push({
          ...verse,
          indexInStep: combined.length,
        });
      }
    }

    if (combined.length === 0) {
      return getFallbackVerses();
    }

    try {
      localStorage.setItem(cacheKey, JSON.stringify(combined));
    } catch {
      // Ignore storage quota issues
    }

    return combined;
  } catch {
    return getFallbackVerses();
  }
}
