-- What was only for the scores is now also for the requests: to tell who has sent something what has been said of it.
alter table submissions rename column score_code to reply_code;

alter table score_emails rename to reply_emails;
-- Nothing of a request says who has reviewed it.
alter table reply_emails alter column sent_by drop not null;
alter table reply_emails add column about text not null default 'score' check (about in ('score', 'other-score', 'state'));
update reply_emails set about = 'other-score' where is_change;
alter table reply_emails drop column is_change;

-- Whether an email said that there was something new.
alter table state_changes add column is_emailed boolean not null default false;
