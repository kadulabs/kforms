-- The forms that somebody puts together, to find them. Only that person knows that they exist, and nobody can do anything else with a
-- form because it is in one.
create table collections (
  id uuid primary key default uuidv7(),
  user_id uuid not null references users,
  name text not null,
  -- Its name without capital letters nor accents: there are not two that are read the same.
  key text not null,
  unique (user_id, key)
);

-- A form can be in several. If who has it there cannot enter in it any more, it is not seen, but it is still there if they come back.
create table collection_forms (
  collection_id uuid references collections on delete cascade,
  form_id uuid references forms,
  primary key (collection_id, form_id)
);
create index on collection_forms (form_id);
