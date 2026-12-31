create table users (
  id uuid primary key default uuidv7(),
  -- Who it is for the identity service. Its password is there, and never here.
  subject text not null unique,
  name text not null,
  email text not null
);

create table sessions (
  -- Of what the browser has. With this, nobody can enter.
  token_hash bytea primary key,
  user_id uuid not null references users on delete cascade,
  may_create_forms boolean not null,
  -- To close also the session of the identity service.
  id_token text not null,
  expires_at timestamptz not null
);

create index on sessions (expires_at);

create table form_members (
  form_id uuid not null references forms,
  user_id uuid not null references users,
  -- The owner created it. A viewer can see its submissions.
  role text not null check (role in ('owner', 'viewer')),
  primary key (form_id, user_id)
);

create index on form_members (user_id);
create unique index on form_members (form_id) where role = 'owner';
