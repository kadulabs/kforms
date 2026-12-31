-- What the owner of a form writes to who it invites to answer, once for all of them.
create table mailings (
  id uuid primary key default uuidv7(),
  form_id uuid not null references forms,
  subject text not null,
  message text not null,
  -- To who had already been invited, and has not answered.
  is_reminder boolean not null,
  created_at timestamptz not null default now()
);

create index on mailings (form_id);

-- Who has been invited to answer a form, by email.
create table invitees (
  id uuid primary key default uuidv7(),
  form_id uuid not null references forms,
  -- In lowercase. Nothing if it was taken away from an anonymous form: it is still counted, because if not, how the total changes
  -- would say whether it had answered.
  email text,
  -- What its link has. Who knows it can only say that it has answered, or that it does not want more emails.
  code text not null unique,
  added_at timestamptz not null default now(),
  -- When it was taken away. It is still here for some hours, to be able to undo it.
  removed_at timestamptz,
  -- Without the date, and without saying which one its submission is.
  has_answered boolean not null default false,
  -- It does not want more emails.
  has_opted_out boolean not null default false,
  -- When the server of email accepted the first one, and the last reminder.
  invited_at timestamptz,
  reminded_at timestamptz,
  -- The last one, and when it has to be sent: nothing if there is nothing to send.
  mailing_id uuid not null references mailings,
  send_at timestamptz default now(),
  attempts integer not null default 0,
  -- Why the last one could not be sent.
  failure text,
  unique (form_id, email)
);

create index on invitees (send_at) where send_at is not null;
create index on invitees (removed_at) where removed_at is not null;
create index on invitees (mailing_id);
