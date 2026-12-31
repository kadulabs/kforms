create table forms (
  id uuid primary key default uuidv7(),
  -- Its address, after the name of the server.
  slug text not null unique,
  -- Nothing until it is published for the first time.
  published_version integer
);

-- It is never changed: the submissions are read with the version that was answered.
create table form_versions (
  form_id uuid not null references forms,
  number integer not null check (number > 0),
  definition jsonb not null,
  published_at timestamptz not null default now(),
  primary key (form_id, number)
);

alter table forms add foreign key (id, published_version) references form_versions (form_id, number);

create table submissions (
  id uuid primary key default uuidv7(),
  form_id uuid not null,
  version integer not null,
  -- The one that people see. It is chosen at random.
  number text not null unique,
  -- By the identifier of each question. The ones without an answer are not here.
  answers jsonb not null,
  -- The browser chooses it. To send the same thing twice does not create another submission.
  key uuid not null unique,
  submitted_at timestamptz not null default now(),
  foreign key (form_id, version) references form_versions (form_id, number)
);

create index on submissions (form_id, submitted_at);
