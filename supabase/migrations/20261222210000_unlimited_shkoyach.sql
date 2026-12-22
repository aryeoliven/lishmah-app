-- Fix 10: a shkoyach can be sent any number of times. Until now the database
-- allowed one per sender, recipient, type and day.
alter table public.chavura_interactions
  drop constraint chavura_interactions_chavura_id_from_user_id_to_user_id_int_key;
