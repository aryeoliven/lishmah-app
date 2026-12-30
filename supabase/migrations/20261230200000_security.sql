-- Fix 24: safety check. Works with the app as it was before this fix, so it can be
-- applied before the new version is published.
--
-- 1. Pearls are counted by the database, from what was studied. Until now the app
--    sent the balance itself, so anyone signed in could send any number.
-- 2. People act only inside their own group, and change only what the app changes.
-- 3. The list of the avatars bucket is closed: it showed every user's id and photo.

-- 1. Pearls ------------------------------------------------------------------------

-- What each user already received, so nothing is given twice, also when the row it
-- came from was deleted. Not readable by clients.
create table public.pearl_awards (
  user_id uuid not null references public.profiles (id) on delete cascade,
  source text not null check (source in ('aliyah', 'quiz', 'chest', 'note', 'group_chest')),
  -- The parasha, and for an aliyah also its number: 'shemot:3'
  ref text not null,
  pearls integer not null check (pearls >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, source, ref)
);
alter table public.pearl_awards enable row level security;
revoke all on public.pearl_awards from anon, authenticated;

-- Everything given so far. Balances stay as they are.
insert into public.pearl_awards (user_id, source, ref, pearls)
select a.user_id, 'aliyah', a.parasha_key || ':' || a.aliyah_num, s.base_aliyah_pearls
from public.aliyah_progress a, public.app_settings s
where s.id = 1 and a.completed and a.base_claimed
union all
select user_id, 'quiz', parasha_key || ':' || aliyah_num, best_quiz_pearls
from public.aliyah_progress where completed
union all
select user_id, 'chest', parasha_key, pearls_awarded from public.parasha_chests
union all
select user_id, 'note', parasha_key, pearls_awarded from public.shabbat_note_rewards
union all
select user_id, 'group_chest', parasha_key, max(pearls_awarded)
from public.chavura_chest_claims group by user_id, parasha_key;

-- Gives pearls once for each thing. Only a quiz can grow later, by the difference.
-- Returns what was added.
create function public.grant_pearls(p_user uuid, p_source text, p_ref text, p_pearls integer)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_had integer;
  v_added integer;
begin
  -- One at a time for each user, so two requests together cannot count twice
  perform 1 from public.profiles where id = p_user for update;

  select pearls into v_had from public.pearl_awards
  where user_id = p_user and source = p_source and ref = p_ref;

  if v_had is null then
    -- 54 parashot and 7 that are also read as pairs. Invented names stop here.
    if (select count(*) from public.pearl_awards where user_id = p_user and source = p_source)
      >= 61 * (case when p_source in ('aliyah', 'quiz') then 7 else 1 end) then
      return 0;
    end if;
    insert into public.pearl_awards (user_id, source, ref, pearls)
    values (p_user, p_source, p_ref, p_pearls);
    v_added := p_pearls;
  elsif p_source = 'quiz' and p_pearls > v_had then
    update public.pearl_awards set pearls = p_pearls
    where user_id = p_user and source = p_source and ref = p_ref;
    v_added := p_pearls - v_had;
  else
    return 0;
  end if;

  if v_added > 0 then
    update public.profiles set pearls_balance = pearls_balance + v_added where id = p_user;
  end if;
  return v_added;
end;
$$;

create function public.award_aliyah() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not new.completed then return null; end if;

  perform public.grant_pearls(new.user_id, 'aliyah', new.parasha_key || ':' || new.aliyah_num,
    coalesce((select base_aliyah_pearls from public.app_settings where id = 1), 2));
  perform public.grant_pearls(new.user_id, 'quiz', new.parasha_key || ':' || new.aliyah_num,
    new.best_quiz_pearls);

  -- A treasure that was saved before the last aliyah arrived
  update public.parasha_chests set pearls_awarded = pearls_awarded
  where user_id = new.user_id and parasha_key = new.parasha_key and pearls_awarded = 0;
  return null;
end;
$$;
create trigger trg_award_aliyah after insert or update on public.aliyah_progress
  for each row execute function public.award_aliyah();

-- The amount is ours, whatever was sent: the treasure opens only after 7 aliyot
create function public.set_chest_pearls() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.pearls_awarded > 0
    and new.user_id = old.user_id and new.parasha_key = old.parasha_key then
    new.pearls_awarded := old.pearls_awarded;
  elsif (select count(*) from public.aliyah_progress where user_id = new.user_id
      and parasha_key = new.parasha_key and completed) = 7 then
    new.pearls_awarded := coalesce((select chest_bonus_pearls from public.app_settings where id = 1), 10);
  else
    new.pearls_awarded := 0;
  end if;
  return new;
end;
$$;
create trigger trg_set_chest_pearls before insert or update on public.parasha_chests
  for each row execute function public.set_chest_pearls();

create function public.award_chest() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.pearls_awarded > 0 then
    perform public.grant_pearls(new.user_id, 'chest', new.parasha_key, new.pearls_awarded);
  end if;
  return null;
end;
$$;
create trigger trg_award_chest after insert or update on public.parasha_chests
  for each row execute function public.award_chest();

-- The first note of each parasha
create function public.set_note_pearls() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.shabbat_notes
    where user_id = new.user_id and parasha_key = new.parasha_key) then
    raise exception 'NOTE_REQUIRED';
  end if;
  new.pearls_awarded := coalesce((select shabbat_note_pearls from public.app_settings where id = 1), 3);
  return new;
end;
$$;
create trigger trg_set_note_pearls before insert or update on public.shabbat_note_rewards
  for each row execute function public.set_note_pearls();

create function public.award_note() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.grant_pearls(new.user_id, 'note', new.parasha_key, new.pearls_awarded);
  return null;
end;
$$;
create trigger trg_award_note after insert on public.shabbat_note_rewards
  for each row execute function public.award_note();

-- Same as before, and also: once for each parasha, in whichever group. Until now
-- leaving a group and opening a new one gave the treasure again.
create or replace function public.claim_chavura_chest(p_chavura_id uuid, p_parasha_key text)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_members integer;
  v_total integer;
  v_mine integer;
  v_bonus integer;
begin
  if v_uid is null or not public.is_chavura_member(p_chavura_id) then
    raise exception 'Not authorized';
  end if;

  select count(*) into v_members
  from public.chavura_members where chavura_id = p_chavura_id;
  select count(*), count(*) filter (where a.user_id = v_uid) into v_total, v_mine
  from public.aliyah_progress a
  join public.chavura_members m on m.user_id = a.user_id
  where m.chavura_id = p_chavura_id and a.parasha_key = p_parasha_key and a.completed;
  if v_total < greatest(4, v_members * 4) or v_mine < 1 then
    raise exception 'CHEST_NOT_READY';
  end if;

  select group_chest_pearls into v_bonus from public.app_settings where id = 1;
  v_bonus := public.grant_pearls(v_uid, 'group_chest', p_parasha_key, coalesce(v_bonus, 10));

  insert into public.chavura_chest_claims (chavura_id, user_id, parasha_key, pearls_awarded)
  values (p_chavura_id, v_uid, p_parasha_key, v_bonus)
  on conflict do nothing;
  return v_bonus;
end;
$$;

-- Same as before, without trusting the balance that the device sends
create or replace function public.claim_invite_rewards(p_known_balance integer) returns jsonb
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

  update public.profiles set pearls_balance = pearls_balance + v_pearls
  where id = v_uid
  returning pearls_balance into v_balance;

  return jsonb_build_object('pearls', v_pearls, 'names', v_names, 'balance', v_balance);
end;
$$;

-- What a client sends about a profile. Runs as the caller, so that the functions
-- above, which run as the owner, can still change the balance.
-- The balance is ignored and not refused: the app sends it together with the streak.
create function public.guard_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('anon', 'authenticated') then return new; end if;

  new.pearls_balance := old.pearls_balance;
  new.created_at := old.created_at;
  new.display_name := left(new.display_name, 60);
  -- Only a photo that was uploaded to the app. An outside address would tell its
  -- owner who opened the group.
  if new.avatar_url is distinct from old.avatar_url and new.avatar_url is not null
    and not starts_with(new.avatar_url,
      'https://kdffhugwzpqtxhgxqzlo.supabase.co/storage/v1/object/public/avatars/' || new.id || '/') then
    raise exception 'Invalid avatar';
  end if;
  return new;
end;
$$;
create trigger trg_guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

revoke execute on function
  public.grant_pearls(uuid, text, text, integer),
  public.award_aliyah(), public.set_chest_pearls(), public.award_chest(),
  public.set_note_pearls(), public.award_note(), public.guard_profile(),
  public.handle_new_user(), public.prevent_admin_escalation()
from public, anon, authenticated;

-- 2. Groups ------------------------------------------------------------------------

-- A shkoyach reaches only someone from the same group
drop policy interactions_insert on public.chavura_interactions;
create policy interactions_insert on public.chavura_interactions
  for insert to authenticated
  with check (
    from_user_id = (select auth.uid())
    and public.is_chavura_member(chavura_id)
    and exists (select 1 from public.chavura_members m
      where m.chavura_id = chavura_interactions.chavura_id
        and m.user_id = chavura_interactions.to_user_id)
  );

-- Only the columns the app changes. Until now a note could be moved into a group its
-- writer is not in, and a shkoyach could be rewritten by whoever received it.
revoke update on public.chavura_interactions, public.shabbat_notes, public.chavurot
  from anon, authenticated;
grant update (seen) on public.chavura_interactions to authenticated;
grant update (content, updated_at) on public.shabbat_notes to authenticated;
grant update (name, dedication, study_time, updated_at) on public.chavurot to authenticated;

-- The name of a parasha, and not any text of any length
alter table public.aliyah_progress add constraint aliyah_progress_parasha_key_check
  check (parasha_key ~ '^[a-z0-9-]{2,60}$');
alter table public.parasha_chests add constraint parasha_chests_parasha_key_check
  check (parasha_key ~ '^[a-z0-9-]{2,60}$');
alter table public.shabbat_notes add constraint shabbat_notes_parasha_key_check
  check (parasha_key ~ '^[a-z0-9-]{2,60}$');
alter table public.shabbat_note_rewards add constraint shabbat_note_rewards_parasha_key_check
  check (parasha_key ~ '^[a-z0-9-]{2,60}$');
alter table public.chavura_interactions add constraint chavura_interactions_parasha_key_check
  check (parasha_key ~ '^[a-z0-9-]{2,60}$');

-- Whoever is not signed in only reads (the texts, the questions and the settings).
-- The is_* functions stay open to them, because the reading rules call them.
revoke insert, update, delete, truncate, references, trigger
  on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
revoke execute on function
  public.claim_chavura_chest(uuid, text),
  public.create_chavura(text, text, text),
  public.join_chavura_by_code(text),
  public.leave_chavura(uuid),
  public.get_chavura_weekly_dashboard(uuid, text, date)
from public, anon;
grant execute on function
  public.claim_chavura_chest(uuid, text),
  public.create_chavura(text, text, text),
  public.join_chavura_by_code(text),
  public.leave_chavura(uuid),
  public.get_chavura_weekly_dashboard(uuid, text, date)
to authenticated;

-- 3. Photos ------------------------------------------------------------------------

-- The photos still open by their address. Only listing them is closed.
drop policy avatars_public_read on storage.objects;
create policy avatars_user_read on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- The app sends a small picture (under 150 KB). Until now any file of any size went in.
update storage.buckets
set file_size_limit = 1048576, allowed_mime_types = array['image/webp', 'image/jpeg']
where id = 'avatars';
