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
import { getTodayIsraelDate, getWeekdayFromDateKey } from '../utils/streak';

const CALENDAR_CACHE_KEY = 'kavius_calendar_v3';
const NEXT_CALENDAR_KEY = 'lishmah:next-parasha';
/** An aliyah saved whole: verses, Onkelos and Rashi. */
const STEP_PREFIX = 'lishmah:step:';
/** Saved before the offline fix. May miss Onkelos or Rashi, so used only when the network fails. */
const OLD_STEP_PREFIX = 'kavius_step_v3_';
const SAVED_PARASHOT_KEY = 'lishmah:saved-parashot';
/** About half a megabyte each, and browsers give a site about five in all */
const MAX_SAVED_PARASHOT = 4;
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

/** The answer as JSON. The time limit covers the whole download: on a weak line it can stop midway. */
async function fetchJson<T>(url: string, timeoutMs = 9000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Sefaria HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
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

function readJson<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** The Sunday that starts the week of a day in Israel, `weeks` weeks later. Names the week. */
function weekOf(time: number, weeks = 0): string {
  const dateKey = getTodayIsraelDate(new Date(time));
  const [year, month, day] = dateKey.split('-').map(Number);
  const sunday = day - (getWeekdayFromDateKey(dateKey) ?? 0) + weeks * 7;
  return new Date(Date.UTC(year, month - 1, sunday)).toISOString().slice(0, 10);
}

function isRealParasha(parasha: ParashaCalendarData | null | undefined): parasha is ParashaCalendarData {
  return Boolean(parasha && !parasha.isFallback && parasha.steps?.length === 7);
}

/** This week's parasha as saved on the device: from an earlier opening, or saved ahead last week. */
function readSavedWeeklyParasha(): ParashaCalendarData | null {
  const week = weekOf(Date.now());
  const saved = readJson<ParashaCalendarData>(CALENDAR_CACHE_KEY);
  if (isRealParasha(saved) && weekOf(saved.fetchedAt) === week) return saved;

  const ahead = readJson<{ week: string; parasha: ParashaCalendarData }>(NEXT_CALENDAR_KEY);
  if (ahead?.week === week && isRealParasha(ahead.parasha)) {
    const parasha = { ...ahead.parasha, fetchedAt: Date.now() };
    writeJson(CALENDAR_CACHE_KEY, parasha);
    return parasha;
  }
  return null;
}

async function downloadWeeklyParasha(): Promise<ParashaCalendarData> {
  const data = await fetchJson<SefariaCalendarsResponse>(
    'https://www.sefaria.org/api/calendars?diaspora=0'
  );
  const parasha = parseCalendarPayloadToParasha(data, false);
  if (!parasha) throw new Error('Missing Parashat Hashavua or 7 aliyot');
  writeJson(CALENDAR_CACHE_KEY, parasha);
  return parasha;
}

export async function fetchWeeklyParasha(): Promise<ParashaCalendarData> {
  // The parasha does not change during the week, so a saved one opens at once, also offline
  const saved = readSavedWeeklyParasha();
  if (saved) {
    if (Date.now() - saved.fetchedAt > CALENDAR_TTL_MS) {
      void downloadWeeklyParasha().catch(() => undefined);
    }
    return saved;
  }

  try {
    return await downloadWeeklyParasha();
  } catch {
    const last = readJson<ParashaCalendarData>(CALENDAR_CACHE_KEY);
    return isRealParasha(last) ? last : FALLBACK_CALENDAR;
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
    return parseCalendarPayloadToParasha(await fetchJson<SefariaCalendarsResponse>(url, 8500), true);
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

/** Throws when the verses or Onkelos did not arrive: without both there is nothing to learn from. */
async function fetchSingleAliyahRef(
  ref: string
): Promise<{ verses: Omit<VerseData, 'indexInStep'>[]; hasRashi: boolean }> {
  const encodedRef = encodeURI(ref.trim());
  const torahUrl = `https://www.sefaria.org/api/texts/${encodedRef}?context=0&pad=0`;
  const onkelosUrl = `https://www.sefaria.org/api/texts/Onkelos_${encodedRef}?context=0&pad=0`;
  const rashiUrl = `https://www.sefaria.org/api/texts/Rashi_on_${encodedRef}?context=0&pad=0`;

  const [torahData, onkelosData, rashiData] = await Promise.all([
    fetchJson<SefariaTextResponse>(torahUrl),
    fetchJson<SefariaTextResponse>(onkelosUrl),
    fetchJson<SefariaTextResponse>(rashiUrl).catch(() => null),
  ]);

  const refBounds = parseRefBounds(ref);
  const startChap = Number(torahData.sections?.[0] ?? refBounds.startChap);
  const startVerse = Number(torahData.sections?.[1] ?? refBounds.startVerse);
  const endChap = Number(torahData.toSections?.[0] ?? refBounds.endChap ?? startChap);

  const isMultiChapter = endChap > startChap;

  const heChapters = normalizeTextChapters(torahData.he, isMultiChapter);
  const enChapters = normalizeTextChapters(torahData.text, isMultiChapter);

  const onkStartChap = Number(onkelosData.sections?.[0] ?? startChap);
  const onkStartVerse = Number(
    onkelosData.sections?.[1] ?? (onkStartChap === startChap ? startVerse : 1)
  );
  const onkEndChap = Number(onkelosData.toSections?.[0] ?? onkStartChap);
  const onkChapters = normalizeTextChapters(onkelosData.he, onkEndChap > onkStartChap);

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
        ...(rashiData ? {} : { rashiMissing: true }),
      });
    }
  }

  if (!verses.some((verse) => verse.onkelosClean)) {
    throw new Error(`No text for ${ref}`);
  }
  return { verses, hasRashi: rashiData !== null };
}

const stepKey = (parashaId: string, stepNumber: StepNumber) =>
  `${STEP_PREFIX}${parashaId}:${stepNumber}`;

function readStep(key: string): VerseData[] | null {
  const verses = readJson<VerseData[]>(key);
  return Array.isArray(verses) && verses.length > 0 ? verses : null;
}

function removeSavedParasha(parashaId: string): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(`${STEP_PREFIX}${parashaId}:`)) localStorage.removeItem(key);
    }
  } catch {
    // Storage unavailable: nothing was saved either
  }
}

/** Saves an aliyah. The parashot used longest ago make room for it. */
function saveStep(parashaId: string, stepNumber: StepNumber, verses: VerseData[]): void {
  const recent = readJson<string[]>(SAVED_PARASHOT_KEY) ?? [];
  const kept = [parashaId, ...recent.filter((id) => id !== parashaId)];
  while (kept.length > MAX_SAVED_PARASHOT) removeSavedParasha(kept.pop()!);

  const key = stepKey(parashaId, stepNumber);
  while (!writeJson(key, verses) && kept.length > 1) removeSavedParasha(kept.pop()!);
  writeJson(SAVED_PARASHOT_KEY, kept);
}

/** Before the offline fix every aliyah ever opened stayed on the device. Only this parasha's are of use. */
function removeOldSteps(parashaId: string): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(OLD_STEP_PREFIX) && !key.startsWith(`${OLD_STEP_PREFIX}${parashaId}_`)) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Storage unavailable
  }
}

/**
 * The verses of an aliyah: from the device if saved, otherwise from Sefaria.
 * Throws when they cannot be loaded. Never returns the verses of another parasha.
 */
export async function fetchStepVerses(
  parasha: ParashaCalendarData,
  stepNumber: StepNumber
): Promise<VerseData[]> {
  if (parasha.isFallback) return getFallbackVerses();

  const saved = readStep(stepKey(parasha.parashaId, stepNumber));
  if (saved) return saved;

  const oldKey = `${OLD_STEP_PREFIX}${parasha.parashaId}_${stepNumber}`;
  try {
    const refs = parasha.steps.find((s) => s.stepNumber === stepNumber)?.refs ?? [];
    const parts = await Promise.all(refs.map((ref) => fetchSingleAliyahRef(ref)));

    const byId = new Map<string, Omit<VerseData, 'indexInStep'>>();
    for (const verse of parts.flatMap((part) => part.verses)) {
      if (!byId.has(verse.id)) byId.set(verse.id, verse);
    }
    const verses = [...byId.values()].map((verse, indexInStep) => ({ ...verse, indexInStep }));
    if (verses.length === 0) throw new Error(`No text for ${parasha.parashaId} ${stepNumber}`);

    // Without Rashi it is good for now, and asked for again next time
    if (parts.every((part) => part.hasRashi)) {
      saveStep(parasha.parashaId, stepNumber, verses);
      localStorage.removeItem(oldKey);
    }
    return verses;
  } catch (error) {
    const old = readStep(oldKey);
    if (old?.some((verse) => verse.onkelosClean)) return old;
    throw error;
  }
}

/** Whether all seven aliyot are on the device, so the parasha opens without a connection. */
export function isParashaSaved(parasha: ParashaCalendarData): boolean {
  if (parasha.isFallback) return false;
  try {
    return parasha.steps.every(
      ({ stepNumber }) => localStorage.getItem(stepKey(parasha.parashaId, stepNumber)) !== null
    );
  } catch {
    return false;
  }
}

/** One aliyah after the other, so it does not slow down what the user is doing. */
async function saveParasha(parasha: ParashaCalendarData): Promise<void> {
  for (const { stepNumber } of parasha.steps) await fetchStepVerses(parasha, stepNumber);
}

/**
 * Saves on the device the parasha that is open, and then next week's, so that both
 * can be learned without a connection. Stops at the first failure; call again later.
 */
export async function saveParashaForOffline(parasha: ParashaCalendarData): Promise<void> {
  if (parasha.isFallback) return;
  await saveParasha(parasha);
  removeOldSteps(parasha.parashaId);

  const week = weekOf(Date.now(), 1);
  let ahead = readJson<{ week: string; parasha: ParashaCalendarData }>(NEXT_CALENDAR_KEY);
  if (ahead?.week !== week) {
    const next = await fetchParashaWeeksAway(1);
    if (!next) return; // A holiday week, or no connection
    ahead = { week, parasha: next };
    writeJson(NEXT_CALENDAR_KEY, ahead);
  }
  await saveParasha(ahead.parasha);
}
