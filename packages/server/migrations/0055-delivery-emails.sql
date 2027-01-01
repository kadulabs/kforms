-- To tell each person by email that there is something for it.
alter table reply_emails drop constraint reply_emails_about_check;
alter table reply_emails add constraint reply_emails_about_check
  check (about in ('score', 'other-score', 'state', 'correction', 'delivery'));

-- When somebody asked for it, when the server of email accepted it and, if it did not, why.
alter table submissions
  add column notice_asked_at timestamptz,
  add column notice_asked_by uuid references users,
  add column notice_sent_at timestamptz,
  add column notice_failure text check (notice_failure in ('unknown', 'full', 'refused'));
-- How many each person has asked for in a day.
create index on submissions (notice_asked_by, notice_asked_at) where notice_asked_at is not null;
