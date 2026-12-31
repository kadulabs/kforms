-- The images of the forms. Each one is only once, wherever it is used.
create table images (
  -- It is what a definition says of it, and it goes in its address.
  sha256 text primary key generated always as (encode(sha256(content), 'hex')) stored,
  type text not null check (type in ('image/jpeg', 'image/png', 'image/webp')),
  content bytea not null,
  -- The last time that somebody was known to need it. One that nobody uses does not stay.
  used_at timestamptz not null default now()
);
create index on images (used_at);
-- All of them are already compressed.
alter table images alter column content set storage external;
