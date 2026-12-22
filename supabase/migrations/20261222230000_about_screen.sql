-- Fix 12: the About screen. Counts who opened it, and lets feedback say it was
-- sent from there. Additive only; get_admin_usage is not touched.

alter table public.feedback drop constraint feedback_screen_check;
alter table public.feedback add constraint feedback_screen_check
  check (screen in ('path', 'group', 'shop', 'study', 'about'));

-- One row each time a user opens the About screen.
create table public.about_opens (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index about_opens_user_id_idx on public.about_opens (user_id);

-- Users can only add their own rows, and cannot set the date. Nobody reads the
-- table directly.
alter table public.about_opens enable row level security;
revoke all on public.about_opens from anon, authenticated;
grant insert (user_id) on public.about_opens to authenticated;
create policy about_opens_insert_own on public.about_opens
  for insert to authenticated with check (user_id = (select auth.uid()));

-- Dates are Israel days, both inclusive; null means no limit. Admins only.
create function public.get_admin_about_usage(
  p_from date, p_to date, p_include_admins boolean default true
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;

  return (
    select jsonb_build_object(
      'people', count(distinct o.user_id), 'opens', count(*))
    from public.about_opens o join public.profiles p on p.id = o.user_id
    where (p_include_admins or not p.is_admin)
      and (p_from is null or (o.created_at at time zone 'Asia/Jerusalem')::date >= p_from)
      and (p_to is null or (o.created_at at time zone 'Asia/Jerusalem')::date <= p_to)
  );
end;
$$;
revoke execute on function public.get_admin_about_usage(date, date, boolean)
  from public, anon, authenticated;
grant execute on function public.get_admin_about_usage(date, date, boolean)
  to authenticated;
