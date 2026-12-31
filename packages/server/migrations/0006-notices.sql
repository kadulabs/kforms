-- Who receives an email when a submission arrives. The row is here while somebody has chosen it.
create table notices (
  form_id uuid not null,
  user_id uuid not null,
  -- How many have arrived since the last email.
  pending integer not null default 0,
  -- Not before: the ones that arrive together go in the same email, and after a failure it waits longer each time.
  send_at timestamptz not null default now(),
  attempts integer not null default 0,
  primary key (form_id, user_id),
  foreign key (form_id, user_id) references form_members on delete cascade
);

create index on notices (send_at) where pending > 0;
