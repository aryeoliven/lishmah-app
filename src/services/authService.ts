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
