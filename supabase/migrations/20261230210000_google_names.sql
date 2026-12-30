-- Fix 40: whoever signs in with Google appears by their Google name. Until now their
-- group saw the beginning of their email address, because the sign-up looked only for
-- the name that our own form sends.

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    split_part(new.email, '@', 1)
  ), 60));
  return new;
end;
$$;

-- Existing users, only where the name is still the one that was filled in for them:
-- a name written in the sign-up form stays, also when it looks like the email.
update public.profiles p
set display_name = left(trim(coalesce(
  nullif(trim(u.raw_user_meta_data->>'full_name'), ''), u.raw_user_meta_data->>'name')), 60)
from auth.users u
where u.id = p.id
  and p.display_name = split_part(u.email, '@', 1)
  and nullif(trim(u.raw_user_meta_data->>'display_name'), '') is null
  and coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(u.raw_user_meta_data->>'name'), '')) is not null;
