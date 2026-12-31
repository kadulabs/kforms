-- Who has removed submissions, and when. What was in them is not anywhere.
create table removals (
  id uuid primary key default uuidv7(),
  form_id uuid not null references forms,
  user_id uuid not null references users,
  removed_at timestamptz not null default now(),
  -- When it was only one. Nothing if they were all the ones that there were.
  number text,
  total integer not null check (total > 0)
);

create index on removals (form_id, id);
