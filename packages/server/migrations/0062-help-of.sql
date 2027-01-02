-- The first version with the same questions, if only the help has changed since then: who was answering that one goes on.
alter table form_versions
  add column help_of integer,
  add foreign key (form_id, help_of) references form_versions (form_id, number);
