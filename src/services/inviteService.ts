import { HE } from '../i18n/he';
import { supabase } from '../lib/supabase';
import type { ChavuraInfo } from '../types';
import { buildAppInviteUrl, buildChavuraJoinUrl } from '../utils/appUrl';

function whatsappHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

/** The friend lands in the inviter's group. */
export function buildGroupInviteHref(
  chavura: ChavuraInfo,
  userId: string | null
): string {
  return whatsappHref(
    HE.chavura.whatsappInviteText(
      chavura.name,
      chavura.inviteCode,
      buildChavuraJoinUrl(chavura.inviteCode, userId)
    )
  );
}

/** The friend lands in the app, without a group. */
export function buildAppInviteHref(userId: string): string {
  return whatsappHref(HE.invite.whatsappText(buildAppInviteUrl(userId)));
}

/** Counts an invite for the admin panel. Never throws. */
export async function logInviteShare(
  userId: string,
  target: 'group' | 'app'
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.from('invite_shares').insert({ user_id: userId, target });
  } catch {
    // Offline: this invite is not counted
  }
}

export interface InviteRewards {
  pearls: number;
  /** Friends who joined since the last claim */
  names: string[];
  /** The balance after adding the pearls */
  balance: number;
}

/** Adds the pearls of friends who joined. Null when there are none. */
export async function claimInviteRewards(
  knownBalance: number
): Promise<InviteRewards | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('claim_invite_rewards', {
      p_known_balance: knownBalance,
    });
    return error ? null : (data as InviteRewards | null);
  } catch {
    return null;
  }
}
