import { supabase } from '../lib/supabase';
import type { AdminOnboarding, OnboardingSplit } from '../types';
import { readOnboarding, updateOnboarding, isTestAddress } from '../utils/onboarding';
import { getDevice } from './usageService';

const SPLIT_WAIT_MS = 1500;
const isSplit = (value: unknown): value is OnboardingSplit =>
  value === 'both' || value === 'short' || value === 'long';

/** Which version new people get now, chosen in the admin panel. Without an answer, half and half. */
export async function fetchOnboardingSplit(): Promise<OnboardingSplit> {
  if (!supabase) return 'both';
  try {
    const { data } = await supabase
      .from('app_settings')
      .select('onboarding_variant')
      .eq('id', 1)
      .abortSignal(AbortSignal.timeout(SPLIT_WAIT_MS))
      .maybeSingle();
    const split = (data as { onboarding_variant?: unknown } | null)?.onboarding_variant;
    return isSplit(split) ? split : 'both';
  } catch {
    return 'both';
  }
}

/** Sends all that this phone knows, so nothing is lost when a message is. Never throws. */
export async function syncOnboarding(): Promise<void> {
  const state = readOnboarding();
  if (!supabase || !state || state.linked) return;
  try {
    const { data } = await supabase.auth.getSession();
    const { error } = await supabase.rpc('sync_onboarding', {
      p_device: state.id,
      p_state: {
        variant: state.variant,
        random: state.random,
        test: isTestAddress(),
        step: state.step,
        finished: state.finished,
        commentary: state.commentary,
        reminder: state.hour === undefined ? undefined : state.hour !== null,
        from: state.from,
        platform: getDevice(),
        studied: state.studied,
      },
    });
    if (!error && data.session) updateOnboarding({ linked: true });
  } catch {
    // Offline: goes with the next one
  }
}

/** Admins only. `null` when it could not be loaded. */
export async function fetchAdminOnboarding(includeAdmins: boolean): Promise<AdminOnboarding | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('get_admin_onboarding', {
      p_include_admins: includeAdmins,
    });
    return error ? null : (data as AdminOnboarding | null);
  } catch {
    return null;
  }
}

/** Admins only: who gets which version from now on */
export async function saveOnboardingSplit(split: OnboardingSplit): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .update({ onboarding_variant: split })
      .eq('id', 1)
      .select('id');
    return !error && data.length === 1;
  } catch {
    return false;
  }
}
