-- A form can also be of a group. Then everybody that is in it can do everything. It is always of one person or of one group.
create unique index on form_groups (form_id) where role = 'owner';

create view form_owners as
  select form_id, name, case when is_email_verified then email end as email, false as is_group
  from form_members join users on users.id = user_id where role = 'owner'
  union all
  select form_id, name, null, true from form_groups where role = 'owner';

-- Who has been asked to take a form as its own: a person, or anybody of a group. There is only one at the same time. If it says no, or
-- nothing, it stays until there is another one, for who asked to know it.
create table handovers (
  form_id uuid primary key references forms,
  asked_by uuid not null references users,
  email text,
  group_name text,
  -- What who asks can do afterwards. Nothing: it does not enter any more.
  role_after form_role check (role_after <> 'owner'),
  until timestamptz not null,
  ended text check (ended in ('declined', 'expired')),
  check (num_nonnulls(email, group_name) = 1)
);

create index on handovers (email);
create index on handovers (group_name);
create index on handovers (until) where ended is null;

-- The same emails, for what happens when a form is handed over.
alter table access_emails
  add column about text not null default 'added' check (about in ('added', 'asked', 'accepted', 'declined', 'expired')),
  drop constraint access_emails_form_id_email_key,
  add unique (form_id, email, about);
