-- Who receives an email when somebody asks something about a form. The row is here while that person wants it.
create table doubt_notices (
  form_id uuid not null references forms,
  user_id uuid not null references users,
  -- When the last doubt of the last email was asked: the ones after it have not been told.
  told_at timestamptz not null default now(),
  -- Not before: the ones that arrive together go in the same email, and after a failure it waits longer each time.
  send_at timestamptz not null default now(),
  attempts integer not null default 0,
  primary key (form_id, user_id)
);

-- The ones that wait for an answer, that are the fewest.
create index on doubts (form_id, asked_at) where settled_at is null;
