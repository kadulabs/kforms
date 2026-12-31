-- The logo of the university. There is only one, or none.
create table logo (
  is_only boolean primary key default true check (is_only),
  type text not null check (type in ('image/svg+xml', 'image/png')),
  content bytea not null,
  -- It goes in its address, so that another one has another address.
  hash text not null generated always as (left(encode(sha256(content), 'hex'), 16)) stored,
  -- How many times it is as wide as high.
  ratio double precision not null check (ratio > 0),
  -- It was made to be on something dark.
  is_on_dark boolean not null
);
