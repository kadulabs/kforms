-- Who has to send what is awaited of an option of a question. They do not need to have an account.
create table in_charge (
  form_id uuid not null references forms,
  -- Their identifiers in the definition.
  question text not null,
  option text not null,
  -- In lowercase.
  email text not null,
  added_at timestamptz not null default now(),
  added_by uuid references users,
  primary key (form_id, question, option, email)
);
