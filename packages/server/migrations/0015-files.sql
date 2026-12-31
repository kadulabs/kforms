-- What people attach. It arrives before the answers, and until they are sent it is of no submission.
create table files (
  -- It cannot be guessed: who has it, and has not sent it yet, is who attached it.
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references forms,
  submission_id uuid references submissions on delete cascade,
  name text not null,
  -- In bytes. Nothing until all of it has arrived and is known to have no virus.
  size integer,
  arrived_at timestamptz not null default now()
);
create index on files (submission_id);
create index on files (arrived_at) where submission_id is null;

-- In pieces, so that nobody has a whole file in memory.
create table file_pieces (
  file_id uuid not null references files on delete cascade,
  place integer not null,
  content bytea not null,
  primary key (file_id, place)
);
-- Almost all of them are already compressed.
alter table file_pieces alter column content set storage external;
