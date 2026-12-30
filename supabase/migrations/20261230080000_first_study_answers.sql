-- The one-time questions after a user's first study: how it was, and how they
-- like to study. Both stay empty in ordinary feedback. Users can only add their
-- own answers, and only admins can read them, like the rest of the table.
alter table public.feedback
  add column liked text check (liked in ('yes', 'okay', 'no')),
  add column learning_way text
    check (learning_way in ('verse', 'all', 'rashi', 'app', 'other'));

grant insert (liked, learning_way) on public.feedback to authenticated;
