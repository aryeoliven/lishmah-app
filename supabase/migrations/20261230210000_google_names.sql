-- Fix 40: whoever signs in with Google appears by their first name. Until now their
-- group saw the beginning of their email address, because the sign-up looked only for
-- the name that our own form sends. The family name is not copied to the profile.

-- The first word of the name that Google sends, or null
create function public.google_first_name(p_meta jsonb) returns text
language sql immutable set search_path = '' as $$
  select left((regexp_match(
    coalesce(nullif(trim(p_meta->>'full_name'), ''), p_meta->>'name'), '\S+'))[1], 60);
$$;
revoke execute on function public.google_first_name(jsonb) from public, anon, authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(
    left(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), 60),
    public.google_first_name(new.raw_user_meta_data),
    left(split_part(new.email, '@', 1), 60)
  ));
  return new;
end;
$$;

-- Existing users, only where the name is still the one that was filled in for them:
-- a name written in the sign-up form stays, also when it looks like the email.
update public.profiles p
set display_name = public.google_first_name(u.raw_user_meta_data)
from auth.users u
where u.id = p.id
  and p.display_name = split_part(u.email, '@', 1)
  and nullif(trim(u.raw_user_meta_data->>'display_name'), '') is null
  and public.google_first_name(u.raw_user_meta_data) is not null;
