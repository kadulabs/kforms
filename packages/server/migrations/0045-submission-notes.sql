-- What who sees the submissions of a form writes down of one of them. Who has sent it never reads it.
create table submission_notes (
  id uuid primary key default uuidv7(),
  submission_id uuid not null references submissions on delete cascade,
  written_at timestamptz not null default now(),
  -- Nothing if that person is no longer here.
  written_by uuid references users on delete set null,
  text text not null check (text <> '')
);
create index on submission_notes (submission_id);
