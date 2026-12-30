import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import webpush from 'npm:web-push@3.6.7';
import { hasStudyLeft, isTime, parashaKey, type Completed } from './schedule.ts';

/**
 * Sends the daily study reminders. A job in the database calls it every 5 minutes
 * (supabase/migrations/20261230100100_reminders_job.sql). Setup: supabase/functions/README.md.
 */

interface Phone {
  endpoint: string;
  p256dh: string;
  auth: string;
}
interface Candidate {
  userId: string;
  time: string;
  zone: string;
  done: Completed[];
  phones: Phone[];
}

/** The same as HE.reminders in the app. The admins' edits, in app_texts, win over it. */
const TEXTS = {
  'reminders.pushTitle': 'הלימוד של היום מחכה לך',
  'reminders.pushBody': 'כמה דקות, ועוד מדרגה בהר מאחוריך.',
};
/** Who the browsers' services can write to about our notifications: the app's public mailbox */
const CONTACT = 'mailto:lishmaapp@gmail.com';
/** After these the phone gets nothing: a reminder from the morning is no use at night */
const KEEP_SECONDS = 3 * 60 * 60;
const AT_ONCE = 20;

const db = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } }
);

async function call<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(`${name}: ${error.message}`);
  return data as T;
}

/** The parasha of this week, from the same place as the app. Null when it cannot be read. */
async function fetchParasha(): Promise<string | null> {
  try {
    const response = await fetch('https://www.sefaria.org/api/calendars?diaspora=0', {
      signal: AbortSignal.timeout(8000),
    });
    const { calendar_items: items } = await response.json();
    const name = items.find(
      (item: { title?: { en?: string } }) => item.title?.en === 'Parashat Hashavua'
    )?.displayValue?.en;
    return name ? parashaKey(name) : null;
  } catch {
    return null;
  }
}

interface Keys {
  publicKey: string;
  privateKey: string;
}

/** The first run makes the pair, and from then on it is only read. */
async function pushKeys(): Promise<Keys> {
  const saved = await call<Keys | null>('get_push_keys');
  if (saved) return saved;
  const made = webpush.generateVAPIDKeys();
  await call('save_push_keys', { p_public: made.publicKey, p_private: made.privateKey });
  return made;
}

/** True when the browser's service took it. A phone that is gone is forgotten. */
async function push(phone: Phone, payload: string, keys: Keys): Promise<boolean> {
  try {
    const request = webpush.generateRequestDetails(
      { endpoint: phone.endpoint, keys: { p256dh: phone.p256dh, auth: phone.auth } },
      payload,
      {
        TTL: KEEP_SECONDS,
        vapidDetails: { subject: CONTACT, ...keys },
      }
    );
    const response = await fetch(request.endpoint, {
      method: 'POST',
      headers: request.headers as Record<string, string>,
      body: request.body,
      signal: AbortSignal.timeout(10_000),
    });
    await response.body?.cancel();
    if (response.status === 404 || response.status === 410) {
      await db.from('push_subscriptions').delete().eq('endpoint', phone.endpoint);
    } else if (!response.ok) {
      console.error('push refused', response.status, new URL(phone.endpoint).host);
    }
    return response.ok;
  } catch (error) {
    console.error('push failed', error instanceof Error ? error.message : 'unknown');
    return false;
  }
}

Deno.serve(async (request) => {
  try {
    const key = request.headers.get('x-job-key');
    if (!key || !(await call<boolean>('is_reminders_job', { p_key: key }))) {
      return new Response('Not allowed', { status: 401 });
    }

    const keys = await pushKeys();
    const now = new Date();
    const timely = (await call<Candidate[]>('get_reminder_candidates')).filter((c) =>
      isTime(now, c.time, c.zone)
    );
    const parasha = timely.length > 0 ? await fetchParasha() : null;
    const due = timely.filter((c) => hasStudyLeft(now, c.done, parasha));
    if (due.length === 0) return Response.json({ sent: 0 });

    const { data: edits } = await db.from('app_texts').select('key, value').in('key', Object.keys(TEXTS));
    const texts = { ...TEXTS, ...Object.fromEntries((edits ?? []).map((e) => [e.key, e.value])) };
    const payload = JSON.stringify({
      title: texts['reminders.pushTitle'],
      body: texts['reminders.pushBody'],
    });

    const claimed = new Set(
      await call<string[]>('claim_reminders', { p_users: due.map((c) => c.userId) })
    );
    const waiting = due.filter((c) => claimed.has(c.userId));
    const sent: { user_id: string; kind: 'sent' }[] = [];
    for (let i = 0; i < waiting.length; i += AT_ONCE) {
      await Promise.all(
        waiting.slice(i, i + AT_ONCE).map(async ({ userId, phones }) => {
          const results = await Promise.all(phones.map((phone) => push(phone, payload, keys)));
          if (results.includes(true)) sent.push({ user_id: userId, kind: 'sent' });
        })
      );
    }
    if (sent.length > 0) {
      const { error } = await db.from('reminder_events').insert(sent);
      if (error) console.error('not counted', error.message);
    }
    return Response.json({ sent: sent.length });
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'unknown');
    return new Response('Failed', { status: 500 });
  }
});
