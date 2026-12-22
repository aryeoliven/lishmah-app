// Daily feedback digest. Called by the `feedback-digest` cron job.
// Sends one email with all feedback that has not been sent yet, and sends
// nothing when there is none. Feedback is marked only after the email was
// accepted, so a failed day is picked up by the next run.
//
// Deployed with verify_jwt off: the caller proves itself with x-cron-token,
// which the database checks in get_feedback_digest.
// Edge function secret needed: BREVO_API_KEY.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { buildDigestEmail, type DigestItem } from './email.ts';

const json = (body: unknown, status = 200) => Response.json(body, { status });

function getSecretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  const key = keys ? JSON.parse(keys).default : undefined;
  return key ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
}

Deno.serve(async (req: Request) => {
  const token = req.headers.get('x-cron-token');
  if (!token) return json({ error: 'unauthorized' }, 401);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, getSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: digest, error } = await db.rpc('get_feedback_digest', {
    p_token: token,
  });
  if (error) {
    console.error('reading feedback failed', error.message);
    return json({ error: 'read_failed' }, 500);
  }
  if (!digest) return json({ error: 'unauthorized' }, 401);

  const items = digest.items as DigestItem[];
  if (items.length === 0) return json({ sent: 0 });

  const recipients = String(digest.recipients ?? '')
    .split(',')
    .map((email) => email.trim())
    .filter(Boolean);
  const apiKey = Deno.env.get('BREVO_API_KEY');
  if (!apiKey || recipients.length === 0) {
    console.error('BREVO_API_KEY or feedback_digest_recipients is missing');
    return json({ error: 'not_configured' }, 500);
  }

  const { subject, html } = buildDigestEmail(items);
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'לשמה', email: recipients[0] },
      to: recipients.map((email) => ({ email })),
      subject,
      htmlContent: html,
    }),
  });
  if (!res.ok) {
    console.error('Brevo refused the email', res.status, await res.text());
    return json({ error: 'send_failed' }, 502);
  }

  const { error: markError } = await db
    .from('feedback')
    .update({ digested_at: new Date().toISOString() })
    .in('id', items.map((item) => item.id));
  if (markError) {
    console.error('marking feedback as sent failed', markError.message);
    return json({ error: 'mark_failed' }, 500);
  }

  return json({ sent: items.length });
});
