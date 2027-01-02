-- The options of a question of which a submission was awaited, and that somebody has said that it is not needed.
create table not_needed (
  form_id uuid not null references forms,
  -- Their identifiers in the definition.
  question text not null,
  option text not null,
  reason text not null,
  marked_at timestamptz not null default now(),
  marked_by uuid references users,
  primary key (form_id, question, option)
);
