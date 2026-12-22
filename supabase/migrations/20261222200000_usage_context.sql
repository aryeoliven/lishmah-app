-- Fix 9, part 2: who is behind each piece of feedback, and how the app is used.
-- Only admins can read any of this, through get_admin_usage. No IP address and
-- no location are stored.

-- One row per user per day (Israel time) on which the app was opened.
create table public.user_visits (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  visits integer not null default 1,
  last_at timestamptz not null default now(),
  device text check (device in ('ios', 'android', 'desktop')),
  installed boolean not null default false,
  primary key (user_id, day)
);
create index user_visits_day_idx on public.user_visits (day);

-- How each user first arrived. Written once.
create table public.user_origins (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  source text not null check (source in ('invite', 'link', 'direct', 'unknown')),
  chavura_id uuid references public.chavurot (id) on delete set null,
  inviter_id uuid references public.profiles (id) on delete set null,
  -- True when the inviter is a guess (the group's founder), not from the link
  inferred boolean not null default false,
  referrer text check (char_length(referrer) <= 100),
  campaign text check (char_length(campaign) <= 100),
  recorded_at timestamptz not null default now()
);
create index user_origins_chavura_id_idx on public.user_origins (chavura_id);
create index user_origins_inviter_id_idx on public.user_origins (inviter_id);

alter table public.user_visits enable row level security;
alter table public.user_origins enable row level security;
revoke all on public.user_visits, public.user_origins from anon, authenticated;

-- Existing users: arrival was not recorded. Joining a group within a day of
-- signing up is a good hint that they came through its invite.
insert into public.user_origins (user_id, source, chavura_id, inviter_id, inferred)
select p.id,
  case when c.id is null then 'unknown' else 'invite' end,
  c.id, c.created_by, c.id is not null
from public.profiles p
left join public.chavura_members m
  on m.user_id = p.id and m.joined_at < p.created_at + interval '1 day'
left join public.chavurot c
  on c.id = m.chavura_id and c.created_by <> p.id
on conflict do nothing;

-- Called by the app when it is opened or brought back to the front.
-- p_origin: {join, by, ref, campaign}, as first seen on this device.
create function public.log_visit(
  p_device text,
  p_installed boolean,
  p_origin jsonb default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_group public.chavurot;
  v_inviter uuid;
  v_ref text := left(nullif(trim(p_origin->>'ref'), ''), 100);
  v_campaign text := left(nullif(trim(p_origin->>'campaign'), ''), 100);
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;

  insert into public.user_visits as v (user_id, day, device, installed)
  values (
    v_uid, (now() at time zone 'Asia/Jerusalem')::date,
    case when p_device in ('ios', 'android', 'desktop') then p_device end,
    coalesce(p_installed, false)
  )
  on conflict (user_id, day) do update set
    -- Coming back within half an hour is still the same visit
    visits = v.visits + (v.last_at < now() - interval '30 minutes')::int,
    last_at = now(),
    device = coalesce(excluded.device, v.device),
    installed = v.installed or excluded.installed;

  if exists (select 1 from public.user_origins where user_id = v_uid) then
    return;
  end if;

  select * into v_group from public.chavurot
  where invite_code = upper(trim(p_origin->>'join'));
  if v_group.id is not null then
    select user_id into v_inviter from public.chavura_members
    where chavura_id = v_group.id and user_id <> v_uid
      and left(user_id::text, 8) = lower(p_origin->>'by')
    limit 1;
  end if;

  insert into public.user_origins
    (user_id, source, chavura_id, inviter_id, inferred, referrer, campaign)
  values (
    v_uid,
    case
      when v_group.id is not null then 'invite'
      when v_ref is not null or v_campaign is not null then 'link'
      else 'direct'
    end,
    v_group.id,
    coalesce(v_inviter, nullif(v_group.created_by, v_uid)),
    v_group.id is not null and v_inviter is null,
    v_ref, v_campaign
  )
  on conflict do nothing;
end;
$$;

-- Everything we know about one user, as of now.
create function public.user_context(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with t as (select (now() at time zone 'Asia/Jerusalem')::date as today),
  study as (
    select parasha_key, (completed_at at time zone 'Asia/Jerusalem')::date as day
    from public.aliyah_progress where user_id = p_user and completed
  ),
  active as (
    select day from study
    union
    select day from public.user_visits where user_id = p_user
  ),
  recent as (
    select count(*)::int as days from active, t where day > t.today - 30
  ),
  latest as (
    select device, installed from public.user_visits
    where user_id = p_user order by day desc limit 1
  ),
  base as (
    select p.*, (p.created_at at time zone 'Asia/Jerusalem')::date as joined, t.today
    from public.profiles p, t where p.id = p_user
  )
  select jsonb_build_object(
    'joined', b.joined,
    'daysSinceJoined', b.today - b.joined,
    'lastActive', (select max(day) from active),
    'activeDays30', r.days,
    'frequency', case
      when b.today - b.joined <= 2 then 'new'
      when r.days = 0 then 'dormant'
      when r.days >= 0.6 * least(30, b.today - b.joined + 1) then 'daily'
      when r.days * 7 >= least(30, b.today - b.joined + 1) then 'weekly'
      else 'monthly'
    end,
    'visits30', (select coalesce(sum(visits), 0) from public.user_visits
      where user_id = p_user and day > b.today - 30),
    'aliyot', (select count(*) from study),
    'studyDays', (select count(distinct day) from study),
    'parashot', (select count(*) from
      (select 1 from study group by parasha_key having count(*) = 7) done),
    -- The stored streak is only updated when studying, so an old one is over
    'streak', case when b.last_study_date >= b.today - 2 then b.current_streak else 0 end,
    'longestStreak', b.longest_streak,
    'pearls', b.pearls_balance,
    'chavura', (select c.name from public.chavura_members m
      join public.chavurot c on c.id = m.chavura_id where m.user_id = p_user limit 1),
    'notes', (select count(*) from public.shabbat_notes where user_id = p_user),
    'feedbackCount', (select count(*) from public.feedback where user_id = p_user),
    'device', (select device from latest),
    'installed', (select installed from latest),
    'source', coalesce(o.source, 'unknown'),
    'inviter', (select display_name from public.profiles where id = o.inviter_id),
    'inviterInferred', coalesce(o.inferred, false),
    'referrer', coalesce(o.campaign, o.referrer)
  )
  from base b cross join recent r
  left join public.user_origins o on o.user_id = b.id;
$$;

-- Feedback keeps a snapshot of its author at the moment it was written.
alter table public.feedback add column context jsonb;

create function public.set_feedback_context() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.context := public.user_context(new.user_id);
  return new;
end;
$$;
create trigger trg_feedback_context before insert on public.feedback
  for each row execute function public.set_feedback_context();

update public.feedback set context = public.user_context(user_id);

-- The whole admin screen in one call. Dates are Israel days, both inclusive.
create function public.get_admin_usage(
  p_from date, p_to date, p_include_admins boolean default true
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Asia/Jerusalem')::date;
  v_first date;
  v_from date;
  v_to date;
  v_step text;
  v_result jsonb;
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;

  select min((created_at at time zone 'Asia/Jerusalem')::date) into v_first
  from public.profiles;
  v_to := least(coalesce(p_to, v_today), v_today);
  v_from := least(greatest(coalesce(p_from, v_first), v_first), v_to);
  v_step := case when v_to - v_from < 45 then 'day'
                 when v_to - v_from < 370 then 'week' else 'month' end;

  with people as (
    select id, display_name, is_admin,
      (created_at at time zone 'Asia/Jerusalem')::date as joined
    from public.profiles where p_include_admins or not is_admin
  ),
  study as (
    select a.user_id, a.parasha_key, a.aliyah_num, a.best_quiz_pearls,
      (a.completed_at at time zone 'Asia/Jerusalem')::date as day
    from public.aliyah_progress a join people p on p.id = a.user_id
    where a.completed
  ),
  active as (
    select user_id, day from study
    union
    select v.user_id, v.day from public.user_visits v join people p on p.id = v.user_id
  ),
  -- This period, and the one of the same length right before it
  spans as (
    select 'now' as span, v_from as a, v_to as b
    union all select 'before', v_from - (v_to - v_from + 1), v_from - 1
  ),
  totals as (
    select span, jsonb_build_object(
      'newUsers', (select count(*) from people where joined between a and b),
      'activeUsers', (select count(distinct user_id) from active where day between a and b),
      'studyingUsers', (select count(distinct user_id) from study where day between a and b),
      'aliyot', (select count(*) from study where day between a and b),
      'visits', (select coalesce(sum(visits), 0) from public.user_visits v
        join people p on p.id = v.user_id where day between a and b)
    ) as t from spans
  ),
  -- Weeks start on Sunday
  buckets as (
    select g::date as start,
      (g + case v_step when 'day' then interval '1 day' when 'week' then interval '7 days'
        else interval '1 month' end)::date - 1 as finish
    from generate_series(
      case v_step when 'day' then v_from
        when 'week' then v_from - extract(dow from v_from)::int
        else date_trunc('month', v_from)::date end::timestamp,
      v_to::timestamp,
      case v_step when 'day' then interval '1 day' when 'week' then interval '7 days'
        else interval '1 month' end
    ) g
  )
  select jsonb_build_object(
    'from', v_from,
    'to', v_to,
    'step', v_step,
    'trackingSince', (select min(day) from public.user_visits),
    'totalUsers', (select count(*) from people where joined <= v_to),
    'totals', (select t from totals where span = 'now'),
    -- No comparison when the earlier period starts before the app did
    'before', (select t from totals where span = 'before'
      and v_from - (v_to - v_from + 1) >= v_first),
    'series', (select jsonb_agg(jsonb_build_object(
        'start', start,
        'active', (select count(distinct user_id) from active
          where day between greatest(start, v_from) and least(finish, v_to)),
        'aliyot', (select count(*) from study
          where day between greatest(start, v_from) and least(finish, v_to))
      ) order by start) from buckets),
    'aliyot', (select jsonb_agg((select count(*) from study
        where aliyah_num = n and day between v_from and v_to) order by n)
      from generate_series(1, 7) n),
    'quizAverage', (select round(avg(best_quiz_pearls), 1) from study
      where day between v_from and v_to),
    'inChavura', (select count(distinct m.user_id) from public.chavura_members m
      join people p on p.id = m.user_id),
    'notes', (select count(*) from public.shabbat_notes n join people p on p.id = n.user_id
      where (n.created_at at time zone 'Asia/Jerusalem')::date between v_from and v_to),
    'encouragements', (select count(*) from public.chavura_interactions i
      join people p on p.id = i.from_user_id
      where (i.created_at at time zone 'Asia/Jerusalem')::date between v_from and v_to),
    'users', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', display_name, 'isAdmin', is_admin,
        'context', public.user_context(id))), '[]'::jsonb)
      from people where joined <= v_to),
    'feedback', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', f.id, 'screen', f.screen, 'message', f.message,
        'createdAt', f.created_at, 'name', p.display_name,
        'context', f.context) order by f.created_at desc), '[]'::jsonb)
      from public.feedback f join people p on p.id = f.user_id
      where (f.created_at at time zone 'Asia/Jerusalem')::date between v_from and v_to)
  ) into v_result;
  return v_result;
end;
$$;

revoke execute on function
  public.log_visit(text, boolean, jsonb),
  public.user_context(uuid),
  public.set_feedback_context(),
  public.get_admin_usage(date, date, boolean)
from public, anon, authenticated;
grant execute on function
  public.log_visit(text, boolean, jsonb),
  public.get_admin_usage(date, date, boolean)
to authenticated;
