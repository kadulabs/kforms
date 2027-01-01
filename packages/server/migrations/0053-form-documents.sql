-- What a form gives to download: a model to fill in, some rules. Each one is only once, wherever it is used.
create table form_documents (
  -- It is what a definition says of it, and it goes in its address.
  sha256 text primary key generated always as (encode(sha256(content), 'hex')) stored,
  content bytea not null,
  -- The last time that somebody was known to need it. One that nobody uses does not stay.
  used_at timestamptz not null default now()
);
create index on form_documents (used_at);
-- Almost all of them are already compressed.
alter table form_documents alter column content set storage external;
