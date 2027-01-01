-- In which state each submission of a request is. Nothing while nobody has done anything with it.
alter table submissions add column state text check (state <> '');

-- Every time that somebody has put it in another one.
create table state_changes (
  id uuid primary key default uuidv7(),
  submission_id uuid not null references submissions on delete cascade,
  state text not null,
  changed_at timestamptz not null default now(),
  -- Nothing if that person is no longer here.
  changed_by uuid references users on delete set null,
  message text check (message <> ''),
  -- Whether who has sent it reads the message. That it is in another state, it always knows.
  is_told boolean not null
);
create index on state_changes (submission_id);
