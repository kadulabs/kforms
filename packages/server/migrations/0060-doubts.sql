-- Whether who answers it can ask something about it.
alter table forms add column takes_doubts boolean not null default false;

create table doubts (
  -- The browser makes it: if it is sent twice, it is the same one.
  id uuid primary key,
  form_id uuid not null references forms,
  version integer not null,
  -- What it is about, in that version: the identifier of a page, of a block or of a question.
  part text not null,
  text text not null,
  -- The one in which the form was being read. Nothing if it only had one.
  language text,
  -- Who asks: somebody with its account, or an address that somebody has written, and nobody has checked.
  person_id uuid references users,
  email text,
  -- What it had written in that page, as it was. Only if it wanted to send it.
  answers jsonb,
  asked_at timestamptz not null default now(),
  -- With no answer, somebody has said that it does not need one.
  settled_at timestamptz,
  settled_by uuid references users,
  answer text,
  -- When the answer has to be sent: nothing if there is nothing to send.
  send_at timestamptz,
  attempts integer not null default 0,
  -- When the server of email accepted it, or why it could not be sent.
  sent_at timestamptz,
  failure text,
  foreign key (form_id, version) references form_versions (form_id, number),
  check ((person_id is null) <> (email is null))
);

create index on doubts (form_id, asked_at);
create index on doubts (person_id, form_id) where person_id is not null;
create index on doubts (send_at) where send_at is not null;
