-- What the unit fills in of what has been sent, by question. It is apart from what has been answered: who has sent it only reads
-- what the form says.
alter table submissions
  add column team_answers jsonb,
  -- How many times it has been kept. Who was not seeing the last one does not write over it.
  add column team_revision integer not null default 0;

create table team_changes (
  id uuid primary key default uuidv7(),
  submission_id uuid not null references submissions on delete cascade,
  changed_at timestamptz not null default now(),
  -- Nothing if that person is no longer here.
  changed_by uuid references users on delete set null,
  -- What there was before, and what there is after, by question. Only the ones that have changed.
  changed jsonb not null
);
create index on team_changes (submission_id);
