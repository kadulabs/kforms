-- What somebody has told of a form that looks like a trick. Who has created it never knows who it was, nor that there is anything here.
create table reports (
  -- The browser makes it, and it is the same one all the day: what it tells again takes the place of what it had told.
  id uuid primary key,
  form_id uuid not null references forms,
  reasons text[] not null
    check (cardinality(reasons) > 0 and reasons <@ array['passwords', 'impostor', 'personal', 'offensive', 'other']),
  details text,
  -- To ask it something, if it wants. It is forgotten some time after it has been decided what to do.
  email text,
  told_at timestamptz not null default now()
);

create index on reports (form_id, told_at);

-- The forms that somebody has told about, and what who runs the installation has decided.
create table reviews (
  form_id uuid primary key references forms,
  status text not null default 'pending' check (status in ('pending', 'fine')),
  -- Nothing while nobody has decided anything about what has been told.
  decided_at timestamptz,
  check ((status = 'pending') = (decided_at is null))
);

-- Who runs the installation knows it by email: the first time at once, and later once a day.
create table report_emails (
  form_id uuid not null references forms,
  email text not null,
  -- Nothing if there is nothing left to do.
  send_at timestamptz,
  sent_at timestamptz,
  attempts integer not null default 0,
  primary key (form_id, email)
);

create index on report_emails (send_at) where send_at is not null;
