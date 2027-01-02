-- What who reviews a request and who has sent it write to each other.
create table submission_messages (
  id uuid primary key default uuidv7(),
  submission_id uuid not null references submissions on delete cascade,
  -- Not the one of its transaction: what is written later is always after.
  at timestamptz not null default clock_timestamp(),
  is_of_unit boolean not null,
  -- Who has written it, if it is of the unit. Nothing if that person is no longer here.
  written_by uuid references users on delete set null,
  text text not null,
  -- The one in which it arrived. Nothing if it was written in the page of the request.
  email_id uuid unique references emails on delete cascade,
  -- From where, if it is not the address that is known of who sent the request.
  sent_from text,
  -- To where it is sent. Nothing if it is only read in the page of the request.
  email text,
  -- When it has to be sent: nothing if there is nothing to send.
  send_at timestamptz,
  attempts integer not null default 0,
  -- When the server of email accepted it, or why it could not be sent.
  sent_at timestamptz,
  failure text,
  check (is_of_unit or (written_by is null and email is null)),
  check (not is_of_unit or email_id is null),
  check (sent_from is null or email_id is not null),
  -- Of an email, perhaps only what came with it.
  check (text <> '' or email_id is not null)
);
create index on submission_messages (submission_id, at);
create index on submission_messages (send_at) where send_at is not null;

alter table submissions
  -- Since when who has sent it waits for somebody to answer what it has written.
  add column unanswered_since timestamptz,
  -- What goes after the plus sign in the address where its person can answer: `solicitudes+re.8kq4-tm2p-xw3d@example.org`. It is not the
  -- one of its link, that lets read all of it.
  add column email_code text unique;
create index submissions_unanswered_idx on submissions (form_id) where unanswered_since is not null;

-- One that answers to a request, and is not part of it: its server thought that it was not wanted, or it wrote it alone.
alter table emails
  add column answers_to uuid references submissions on delete cascade,
  add check (answers_to is null or discarded is not null);
create index on emails (answers_to) where answers_to is not null;

-- How many have arrived since the last email.
alter table notices add column messages integer not null default 0;
