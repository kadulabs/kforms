-- A form that nobody answers: who manages it writes one submission for each person, who only reads its own.
alter table forms add column is_delivered boolean not null default false;

-- Whose it is, if somebody else has written it. It is of its account as soon as somebody signs in with that address.
alter table submissions
  add column delivered_to text,
  add column delivered_by uuid references users;
create index on submissions (delivered_to) where delivered_to is not null and person_id is null;
