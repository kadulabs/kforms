-- The ones that the identity service said the last time that it entered.
alter table users add column groups text[] not null default '{}';

-- Only who is in its list can answer it. Without `needs_account` it has no effect.
alter table forms add column is_limited boolean not null default false;

-- Each one is an address or a group.
create table form_allowlist (
  id uuid primary key default uuidv7(),
  form_id uuid not null references forms,
  -- In lowercase.
  email text,
  group_name text,
  check (num_nonnulls(email, group_name) = 1),
  unique (form_id, email),
  unique (form_id, group_name)
);
