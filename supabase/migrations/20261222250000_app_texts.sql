-- Fix 14: texts the admins changed in the admin panel. Only edits are stored;
-- a text without a row uses the wording in src/i18n/he.ts.

create table public.app_texts (
  key text primary key check (char_length(key) between 1 and 200),
  value text not null check (char_length(btrim(value)) between 1 and 1000),
  updated_at timestamptz not null default now()
);

-- Everyone reads, also before signing in (the sign-in screen has texts too).
-- Only admins change.
alter table public.app_texts enable row level security;
revoke all on public.app_texts from anon, authenticated;
grant select on public.app_texts to anon, authenticated;
grant insert, update, delete on public.app_texts to authenticated;
create policy "Everyone reads texts" on public.app_texts
  for select to anon, authenticated using (true);
create policy "Admins add texts" on public.app_texts
  for insert to authenticated with check ((select public.is_admin()));
create policy "Admins change texts" on public.app_texts
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins remove texts" on public.app_texts
  for delete to authenticated using ((select public.is_admin()));
