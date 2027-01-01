-- Who reviews a request corrects something of what was sent, such as a number with a mistake. Who sent it reads it, and why.
create table amendments (
  id uuid primary key default uuidv7(),
  submission_id uuid not null references submissions on delete cascade,
  amended_at timestamptz not null default now(),
  -- Nothing if that person is no longer here.
  amended_by uuid references users on delete set null,
  reason text not null check (reason <> ''),
  -- What there was before, and what there is after, by question. Only the ones that have changed.
  changed jsonb not null,
  -- An email has told it that there was something new.
  is_emailed boolean not null default false
);
create index on amendments (submission_id);
