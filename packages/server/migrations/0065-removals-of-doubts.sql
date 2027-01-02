-- What is removed can also be what somebody asked while it was answering a form.
alter table removals add column is_doubt boolean not null default false;
