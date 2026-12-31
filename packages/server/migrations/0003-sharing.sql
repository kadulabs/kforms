-- If it is not, somebody may have written the address of another person.
alter table users add column is_email_verified boolean not null default false;

-- Who can see the submissions of a form when it enters for the first time.
create table form_invitations (
  id uuid primary key default uuidv7(),
  form_id uuid not null references forms,
  -- In lowercase.
  email text not null,
  unique (form_id, email)
);

create index on form_invitations (email);
