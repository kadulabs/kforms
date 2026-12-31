-- When who answers a questionnaire knows its score: as soon as it sends it, or when somebody publishes it.
alter table forms add column is_told_later boolean not null default false;

alter table submissions
  -- Whether who has sent it knows what a person has said of it.
  add column is_released boolean not null default false,
  -- The first time. It stays although it is hidden later: by then, it can have been read.
  add column released_at timestamptz;
