-- Who runs the installation stops a form that looks like a trick, while it is reviewed or for good. Whether its owner had closed
-- it is something else, and it is still there if it is opened again.
alter table forms
  add column stopped_at timestamptz,
  add column is_stopped_for_good boolean not null default false,
  -- From all the ones that could see them, also its owner.
  add column hides_submissions boolean not null default false,
  -- For its owner.
  add column stopped_message text,
  add check (stopped_at is not null or not (is_stopped_for_good or hides_submissions or stopped_message is not null));

alter table reviews
  drop constraint reviews_status_check,
  add check (status in ('pending', 'fine', 'suspended', 'closed'));

-- What has been done with each form, and who has done it.
create table review_actions (
  id uuid primary key default uuidv7(),
  form_id uuid not null references forms,
  what text not null check (what in ('fine', 'suspended', 'opened', 'closed')),
  -- What its owner was told.
  message text,
  done_by uuid not null references users,
  done_at timestamptz not null default now()
);

create index on review_actions (form_id, done_at);

alter table access_emails
  drop constraint access_emails_about_check,
  add check (about in ('added', 'asked', 'accepted', 'declined', 'expired', 'suspended', 'opened', 'closed'));
