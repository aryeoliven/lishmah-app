import { HE } from '../i18n/he';
import { isSupabaseConfigured } from '../lib/supabase';
import type {
  AppSettingsConfig,
  CompletionEvaluation,
  StepCompletionRecord,
  StepNumber,
  UserProgress,
  VerseFontSizeStep,
} from '../types';
import {
  calculateShabbatSafeStreak,
  getTodayIsraelDate,
  getTodayIsraelWeekday,
} from './streak';

const LOCAL_STORAGE_KEY = 'kavius_user_progress_v1';
const USER_STORAGE_PREFIX = 'kavius_cloud_user_v1_';
/** Before signing up. Not the old key, which may hold trials from before there were accounts. */
const GUEST_STORAGE_KEY = 'lishmah:guest-progress';
const SETTINGS_CACHE_KEY = 'kavius_app_settings_v1';

export const DEFAULT_APP_SETTINGS: AppSettingsConfig = {
  baseAliyahPearls: 2,
  chestBonusPearls: 10,
  shabbatSafeStreak: true,
  shabbatNotePearls: 3,
  groupChestPearls: 10,
  invitePearls: 3,
};

export const ALIYAH_BASE_PEARLS = DEFAULT_APP_SETTINGS.baseAliyahPearls;
export const PARASHA_CHEST_BONUS_PEARLS = DEFAULT_APP_SETTINGS.chestBonusPearls;
export const ALL_SEVEN_STEPS: readonly StepNumber[] = [1, 2, 3, 4, 5, 6, 7];

export const DEFAULT_PROGRESS: UserProgress = {
  displayName: HE.account.defaultReaderName,
  avatarUrl: null,
  isAdmin: false,
  xp: 0,
  streak: 0,
  longestStreak: 0,
  flamesBalance: 0,
  pearls: 0,
  lastStudyDate: null,
  parashaProgress: {},
  claimedChests: {},
  muted: false,
  showTaamim: false,
  fontSizeStep: 1,
  translationMode: 'onkelos',
};

function getStorageKey(userId?: string | null): string {
  if (userId) return `${USER_STORAGE_PREFIX}${userId}`;
  return isSupabaseConfigured ? GUEST_STORAGE_KEY : LOCAL_STORAGE_KEY;
}

/** Someone had an account on this device */
export function hasUserOnDevice(): boolean {
  try {
    return Object.keys(localStorage).some((key) => key.startsWith(USER_STORAGE_PREFIX));
  } catch {
    return false;
  }
}

/** What was done here without an account; `null` when there is nothing */
export function readGuestProgress(): UserProgress | null {
  try {
    return localStorage.getItem(GUEST_STORAGE_KEY) === null ? null : loadUserProgress(null);
  } catch {
    return null;
  }
}

export function clearGuestProgress(): void {
  try {
    localStorage.removeItem(GUEST_STORAGE_KEY);
  } catch {
    // Storage unavailable: there was nothing
  }
}

function normalizeFontSizeStep(val: unknown): VerseFontSizeStep {
  if (val === 0 || val === 1 || val === 2 || val === 3) {
    return val;
  }
  return 1;
}

export function getBestQuizPearls(record?: StepCompletionRecord): number {
  if (!record) return 0;
  if (typeof record.bestQuizPearls === 'number') {
    return Math.min(3, Math.max(0, record.bestQuizPearls));
  }
  if (typeof record.pearls === 'number') {
    return Math.min(3, Math.max(0, record.pearls));
  }
  return 0;
}

function migrateParashaProgressMap(
  rawMap: unknown
): Record<string, Record<number, StepCompletionRecord>> {
  if (!rawMap || typeof rawMap !== 'object') return {};

  const result: Record<string, Record<number, StepCompletionRecord>> = {};
  for (const [parashaId, stepsObj] of Object.entries(
    rawMap as Record<string, unknown>
  )) {
    if (!stepsObj || typeof stepsObj !== 'object') continue;
    const normalizedSteps: Record<number, StepCompletionRecord> = {};

    for (const [stepKey, recVal] of Object.entries(
      stepsObj as Record<string, Partial<StepCompletionRecord>>
    )) {
      if (!recVal || typeof recVal !== 'object') continue;
      const num = Number(stepKey);
      const completed = Boolean(recVal.completed);
      const bestQuiz =
        typeof recVal.bestQuizPearls === 'number'
          ? recVal.bestQuizPearls
          : typeof recVal.pearls === 'number'
          ? recVal.pearls
          : 0;

      normalizedSteps[num] = {
        completed,
        bestQuizPearls: Math.min(3, Math.max(0, bestQuiz)),
        baseClaimed:
          typeof recVal.baseClaimed === 'boolean'
            ? recVal.baseClaimed
            : completed,
        completedAt:
          typeof recVal.completedAt === 'string'
            ? recVal.completedAt
            : new Date().toISOString(),
      };
    }

    result[parashaId] = normalizedSteps;
  }

  return result;
}

export function loadCachedAppSettings(): AppSettingsConfig {
  try {
    const raw = localStorage.getItem(SETTINGS_CACHE_KEY);
    if (!raw) return { ...DEFAULT_APP_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettingsConfig>;
    return {
      baseAliyahPearls:
        typeof parsed.baseAliyahPearls === 'number'
          ? parsed.baseAliyahPearls
          : DEFAULT_APP_SETTINGS.baseAliyahPearls,
      chestBonusPearls:
        typeof parsed.chestBonusPearls === 'number'
          ? parsed.chestBonusPearls
          : DEFAULT_APP_SETTINGS.chestBonusPearls,
      shabbatSafeStreak:
        typeof parsed.shabbatSafeStreak === 'boolean'
          ? parsed.shabbatSafeStreak
          : DEFAULT_APP_SETTINGS.shabbatSafeStreak,
      shabbatNotePearls:
        typeof parsed.shabbatNotePearls === 'number'
          ? parsed.shabbatNotePearls
          : DEFAULT_APP_SETTINGS.shabbatNotePearls,
      groupChestPearls:
        typeof parsed.groupChestPearls === 'number'
          ? parsed.groupChestPearls
          : DEFAULT_APP_SETTINGS.groupChestPearls,
      invitePearls:
        typeof parsed.invitePearls === 'number'
          ? parsed.invitePearls
          : DEFAULT_APP_SETTINGS.invitePearls,
    };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export function saveCachedAppSettings(settings: AppSettingsConfig): void {
  try {
    localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadUserProgress(userId?: string | null): UserProgress {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const streak = typeof parsed.streak === 'number' ? parsed.streak : 0;
    const longestStreak =
      typeof parsed.longestStreak === 'number'
        ? Math.max(parsed.longestStreak, streak)
        : streak;
    const flamesBalance =
      typeof parsed.flamesBalance === 'number' ? parsed.flamesBalance : streak;

    return {
      displayName:
        typeof parsed.displayName === 'string' &&
        parsed.displayName.trim() &&
        // The default name before fix 14, saved on devices from then
        parsed.displayName.trim() !== 'לומד אורח'
          ? parsed.displayName.trim()
          : HE.account.defaultReaderName,
      avatarUrl:
        typeof parsed.avatarUrl === 'string' && parsed.avatarUrl.trim()
          ? parsed.avatarUrl.trim()
          : null,
      isAdmin: Boolean(parsed.isAdmin),
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      streak,
      longestStreak,
      flamesBalance,
      pearls: typeof parsed.pearls === 'number' ? parsed.pearls : 0,
      lastStudyDate:
        typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : null,
      parashaProgress: migrateParashaProgressMap(parsed.parashaProgress),
      claimedChests:
        parsed.claimedChests && typeof parsed.claimedChests === 'object'
          ? parsed.claimedChests
          : {},
      muted: Boolean(parsed.muted),
      showTaamim: Boolean(parsed.showTaamim),
      fontSizeStep: normalizeFontSizeStep(parsed.fontSizeStep),
      translationMode:
        parsed.translationMode === 'rashi' || parsed.translationMode === 'en'
          ? parsed.translationMode
          : 'onkelos',
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveUserProgress(
  progress: UserProgress,
  userId?: string | null
): void {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(progress));
  } catch {
    // Ignore localStorage quota errors
  }
}

export function areAllSevenAliyotCompleted(
  stepRecords: Record<number, StepCompletionRecord>
): boolean {
  return ALL_SEVEN_STEPS.every((s) => Boolean(stepRecords[s]?.completed));
}

export function recordAliyahCompletionWithEvaluation(
  current: UserProgress,
  parashaId: string,
  stepNumber: StepNumber,
  newQuizPearls: number,
  xpReward: number,
  settings: AppSettingsConfig = DEFAULT_APP_SETTINGS,
  userId?: string | null,
  now = new Date()
): { nextProgress: UserProgress; evaluation: CompletionEvaluation } {
  const clampedQuiz = Math.min(3, Math.max(0, newQuizPearls));
  const todayIsrael = getTodayIsraelDate(now);

  const streakResult = calculateShabbatSafeStreak({
    currentStreak: current.streak,
    longestStreak: current.longestStreak,
    flamesBalance: current.flamesBalance,
    lastStudyDate: current.lastStudyDate,
    todayIsrael,
    shabbatSafeStreak: settings.shabbatSafeStreak,
  });

  const existingParashaMap = current.parashaProgress[parashaId] ?? {};
  const prevRecord: StepCompletionRecord | undefined =
    existingParashaMap[stepNumber];

  const wasAlreadyCompleted = Boolean(
    prevRecord?.completed && prevRecord?.baseClaimed
  );
  const prevBestQuiz = getBestQuizPearls(prevRecord);
  const newBestQuiz = Math.max(prevBestQuiz, clampedQuiz);

  let outcome: CompletionEvaluation['outcome'];
  let baseAwarded = 0;
  let quizDeltaAwarded = 0;

  if (!wasAlreadyCompleted) {
    outcome = 'first-completion';
    baseAwarded = settings.baseAliyahPearls;
    quizDeltaAwarded = clampedQuiz;
  } else if (clampedQuiz > prevBestQuiz) {
    outcome = 'replay-improved';
    baseAwarded = 0;
    quizDeltaAwarded = clampedQuiz - prevBestQuiz;
  } else {
    outcome = 'replay-review';
    baseAwarded = 0;
    quizDeltaAwarded = 0;
  }

  const totalPearlsAwarded = baseAwarded + quizDeltaAwarded;

  const updatedRecord: StepCompletionRecord = {
    completed: true,
    bestQuizPearls: newBestQuiz,
    baseClaimed: true,
    completedAt: now.toISOString(),
  };

  const updatedParashaSteps: Record<number, StepCompletionRecord> = {
    ...existingParashaMap,
    [stepNumber]: updatedRecord,
  };

  const allSevenNowCompleted = areAllSevenAliyotCompleted(updatedParashaSteps);

  const nextProgress: UserProgress = {
    ...current,
    xp: current.xp + (wasAlreadyCompleted ? 0 : xpReward),
    streak: streakResult.currentStreak,
    longestStreak: streakResult.longestStreak,
    flamesBalance: streakResult.flamesBalance,
    pearls: current.pearls + totalPearlsAwarded,
    lastStudyDate: streakResult.lastStudyDate,
    parashaProgress: {
      ...current.parashaProgress,
      [parashaId]: updatedParashaSteps,
    },
  };

  saveUserProgress(nextProgress, userId);

  return {
    nextProgress,
    evaluation: {
      outcome,
      baseAwarded,
      quizDeltaAwarded,
      totalPearlsAwarded,
      prevBestQuizPearls: prevBestQuiz,
      newBestQuizPearls: newBestQuiz,
      earnedFlameToday: streakResult.earnedFlameToday,
      allSevenNowCompleted,
    },
  };
}

export function claimParashaChest(
  current: UserProgress,
  parashaId: string,
  settings: AppSettingsConfig = DEFAULT_APP_SETTINGS,
  userId?: string | null
): UserProgress {
  if (current.claimedChests[parashaId]) {
    return current;
  }

  const next: UserProgress = {
    ...current,
    pearls: current.pearls + settings.chestBonusPearls,
    claimedChests: {
      ...current.claimedChests,
      [parashaId]: true,
    },
  };

  saveUserProgress(next, userId);
  return next;
}

export function markAllSevenCompletedForDev(
  current: UserProgress,
  parashaId: string,
  userId?: string | null
): UserProgress {
  const existingMap = current.parashaProgress[parashaId] ?? {};
  const nextSteps: Record<number, StepCompletionRecord> = { ...existingMap };
  const nowIso = new Date().toISOString();

  for (const stepNum of ALL_SEVEN_STEPS) {
    const prev = existingMap[stepNum];
    nextSteps[stepNum] = {
      completed: true,
      bestQuizPearls: 3,
      baseClaimed: true,
      completedAt: prev?.completedAt ?? nowIso,
    };
  }

  const nextClaimed = { ...current.claimedChests };
  delete nextClaimed[parashaId];

  const next: UserProgress = {
    ...current,
    parashaProgress: {
      ...current.parashaProgress,
      [parashaId]: nextSteps,
    },
    claimedChests: nextClaimed,
  };

  saveUserProgress(next, userId);
  return next;
}

export function resetProgressForDev(
  current: UserProgress,
  userId?: string | null
): UserProgress {
  const next: UserProgress = {
    ...DEFAULT_PROGRESS,
    displayName: current.displayName,
    avatarUrl: current.avatarUrl,
    isAdmin: current.isAdmin,
    muted: current.muted,
    showTaamim: current.showTaamim,
    fontSizeStep: current.fontSizeStep,
    translationMode: current.translationMode,
  };
  saveUserProgress(next, userId);
  return next;
}

export function clearSingleParashaLocally(
  current: UserProgress,
  parashaId: string,
  userId?: string | null
): UserProgress {
  const nextParashaMap = { ...current.parashaProgress };
  delete nextParashaMap[parashaId];

  const nextClaimed = { ...current.claimedChests };
  delete nextClaimed[parashaId];

  const next: UserProgress = {
    ...current,
    parashaProgress: nextParashaMap,
    claimedChests: nextClaimed,
  };
  saveUserProgress(next, userId);
  return next;
}

export function getMaxUnlockedAliyah(date = new Date()): StepNumber {
  const day = getTodayIsraelWeekday(date);
  if (day >= 5) {
    return 7;
  }
  return (day + 1) as StepNumber;
}

export function getPrimaryActiveAliyah(
  stepRecords: Record<number, StepCompletionRecord>,
  date = new Date()
): StepNumber {
  const day = getTodayIsraelWeekday(date);
  if (day >= 5) {
    return stepRecords[6]?.completed ? 7 : 6;
  }
  return (day + 1) as StepNumber;
}

export function getLockedAliyahToast(
  stepNumber: StepNumber,
  date = new Date()
): string {
  const todayWeekday = getTodayIsraelWeekday(date);
  const unlockWeekday = stepNumber <= 5 ? stepNumber - 1 : 5;

  if (unlockWeekday === todayWeekday + 1) {
    return HE.steps.unlocksTomorrow;
  }
  return HE.steps.unlocksOnDay(HE.steps.aliyot[stepNumber].unlockDayName);
}
