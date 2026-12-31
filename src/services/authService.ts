import { supabase } from '../lib/supabase';

/** Leaves the app for Google and comes back signed in. Returns the server's error, if there was one. */
export async function signInWithGoogle(): Promise<string | null> {
  if (!supabase) return '';
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      // With the slash: Supabase allows `https://lishma.app/**`, which does not match without it
      options: { redirectTo: `${window.location.origin}/` },
    });
    return error ? error.message : null;
  } catch {
    return '';
  }
}

export type DeleteAccountResult = 'deleted' | 'admin' | 'failed';

/**
 * Deletes the signed-in user from the database, with everything that belongs to them
 * (`delete_my_account`). The photo has to be deleted before. There is no way back.
 */
export async function deleteAccount(): Promise<DeleteAccountResult> {
  if (!supabase) return 'failed';
  try {
    const { error } = await supabase.rpc('delete_my_account');
    if (!error) return 'deleted';
    console.error('deleteAccount error:', error.message);
    return error.message.includes('ADMIN_ACCOUNT') ? 'admin' : 'failed';
  } catch (err) {
    console.error('deleteAccount exception:', err);
    return 'failed';
  }
}
