import { supabase } from '../lib/supabase';
import type { ShopCategory, ShopPrizeId } from '../data/shopPrizes';
import type { AdminShopStats } from '../types';

export type ShopViewTarget =
  | 'shop'
  | `prize:${ShopPrizeId}`
  | `filter:${ShopCategory}`;

/** Counts an opening of the shop, a prize or a filter. Never throws. */
export async function logShopView(target: ShopViewTarget): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.rpc('log_shop_view', { p_target: target });
  } catch {
    // Offline: a missing count is fine
  }
}

/** Dates are YYYY-MM-DD, inclusive. Admins only. */
export async function fetchAdminShopStats(input: {
  from: string;
  to: string;
  includeAdmins: boolean;
}): Promise<AdminShopStats | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('get_admin_shop', {
      p_from: input.from,
      p_to: input.to,
      p_include_admins: input.includeAdmins,
    });
    return error ? null : (data as AdminShopStats | null);
  } catch {
    return null;
  }
}

export interface ShopNotifyStatus {
  email: string;
  signedUp: boolean;
}

/** Whether the user asked for an email when the shop opens. Null when unknown. */
export async function fetchShopNotify(): Promise<ShopNotifyStatus | null> {
  if (!supabase) return null;
  try {
    const { data: auth } = await supabase.auth.getSession();
    const email = auth.session?.user.email;
    if (!email) return null;
    const { data, error } = await supabase
      .from('shop_notify')
      .select('user_id')
      .limit(1);
    return error ? null : { email, signedUp: data.length > 0 };
  } catch {
    return null;
  }
}

/** Returns false when it was not saved. */
export async function setShopNotify(signUp: boolean): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { data: auth } = await supabase.auth.getSession();
    const userId = auth.session?.user.id;
    if (!userId) return false;
    const table = supabase.from('shop_notify');
    const { error } = signUp
      ? await table.insert({ user_id: userId })
      : await table.delete().eq('user_id', userId);
    // 23505: already signed up, from another device
    return !error || (signUp && error.code === '23505');
  } catch {
    return false;
  }
}

/** Addresses of everyone who asked for the email. Admins only. */
export async function fetchShopNotifyEmails(): Promise<string[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('get_shop_notify_emails');
    return error ? null : (data as string[]);
  } catch {
    return null;
  }
}
