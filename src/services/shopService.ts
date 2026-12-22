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
