-- With it, who has answered without its account reads its score. It is made when it is told by email for the first time.
alter table submissions add column score_code text unique;

-- The emails that are still to be sent to who has answered, to say that its score is published. When one is sent, its row goes.
create table score_emails (
  submission_id uuid primary key references submissions on delete cascade,
  -- The one of its account or, without it, the one that it wrote when it answered.
  email text not null,
  -- Who has published it, that receives what is answered to it.
  sent_by uuid not null references users,
  -- Not before: after a failure it waits longer each time.
  send_at timestamptz not null default now(),
  attempts integer not null default 0
);

create index on score_emails (send_at);
