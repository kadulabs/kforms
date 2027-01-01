-- The columns of the table of submissions that each person does not want to see. What is kept is what is not seen: a question that
-- is added later is there.
create table hidden_columns (
  form_id uuid not null references forms,
  user_id uuid not null references users on delete cascade,
  columns text[] not null check (columns <> '{}'),
  primary key (form_id, user_id)
);
