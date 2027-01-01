-- Until when who has sent a request can correct it. Nothing if nobody has asked for it.
alter table submissions add column correct_until timestamptz;

alter table state_changes
  -- What has to be corrected: why, by question.
  add column asked jsonb,
  add column until timestamptz,
  -- What who has sent it has changed, by question: what there was before, and what there is after.
  add column corrected jsonb;

alter table reply_emails drop constraint reply_emails_about_check;
alter table reply_emails add constraint reply_emails_about_check
  check (about in ('score', 'other-score', 'state', 'correction'));
