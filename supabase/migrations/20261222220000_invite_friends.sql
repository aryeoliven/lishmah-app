-- Fix 11: inviting friends. The inviter earns pearls for every friend who joins
-- the app through their link, with no limit. The friend earns nothing.

alter table public.app_settings
  add column invite_pearls smallint not null default 3 check (invite_pearls >= 0);

-- One row each time a user opens WhatsApp with an invite, or copies the group
-- code. Whether the message was then sent is not known.
create table public.invite_shares (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  target text not null check (target in ('group', 'app')),
  created_at timestamptz not null default now()
);
create index invite_shares_user_id_idx on public.invite_shares (user_id);

alter table public.invite_shares enable row level security;
revoke all on public.invite_shares from anon, authenticated;
grant insert (user_id, target) on public.invite_shares to authenticated;
create policy invite_shares_insert_own on public.invite_shares
  for insert to authenticated with check (user_id = (select auth.uid()));

-- One row per friend who joined, written by log_visit. The pearls reach the
-- inviter's balance when their app calls claim_invite_rewards.
create table public.invite_rewards (
  invited_id uuid primary key references public.profiles (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  pearls smallint not null,
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);
create index invite_rewards_inviter_id_idx on public.invite_rewards (inviter_id);

alter table public.invite_rewards enable row level security;
revoke all on public.invite_rewards from anon, authenticated;

-- p_known_balance: the balance on the device, which may be ahead of the
-- database when something was earned offline. Returns null when nothing waits.
create function public.claim_invite_rewards(p_known_balance integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_pearls integer;
  v_names jsonb;
  v_balance integer;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;

  with claimed as (
    update public.invite_rewards set claimed_at = now()
    where inviter_id = v_uid and claimed_at is null
    returning invited_id, pearls, created_at
  )
  select sum(c.pearls), jsonb_agg(p.display_name order by c.created_at)
  into v_pearls, v_names
  from claimed c join public.profiles p on p.id = c.invited_id;

  if coalesce(v_pearls, 0) = 0 then return null; end if;

  update public.profiles
  set pearls_balance = greatest(pearls_balance, p_known_balance) + v_pearls
  where id = v_uid
  returning pearls_balance into v_balance;

  return jsonb_build_object('pearls', v_pearls, 'names', v_names, 'balance', v_balance);
end;
$$;
revoke execute on function public.claim_invite_rewards(integer) from public, anon, authenticated;
grant execute on function public.claim_invite_rewards(integer) to authenticated;

-- Same as before, and also: links to the app without a group (?by alone),
-- and a reward for the inviter.
create or replace function public.log_visit(
  p_device text,
  p_installed boolean,
  p_origin jsonb default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_group public.chavurot;
  v_inviter uuid;
  v_origin jsonb := p_origin;
  v_by text;
  v_ref text;
  v_campaign text;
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

  -- The confirmation email may open in another browser, which never saw the
  -- invite link. The sign-up form keeps a copy of the origin for that case.
  if coalesce(v_origin->>'join', v_origin->>'by') is null then
    select coalesce(nullif(raw_user_meta_data->'origin', 'null'), v_origin) into v_origin
    from auth.users where id = v_uid;
  end if;
  v_by := lower(v_origin->>'by');
  v_ref := left(nullif(trim(v_origin->>'ref'), ''), 100);
  v_campaign := left(nullif(trim(v_origin->>'campaign'), ''), 100);

  select * into v_group from public.chavurot
  where invite_code = upper(trim(v_origin->>'join'));
  if v_by ~ '^[0-9a-f]{8}$' then
    select id into v_inviter from public.profiles
    where left(id::text, 8) = v_by and id <> v_uid
    limit 1;
  end if;

  insert into public.user_origins
    (user_id, source, chavura_id, inviter_id, inferred, referrer, campaign)
  values (
    v_uid,
    case
      when v_group.id is not null or v_inviter is not null then 'invite'
      when v_ref is not null or v_campaign is not null then 'link'
      else 'direct'
    end,
    v_group.id,
    coalesce(v_inviter, nullif(v_group.created_by, v_uid)),
    v_group.id is not null and v_inviter is null,
    v_ref, v_campaign
  )
  on conflict do nothing;

  -- The first row of a user is the moment of joining. A guessed inviter
  -- earns nothing.
  if found and v_inviter is not null then
    insert into public.invite_rewards (invited_id, inviter_id, pearls)
    select v_uid, v_inviter, invite_pearls from public.app_settings where id = 1
    on conflict do nothing;
  end if;
end;
$$;

-- Same as before, with invitesShared and friendsJoined.
create or replace function public.user_context(p_user uuid) returns jsonb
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
    'invitesShared', (select count(*) from public.invite_shares where user_id = p_user),
    'friendsJoined', (select count(*) from public.invite_rewards where inviter_id = p_user),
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

-- Same as before, with invites.
create or replace function public.get_admin_usage(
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
    'invites', jsonb_build_object(
      'shared', (select count(*) from public.invite_shares s join people p on p.id = s.user_id
        where (s.created_at at time zone 'Asia/Jerusalem')::date between v_from and v_to),
      'sharers', (select count(distinct s.user_id) from public.invite_shares s
        join people p on p.id = s.user_id
        where (s.created_at at time zone 'Asia/Jerusalem')::date between v_from and v_to),
      'joined', (select count(*) from public.invite_rewards r join people p on p.id = r.inviter_id
        where (r.created_at at time zone 'Asia/Jerusalem')::date between v_from and v_to),
      'pearls', (select coalesce(sum(r.pearls), 0) from public.invite_rewards r
        join people p on p.id = r.inviter_id
        where (r.created_at at time zone 'Asia/Jerusalem')::date between v_from and v_to)
    ),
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
