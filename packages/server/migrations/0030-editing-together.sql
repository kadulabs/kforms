-- Who has a form open in the editor, and where. It is only true for some seconds, so it is lost if the server fails.
create unlogged table editing_now (
  form_id uuid references forms,
  user_id uuid references users,
  primary key (form_id, user_id),
  -- To tell one from another while they are there.
  colour smallint not null check (colour between 1 and 5),
  came_at timestamptz not null default now(),
  -- The last time that they did something.
  active_at timestamptz not null default now(),
  -- If nothing else is heard, they have left.
  until timestamptz not null,
  -- What they have chosen, and the text that they are writing.
  place text,
  writing text
);

-- Who has changed each part of a draft since it was published for the last time, and in which revision.
create table draft_authors (
  form_id uuid references forms,
  part text,
  user_id uuid references users,
  revision integer not null,
  primary key (form_id, part, user_id)
);
