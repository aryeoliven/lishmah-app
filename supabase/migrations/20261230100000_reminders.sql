-- Fix 33: daily study reminders on the phone (web push).
-- The two edge functions in supabase/functions use what is here with the service role.

-- One row per user who chose an hour. The time zone comes from the phone.
create table public.reminder_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  is_on boolean not null default true,
  remind_at time not null,
  time_zone text not null,
  -- The user's own date of the last reminder: no more than one a day
  last_sent_on date,
  updated_at timestamptz not null default now()
);

-- One row per phone or browser that agreed to notifications. The address is given by the
-- browser's maker, and whoever holds it together with our key can send to that phone.
create table public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_id_idx on public.push_subscriptions (user_id);

-- For the admin statistics, and to know who stopped in the middle.
create table public.reminder_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in
    ('offer', 'home_screen', 'resumed', 'blocked', 'on', 'off', 'sent', 'opened')),
  created_at timestamptz not null default now()
);
create index reminder_events_user_id_idx on public.reminder_events (user_id, created_at);

-- Signs the home screen app in once, because an iPhone does not share the browser's sign-in
-- with it. Only a hash of the code is kept, for an hour, and using it deletes it.
create table public.app_handoffs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null default now() + interval '1 hour'
);

-- Nothing here is read or written directly from the app
alter table public.reminder_settings enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_events enable row level security;
alter table public.app_handoffs enable row level security;
revoke all on public.reminder_settings, public.push_subscriptions, public.reminder_events,
  public.app_handoffs from anon, authenticated;
grant select, insert, update, delete on public.reminder_settings, public.push_subscriptions,
  public.reminder_events, public.app_handoffs to service_role;

-- resume: went to add the app to the home screen in the last week, and did not finish.
create function public.get_my_reminder() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'on', coalesce(s.is_on, false),
    'time', to_char(s.remind_at, 'HH24:MI'),
    'resume', not coalesce(s.is_on, false) and coalesce((
      select e.kind = 'home_screen' and e.created_at > now() - interval '7 days'
      from public.reminder_events e
      where e.user_id = u.id and e.kind in ('home_screen', 'resumed', 'on', 'off')
      order by e.id desc limit 1), false)
  )
  from (select auth.uid() as id) u
  left join public.reminder_settings s on s.user_id = u.id;
$$;

-- Turns reminders on, or changes the hour, and remembers this phone.
create function public.save_reminder(
  p_time time, p_zone text, p_endpoint text, p_p256dh text, p_auth text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_local timestamp;
  v_was_on boolean;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if p_time is null or p_endpoint !~ '^https://' or length(p_endpoint) > 2000
    or length(p_p256dh) > 200 or length(p_auth) > 100 then
    raise exception 'Invalid reminder';
  end if;
  -- An unknown time zone fails here
  v_local := now() at time zone p_zone;

  select is_on into v_was_on from public.reminder_settings where user_id = v_uid;

  insert into public.reminder_settings as s
    (user_id, remind_at, time_zone, last_sent_on)
  values (
    v_uid, p_time, p_zone,
    -- An hour that already passed today begins tomorrow
    case when v_local::time >= p_time then v_local::date end
  )
  on conflict (user_id) do update set
    is_on = true,
    remind_at = excluded.remind_at,
    time_zone = excluded.time_zone,
    last_sent_on = greatest(s.last_sent_on, excluded.last_sent_on),
    updated_at = now();

  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
  values (p_endpoint, v_uid, p_p256dh, p_auth)
  on conflict (endpoint) do update set
    user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;

  if v_was_on is not true then
    insert into public.reminder_events (user_id, kind) values (v_uid, 'on');
  end if;
end;
$$;

-- Turns reminders off on all the user's phones.
create function public.stop_reminder() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  delete from public.push_subscriptions where user_id = auth.uid();
  update public.reminder_settings set is_on = false, updated_at = now()
  where user_id = auth.uid() and is_on;
  if found then
    insert into public.reminder_events (user_id, kind) values (auth.uid(), 'off');
  end if;
end;
$$;

-- Signing out: this phone stops getting reminders, and the others go on.
create function public.forget_push(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions
  where endpoint = p_endpoint and user_id = auth.uid();
$$;

-- What the app itself reports. The other kinds are written by the database.
create function public.log_reminder_event(p_kind text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_kind is null
    or p_kind not in ('offer', 'home_screen', 'resumed', 'blocked', 'opened') then
    raise exception 'Unknown kind';
  end if;
  insert into public.reminder_events (user_id, kind) values (auth.uid(), p_kind);
end;
$$;

-- For send-reminders: everyone who may still get one today, with the aliyot of the last two
-- months. The hour, Shabbat, holidays and what is left to study are decided in the function.
create function public.get_reminder_candidates() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'userId', s.user_id,
    'time', to_char(s.remind_at, 'HH24:MI'),
    'zone', s.time_zone,
    'done', (select coalesce(jsonb_agg(jsonb_build_object(
        'parasha', a.parasha_key, 'aliyah', a.aliyah_num, 'at', a.completed_at)), '[]'::jsonb)
      from public.aliyah_progress a
      where a.user_id = s.user_id and a.completed
        and a.completed_at > now() - interval '60 days'),
    'phones', (select jsonb_agg(jsonb_build_object(
        'endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth))
      from public.push_subscriptions p where p.user_id = s.user_id)
  )), '[]'::jsonb)
  from public.reminder_settings s
  where s.is_on
    and s.last_sent_on is distinct from (now() at time zone s.time_zone)::date
    and exists (select 1 from public.push_subscriptions p where p.user_id = s.user_id);
$$;

-- Marks today's reminder before it is sent, so two runs at once never send it twice.
create function public.claim_reminders(p_users uuid[]) returns setof uuid
language sql security definer set search_path = '' as $$
  update public.reminder_settings s
  set last_sent_on = (now() at time zone s.time_zone)::date
  where s.user_id = any (p_users) and s.is_on
    and s.last_sent_on is distinct from (now() at time zone s.time_zone)::date
  returning s.user_id;
$$;

-- The scheduled job below proves itself with a random key that lives only in the vault.
select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'), 'reminders_job_key',
  'Sent by the send-reminders job, checked by the function');

create function public.is_reminders_job(p_key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p_key = (
    select decrypted_secret from vault.decrypted_secrets where name = 'reminders_job_key'), false);
$$;

-- The pair of keys that signs the notifications. send-reminders makes it on its first run and
-- keeps it in the vault, so nobody ever sees or copies the private one.
create function public.get_push_keys() returns jsonb
language sql stable security definer set search_path = '' as $$
  select decrypted_secret::jsonb from vault.decrypted_secrets where name = 'push_keys';
$$;

-- A second pair fails on the unique name: replacing the keys disconnects every phone.
create function public.save_push_keys(p_public text, p_private text) returns void
language sql security definer set search_path = '' as $$
  select vault.create_secret(
    jsonb_build_object('publicKey', p_public, 'privateKey', p_private)::text, 'push_keys',
    'Signs the notifications (VAPID). The public key is also in .env.production');
$$;

-- Admins only. People and counts for the reminders card of the statistics.
create function public.get_admin_reminders(
  p_from date, p_to date, p_include_admins boolean default true
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;

  return (
    with events as (
      select e.user_id, e.kind, (e.created_at at time zone 'Asia/Jerusalem')::date as day
      from public.reminder_events e join public.profiles p on p.id = e.user_id
      where p_include_admins or not p.is_admin
    ),
    period as (
      select * from events
      where (p_from is null or day >= p_from) and (p_to is null or day <= p_to)
    )
    select jsonb_build_object(
      'onNow', (select count(*) from public.reminder_settings s
        join public.profiles p on p.id = s.user_id
        where s.is_on and (p_include_admins or not p.is_admin)),
      'offered', count(distinct user_id) filter (where kind = 'offer'),
      'turnedOn', count(distinct user_id) filter (where kind = 'on'),
      'turnedOff', count(distinct user_id) filter (where kind = 'off'),
      'blocked', count(distinct user_id) filter (where kind = 'blocked'),
      'homeScreen', count(distinct user_id) filter (where kind = 'home_screen'),
      'resumed', count(distinct user_id) filter (where kind = 'resumed'),
      'sent', count(*) filter (where kind = 'sent'),
      'opened', count(*) filter (where kind = 'opened'),
      -- The same day, after a reminder: any aliyah
      'studied', count(*) filter (where kind = 'sent' and exists (
        select 1 from public.aliyah_progress a
        where a.user_id = period.user_id and a.completed
          and (a.completed_at at time zone 'Asia/Jerusalem')::date = period.day))
    ) from period
  );
end;
$$;

revoke execute on function public.get_my_reminder(),
  public.save_reminder(time, text, text, text, text), public.stop_reminder(),
  public.forget_push(text), public.log_reminder_event(text),
  public.get_reminder_candidates(), public.claim_reminders(uuid[]),
  public.is_reminders_job(text), public.get_push_keys(), public.save_push_keys(text, text),
  public.get_admin_reminders(date, date, boolean)
  from public, anon, authenticated;
grant execute on function public.get_my_reminder(),
  public.save_reminder(time, text, text, text, text), public.stop_reminder(),
  public.forget_push(text), public.log_reminder_event(text),
  public.get_admin_reminders(date, date, boolean) to authenticated;
grant execute on function public.get_reminder_candidates(), public.claim_reminders(uuid[]),
  public.is_reminders_job(text), public.get_push_keys(), public.save_push_keys(text, text)
  to service_role;
