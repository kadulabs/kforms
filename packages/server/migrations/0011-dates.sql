alter table forms
  -- What has no date is done by hand, with `closed_at`.
  add column opens_at timestamptz,
  add column closes_at timestamptz,
  -- For who arrives when it is closed.
  add column closed_message text,
  add constraint forms_dates check (opens_at < closes_at);
