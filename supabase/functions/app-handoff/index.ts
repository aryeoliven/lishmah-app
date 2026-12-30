import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

/**
 * Keeps the user signed in when they add the app to an iPhone's home screen. That app does not
 * see the browser's sign-in, and gets only a copy of its cookies. So the browser asks here for a
 * code and leaves it in a cookie (`create`), and the new app trades it for a sign-in of its own
 * (`redeem`). A code works once, within an hour, and only its hash is stored.
 */

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Cache-Control': 'no-store',
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

const db = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } }
);

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
const hash = async (code: string) =>
  hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code))));

async function create(request: Request): Promise<Response> {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return reply({ error: 'Not signed in' }, 401);

  const code = hex(crypto.getRandomValues(new Uint8Array(32)));
  const saved = await db.from('app_handoffs').upsert({
    user_id: data.user.id,
    code_hash: await hash(code),
    expires_at: new Date(Date.now() + 60 * 60_000).toISOString(),
  });
  if (saved.error) throw new Error(saved.error.message);
  return reply({ code });
}

async function redeem(code: unknown): Promise<Response> {
  if (typeof code !== 'string' || !/^[0-9a-f]{64}$/.test(code)) {
    return reply({ error: 'Not valid' }, 400);
  }
  // Deleting and reading are one step, so a code never works twice
  const { data: used, error } = await db
    .from('app_handoffs')
    .delete()
    .eq('code_hash', await hash(code))
    .gt('expires_at', new Date().toISOString())
    .select('user_id')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!used) return reply({ error: 'Not valid' }, 400);

  const { data: owner } = await db.auth.admin.getUserById(used.user_id);
  if (!owner.user?.email) return reply({ error: 'Not valid' }, 400);
  // Only makes the token. No email is sent.
  const link = await db.auth.admin.generateLink({ type: 'magiclink', email: owner.user.email });
  if (link.error) throw new Error(link.error.message);
  return reply({ token: link.data.properties.hashed_token });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers });
  try {
    const body = await request.json().catch(() => null);
    if (body?.action === 'create') return await create(request);
    if (body?.action === 'redeem') return await redeem(body.code);
    return reply({ error: 'Unknown action' }, 400);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'unknown');
    return reply({ error: 'Failed' }, 500);
  }
});
