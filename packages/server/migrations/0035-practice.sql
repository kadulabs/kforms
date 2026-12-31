-- To practise with a questionnaire: each answer can be checked before sending them.
alter table forms add column is_practice boolean not null default false;
