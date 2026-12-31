-- Fix 33, second part: reminders once a week, a text that fits the situation, fewer reminders
-- for whoever does not answer, and the people who want to hear when the app has its own.
-- Apply before deploying the new send-reminders. The one that runs now keeps working.

alter table public.reminder_settings
  -- 0 is Sunday. Null: every day
  add column weekday smallint check (weekday between 0 and 5),
  -- When reminders were turned on, or changed by the user: the quiet days are counted from here
  add column on_since timestamptz not null default now(),
  -- The last text that was sent, so it does not come twice in a row
  add column last_text text;

-- Which text was sent or tapped (a key of PUSH_TEXTS in src/i18n/reminderTexts.ts)
alter table public.reminder_events add column text_id text check (length(text_id) <= 40);
alter table public.reminder_events drop constraint reminder_events_kind_check;
alter table public.reminder_events add constraint reminder_events_kind_check check (kind in
  ('offer', 'home_screen', 'resumed', 'blocked', 'on', 'off', 'sent', 'opened',
   -- Notifications were on, and the app found them turned off in the phone; and then on again
   'lost', 'regained'));

-- People who do not want the browser's notifications, and asked for an email when the app has
-- notifications of its own. Nothing is sent by itself.
create table public.app_notify (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_notify enable row level security;
revoke all on public.app_notify from anon, authenticated;

create or replace function public.get_my_reminder() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'on', coalesce(s.is_on, false),
    'time', to_char(s.remind_at, 'HH24:MI'),
    'weekday', s.weekday,
    'sentToday', exists (select 1 from public.reminder_events e
      where e.user_id = u.id and e.kind = 'sent'
        and (e.created_at at time zone s.time_zone)::date = (now() at time zone s.time_zone)::date),
    'waitsForApp', exists (select 1 from public.app_notify n where n.user_id = u.id),
    'resume', not coalesce(s.is_on, false) and coalesce((
      select e.kind = 'home_screen' and e.created_at > now() - interval '7 days'
      from public.reminder_events e
      where e.user_id = u.id and e.kind in ('home_screen', 'resumed', 'on', 'off')
      order by e.id desc limit 1), false)
  )
  from (select auth.uid() as id) u
  left join public.reminder_settings s on s.user_id = u.id;
$$;

-- Turns reminders on, or changes the hour and the day, and remembers this phone.
drop function public.save_reminder(time, text, text, text, text);
create function public.save_reminder(
  p_time time, p_zone text, p_endpoint text, p_p256dh text, p_auth text,
  p_weekday smallint default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_local timestamp;
  v_was_on boolean;
  v_done_on date;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;
  if p_time is null or p_endpoint !~ '^https://' or length(p_endpoint) > 2000
    or length(p_p256dh) > 200 or length(p_auth) > 100 then
    raise exception 'Invalid reminder';
  end if;
  -- An unknown time zone fails here
  v_local := now() at time zone p_zone;

  select is_on into v_was_on from public.reminder_settings where user_id = v_uid;

  -- Nothing more today when one was already sent, or when the hour already passed
  if v_local::time >= p_time or exists (select 1 from public.reminder_events e
      where e.user_id = v_uid and e.kind = 'sent'
        and (e.created_at at time zone p_zone)::date = v_local::date) then
    v_done_on := v_local::date;
  end if;

  insert into public.reminder_settings as s
    (user_id, remind_at, time_zone, weekday, last_sent_on)
  values (v_uid, p_time, p_zone, p_weekday, v_done_on)
  on conflict (user_id) do update set
    is_on = true,
    remind_at = excluded.remind_at,
    time_zone = excluded.time_zone,
    weekday = excluded.weekday,
    last_sent_on = excluded.last_sent_on,
    -- The app also saves by itself on every opening, and that is not a choice
    on_since = case when s.is_on and s.remind_at = excluded.remind_at
      and s.weekday is not distinct from excluded.weekday then s.on_since else now() end,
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

drop function public.log_reminder_event(text);
create function public.log_reminder_event(p_kind text, p_text text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_kind is null or p_kind not in
    ('offer', 'home_screen', 'resumed', 'blocked', 'opened', 'lost', 'regained') then
    raise exception 'Unknown kind';
  end if;
  insert into public.reminder_events (user_id, kind, text_id)
  values (auth.uid(), p_kind, case when p_kind = 'opened' then left(p_text, 40) end);
end;
$$;

-- Joins the list for the email about the app's own notifications, or leaves it.
create function public.set_app_notify(p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if p_on then
    insert into public.app_notify (user_id) values (auth.uid()) on conflict do nothing;
  else
    delete from public.app_notify where user_id = auth.uid();
  end if;
end;
$$;

-- The addresses to write to, oldest first. Admins only.
create function public.get_app_notify_emails() returns text[]
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return (
    select coalesce(array_agg(u.email::text order by n.created_at), '{}')
    from public.app_notify n join auth.users u on u.id = n.user_id
    where u.email is not null
  );
end;
$$;

-- For send-reminders. Which text, and whether at all, is decided in the function.
create or replace function public.get_reminder_candidates() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'userId', s.user_id,
    'time', to_char(s.remind_at, 'HH24:MI'),
    'zone', s.time_zone,
    'weekday', s.weekday,
    'onSince', s.on_since,
    'lastText', s.last_text,
    'lastSentAt', (select max(e.created_at) from public.reminder_events e
      where e.user_id = s.user_id and e.kind = 'sent'),
    'lastStudyAt', (select max(a.completed_at) from public.aliyah_progress a
      where a.user_id = s.user_id and a.completed),
    'streak', coalesce(p.current_streak, 0),
    -- Others from the group who learned today, by the day in Israel, as everywhere in the app
    'groupToday', (select count(distinct a.user_id)
      from public.chavura_members me
      join public.chavura_members m on m.chavura_id = me.chavura_id and m.user_id <> me.user_id
      join public.aliyah_progress a on a.user_id = m.user_id
      where me.user_id = s.user_id and a.completed
        and (a.completed_at at time zone 'Asia/Jerusalem')::date
          = (now() at time zone 'Asia/Jerusalem')::date),
    'done', (select coalesce(jsonb_agg(jsonb_build_object(
        'parasha', a.parasha_key, 'aliyah', a.aliyah_num, 'at', a.completed_at)), '[]'::jsonb)
      from public.aliyah_progress a
      where a.user_id = s.user_id and a.completed
        and a.completed_at > now() - interval '60 days'),
    'phones', (select jsonb_agg(jsonb_build_object(
        'endpoint', t.endpoint, 'p256dh', t.p256dh, 'auth', t.auth))
      from public.push_subscriptions t where t.user_id = s.user_id)
  )), '[]'::jsonb)
  from public.reminder_settings s
  join public.profiles p on p.id = s.user_id
  where s.is_on
    and s.last_sent_on is distinct from (now() at time zone s.time_zone)::date
    and exists (select 1 from public.push_subscriptions t where t.user_id = s.user_id);
$$;

create or replace function public.get_admin_reminders(
  p_from date, p_to date, p_include_admins boolean default true
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;

  return (
    with period as (
      select e.user_id, e.kind, e.text_id, d.day,
        -- The same day, after a reminder: any aliyah
        e.kind = 'sent' and exists (
          select 1 from public.aliyah_progress a
          where a.user_id = e.user_id and a.completed
            and (a.completed_at at time zone 'Asia/Jerusalem')::date = d.day) as studied
      from public.reminder_events e
      join public.profiles p on p.id = e.user_id
      cross join lateral (select (e.created_at at time zone 'Asia/Jerusalem')::date as day) d
      where (p_include_admins or not p.is_admin)
        and (p_from is null or d.day >= p_from) and (p_to is null or d.day <= p_to)
    ),
    now_on as (
      select s.weekday from public.reminder_settings s
      join public.profiles p on p.id = s.user_id
      where s.is_on and (p_include_admins or not p.is_admin)
    )
    select jsonb_build_object(
      'onNow', (select count(*) from now_on),
      'weekly', (select count(*) from now_on where weekday is not null),
      'offered', count(distinct user_id) filter (where kind = 'offer'),
      'turnedOn', count(distinct user_id) filter (where kind = 'on'),
      'turnedOff', count(distinct user_id) filter (where kind = 'off'),
      'blocked', count(distinct user_id) filter (where kind = 'blocked'),
      'lost', count(distinct user_id) filter (where kind = 'lost'),
      'regained', count(distinct user_id) filter (where kind = 'regained'),
      'homeScreen', count(distinct user_id) filter (where kind = 'home_screen'),
      'resumed', count(distinct user_id) filter (where kind = 'resumed'),
      'sent', count(*) filter (where kind = 'sent'),
      'opened', count(*) filter (where kind = 'opened'),
      'studied', count(*) filter (where studied),
      'texts', (select coalesce(jsonb_agg(t order by t.sent desc), '[]'::jsonb) from (
        select text_id as id,
          count(*) filter (where kind = 'sent') as sent,
          count(*) filter (where kind = 'opened') as opened,
          count(*) filter (where studied) as studied
        from period where text_id is not null group by text_id) t)
    ) from period
  );
end;
$$;

revoke execute on function
  public.save_reminder(time, text, text, text, text, smallint),
  public.log_reminder_event(text, text), public.set_app_notify(boolean),
  public.get_app_notify_emails()
  from public, anon, authenticated;
grant execute on function
  public.save_reminder(time, text, text, text, text, smallint),
  public.log_reminder_event(text, text), public.set_app_notify(boolean),
  public.get_app_notify_emails()
  to authenticated;
