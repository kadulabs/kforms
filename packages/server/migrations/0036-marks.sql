-- What a person says of an answer of a questionnaire. The points that an answer has by itself are not here: they are calculated.
create table marks (
  submission_id uuid not null references submissions on delete cascade,
  question text not null,
  -- Nothing if they are the ones that it has by itself.
  points numeric(6, 2) check (points >= 0),
  -- Who has given them. Nothing if that person is no longer here.
  given_by uuid references users on delete set null,
  comment text check (comment <> ''),
  primary key (submission_id, question)
);

-- What is said of all of it together.
alter table submissions add column comment text check (comment <> '');
