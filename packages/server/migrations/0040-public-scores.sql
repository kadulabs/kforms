-- Of a questionnaire, what could be told of its scores and of how many people have each question right, and which of it is seen.
alter table public_results
  add column quiz jsonb,
  add column quiz_parts text[] not null default '{}';
