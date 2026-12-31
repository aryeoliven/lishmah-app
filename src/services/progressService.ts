import { supabase } from '../lib/supabase';
import type {
  AppSettingsConfig,
  CompletionEvaluation,
  ParashaProgressSummary,
  StepCompletionRecord,
  StepNumber,
  UserProgress,
} from '../types';
import { compressAvatarImage } from '../utils/imageCompress';
import {
  ALL_SEVEN_STEPS,
  clearSingleParashaLocally,
  DEFAULT_APP_SETTINGS,
  getBestQuizPearls,
  loadCachedAppSettings,
  markAllSevenCompletedForDev,
  saveCachedAppSettings,
  saveUserProgress,
} from '../utils/storage';
import { joinStreaks } from '../utils/streak';
import { normalizeParashaKey } from './sefaria';

interface ProfileRow {
  id?: string;
  display_name?: string | null;
  avatar_url?: string | null;
  is_admin?: boolean | null;
  pearls_balance?: number | null;
  flames_balance?: number | null;
  current_streak?: number | null;
  longest_streak?: number | null;
  last_study_date?: string | null;
}

interface AppSettingsRow {
  id?: number;
  base_aliyah_pearls?: number | null;
  chest_bonus_pearls?: number | null;
  shabbat_safe_streak?: boolean | null;
  shabbat_note_pearls?: number | null;
  group_chest_pearls?: number | null;
  invite_pearls?: number | null;
}

interface AliyahProgressRow {
  id?: string;
  user_id?: string;
  parasha_key?: string;
  parasha_he?: string | null;
  aliyah_num?: number | null;
  aliyah_number?: number | null;
  step_number?: number | null;
  aliyah?: number | null;
  completed?: boolean | null;
  best_quiz_pearls?: number | null;
  base_claimed?: boolean | null;
  language?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
}

interface ParashaChestRow {
  id?: string;
  user_id?: string;
  parasha_key?: string;
  pearls_awarded?: number | null;
}

/**
 * Sends what was studied on this device and never reached the database, for example without
 * internet. The database counts the pearls from these rows, so without them the pearls would
 * stay on this device only.
 */
async function pushMissingProgress(userId: string, local: UserProgress): Promise<void> {
  if (!supabase) return;
  const [aliyot, chests] = await Promise.all([
    supabase
      .from('aliyah_progress')
      .select('parasha_key, aliyah_num, completed, best_quiz_pearls')
      .eq('user_id', userId),
    supabase.from('parasha_chests').select('parasha_key').eq('user_id', userId),
  ]);
  if (aliyot.error || chests.error) return;

  const saved = new Map(
    aliyot.data
      .filter((row) => row.completed)
      .map((row) => [`${row.parasha_key}:${row.aliyah_num}`, Number(row.best_quiz_pearls)])
  );
  // The database refuses any other form of a name, and with it the whole list
  const isKey = (key: string) => key === normalizeParashaKey(key);
  const missing = Object.entries(local.parashaProgress).flatMap(([parashaKey, steps]) =>
    ALL_SEVEN_STEPS.filter(
      (step) =>
        isKey(parashaKey) &&
        steps[step]?.completed &&
        getBestQuizPearls(steps[step]) > (saved.get(`${parashaKey}:${step}`) ?? -1)
    ).map((step) => ({
      user_id: userId,
      parasha_key: parashaKey,
      parasha_he: parashaKey,
      aliyah_num: step,
      completed: true,
      best_quiz_pearls: getBestQuizPearls(steps[step]),
      base_claimed: true,
      language: 'he',
    }))
  );
  if (missing.length > 0) {
    const { error } = await supabase
      .from('aliyah_progress')
      .upsert(missing, { onConflict: 'user_id,parasha_key,aliyah_num' });
    if (error) {
      console.error('pushMissingProgress error:', error.message);
      return;
    }
  }

  const opened = new Set(chests.data.map((row) => row.parasha_key));
  const missingChests = Object.keys(local.claimedChests).filter(
    (key) => local.claimedChests[key] && isKey(key) && !opened.has(key)
  );
  if (missingChests.length > 0) {
    await supabase
      .from('parasha_chests')
      .insert(missingChests.map((key) => ({ user_id: userId, parasha_key: key })));
  }
}

const SETTINGS_COLUMNS =
  'base_aliyah_pearls, chest_bonus_pearls, shabbat_safe_streak, shabbat_note_pearls, group_chest_pearls, invite_pearls';

/** Also remembers them on the device */
function keepSettings(settingsData: AppSettingsRow | null): AppSettingsConfig {
  // Without an answer, the last known amounts stay
  const known = loadCachedAppSettings();
  const settings: AppSettingsConfig = {
    baseAliyahPearls:
      typeof settingsData?.base_aliyah_pearls === 'number'
        ? settingsData.base_aliyah_pearls
        : known.baseAliyahPearls,
    chestBonusPearls:
      typeof settingsData?.chest_bonus_pearls === 'number'
        ? settingsData.chest_bonus_pearls
        : known.chestBonusPearls,
    shabbatSafeStreak:
      typeof settingsData?.shabbat_safe_streak === 'boolean'
        ? settingsData.shabbat_safe_streak
        : known.shabbatSafeStreak,
    shabbatNotePearls:
      typeof settingsData?.shabbat_note_pearls === 'number'
        ? settingsData.shabbat_note_pearls
        : known.shabbatNotePearls,
    groupChestPearls:
      typeof settingsData?.group_chest_pearls === 'number'
        ? settingsData.group_chest_pearls
        : known.groupChestPearls,
    invitePearls:
      typeof settingsData?.invite_pearls === 'number'
        ? settingsData.invite_pearls
        : known.invitePearls,
  };
  saveCachedAppSettings(settings);
  return settings;
}

/** For whoever is not signed in. The rest get them with their progress. */
export async function fetchAppSettings(): Promise<AppSettingsConfig> {
  if (!supabase) return DEFAULT_APP_SETTINGS;
  try {
    const { data } = await supabase
      .from('app_settings')
      .select(SETTINGS_COLUMNS)
      .eq('id', 1)
      .maybeSingle();
    return keepSettings(data as AppSettingsRow | null);
  } catch {
    return loadCachedAppSettings();
  }
}

/**
 * Fetches profiles (including is_admin and avatar_url), app_settings (id = 1),
 * aliyah_progress, and parasha_chests for the active normalized parasha_key,
 * reconciling cleanly with local offline cache.
 */
export async function fetchAndReconcileCloudState(options: {
  userId: string;
  fallbackDisplayName: string;
  parashaKey: string;
  localSnapshot: UserProgress;
}): Promise<{ progress: UserProgress; settings: AppSettingsConfig }> {
  const { userId, fallbackDisplayName, localSnapshot } = options;
  const normalizedKey = normalizeParashaKey(options.parashaKey);

  if (!supabase) {
    return {
      progress: localSnapshot,
      settings: DEFAULT_APP_SETTINGS,
    };
  }

  try {
    await pushMissingProgress(userId, localSnapshot);

    const [profileRes, settingsRes, aliyotRes, chestRes] = await Promise.all([
      supabase
        .from('profiles')
        .select(
          'id, display_name, avatar_url, is_admin, pearls_balance, flames_balance, current_streak, longest_streak, last_study_date'
        )
        .eq('id', userId)
        .maybeSingle(),
      supabase.from('app_settings').select(SETTINGS_COLUMNS).eq('id', 1).maybeSingle(),
      supabase
        .from('aliyah_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('parasha_key', normalizedKey),
      supabase
        .from('parasha_chests')
        .select('*')
        .eq('user_id', userId)
        .eq('parasha_key', normalizedKey)
        .maybeSingle(),
    ]);

    const settings = keepSettings((settingsRes.data ?? null) as AppSettingsRow | null);

    let profileData = (profileRes.data ?? null) as ProfileRow | null;

    if (!profileData && !profileRes.error) {
      const initialRow: ProfileRow = {
        id: userId,
        display_name: fallbackDisplayName,
        avatar_url: null,
        is_admin: false,
        pearls_balance: 0,
        flames_balance: 0,
        current_streak: 0,
        longest_streak: 0,
        last_study_date: null,
      };
      await supabase
        .from('profiles')
        .upsert(initialRow, { onConflict: 'id' });
      profileData = initialRow;
    }

    const existingLocalParasha =
      localSnapshot.parashaProgress[normalizedKey] ?? {};
    const mergedSteps: Record<number, StepCompletionRecord> = {
      ...existingLocalParasha,
    };

    const aliyahRows = (aliyotRes.data ?? []) as AliyahProgressRow[];
    for (const row of aliyahRows) {
      const stepNum = Number(
        row.aliyah_num ??
          row.aliyah_number ??
          row.step_number ??
          row.aliyah ??
          0
      );
      if (stepNum < 1 || stepNum > 7) continue;

      const localRec = existingLocalParasha[stepNum];
      const cloudBest = Math.min(
        3,
        Math.max(0, Number(row.best_quiz_pearls ?? 0))
      );
      const localBest = getBestQuizPearls(localRec);

      mergedSteps[stepNum] = {
        completed: Boolean(row.completed) || Boolean(localRec?.completed),
        bestQuizPearls: Math.max(cloudBest, localBest),
        baseClaimed:
          Boolean(row.base_claimed ?? row.completed) ||
          Boolean(localRec?.baseClaimed),
        completedAt:
          row.updated_at ??
          row.created_at ??
          localRec?.completedAt ??
          new Date().toISOString(),
      };
    }

    const chestRow = (chestRes.data ?? null) as ParashaChestRow | null;
    const isChestClaimed =
      Boolean(chestRow) || Boolean(localSnapshot.claimedChests[normalizedKey]);

    // Studied on this device without a connection, after the last day the cloud knows of:
    // the streak here is the right one, and it is sent now
    const cloudStudyDate = profileData?.last_study_date ?? null;
    const isStreakAhead =
      profileData !== null &&
      localSnapshot.lastStudyDate !== null &&
      localSnapshot.lastStudyDate > (cloudStudyDate ?? '');
    // A phone that is new to this account knows only its own days, so the two are joined
    const cloudStreak = profileData?.current_streak ?? 0;
    const currentStreak = isStreakAhead
      ? joinStreaks(
          {
            streak: cloudStreak,
            longestStreak: cloudStreak,
            flamesBalance: 0,
            lastStudyDate: cloudStudyDate,
          },
          localSnapshot,
          settings.shabbatSafeStreak
        ).streak
      : profileData
        ? cloudStreak
        : localSnapshot.streak;
    const longestStreak = Math.max(
      typeof profileData?.longest_streak === 'number'
        ? profileData.longest_streak
        : localSnapshot.longestStreak,
      currentStreak
    );
    const flamesBalance =
      typeof profileData?.flames_balance === 'number' && !isStreakAhead
        ? profileData.flames_balance
        : Math.max(localSnapshot.flamesBalance, profileData?.flames_balance ?? 0);
    const lastStudyDate = isStreakAhead
      ? localSnapshot.lastStudyDate
      : cloudStudyDate ?? localSnapshot.lastStudyDate;
    if (isStreakAhead) {
      const { error } = await supabase
        .from('profiles')
        .update({
          flames_balance: flamesBalance,
          current_streak: currentStreak,
          longest_streak: longestStreak,
          last_study_date: lastStudyDate,
        })
        .eq('id', userId);
      if (error) console.error('fetchAndReconcileCloudState streak error:', error.message);
    }
    const pearlsBalance =
      typeof profileData?.pearls_balance === 'number'
        ? Math.max(profileData.pearls_balance, localSnapshot.pearls)
        : localSnapshot.pearls;
    const displayName =
      profileData?.display_name?.trim() ||
      // Without an answer: the name this device knows, which the user may have chosen
      localSnapshot.displayName ||
      fallbackDisplayName;
    const avatarUrl =
      profileData && 'avatar_url' in profileData
        ? profileData.avatar_url?.trim() || null
        : localSnapshot.avatarUrl;
    const isAdmin = Boolean(profileData?.is_admin);

    const reconciled: UserProgress = {
      ...localSnapshot,
      displayName,
      avatarUrl,
      isAdmin,
      streak: currentStreak,
      longestStreak,
      flamesBalance,
      pearls: pearlsBalance,
      lastStudyDate,
      parashaProgress: {
        ...localSnapshot.parashaProgress,
        [normalizedKey]: mergedSteps,
      },
      claimedChests: {
        ...localSnapshot.claimedChests,
        ...(isChestClaimed ? { [normalizedKey]: true } : {}),
      },
    };

    saveUserProgress(reconciled, userId);
    return { progress: reconciled, settings };
  } catch {
    return { progress: localSnapshot, settings: loadCachedAppSettings() };
  }
}

/**
 * Fetches user completion counts (X/7) and chest status across multiple Parashiot
 * for the Past Parasha Archive modal.
 */
export async function fetchArchiveProgressSummaries(options: {
  userId: string | null;
  parashaKeys: string[];
  localSnapshot: UserProgress;
}): Promise<Record<string, ParashaProgressSummary>> {
  const { userId, parashaKeys, localSnapshot } = options;
  const normalizedKeys = Array.from(
    new Set(parashaKeys.map((k) => normalizeParashaKey(k)))
  );

  const summaryMap: Record<string, ParashaProgressSummary> = {};

  for (const key of normalizedKeys) {
    const localSteps = localSnapshot.parashaProgress[key] ?? {};
    const localCount = ALL_SEVEN_STEPS.filter((s) =>
      Boolean(localSteps[s]?.completed)
    ).length;
    summaryMap[key] = {
      completedCount: localCount,
      chestClaimed: Boolean(localSnapshot.claimedChests[key]),
    };
  }

  if (!supabase || !userId || normalizedKeys.length === 0) {
    return summaryMap;
  }

  try {
    const [aliyotRes, chestsRes] = await Promise.all([
      supabase
        .from('aliyah_progress')
        .select('parasha_key, aliyah_num, completed')
        .eq('user_id', userId)
        .in('parasha_key', normalizedKeys),
      supabase
        .from('parasha_chests')
        .select('parasha_key')
        .eq('user_id', userId)
        .in('parasha_key', normalizedKeys),
    ]);

    const donePerParasha = new Map<string, Set<number>>();
    for (const key of normalizedKeys) {
      const localSet = new Set<number>();
      const localSteps = localSnapshot.parashaProgress[key] ?? {};
      for (const s of ALL_SEVEN_STEPS) {
        if (localSteps[s]?.completed) localSet.add(s);
      }
      donePerParasha.set(key, localSet);
    }

    for (const row of (aliyotRes.data ?? []) as AliyahProgressRow[]) {
      const key = row.parasha_key ? normalizeParashaKey(row.parasha_key) : '';
      const num = Number(row.aliyah_num ?? 0);
      if (row.completed && key && num >= 1 && num <= 7) {
        if (!donePerParasha.has(key)) {
          donePerParasha.set(key, new Set());
        }
        donePerParasha.get(key)?.add(num);
      }
    }

    const claimedKeys = new Set<string>();
    for (const row of (chestsRes.data ?? []) as ParashaChestRow[]) {
      if (row.parasha_key) {
        claimedKeys.add(normalizeParashaKey(row.parasha_key));
      }
    }

    for (const key of normalizedKeys) {
      summaryMap[key] = {
        completedCount: donePerParasha.get(key)?.size ?? 0,
        chestClaimed:
          claimedKeys.has(key) || Boolean(localSnapshot.claimedChests[key]),
      };
    }

    return summaryMap;
  } catch {
    return summaryMap;
  }
}

export async function syncAliyahCompletionToCloud(options: {
  userId: string;
  parashaKey: string;
  parashaHe?: string;
  stepNumber: StepNumber;
  evaluation: CompletionEvaluation;
  nextProgress: UserProgress;
}): Promise<void> {
  if (!supabase) return;

  const { userId, stepNumber, evaluation, nextProgress } = options;
  const normalizedKey = normalizeParashaKey(options.parashaKey);
  const resolvedParashaHe = options.parashaHe?.trim() || normalizedKey;

  try {
    if (evaluation.outcome === 'first-completion') {
      const { error } = await supabase.from('aliyah_progress').upsert(
        {
          user_id: userId,
          parasha_key: normalizedKey,
          parasha_he: resolvedParashaHe,
          aliyah_num: stepNumber,
          completed: true,
          best_quiz_pearls: evaluation.newBestQuizPearls,
          base_claimed: true,
          language: 'he',
        },
        { onConflict: 'user_id,parasha_key,aliyah_num' }
      );
      if (error) {
        console.error('syncAliyahCompletionToCloud upsert error:', error.message);
      }
    } else if (evaluation.outcome === 'replay-improved') {
      const { error } = await supabase
        .from('aliyah_progress')
        .update({ best_quiz_pearls: evaluation.newBestQuizPearls })
        .eq('user_id', userId)
        .eq('parasha_key', normalizedKey)
        .eq('aliyah_num', stepNumber);
      if (error) {
        console.error('syncAliyahCompletionToCloud update error:', error.message);
      }
    }

    if (evaluation.totalPearlsAwarded > 0 || evaluation.earnedFlameToday) {
      const { error: profileErr } = await supabase
        .from('profiles')
        .update({
          pearls_balance: nextProgress.pearls,
          flames_balance: nextProgress.flamesBalance,
          current_streak: nextProgress.streak,
          longest_streak: nextProgress.longestStreak,
          last_study_date: nextProgress.lastStudyDate,
        })
        .eq('id', userId);
      if (profileErr) {
        console.error(
          'syncAliyahCompletionToCloud profile update error:',
          profileErr.message
        );
      }
    }
  } catch (err) {
    console.error('syncAliyahCompletionToCloud exception:', err);
  }
}

export async function syncParashaChestClaimToCloud(options: {
  userId: string;
  parashaKey: string;
  pearlsAwarded: number;
  nextPearlsBalance: number;
}): Promise<void> {
  if (!supabase) return;

  const { userId, pearlsAwarded, nextPearlsBalance } = options;
  const normalizedKey = normalizeParashaKey(options.parashaKey);

  try {
    const { error: insertError } = await supabase
      .from('parasha_chests')
      .insert({
        user_id: userId,
        parasha_key: normalizedKey,
        pearls_awarded: pearlsAwarded,
      });

    if (insertError && insertError.code === '23505') {
      return;
    }

    if (insertError) {
      console.error(
        'syncParashaChestClaimToCloud insert error:',
        insertError.message
      );
      return;
    }

    await supabase
      .from('profiles')
      .update({ pearls_balance: nextPearlsBalance })
      .eq('id', userId);
  } catch {
    // Local cache preserves claimed state when offline
  }
}

/**
 * Deletes the photos in the user's own folder in Storage, and with them any that were
 * left by an earlier attempt. False when a photo may still be there.
 */
async function deleteStoredAvatars(userId: string, keepPath?: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const bucket = supabase.storage.from('avatars');
    const { data: files, error } = await bucket.list(userId, { limit: 1000 });
    if (error) throw error;
    const paths = files.map((file) => `${userId}/${file.name}`).filter((path) => path !== keepPath);
    if (paths.length === 0) return true;
    const { data: deleted, error: deleteErr } = await bucket.remove(paths);
    if (deleteErr) throw deleteErr;
    // What the user may not delete is left out of the answer, without an error
    return deleted.length === paths.length;
  } catch (err) {
    console.error('deleteStoredAvatars error:', err);
    return false;
  }
}

/**
 * Compresses any camera photo client-side into a 256x256 WebP (<150KB),
 * uploads to Supabase Storage bucket `avatars` under an ASCII-safe path,
 * saves the public URL to `profiles.avatar_url`, and deletes the photo it replaced.
 */
export async function uploadUserAvatarToCloud(options: {
  userId: string;
  file: File;
}): Promise<{ ok: boolean; avatarUrl?: string }> {
  if (!supabase) return { ok: false };

  try {
    const compressed = await compressAvatarImage(options.file, options.userId);

    const { error: uploadErr } = await supabase.storage
      .from('avatars')
      .upload(compressed.storagePath, compressed.blob, {
        contentType: compressed.contentType,
        upsert: true,
        // Not longer: a photo that was deleted would stay in the browsers that saw it
        cacheControl: '3600',
      });

    if (uploadErr) {
      console.error('uploadUserAvatarToCloud storage error:', uploadErr.message);
      return { ok: false };
    }

    const { data: pubData } = supabase.storage
      .from('avatars')
      .getPublicUrl(compressed.storagePath);

    const publicUrl = pubData.publicUrl;
    if (!publicUrl) {
      return { ok: false };
    }

    const { error: profileErr } = await supabase
      .from('profiles')
      .update({ avatar_url: publicUrl })
      .eq('id', options.userId);

    if (profileErr) {
      console.error('uploadUserAvatarToCloud profile error:', profileErr.message);
      return { ok: false };
    }

    // The new photo is already in place. If this fails, the next change deletes both.
    await deleteStoredAvatars(options.userId, compressed.storagePath);
    return { ok: true, avatarUrl: publicUrl };
  } catch (err) {
    console.error('uploadUserAvatarToCloud exception:', err);
    return { ok: false };
  }
}

/** Saves the name the group sees. Returns it as it was saved, or null when it was not. */
export async function updateDisplayNameInCloud(
  userId: string,
  name: string
): Promise<string | null> {
  if (!supabase) return null;
  try {
    // Asks for the row back: without it, an update that changed nothing looks like a success
    const { data, error } = await supabase
      .from('profiles')
      .update({ display_name: name })
      .eq('id', userId)
      .select('display_name')
      .single();
    if (error) {
      console.error('updateDisplayNameInCloud error:', error.message);
      return null;
    }
    return data.display_name;
  } catch (err) {
    console.error('updateDisplayNameInCloud exception:', err);
    return null;
  }
}

/** Deletes the photo itself first, so that success always means it is gone */
export async function removeUserAvatarInCloud(userId: string): Promise<boolean> {
  if (!supabase) return false;
  if (!(await deleteStoredAvatars(userId))) return false;
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ avatar_url: null })
      .eq('id', userId);
    if (error) {
      console.error('removeUserAvatarInCloud error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('removeUserAvatarInCloud exception:', err);
    return false;
  }
}

/**
 * Admin Tab 1: Updates app_settings (id = 1) including all pearl amounts.
 */
export async function updateAppSettingsInCloud(
  nextSettings: AppSettingsConfig
): Promise<boolean> {
  if (!supabase) return false;

  try {
    const { error } = await supabase
      .from('app_settings')
      .upsert(
        {
          id: 1,
          base_aliyah_pearls: nextSettings.baseAliyahPearls,
          chest_bonus_pearls: nextSettings.chestBonusPearls,
          shabbat_safe_streak: nextSettings.shabbatSafeStreak,
          shabbat_note_pearls: nextSettings.shabbatNotePearls,
          group_chest_pearls: nextSettings.groupChestPearls,
          invite_pearls: nextSettings.invitePearls,
        },
        { onConflict: 'id' }
      );

    if (error) {
      console.error('updateAppSettingsInCloud error:', error.message);
      return false;
    }
    saveCachedAppSettings(nextSettings);
    return true;
  } catch (err) {
    console.error('updateAppSettingsInCloud exception:', err);
    return false;
  }
}

/**
 * Admin Tab 3: Marks all 7 aliyot completed ONLY for the admin's own user_id & active parasha_key
 * (without claiming the chest, and clearing any prior chest claim on this parasha so treasure can be tested).
 */
export async function adminMarkSevenAliyotInCloud(options: {
  userId: string;
  parashaKey: string;
  parashaHe?: string;
  currentProgress: UserProgress;
}): Promise<{ ok: boolean; nextProgress: UserProgress }> {
  const { userId, currentProgress } = options;
  const normalizedKey = normalizeParashaKey(options.parashaKey);
  const resolvedParashaHe = options.parashaHe?.trim() || normalizedKey;

  if (!supabase) {
    return { ok: false, nextProgress: currentProgress };
  }

  try {
    const rowsToUpsert = ALL_SEVEN_STEPS.map((stepNum) => ({
      user_id: userId,
      parasha_key: normalizedKey,
      parasha_he: resolvedParashaHe,
      aliyah_num: stepNum,
      completed: true,
      best_quiz_pearls: 3,
      base_claimed: true,
      language: 'he',
    }));

    const [upsertRes, delChestRes] = await Promise.all([
      supabase
        .from('aliyah_progress')
        .upsert(rowsToUpsert, {
          onConflict: 'user_id,parasha_key,aliyah_num',
        }),
      supabase
        .from('parasha_chests')
        .delete()
        .eq('user_id', userId)
        .eq('parasha_key', normalizedKey),
    ]);

    if (upsertRes.error) {
      console.error(
        'adminMarkSevenAliyotInCloud upsert error:',
        upsertRes.error.message
      );
      return { ok: false, nextProgress: currentProgress };
    }

    if (delChestRes.error) {
      console.error(
        'adminMarkSevenAliyotInCloud delete chest error:',
        delChestRes.error.message
      );
    }

    const updatedLocal = markAllSevenCompletedForDev(
      currentProgress,
      normalizedKey,
      userId
    );
    return { ok: true, nextProgress: updatedLocal };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('adminMarkSevenAliyotInCloud exception:', message);
    return { ok: false, nextProgress: currentProgress };
  }
}

/**
 * Admin Tab 3: Deletes ONLY the admin's own aliyah_progress & parasha_chests rows
 * for the currently active parasha_key.
 */
export async function adminResetParashaInCloud(options: {
  userId: string;
  parashaKey: string;
  currentProgress: UserProgress;
}): Promise<{ ok: boolean; nextProgress: UserProgress }> {
  const { userId, currentProgress } = options;
  const normalizedKey = normalizeParashaKey(options.parashaKey);

  if (!supabase) {
    return { ok: false, nextProgress: currentProgress };
  }

  try {
    const [delAliyot, delChest] = await Promise.all([
      supabase
        .from('aliyah_progress')
        .delete()
        .eq('user_id', userId)
        .eq('parasha_key', normalizedKey),
      supabase
        .from('parasha_chests')
        .delete()
        .eq('user_id', userId)
        .eq('parasha_key', normalizedKey),
    ]);

    if (delAliyot.error) {
      console.error(
        'adminResetParashaInCloud delete aliyot error:',
        delAliyot.error.message
      );
      return { ok: false, nextProgress: currentProgress };
    }
    if (delChest.error) {
      console.error(
        'adminResetParashaInCloud delete chest error:',
        delChest.error.message
      );
      return { ok: false, nextProgress: currentProgress };
    }

    const updatedLocal = clearSingleParashaLocally(
      currentProgress,
      normalizedKey,
      userId
    );
    return { ok: true, nextProgress: updatedLocal };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('adminResetParashaInCloud exception:', message);
    return { ok: false, nextProgress: currentProgress };
  }
}
