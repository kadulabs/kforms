alter table forms
  -- Since when it does not receive submissions. Nothing if it does, or if it has never been published.
  add column closed_at timestamptz check (closed_at is null or published_version is not null),
  -- Whether it is in the home page.
  add column is_listed boolean not null default false;

-- All of them were there.
update forms set is_listed = true where published_version is not null;

-- Nothing in the ones from before.
alter table form_versions add column published_by uuid references users;
