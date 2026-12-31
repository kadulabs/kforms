-- The minutes that there are to answer it. Nothing if there is no hurry.
alter table forms add column time_limit integer check (time_limit > 0);

-- It was sent because the time was over: something that has to be answered can be missing.
alter table submissions add column is_time_over boolean not null default false;

-- What is being answered with a time limit. When it is sent, its row goes, and its identifier is the key of the submission.
create table attempts (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null,
  version integer not null,
  -- Nothing if its name is not going to be kept. Then only who has the identifier can go on.
  person_id uuid references users,
  started_at timestamptz not null default now(),
  -- The ones that there were when it began: that is what its person was told.
  minutes integer not null,
  -- As they are written, also half done.
  answers jsonb not null default '{}',
  foreign key (form_id, version) references form_versions (form_id, number),
  unique (form_id, person_id)
);
