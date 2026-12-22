-- Fix 13: people who asked for an email when the shop opens.

create table public.shop_notify (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Each user sees, adds and removes only their own row
alter table public.shop_notify enable row level security;
revoke all on public.shop_notify from anon, authenticated;
grant select, delete on public.shop_notify to authenticated;
grant insert (user_id) on public.shop_notify to authenticated;
create policy "Read own shop sign-up" on public.shop_notify
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own shop sign-up" on public.shop_notify
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Remove own shop sign-up" on public.shop_notify
  for delete to authenticated using (user_id = (select auth.uid()));

-- The addresses to write to, oldest sign-up first. Admins only.
create function public.get_shop_notify_emails() returns text[]
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;

  return (
    select coalesce(array_agg(u.email::text order by n.created_at), '{}')
    from public.shop_notify n
    join auth.users u on u.id = n.user_id
    where u.email is not null
  );
end;
$$;
revoke execute on function public.get_shop_notify_emails() from public, anon, authenticated;
grant execute on function public.get_shop_notify_emails() to authenticated;
