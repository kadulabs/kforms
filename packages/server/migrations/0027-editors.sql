-- What somebody can do with a form, from less to more: see its submissions, change it, or everything. If it can do it in several ways, the
-- greatest one counts.
create type form_role as enum ('viewer', 'editor', 'owner');

drop index form_members_form_id_idx;
alter table form_members drop constraint form_members_role_check;
alter table form_members alter column role type form_role using role::form_role;
create unique index on form_members (form_id) where role = 'owner';

alter table form_invitations add column role form_role not null default 'viewer';
alter table form_invitations alter column role drop default;

-- Everybody that is in a group of the identity service.
create table form_groups (
  id uuid primary key default uuidv7(),
  form_id uuid not null references forms,
  name text not null,
  role form_role not null,
  unique (form_id, name)
);

create index on form_groups (name);

-- What each person can do with each form, whatever the way.
create view form_access as
  select form_id, user_id, max(role) as role
  from (
    select form_id, user_id, role from form_members
    union all
    select form_groups.form_id, users.id, form_groups.role
    from form_groups join users on form_groups.name = any(users.groups)
  ) ways
  group by form_id, user_id;

-- Who is told that it can enter in a form. They stay for a day, to know how many somebody has sent.
create table access_emails (
  id uuid primary key default uuidv7(),
  form_id uuid not null references forms,
  email text not null,
  sent_by uuid not null references users,
  created_at timestamptz not null default now(),
  -- Nothing if there is nothing left to do.
  send_at timestamptz default now(),
  attempts integer not null default 0,
  unique (form_id, email)
);

create index on access_emails (send_at) where send_at is not null;
create index on access_emails (sent_by, created_at);

-- An editor also invites people to answer. Until now, only the owner did it.
alter table mailings add column sent_by uuid references users;
update mailings set sent_by = user_id from form_members
  where form_members.form_id = mailings.form_id and role = 'owner';
alter table mailings alter column sent_by set not null;

alter table invitees add column added_by uuid references users;
update invitees set added_by = user_id from form_members
  where form_members.form_id = invitees.form_id and role = 'owner';
alter table invitees alter column added_by set not null;
create index on invitees (added_by, added_at);
