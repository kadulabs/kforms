-- The forms that are offered to who has sent another one, such as the justification of an aid.
create table next_forms (
  form_id uuid not null references forms,
  next_id uuid not null references forms,
  -- In which states of a request it is offered. Nothing: as soon as it is sent.
  states text[],
  -- What each of its questions begins with: a question of the one before.
  brought jsonb not null default '{}',
  added_at timestamptz not null default now(),
  primary key (form_id, next_id),
  check (form_id <> next_id)
);
create index on next_forms (next_id);

-- The one after which somebody has sent this one.
alter table submissions add column after_id uuid references submissions on delete set null;
create index on submissions (after_id) where after_id is not null;
