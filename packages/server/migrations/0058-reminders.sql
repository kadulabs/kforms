-- The reminders to who is in charge of something that has not arrived: to each one, only one email with all of it.
create table in_charge_emails (
  form_id uuid not null references forms,
  -- In lowercase.
  email text not null,
  -- What its links have to say that it does not want more emails.
  code text not null unique,
  has_opted_out boolean not null default false,
  -- The last one: of what question, what is said in it and who has asked for it.
  question text not null,
  mailing_id uuid not null references mailings,
  asked_at timestamptz not null default now(),
  asked_by uuid not null references users,
  -- When it has to be sent: nothing if there is nothing to send.
  send_at timestamptz default now(),
  attempts integer not null default 0,
  -- When the server of email accepted the last one, or why it could not be sent.
  reminded_at timestamptz,
  failure text,
  primary key (form_id, email)
);

create index on in_charge_emails (send_at) where send_at is not null;
create index on in_charge_emails (asked_by, asked_at);
create index on in_charge_emails (mailing_id);
