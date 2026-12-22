-- Fix 9: in-app feedback, read in the admin panel.
-- Final state. The live project also ran, and then removed, a daily email job.

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  screen text not null check (screen in ('path', 'group', 'shop', 'study')),
  message text not null check (char_length(trim(message)) between 2 and 1000),
  created_at timestamptz not null default now()
);

create index feedback_user_id_idx on public.feedback (user_id);

alter table public.feedback enable row level security;

-- Users can only add their own feedback, and cannot set the date.
-- Only admins can read it.
revoke all on public.feedback from anon, authenticated;
grant insert (user_id, screen, message) on public.feedback to authenticated;
grant select on public.feedback to authenticated;

create policy feedback_insert_own on public.feedback
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy feedback_select_admin on public.feedback
  for select to authenticated
  using (public.is_admin());
