-- Fixes 35 and 39: the onboarding before signing up, as an A/B test of a short and a long version.
-- A phone without an account gets a random number. No name, email, address or location is kept.
-- When its owner signs up, the row is tied to the account.
-- Only adds: no existing table loses anything.

-- Who gets what: half and half, or one version for everyone. Admins change it in the panel.
alter table public.app_settings
  add column onboarding_variant text not null default 'both'
  check (onboarding_variant in ('both', 'short', 'long'));

create table public.onboarding_devices (
  device_id uuid primary key,
  variant text not null check (variant in ('short', 'long')),
  -- False when everyone was getting one version: not part of the comparison
  is_random boolean not null default true,
  -- From a test address of the app, and not from the real one
  is_test boolean not null default false,
  started_at timestamptz not null default now(),
  -- The furthest screen, from 1
  step smallint not null default 1 check (step between 1 and 9),
  finished_at timestamptz,
  commentary text check (commentary in ('rashi', 'onkelos')),
  wants_reminder boolean,
  -- What they pressed when they went to sign up
  signup_from text check (char_length(signup_from) <= 20),
  user_id uuid references public.profiles (id) on delete cascade,
  linked_at timestamptz,
  platform text check (platform in ('ios', 'android', 'desktop'))
);
create index onboarding_devices_user_id_idx on public.onboarding_devices (user_id);
create index onboarding_devices_started_at_idx on public.onboarding_devices (started_at);

-- One row per phone per day (Israel time) on which the app was opened
create table public.onboarding_days (
  device_id uuid not null references public.onboarding_devices (device_id) on delete cascade,
  day date not null,
  visits integer not null default 1,
  last_at timestamptz not null default now(),
  aliyot integer not null default 0,
  primary key (device_id, day)
);

alter table public.onboarding_devices enable row level security;
alter table public.onboarding_days enable row level security;
revoke all on public.onboarding_devices, public.onboarding_days from anon, authenticated;

-- The phone sends everything it knows each time, so a message that got lost loses nothing.
-- p_state: {variant, random, test, step, finished, commentary, reminder, from, platform,
-- studied: {"YYYY-MM-DD": aliyot}}
create function public.sync_onboarding(p_device uuid, p_state jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if p_device is null or p_state->>'variant' not in ('short', 'long')
    or p_state->>'variant' is null then return; end if;

  if not exists (select 1 from public.onboarding_devices where device_id = p_device) then
    -- Anyone can call this, so a flood stops here
    if (select count(*) from public.onboarding_devices
        where started_at > now() - interval '1 hour') >= 500 then return; end if;
    -- Whoever never signed up is not kept forever
    delete from public.onboarding_devices
    where user_id is null and started_at < now() - interval '1 year';
  end if;

  insert into public.onboarding_devices as d
    (device_id, variant, is_random, is_test, step, finished_at, commentary, wants_reminder,
     signup_from, user_id, linked_at, platform)
  select p_device, p_state->>'variant',
    coalesce((p_state->>'random')::boolean, true),
    coalesce((p_state->>'test')::boolean, false),
    least(greatest(coalesce((p_state->>'step')::int, 1), 1), 9),
    case when (p_state->>'finished')::boolean then now() end,
    case when p_state->>'commentary' in ('rashi', 'onkelos') then p_state->>'commentary' end,
    (p_state->>'reminder')::boolean,
    left(p_state->>'from', 20),
    u.id, case when u.id is not null then now() end,
    case when p_state->>'platform' in ('ios', 'android', 'desktop') then p_state->>'platform' end
  from (select 1) one left join public.profiles u on u.id = v_uid
  on conflict (device_id) do update set
    step = greatest(d.step, excluded.step),
    finished_at = coalesce(d.finished_at, excluded.finished_at),
    commentary = coalesce(excluded.commentary, d.commentary),
    wants_reminder = coalesce(excluded.wants_reminder, d.wants_reminder),
    -- What led to the sign-up, and not what was pressed later
    signup_from = case when d.user_id is null then coalesce(excluded.signup_from, d.signup_from)
      else d.signup_from end,
    user_id = coalesce(d.user_id, excluded.user_id),
    linked_at = coalesce(d.linked_at, excluded.linked_at)
  -- Someone else's account on the same phone: their use is not counted here
  where d.user_id is null or excluded.user_id is null or d.user_id = excluded.user_id;
  if not found then return; end if;

  insert into public.onboarding_days as t (device_id, day) values (p_device, v_today)
  on conflict (device_id, day) do update set
    -- Coming back within half an hour is still the same visit
    visits = t.visits + (t.last_at < now() - interval '30 minutes')::int,
    last_at = now();

  if jsonb_typeof(p_state->'studied') = 'object' then
    insert into public.onboarding_days as t (device_id, day, aliyot)
    select p_device, s.key::date, least(greatest(s.value::int, 0), 60)
    from jsonb_each_text(p_state->'studied') s
    where s.key ~ '^\d{4}-\d{2}-\d{2}$' and s.value ~ '^\d{1,3}$'
      and s.key::date between v_today - 31 and v_today + 1
    limit 32
    on conflict (device_id, day) do update set aliyot = greatest(t.aliyot, excluded.aliyot);
  end if;
end;
$$;

-- The numbers of both versions, since the test began. Admins only.
create function public.get_admin_onboarding(p_include_admins boolean default false) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;

  return (
    with people as (
      select d.*, (d.started_at at time zone 'Asia/Jerusalem')::date as first_day
      from public.onboarding_devices d
      left join public.profiles p on p.id = d.user_id
      where d.is_random and not d.is_test
        and (p_include_admins or not coalesce(p.is_admin, false))
        -- Had an account before: only opened the app on another phone
        and (p.id is null or p.created_at >= d.started_at - interval '1 hour')
    ),
    -- After signing up, also what they did on another phone
    active as (
      select t.device_id, t.day, t.visits from public.onboarding_days t
      join people using (device_id)
      union all
      select o.device_id, v.day, v.visits from people o
      join public.user_visits v on v.user_id = o.user_id
      union all
      select o.device_id, (a.completed_at at time zone 'Asia/Jerusalem')::date, 0 from people o
      join public.aliyah_progress a on a.user_id = o.user_id and a.completed
    ),
    days as (
      select device_id, day, max(visits) as visits from active group by 1, 2
    ),
    each as (
      select o.*,
        greatest(
          (select coalesce(sum(t.aliyot), 0) from public.onboarding_days t
            where t.device_id = o.device_id),
          (select count(*) from public.aliyah_progress a
            where a.user_id = o.user_id and a.completed)) as aliyot,
        v_today - o.first_day as age,
        (select count(*) from days s where s.device_id = o.device_id) as days,
        (select coalesce(sum(s.visits), 0) from days s where s.device_id = o.device_id) as visits,
        (select max(s.day) - o.first_day from days s where s.device_id = o.device_id) as last
      from people o
    )
    select jsonb_build_object(
      'split', (select onboarding_variant from public.app_settings where id = 1),
      'startedOn', (select min(first_day) from people),
      'today', v_today,
      'variants', (
        select jsonb_object_agg(v.name, (
          select jsonb_build_object(
            'people', count(*),
            'reached', (select jsonb_agg((select count(*) from each e
              where e.variant = v.name and e.step >= n) order by n) from generate_series(1, 5) n),
            'finished', count(*) filter (where finished_at is not null),
            'studied', count(*) filter (where aliyot > 0),
            'aliyot', coalesce(sum(aliyot), 0),
            'signedUp', count(*) filter (where user_id is not null),
            'studiedSignedUp', count(*) filter (where aliyot > 0 and user_id is not null),
            -- Out of those who had the time to come back
            'couldReturn', count(*) filter (where age >= 1),
            'returned', count(*) filter (where age >= 1 and last >= 1),
            'couldStay', count(*) filter (where age >= 7),
            'stayed', count(*) filter (where age >= 7 and last >= 7),
            -- Per week, and the first week counts as a whole one
            'daysPerWeek', round(avg(days * 7.0 / greatest(age + 1, 7)), 1),
            'visitsPerWeek', round(avg(visits * 7.0 / greatest(age + 1, 7)), 1),
            'rashi', count(*) filter (where commentary = 'rashi'),
            'onkelos', count(*) filter (where commentary = 'onkelos'),
            'reminder', count(*) filter (where wants_reminder)
          ) from each where variant = v.name))
        from (values ('short'), ('long')) v(name)),
      'signupFrom', (select coalesce(jsonb_object_agg(f, n), '{}'::jsonb) from (
        select coalesce(signup_from, 'other') as f, count(*) as n
        from people where user_id is not null group by 1) s)
    )
  );
end;
$$;

revoke execute on function
  public.sync_onboarding(uuid, jsonb), public.get_admin_onboarding(boolean)
from public, anon, authenticated;
grant execute on function public.sync_onboarding(uuid, jsonb) to anon, authenticated;
grant execute on function public.get_admin_onboarding(boolean) to authenticated;
