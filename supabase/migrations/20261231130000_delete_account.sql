-- Fix 54: users delete their own account, with everything we keep about them.
--
-- Deleting the row in auth.users is the whole deletion: the sign-in, the profile and every table
-- of the app follow it by "on delete cascade". This function takes care of what would not follow,
-- or would take too much with it:
-- - A group follows the user who opened it, and with it the notes of all its members. So it is
--   handed over first. Only a group with nobody else in it is deleted.
-- - The user's name inside the usage snapshot of feedback that friends they invited wrote.
-- - The photo is a file, which SQL cannot delete. The app deletes it first, and this checks.

-- How many accounts were deleted, by day. Nothing here says whose.
create table public.account_deletions (
  id bigint generated always as identity primary key,
  day date not null default (now() at time zone 'Asia/Jerusalem')::date
);
alter table public.account_deletions enable row level security;
revoke all on public.account_deletions from anon, authenticated;

-- Only ever the caller's own account: there is no parameter for whose.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_group uuid;
begin
  if v_uid is null then raise exception 'Not authenticated'; end if;

  -- Already deleted, and the answer did not reach the phone: a second try succeeds
  perform 1 from auth.users where id = v_uid for update;
  if not found then return; end if;

  -- An admin is first removed from the admins, so that the app is never left without one
  if exists (select 1 from public.profiles where id = v_uid and is_admin) then
    raise exception 'ADMIN_ACCOUNT';
  end if;
  if exists (select 1 from storage.objects
    where bucket_id = 'avatars' and starts_with(name, v_uid || '/')) then
    raise exception 'PHOTO_LEFT';
  end if;

  -- Leaving makes the member who joined first the leader, and deletes an empty group
  for v_group in
    select chavura_id from public.chavura_members where user_id = v_uid
  loop
    perform 1 from public.chavurot where id = v_group for update;
    perform public.leave_chavura(v_group);
  end loop;
  update public.chavurot c set created_by = next.user_id
  from (
    select distinct on (m.chavura_id) m.chavura_id, m.user_id
    from public.chavura_members m
    order by m.chavura_id, (m.role = 'leader') desc, m.joined_at
  ) next
  where c.created_by = v_uid and next.chavura_id = c.id;

  update public.feedback f set context = jsonb_set(f.context, '{inviter}', 'null')
  from public.user_origins o
  where o.user_id = f.user_id and o.inviter_id = v_uid and f.context ? 'inviter';

  -- An unfinished sign-in is not tied to the user by a foreign key
  delete from auth.flow_state where user_id = v_uid;
  delete from auth.users where id = v_uid;

  insert into public.account_deletions default values;
end;
$$;
revoke execute on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- Dates are Israel days, both inclusive; null means no limit. Admins only.
create function public.get_admin_deleted_accounts(p_from date, p_to date) returns integer
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not authorized'; end if;
  return (select count(*) from public.account_deletions
    where (p_from is null or day >= p_from) and (p_to is null or day <= p_to));
end;
$$;
revoke execute on function public.get_admin_deleted_accounts(date, date)
  from public, anon, authenticated;
grant execute on function public.get_admin_deleted_accounts(date, date) to authenticated;
