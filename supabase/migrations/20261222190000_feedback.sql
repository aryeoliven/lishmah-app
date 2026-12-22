-- Fix 9: in-app feedback, and a daily digest email.
--
-- Not stored here because the repo is public: the vault secrets
--   feedback_digest_recipients  comma-separated emails; the first one is also
--                               the verified sender
--   feedback_cron_token         random token shared by the cron job and the
--                               edge function (created below)

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  screen text not null check (screen in ('path', 'group', 'shop', 'study')),
  message text not null check (char_length(trim(message)) between 2 and 1000),
  created_at timestamptz not null default now(),
  -- When it went out in a digest email; null = still waiting
  digested_at timestamptz
);

create index feedback_user_id_idx on public.feedback (user_id);
create index feedback_waiting_idx on public.feedback (created_at)
  where digested_at is null;

alter table public.feedback enable row level security;

-- Users can only add their own feedback, and cannot set the date or the
-- digest mark. Only admins can read it.
revoke all on public.feedback from anon, authenticated;
grant insert (user_id, screen, message) on public.feedback to authenticated;
grant select on public.feedback to authenticated;
grant select, update on public.feedback to service_role;

create policy feedback_insert_own on public.feedback
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy feedback_select_admin on public.feedback
  for select to authenticated
  using (public.is_admin());

-- Daily digest -------------------------------------------------------------

create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret(
  encode(extensions.gen_random_bytes(32), 'hex'),
  'feedback_cron_token'
);

-- Called by the feedback-digest edge function only. Returns null when the
-- token is wrong, so nobody else can trigger the email.
create function public.get_feedback_digest(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
begin
  select decrypted_secret into v_expected
  from vault.decrypted_secrets where name = 'feedback_cron_token';

  if v_expected is null or p_token is distinct from v_expected then
    return null;
  end if;

  return jsonb_build_object(
    'recipients', (
      select decrypted_secret from vault.decrypted_secrets
      where name = 'feedback_digest_recipients'
    ),
    'items', coalesce((
      select jsonb_agg(to_jsonb(waiting) order by waiting.created_at)
      from (
        select f.id, f.screen, f.message, f.created_at, p.display_name
        from public.feedback f
        join public.profiles p on p.id = f.user_id
        where f.digested_at is null
        order by f.created_at
        limit 200
      ) waiting
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.get_feedback_digest(text)
  from public, anon, authenticated;
grant execute on function public.get_feedback_digest(text) to service_role;

-- 05:00 UTC = 07:00 in Israel in winter, 08:00 in summer.
-- Sunday to Friday; Shabbat's feedback goes out on Sunday.
select cron.schedule(
  'feedback-digest',
  '0 5 * * 0-5',
  $$
  select net.http_post(
    url := 'https://kdffhugwzpqtxhgxqzlo.supabase.co/functions/v1/feedback-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-token', (
        select decrypted_secret from vault.decrypted_secrets
        where name = 'feedback_cron_token'
      )
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $$
);
