-- The emails that each person has asked for, to know how many more it can send in a day. They are not of any form: to remove one does not
-- give them back. Only how many, and not to whom.
create table asked_emails (
  id bigint generated always as identity primary key,
  asked_by uuid not null references users on delete cascade,
  -- To tell somebody that it can enter in a form, or the rest.
  is_access boolean not null,
  total integer not null check (total > 0),
  asked_at timestamptz not null default now()
);
create index on asked_emails (asked_by, asked_at);
create index on asked_emails (asked_at);

-- It was only to count them.
alter table invitees drop column added_by, drop column added_at;
alter table submissions drop column notice_asked_by;
alter table in_charge_emails drop column asked_by;
drop index access_emails_sent_by_created_at_idx;
