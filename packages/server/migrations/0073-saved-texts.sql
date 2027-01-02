-- What who reviews a form writes again and again, by its name, for all the ones who review it.
create table saved_texts (
  id uuid primary key default uuidv7(),
  form_id uuid not null references forms,
  name text not null,
  text text not null,
  -- Who wrote it last. Nothing if that person is no longer here.
  written_by uuid references users on delete set null
);
create unique index on saved_texts (form_id, lower(name));

-- A request that arrived by email and was the same as another one: what it said is among the messages of that one.
create table joined_requests (
  number text primary key,
  -- The one where it is now.
  submission_id uuid not null references submissions on delete cascade,
  -- The code of its link, that now only says where it is.
  reply_code text unique,
  -- What is answered to its emails goes to the other one.
  email_code text unique,
  -- From where it was sent.
  emailed_from text,
  joined_by uuid references users on delete set null,
  joined_at timestamptz not null default now()
);
create index on joined_requests (submission_id);

-- Its number, if it was a request.
alter table submission_messages add column arrived_as text;
