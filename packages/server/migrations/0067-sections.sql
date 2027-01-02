-- Forms that go together in the home page, such as the ones of an office. Only who runs the installation makes them.
create table sections (
  id uuid primary key default uuidv7(),
  slug text not null unique,
  name text not null,
  -- The name without capital letters nor accents: two that only differ in that would be taken for the same one.
  key text not null unique,
  -- What it is for, and where to write with a doubt.
  summary text,
  contact text,
  -- Only who is in its list can put a form here.
  is_limited boolean not null default true,
  created_at timestamptz not null default now()
);

-- The one of each section, and the ones that it had before: somebody may have them on a poster.
create table section_addresses (
  slug text primary key,
  section_id uuid not null references sections on delete cascade,
  unique (section_id, slug)
);

alter table sections add foreign key (id, slug) references section_addresses (section_id, slug);

-- Each one is an address or a group.
create table section_allowlist (
  id uuid primary key default uuidv7(),
  section_id uuid not null references sections on delete cascade,
  -- In lowercase.
  email text,
  group_name text,
  check (num_nonnulls(email, group_name) = 1),
  unique (section_id, email),
  unique (section_id, group_name)
);

alter table forms add column section_id uuid references sections on delete set null;
-- It is a part of the home page.
alter table forms add constraint forms_section check (section_id is null or is_listed);
create index on forms (section_id) where section_id is not null;
