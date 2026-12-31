alter table forms
  -- Whether who has answered with its account can change it, while the form is open.
  add column allows_changes boolean not null default false;

-- When it was changed for the last time. What it said before is not kept.
alter table submissions add column changed_at timestamptz;

-- How many times something has been changed since the last email.
alter table notices add column changes integer not null default 0;
drop index notices_send_at_idx;
create index on notices (send_at) where pending > 0 or changes > 0;
