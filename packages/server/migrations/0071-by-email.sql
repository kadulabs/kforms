-- A request can also arrive by email. The mailbox is of the installation, and each form has its own address in it: what goes after the
-- plus sign is the address of the form.
alter table forms
  add column takes_email boolean not null default false,
  -- To which question each part of an email goes: `{ "text": "…", "subject": "…", "name": "…", "address": "…", "files": "…" }`.
  -- Nothing while nobody has chosen it: then, to the usual ones.
  add column email_answers jsonb;

-- Who wrote it, as it said: nobody has checked it. Nothing if it was not sent by email.
alter table submissions
  add column emailed_from text,
  add column emailed_name text,
  add check (emailed_from is not null or emailed_name is null);

-- What arrives, also what did not look like a request: that one is here for a while, so that somebody can see that it was not one.
create table emails (
  id uuid primary key default uuidv7(),
  form_id uuid not null references forms,
  submission_id uuid references submissions on delete cascade,
  -- What tells it from the others, so that the same one is never kept twice.
  key text not null,
  arrived_at timestamptz not null default now(),
  -- When it says that it was written.
  sent_at timestamptz,
  from_address text,
  from_name text,
  subject text not null,
  text text not null,
  -- Why it is not a submission.
  discarded text check (discarded in ('automatic', 'undelivered', 'list', 'no-reply', 'junk', 'too-many', 'suspended')),
  -- The names of what came with it and could not be kept, and why.
  lost jsonb not null default '[]',
  check ((submission_id is null) = (discarded is not null)),
  unique (form_id, key)
);
create index on emails (submission_id);
create index on emails (arrived_at) where submission_id is null;
-- How many somebody has sent in the last hour.
create index on emails (form_id, from_address, arrived_at);

-- What came with it, and the email itself, as it arrived.
alter table files
  add column email_id uuid references emails on delete cascade,
  add column is_email boolean not null default false,
  add check (email_id is not null or not is_email);
create index on files (email_id) where email_id is not null;

alter table reply_emails drop constraint reply_emails_about_check;
alter table reply_emails add constraint reply_emails_about_check
  check (about in ('score', 'other-score', 'state', 'correction', 'delivery', 'received'));
