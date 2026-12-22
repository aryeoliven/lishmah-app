-- Fix 13: the temporary shop. Counts who opens the shop, each prize and each
-- filter, so the admin panel can show which prizes draw interest.

-- One row per user, day and target. target: 'shop', 'prize:<id>' or 'filter:<id>'.
create table public.shop_views (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  target text not null check (target ~ '^(shop|(prize|filter):[a-z]{1,20})$'),
  views integer not null default 1,
  primary key (user_id, day, target)
);

-- Clients cannot read or write the table, only call the functions below
alter table public.shop_views enable row level security;
revoke all on public.shop_views from anon, authenticated;

create function public.log_shop_view(p_target text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;

  insert into public.shop_views as v (user_id, day, target)
  values (auth.uid(), (now() at time zone 'Asia/Jerusalem')::date, p_target)
  on conflict (user_id, day, target) do update set views = v.views + 1;
end;
$$;
revoke execute on function public.log_shop_view(text) from public, anon, authenticated;
grant execute on function public.log_shop_view(text) to authenticated;

create function public.get_admin_shop(
  p_from date, p_to date, p_include_admins boolean default true
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;

  return jsonb_build_object(
    'trackingSince', (select min(day) from public.shop_views),
    'targets', (
      select coalesce(jsonb_object_agg(target,
        jsonb_build_object('users', users, 'views', views)), '{}'::jsonb)
      from (
        select v.target, count(distinct v.user_id) as users, sum(v.views) as views
        from public.shop_views v
        join public.profiles p on p.id = v.user_id
        where v.day between p_from and p_to
          and (p_include_admins or not p.is_admin)
        group by v.target
      ) t
    )
  );
end;
$$;
revoke execute on function public.get_admin_shop(date, date, boolean) from public, anon, authenticated;
grant execute on function public.get_admin_shop(date, date, boolean) to authenticated;
