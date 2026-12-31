alter table forms
  -- What is read after sending it. Nothing if there is nothing to say.
  add column final_message text,
  -- Whether the page offers to send another one.
  add column offers_another boolean not null default false,
  -- Whether who has answered with its account receives by email what it has sent.
  add column sends_copy boolean not null default false;

-- The emails that are still to be sent to who has answered. When one is sent, its row goes.
create table copies (
  submission_id uuid primary key references submissions on delete cascade,
  -- Not before: after a failure it waits longer each time.
  send_at timestamptz not null default now(),
  attempts integer not null default 0
);

create index on copies (send_at);
