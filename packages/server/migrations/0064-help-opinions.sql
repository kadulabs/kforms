-- How many times who has read the help of a part of a form has said that it solved its doubt, and how many that it did not. Neither
-- who nor when: nobody can know what somebody has said.
create table help_opinions (
  form_id uuid not null references forms,
  -- The one that it was reading.
  version integer not null,
  part text not null,
  solved integer not null default 0,
  unsolved integer not null default 0,
  primary key (form_id, version, part),
  foreign key (form_id, version) references form_versions (form_id, number)
);
