import { HE, mapChavuraErrorToHebrew } from '../i18n/he';
import { supabase } from '../lib/supabase';
import type {
  AdminChavuraSummary,
  AdminShabbatNoteSummary,
  ChavuraInfo,
  ChavuraInteractionType,
  ChavuraMemberStanding,
  ChavuraRole,
  ChavuraWeeklyDashboard,
  IncomingChavuraInteraction,
  ShabbatNoteItem,
} from '../types';
import { getTodayIsraelDate } from '../utils/streak';
import { normalizeParashaKey } from './sefaria';

const PENDING_JOIN_CODE_KEY = 'pending_join_code';

export function sanitizeInviteCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

/**
 * Checks window.location.search on boot for `?join=CODE`,
 * saves cleaned uppercase code to localStorage (`pending_join_code`),
 * and strips `?join` and `?by` cleanly via window.history.replaceState.
 */
export function capturePendingJoinCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const url = new URL(window.location.href);
    const rawJoin = url.searchParams.get('join');
    if (rawJoin || url.searchParams.has('by')) {
      const cleaned = sanitizeInviteCode(rawJoin ?? '');
      url.searchParams.delete('join');
      url.searchParams.delete('by');
      const nextSearch = url.searchParams.toString();
      const cleanHref = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash}`;
      window.history.replaceState({}, '', cleanHref);

      if (cleaned.length >= 4) {
        localStorage.setItem(PENDING_JOIN_CODE_KEY, cleaned);
        return cleaned;
      }
    }
    return getPendingJoinCode();
  } catch {
    return getPendingJoinCode();
  }
}

export function getPendingJoinCode(): string | null {
  try {
    const val = localStorage.getItem(PENDING_JOIN_CODE_KEY);
    return val ? sanitizeInviteCode(val) || null : null;
  } catch {
    return null;
  }
}

export function clearPendingJoinCode(): void {
  try {
    localStorage.removeItem(PENDING_JOIN_CODE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function mapRawChavuraInfo(raw: Record<string, unknown> | null): ChavuraInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id : '';
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const inviteCode =
    typeof raw.invite_code === 'string'
      ? raw.invite_code.trim().toUpperCase()
      : '';
  if (!id || !name) return null;

  return {
    id,
    name,
    inviteCode,
    dedication:
      typeof raw.dedication === 'string' && raw.dedication.trim()
        ? raw.dedication.trim()
        : null,
    studyTime:
      typeof raw.study_time === 'string' && raw.study_time.trim()
        ? raw.study_time.trim().slice(0, 5)
        : null,
    createdBy: typeof raw.created_by === 'string' ? raw.created_by : '',
    maxMembers:
      typeof raw.max_members === 'number' && raw.max_members > 0
        ? raw.max_members
        : 10,
  };
}

/** `null` only when the user has no chavura. Throws when it could not be loaded. */
export async function fetchMyChavuraMembership(userId: string): Promise<{
  chavura: ChavuraInfo;
  myRole: ChavuraRole;
} | null> {
  if (!supabase || !userId) return null;

  const { data, error } = await supabase
    .from('chavura_members')
    .select(
      'role, chavura_id, chavurot(id, name, invite_code, dedication, study_time, created_by, max_members)'
    )
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error(`fetchMyChavuraMembership: ${error.message}`);
  if (!data) return null;

  const record = data as Record<string, unknown>;
  const rawGroup = Array.isArray(record.chavurot)
    ? (record.chavurot[0] as Record<string, unknown> | undefined) ?? null
    : (record.chavurot as Record<string, unknown> | null);

  const chavura = mapRawChavuraInfo(rawGroup);
  if (!chavura) throw new Error('fetchMyChavuraMembership: the chavura is missing');

  const myRole: ChavuraRole =
    record.role === 'leader' || chavura.createdBy === userId
      ? 'leader'
      : 'member';

  return { chavura, myRole };
}

export async function joinChavuraByCode(rawCode: string): Promise<
  | { ok: true; chavura: ChavuraInfo | null }
  | { ok: false; rawCode: string; errorMessage: string }
> {
  const code = sanitizeInviteCode(rawCode);
  if (code.length < 4) {
    return {
      ok: false,
      rawCode: 'INVALID_CODE',
      errorMessage: HE.chavura.errors.invalidCode,
    };
  }
  if (!supabase) {
    return {
      ok: false,
      rawCode: 'NO_CLIENT',
      errorMessage: HE.chavura.errors.generic,
    };
  }

  try {
    const { data, error } = await supabase.rpc('join_chavura_by_code', {
      p_code: code,
    });

    if (error) {
      console.error('join_chavura_by_code error:', error.message);
      return {
        ok: false,
        rawCode: error.message,
        errorMessage: mapChavuraErrorToHebrew(
          `${error.code ?? ''} ${error.message}`
        ),
      };
    }

    const row = Array.isArray(data)
      ? (data[0] as Record<string, unknown> | undefined) ?? null
      : (data as Record<string, unknown> | null);

    return {
      ok: true,
      chavura: mapRawChavuraInfo(row),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('join_chavura_by_code exception:', msg);
    return {
      ok: false,
      rawCode: msg,
      errorMessage: mapChavuraErrorToHebrew(msg),
    };
  }
}

export async function createChavuraInCloud(input: {
  name: string;
  dedication?: string;
  studyTime?: string;
}): Promise<
  | { ok: true; chavura: ChavuraInfo | null }
  | { ok: false; errorMessage: string }
> {
  const trimmedName = input.name.trim();
  if (trimmedName.length < 2 || trimmedName.length > 40) {
    return {
      ok: false,
      errorMessage: HE.chavura.errors.invalidGroupName,
    };
  }
  if (!supabase) {
    return { ok: false, errorMessage: HE.chavura.errors.generic };
  }

  try {
    const { data, error } = await supabase.rpc('create_chavura', {
      p_name: trimmedName,
      p_dedication: input.dedication?.trim() || null,
      p_study_time: input.studyTime?.trim() || null,
    });

    if (error) {
      console.error('create_chavura error:', error.message);
      return {
        ok: false,
        errorMessage: mapChavuraErrorToHebrew(
          `${error.code ?? ''} ${error.message}`
        ),
      };
    }

    const row = Array.isArray(data)
      ? (data[0] as Record<string, unknown> | undefined) ?? null
      : (data as Record<string, unknown> | null);

    return {
      ok: true,
      chavura: mapRawChavuraInfo(row),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('create_chavura exception:', msg);
    return {
      ok: false,
      errorMessage: mapChavuraErrorToHebrew(msg),
    };
  }
}

export async function updateChavuraDetailsInCloud(input: {
  chavuraId: string;
  name: string;
  dedication?: string;
  studyTime?: string;
}): Promise<boolean> {
  if (!supabase) return false;
  const trimmedName = input.name.trim();
  if (trimmedName.length < 2 || trimmedName.length > 40) return false;

  try {
    const { error } = await supabase
      .from('chavurot')
      .update({
        name: trimmedName,
        dedication: input.dedication?.trim() || null,
        study_time: input.studyTime?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', input.chavuraId);

    if (error) {
      console.error('updateChavuraDetailsInCloud error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('updateChavuraDetailsInCloud exception:', err);
    return false;
  }
}

export async function leaveChavuraInCloud(chavuraId: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.rpc('leave_chavura', {
      p_chavura_id: chavuraId,
    });
    if (error) {
      console.error('leave_chavura error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('leave_chavura exception:', err);
    return false;
  }
}

/** `null` only when the user has no chavura. Throws when it could not be loaded. */
export async function fetchChavuraWeeklyDashboard(options: {
  userId: string;
  parashaKey: string;
  fallbackGroupChestPearls: number;
  todayIsrael?: string;
}): Promise<ChavuraWeeklyDashboard | null> {
  if (!supabase) return null;
  const membership = await fetchMyChavuraMembership(options.userId);
  if (!membership) return null;

  const { chavura, myRole } = membership;
  const normalizedKey = normalizeParashaKey(options.parashaKey);
  const todayIsrael = options.todayIsrael ?? getTodayIsraelDate();

  try {
    const [rpcRes, rosterRes, chestClaimRes] = await Promise.all([
      supabase.rpc('get_chavura_weekly_dashboard', {
        p_chavura_id: chavura.id,
        p_parasha_key: normalizedKey,
        p_today_israel: todayIsrael,
      }),
      supabase
        .from('chavura_members')
        .select('user_id, role, profiles(id, display_name, avatar_url)')
        .eq('chavura_id', chavura.id),
      supabase
        .from('chavura_chest_claims')
        .select('id')
        .eq('chavura_id', chavura.id)
        .eq('user_id', options.userId)
        .eq('parasha_key', normalizedKey)
        .maybeSingle(),
    ]);

    if (rpcRes.error) {
      throw new Error(`get_chavura_weekly_dashboard: ${rpcRes.error.message}`);
    }

    const rosterMap = new Map<
      string,
      { displayName: string; avatarUrl: string | null; role: ChavuraRole }
    >();

    for (const r of (rosterRes.data ?? []) as Record<string, unknown>[]) {
      const uid = typeof r.user_id === 'string' ? r.user_id : '';
      if (!uid) continue;
      const prof = Array.isArray(r.profiles)
        ? (r.profiles[0] as Record<string, unknown> | undefined)
        : (r.profiles as Record<string, unknown> | null);

      rosterMap.set(uid, {
        displayName:
          (typeof prof?.display_name === 'string' && prof.display_name.trim()) ||
          HE.account.defaultReaderName,
        avatarUrl:
          typeof prof?.avatar_url === 'string' && prof.avatar_url.trim()
            ? prof.avatar_url.trim()
            : null,
        role:
          r.role === 'leader' || chavura.createdBy === uid
            ? 'leader'
            : 'member',
      });
    }

    const payload = (rpcRes.data ?? {}) as Record<string, unknown>;
    const rawMembers = Array.isArray(payload.members)
      ? (payload.members as Record<string, unknown>[])
      : Array.isArray(payload.standings)
      ? (payload.standings as Record<string, unknown>[])
      : [];

    const seenUsers = new Set<string>();
    const members: ChavuraMemberStanding[] = [];

    for (const m of rawMembers) {
      const uid =
        typeof m.user_id === 'string'
          ? m.user_id
          : typeof m.id === 'string'
          ? m.id
          : '';
      if (!uid || seenUsers.has(uid)) continue;
      seenUsers.add(uid);

      const rosterEntry = rosterMap.get(uid);
      const displayName =
        (typeof m.display_name === 'string' && m.display_name.trim()) ||
        rosterEntry?.displayName ||
        HE.account.defaultReaderName;
      const avatarUrl =
        (typeof m.avatar_url === 'string' && m.avatar_url.trim()) ||
        rosterEntry?.avatarUrl ||
        null;
      const role: ChavuraRole =
        m.role === 'leader' ||
        rosterEntry?.role === 'leader' ||
        chavura.createdBy === uid
          ? 'leader'
          : 'member';

      const weeklyPearls = Number(
        m.weekly_pearls ?? m.pearls_this_week ?? m.pearls ?? 0
      );
      const weeklyAliyotCount = Number(
        m.weekly_aliyot_count ??
          m.weekly_aliyot ??
          m.aliyot_completed ??
          m.aliyot_count ??
          0
      );
      const studiedToday = Boolean(
        m.studied_today ?? m.has_studied_today ?? false
      );

      members.push({
        userId: uid,
        displayName,
        avatarUrl,
        role,
        weeklyPearls: Number.isFinite(weeklyPearls) ? weeklyPearls : 0,
        weeklyAliyotCount: Number.isFinite(weeklyAliyotCount)
          ? weeklyAliyotCount
          : 0,
        studiedToday,
      });
    }

    // Ensure every roster member appears even if RPC omitted zero-activity members
    for (const [uid, entry] of rosterMap.entries()) {
      if (seenUsers.has(uid)) continue;
      members.push({
        userId: uid,
        displayName: entry.displayName,
        avatarUrl: entry.avatarUrl,
        role: entry.role,
        weeklyPearls: 0,
        weeklyAliyotCount: 0,
        studiedToday: false,
      });
    }

    // Strict dignified ranking: sort by weekly_pearls DESC
    members.sort((a, b) => {
      if (b.weeklyPearls !== a.weeklyPearls) {
        return b.weeklyPearls - a.weeklyPearls;
      }
      return b.weeklyAliyotCount - a.weeklyAliyotCount;
    });

    const computedTotalAliyot = members.reduce(
      (sum, m) => sum + m.weeklyAliyotCount,
      0
    );
    const totalAliyotCompleted = Number(
      payload.total_aliyot_completed ??
        payload.completed_aliyot ??
        computedTotalAliyot
    );
    const defaultTarget = Math.max(7, members.length * 5);
    const targetAliyot = Math.max(
      1,
      Number(
        payload.target_aliyot ?? payload.goal_aliyot ?? defaultTarget
      )
    );

    const myStanding = members.find((m) => m.userId === options.userId);
    const myWeeklyAliyotCount = Number(
      payload.my_weekly_aliyot_count ??
        payload.my_aliyot_count ??
        myStanding?.weeklyAliyotCount ??
        0
    );

    const myChestClaimed =
      Boolean(payload.my_chest_claimed ?? payload.chest_claimed) ||
      Boolean(chestClaimRes.data);

    const groupChestPearls = Number(
      payload.group_chest_pearls ?? options.fallbackGroupChestPearls
    );

    return {
      chavura,
      myRole,
      totalAliyotCompleted: Number.isFinite(totalAliyotCompleted)
        ? totalAliyotCompleted
        : 0,
      targetAliyot: Number.isFinite(targetAliyot)
        ? targetAliyot
        : defaultTarget,
      myWeeklyAliyotCount: Number.isFinite(myWeeklyAliyotCount)
        ? myWeeklyAliyotCount
        : 0,
      myChestClaimed,
      groupChestPearls:
        Number.isFinite(groupChestPearls) && groupChestPearls > 0
          ? groupChestPearls
          : options.fallbackGroupChestPearls,
      members,
    };
  } catch (err) {
    console.error('fetchChavuraWeeklyDashboard exception:', err);
    throw err;
  }
}

export async function claimChavuraChestInCloud(options: {
  userId: string;
  chavuraId: string;
  parashaKey: string;
  expectedBonusPearls: number;
  prevPearlsBalance: number;
}): Promise<{
  ok: boolean;
  pearlsAwarded: number;
  nextPearlsBalance: number;
}> {
  if (!supabase) {
    return {
      ok: false,
      pearlsAwarded: 0,
      nextPearlsBalance: options.prevPearlsBalance,
    };
  }

  const normalizedKey = normalizeParashaKey(options.parashaKey);

  try {
    const { data, error } = await supabase.rpc('claim_chavura_chest', {
      p_chavura_id: options.chavuraId,
      p_parasha_key: normalizedKey,
    });

    if (error) {
      console.error('claim_chavura_chest error:', error.message);
      return {
        ok: false,
        pearlsAwarded: 0,
        nextPearlsBalance: options.prevPearlsBalance,
      };
    }

    let rpcAwarded = options.expectedBonusPearls;
    // 0: this parasha's treasure was already received
    if (typeof data === 'number') {
      rpcAwarded = data;
    } else if (data && typeof data === 'object') {
      const obj = data as Record<string, unknown>;
      if (typeof obj.pearls_awarded === 'number' && obj.pearls_awarded > 0) {
        rpcAwarded = obj.pearls_awarded;
      }
    }

    // Fetch authoritative pearls_balance from profiles after server-side RPC claim
    const { data: profData } = await supabase
      .from('profiles')
      .select('pearls_balance')
      .eq('id', options.userId)
      .maybeSingle();

    const cloudPearls = (profData as { pearls_balance?: number } | null)
      ?.pearls_balance;
    const nextPearlsBalance =
      typeof cloudPearls === 'number' &&
      cloudPearls >= options.prevPearlsBalance
        ? cloudPearls
        : options.prevPearlsBalance + rpcAwarded;

    return {
      ok: true,
      pearlsAwarded: rpcAwarded,
      nextPearlsBalance,
    };
  } catch (err) {
    console.error('claim_chavura_chest exception:', err);
    return {
      ok: false,
      pearlsAwarded: 0,
      nextPearlsBalance: options.prevPearlsBalance,
    };
  }
}

export async function fetchProfileSummaryById(userId: string): Promise<{
  displayName: string;
  avatarUrl: string | null;
}> {
  const fallback = {
    displayName: HE.account.defaultReaderName,
    avatarUrl: null as string | null,
  };
  if (!supabase || !userId) return fallback;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('display_name, avatar_url')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return fallback;
    const row = data as Record<string, unknown>;
    return {
      displayName:
        (typeof row.display_name === 'string' && row.display_name.trim()) ||
        HE.account.defaultReaderName,
      avatarUrl:
        typeof row.avatar_url === 'string' && row.avatar_url.trim()
          ? row.avatar_url.trim()
          : null,
    };
  } catch {
    return fallback;
  }
}

export async function fetchUnreadIncomingInteractions(
  userId: string
): Promise<IncomingChavuraInteraction[]> {
  if (!supabase || !userId) return [];

  try {
    const { data, error } = await supabase
      .from('chavura_interactions')
      .select(
        'id, chavura_id, from_user_id, interaction_type, created_at, sender:profiles!from_user_id(display_name, avatar_url)'
      )
      .eq('to_user_id', userId)
      .eq('seen', false)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      console.error('fetchUnreadIncomingInteractions error:', error.message);
      return [];
    }

    const items: IncomingChavuraInteraction[] = [];
    for (const raw of (data ?? []) as Record<string, unknown>[]) {
      const id = typeof raw.id === 'string' ? raw.id : '';
      const chavuraId =
        typeof raw.chavura_id === 'string' ? raw.chavura_id : '';
      const fromUserId =
        typeof raw.from_user_id === 'string' ? raw.from_user_id : '';
      const iType: ChavuraInteractionType =
        raw.interaction_type === 'nudge' ? 'nudge' : 'encourage';

      const senderObj = Array.isArray(raw.sender)
        ? (raw.sender[0] as Record<string, unknown> | undefined)
        : (raw.sender as Record<string, unknown> | null);

      const senderName =
        (typeof senderObj?.display_name === 'string' &&
          senderObj.display_name.trim()) ||
        HE.account.defaultReaderName;
      const senderAvatarUrl =
        typeof senderObj?.avatar_url === 'string' &&
        senderObj.avatar_url.trim()
          ? senderObj.avatar_url.trim()
          : null;

      if (id && fromUserId) {
        items.push({
          id,
          chavuraId,
          fromUserId,
          senderName,
          senderAvatarUrl,
          interactionType: iType,
          createdAt:
            typeof raw.created_at === 'string'
              ? raw.created_at
              : new Date().toISOString(),
        });
      }
    }

    return items;
  } catch (err) {
    console.error('fetchUnreadIncomingInteractions exception:', err);
    return [];
  }
}

export async function dismissIncomingInteractionsInCloud(
  interactionIds: string[]
): Promise<void> {
  if (!supabase || interactionIds.length === 0) return;

  try {
    const { error } = await supabase
      .from('chavura_interactions')
      .update({ seen: true })
      .in('id', interactionIds);
    if (error) {
      console.error('dismissIncomingInteractionsInCloud error:', error.message);
    }
  } catch (err) {
    console.error('dismissIncomingInteractionsInCloud exception:', err);
  }
}

export async function fetchTodaySentInteractions(options: {
  chavuraId: string;
  fromUserId: string;
  todayIsrael?: string;
}): Promise<Set<string>> {
  const sentKeys = new Set<string>();
  if (!supabase) return sentKeys;

  const today = options.todayIsrael ?? getTodayIsraelDate();
  try {
    const { data, error } = await supabase
      .from('chavura_interactions')
      .select('to_user_id, interaction_type')
      .eq('chavura_id', options.chavuraId)
      .eq('from_user_id', options.fromUserId)
      .eq('study_date', today);

    if (error) {
      console.error('fetchTodaySentInteractions error:', error.message);
      return sentKeys;
    }

    for (const row of (data ?? []) as Record<string, unknown>[]) {
      const toUid = typeof row.to_user_id === 'string' ? row.to_user_id : '';
      const iType =
        typeof row.interaction_type === 'string' ? row.interaction_type : '';
      if (toUid && iType) {
        sentKeys.add(`${toUid}:${iType}`);
      }
    }
    return sentKeys;
  } catch {
    return sentKeys;
  }
}

export async function sendChavuraInteractionInCloud(options: {
  chavuraId: string;
  fromUserId: string;
  toUserId: string;
  interactionType: ChavuraInteractionType;
  parashaKey: string;
  todayIsrael?: string;
}): Promise<boolean> {
  if (!supabase) return false;
  const today = options.todayIsrael ?? getTodayIsraelDate();
  const normalizedKey = normalizeParashaKey(options.parashaKey);

  try {
    const { error } = await supabase.from('chavura_interactions').insert({
      chavura_id: options.chavuraId,
      from_user_id: options.fromUserId,
      to_user_id: options.toUserId,
      interaction_type: options.interactionType,
      parasha_key: normalizedKey,
      study_date: today,
      seen: false,
    });

    if (error) {
      console.error('sendChavuraInteractionInCloud error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('sendChavuraInteractionInCloud exception:', err);
    return false;
  }
}

/** `null` when the ideas could not be loaded, so what is already shown can stay */
export async function fetchChavuraShabbatNotes(options: {
  chavuraId: string;
  parashaKey: string;
  currentUserId: string;
}): Promise<{
  notes: ShabbatNoteItem[];
  hasClaimedWeeklyNoteReward: boolean;
} | null> {
  if (!supabase) return null;

  const normalizedKey = normalizeParashaKey(options.parashaKey);

  try {
    const [notesRes, rewardRes] = await Promise.all([
      supabase
        .from('shabbat_notes')
        .select(
          'id, chavura_id, user_id, parasha_key, content, created_at, updated_at, profiles(id, display_name, avatar_url), shabbat_note_likes(user_id)'
        )
        .eq('chavura_id', options.chavuraId)
        .eq('parasha_key', normalizedKey)
        .order('updated_at', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase
        .from('shabbat_note_rewards')
        .select('user_id')
        .eq('user_id', options.currentUserId)
        .eq('parasha_key', normalizedKey)
        .maybeSingle(),
    ]);

    if (notesRes.error) {
      console.error('fetchChavuraShabbatNotes error:', notesRes.error.message);
      return null;
    }

    const notes: ShabbatNoteItem[] = [];
    for (const raw of (notesRes.data ?? []) as Record<string, unknown>[]) {
      const id = typeof raw.id === 'string' ? raw.id : '';
      const userId = typeof raw.user_id === 'string' ? raw.user_id : '';
      const content =
        typeof raw.content === 'string' ? raw.content.trim() : '';
      if (!id || !userId || !content) continue;

      const profObj = Array.isArray(raw.profiles)
        ? (raw.profiles[0] as Record<string, unknown> | undefined)
        : (raw.profiles as Record<string, unknown> | null);

      const likesArr = Array.isArray(raw.shabbat_note_likes)
        ? (raw.shabbat_note_likes as { user_id?: string }[])
        : [];

      const likedByMe = likesArr.some(
        (lk) => lk.user_id === options.currentUserId
      );

      notes.push({
        id,
        chavuraId: options.chavuraId,
        userId,
        authorName:
          (typeof profObj?.display_name === 'string' &&
            profObj.display_name.trim()) ||
          HE.account.defaultReaderName,
        authorAvatarUrl:
          typeof profObj?.avatar_url === 'string' && profObj.avatar_url.trim()
            ? profObj.avatar_url.trim()
            : null,
        parashaKey: normalizedKey,
        content,
        createdAt:
          typeof raw.created_at === 'string'
            ? raw.created_at
            : new Date().toISOString(),
        updatedAt:
          typeof raw.updated_at === 'string'
            ? raw.updated_at
            : typeof raw.created_at === 'string'
            ? raw.created_at
            : new Date().toISOString(),
        likesCount: likesArr.length,
        likedByMe,
      });
    }

    // Guarantee latest edited or newly created note rises to the very top
    notes.sort((a, b) => {
      const aTime = Math.max(
        Date.parse(a.updatedAt) || 0,
        Date.parse(a.createdAt) || 0
      );
      const bTime = Math.max(
        Date.parse(b.updatedAt) || 0,
        Date.parse(b.createdAt) || 0
      );
      return bTime - aTime;
    });

    return {
      notes,
      hasClaimedWeeklyNoteReward: Boolean(rewardRes.data),
    };
  } catch (err) {
    console.error('fetchChavuraShabbatNotes exception:', err);
    return null;
  }
}

export async function publishShabbatNoteInCloud(options: {
  chavuraId: string;
  userId: string;
  parashaKey: string;
  content: string;
  existingNoteId?: string | null;
  noteRewardPearls: number;
  currentPearlsBalance: number;
}): Promise<{
  ok: boolean;
  pearlsAwarded: number;
  nextPearlsBalance: number;
}> {
  const trimmed = options.content.trim().slice(0, 240);
  if (!supabase || !trimmed) {
    return {
      ok: false,
      pearlsAwarded: 0,
      nextPearlsBalance: options.currentPearlsBalance,
    };
  }

  const normalizedKey = normalizeParashaKey(options.parashaKey);
  const nowIso = new Date().toISOString();

  try {
    if (options.existingNoteId) {
      const { error: updateErr } = await supabase
        .from('shabbat_notes')
        .update({
          content: trimmed,
          updated_at: nowIso,
        })
        .eq('id', options.existingNoteId);

      if (updateErr) {
        console.error(
          'publishShabbatNoteInCloud update error:',
          updateErr.message
        );
        return {
          ok: false,
          pearlsAwarded: 0,
          nextPearlsBalance: options.currentPearlsBalance,
        };
      }

      // Editing an existing note awards 0 duplicate pearls
      return {
        ok: true,
        pearlsAwarded: 0,
        nextPearlsBalance: options.currentPearlsBalance,
      };
    }

    // Check if a note already exists for (chavura_id, user_id, parasha_key)
    const { data: existingRow } = await supabase
      .from('shabbat_notes')
      .select('id')
      .eq('chavura_id', options.chavuraId)
      .eq('user_id', options.userId)
      .eq('parasha_key', normalizedKey)
      .maybeSingle();

    if (existingRow && (existingRow as { id?: string }).id) {
      const { error: updErr } = await supabase
        .from('shabbat_notes')
        .update({ content: trimmed, updated_at: nowIso })
        .eq('id', (existingRow as { id: string }).id);

      if (updErr) {
        console.error('publishShabbatNoteInCloud update error:', updErr.message);
        return {
          ok: false,
          pearlsAwarded: 0,
          nextPearlsBalance: options.currentPearlsBalance,
        };
      }
    } else {
      const { error: insErr } = await supabase.from('shabbat_notes').insert({
        chavura_id: options.chavuraId,
        user_id: options.userId,
        parasha_key: normalizedKey,
        content: trimmed,
        updated_at: nowIso,
      });

      if (insErr) {
        console.error('publishShabbatNoteInCloud insert error:', insErr.message);
        return {
          ok: false,
          pearlsAwarded: 0,
          nextPearlsBalance: options.currentPearlsBalance,
        };
      }
    }

    // Award weekly Shabbat Note pearls ONLY if not yet claimed for (user_id, parasha_key)
    const rewardAmount = Math.max(0, options.noteRewardPearls);
    if (rewardAmount === 0) {
      return {
        ok: true,
        pearlsAwarded: 0,
        nextPearlsBalance: options.currentPearlsBalance,
      };
    }

    const { data: existingReward } = await supabase
      .from('shabbat_note_rewards')
      .select('user_id')
      .eq('user_id', options.userId)
      .eq('parasha_key', normalizedKey)
      .maybeSingle();

    if (existingReward) {
      return {
        ok: true,
        pearlsAwarded: 0,
        nextPearlsBalance: options.currentPearlsBalance,
      };
    }

    const { error: rewardErr } = await supabase
      .from('shabbat_note_rewards')
      .insert({
        user_id: options.userId,
        parasha_key: normalizedKey,
        pearls_awarded: rewardAmount,
      });

    if (rewardErr) {
      if (rewardErr.code !== '23505') {
        console.error(
          'publishShabbatNoteInCloud reward error:',
          rewardErr.message
        );
      }
      // Check profiles in case a DB trigger already awarded the pearls
      const { data: prof } = await supabase
        .from('profiles')
        .select('pearls_balance')
        .eq('id', options.userId)
        .maybeSingle();
      const cloudBal = (prof as { pearls_balance?: number } | null)
        ?.pearls_balance;
      if (
        typeof cloudBal === 'number' &&
        cloudBal > options.currentPearlsBalance
      ) {
        return {
          ok: true,
          pearlsAwarded: cloudBal - options.currentPearlsBalance,
          nextPearlsBalance: cloudBal,
        };
      }
      return {
        ok: true,
        pearlsAwarded: 0,
        nextPearlsBalance: options.currentPearlsBalance,
      };
    }

    const nextBalance = options.currentPearlsBalance + rewardAmount;
    const { error: profErr } = await supabase
      .from('profiles')
      .update({ pearls_balance: nextBalance })
      .eq('id', options.userId);

    if (profErr) {
      console.error(
        'publishShabbatNoteInCloud profile update error:',
        profErr.message
      );
    }

    return {
      ok: true,
      pearlsAwarded: rewardAmount,
      nextPearlsBalance: nextBalance,
    };
  } catch (err) {
    console.error('publishShabbatNoteInCloud exception:', err);
    return {
      ok: false,
      pearlsAwarded: 0,
      nextPearlsBalance: options.currentPearlsBalance,
    };
  }
}

export async function toggleShabbatNoteLikeInCloud(options: {
  noteId: string;
  userId: string;
  currentlyLiked: boolean;
}): Promise<boolean> {
  if (!supabase) return false;

  try {
    if (options.currentlyLiked) {
      const { error } = await supabase
        .from('shabbat_note_likes')
        .delete()
        .eq('note_id', options.noteId)
        .eq('user_id', options.userId);
      if (error) {
        console.error('toggleShabbatNoteLikeInCloud delete error:', error.message);
        return false;
      }
      return true;
    }

    const { error } = await supabase.from('shabbat_note_likes').insert({
      note_id: options.noteId,
      user_id: options.userId,
    });
    if (error && error.code !== '23505') {
      console.error('toggleShabbatNoteLikeInCloud insert error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('toggleShabbatNoteLikeInCloud exception:', err);
    return false;
  }
}

export async function deleteShabbatNoteInCloud(noteId: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('shabbat_notes')
      .delete()
      .eq('id', noteId);
    if (error) {
      console.error('deleteShabbatNoteInCloud error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('deleteShabbatNoteInCloud exception:', err);
    return false;
  }
}

export async function fetchAdminModerationData(): Promise<{
  groups: AdminChavuraSummary[];
  notes: AdminShabbatNoteSummary[];
}> {
  if (!supabase) return { groups: [], notes: [] };

  try {
    const [groupsRes, notesRes] = await Promise.all([
      supabase
        .from('chavurot')
        .select(
          'id, name, invite_code, dedication, study_time, created_at, chavura_members(user_id)'
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('shabbat_notes')
        .select(
          'id, content, parasha_key, created_at, profiles(display_name), chavurot(name)'
        )
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

    if (groupsRes.error) {
      console.error(
        'fetchAdminModerationData groups error:',
        groupsRes.error.message
      );
    }
    if (notesRes.error) {
      console.error(
        'fetchAdminModerationData notes error:',
        notesRes.error.message
      );
    }

    const groups: AdminChavuraSummary[] = [];
    for (const raw of (groupsRes.data ?? []) as Record<string, unknown>[]) {
      const id = typeof raw.id === 'string' ? raw.id : '';
      const name = typeof raw.name === 'string' ? raw.name.trim() : '';
      if (!id || !name) continue;
      const membersArr = Array.isArray(raw.chavura_members)
        ? raw.chavura_members
        : [];

      groups.push({
        id,
        name,
        inviteCode:
          typeof raw.invite_code === 'string'
            ? raw.invite_code.toUpperCase()
            : '',
        dedication:
          typeof raw.dedication === 'string' && raw.dedication.trim()
            ? raw.dedication.trim()
            : null,
        studyTime:
          typeof raw.study_time === 'string' && raw.study_time.trim()
            ? raw.study_time.trim().slice(0, 5)
            : null,
        memberCount: membersArr.length,
        createdAt:
          typeof raw.created_at === 'string'
            ? raw.created_at
            : new Date().toISOString(),
      });
    }

    const notes: AdminShabbatNoteSummary[] = [];
    for (const raw of (notesRes.data ?? []) as Record<string, unknown>[]) {
      const id = typeof raw.id === 'string' ? raw.id : '';
      const content =
        typeof raw.content === 'string' ? raw.content.trim() : '';
      if (!id || !content) continue;

      const profObj = Array.isArray(raw.profiles)
        ? (raw.profiles[0] as Record<string, unknown> | undefined)
        : (raw.profiles as Record<string, unknown> | null);
      const grpObj = Array.isArray(raw.chavurot)
        ? (raw.chavurot[0] as Record<string, unknown> | undefined)
        : (raw.chavurot as Record<string, unknown> | null);

      notes.push({
        id,
        content,
        parashaKey:
          typeof raw.parasha_key === 'string' ? raw.parasha_key : '',
        authorName:
          (typeof profObj?.display_name === 'string' &&
            profObj.display_name.trim()) ||
          HE.account.defaultReaderName,
        chavuraName:
          (typeof grpObj?.name === 'string' && grpObj.name.trim()) || '',
        createdAt:
          typeof raw.created_at === 'string'
            ? raw.created_at
            : new Date().toISOString(),
      });
    }

    return { groups, notes };
  } catch (err) {
    console.error('fetchAdminModerationData exception:', err);
    return { groups: [], notes: [] };
  }
}

export async function adminDeleteChavuraInCloud(
  chavuraId: string
): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('chavurot')
      .delete()
      .eq('id', chavuraId);
    if (error) {
      console.error('adminDeleteChavuraInCloud error:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('adminDeleteChavuraInCloud exception:', err);
    return false;
  }
}

export async function adminDeleteShabbatNoteInCloud(
  noteId: string
): Promise<boolean> {
  return deleteShabbatNoteInCloud(noteId);
}
