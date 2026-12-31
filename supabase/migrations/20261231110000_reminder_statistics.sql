-- Fix 33: the statistics count as "studied" only a study that came after the reminder. Before,
-- one from the same morning counted too. They also tell which hours and weekdays people choose.
-- Nothing is stored differently.

create or replace function public.get_admin_reminders(
  p_from date, p_to date, p_include_admins boolean default true
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;

  return (
    with period as (
      select e.user_id, e.kind, e.text_id, d.day,
        -- Any aliyah after the reminder, on the same day
        e.kind = 'sent' and exists (
          select 1 from public.aliyah_progress a
          where a.user_id = e.user_id and a.completed
            and a.completed_at > e.created_at
            and (a.completed_at at time zone 'Asia/Jerusalem')::date = d.day) as studied
      from public.reminder_events e
      join public.profiles p on p.id = e.user_id
      cross join lateral (select (e.created_at at time zone 'Asia/Jerusalem')::date as day) d
      where (p_include_admins or not p.is_admin)
        and (p_from is null or d.day >= p_from) and (p_to is null or d.day <= p_to)
    ),
    now_on as (
      select s.weekday, extract(hour from s.remind_at)::int as hour from public.reminder_settings s
      join public.profiles p on p.id = s.user_id
      where s.is_on and (p_include_admins or not p.is_admin)
    )
    select jsonb_build_object(
      'onNow', (select count(*) from now_on),
      'weekly', (select count(*) from now_on where weekday is not null),
      -- Now, whatever the dates: the hours of everyone, the days of the weekly ones
      'hours', (select coalesce(jsonb_agg(h order by h.hour), '[]'::jsonb) from (
        select hour, count(*) as users from now_on group by hour) h),
      'days', (select coalesce(jsonb_agg(w order by w.weekday), '[]'::jsonb) from (
        select weekday, count(*) as users from now_on where weekday is not null group by weekday) w),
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
