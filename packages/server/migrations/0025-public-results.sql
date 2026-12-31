-- The results of a form that anybody can read, if its owner has published them.
create table public_results (
  form_id uuid primary key references forms,
  -- What could be told at that time: of all the questions that can be published, also of the ones that are not seen. It is only
  -- made again when enough submissions have changed. If not, with both, it would be known what they say.
  taken_at timestamptz not null,
  version integer not null,
  total integer not null,
  first_day date not null,
  last_day date not null,
  told jsonb not null,
  -- The ones that are seen.
  questions text[] not null,
  message text,
  -- Nobody can read them, until they are published again.
  is_retired boolean not null default false,
  foreign key (form_id, version) references form_versions (form_id, number)
);
