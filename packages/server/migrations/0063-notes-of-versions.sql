-- What who publishes a version says of it, for the other ones who change the form.
alter table form_versions add column note text check (length(note) between 1 and 500);
