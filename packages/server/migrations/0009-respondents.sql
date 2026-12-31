alter table forms
  -- Only who has signed in can answer it. Without this, the other two have no effect.
  add column needs_account boolean not null default false,
  -- Then nobody knows who has sent each submission.
  add column is_anonymous boolean not null default false,
  -- Only one submission from each person.
  add column is_once boolean not null default false;

-- Nothing if it did not have to sign in, or if it was anonymous.
alter table submissions add column person_id uuid references users;

create index on submissions (person_id);

-- Who cannot answer a form again. It does not say which one its submission is: it can be anonymous.
create table respondents (
  form_id uuid not null references forms,
  user_id uuid not null references users,
  primary key (form_id, user_id)
);
