-- What whoever signs in can do with a form, also if it is not in its list. Nothing: only who is in it can enter.
alter table forms add column everyone_role form_role;

-- The link with which whoever opens it stays in the list, and what it can do then. Without a code, there is none.
alter table forms
  add column member_code text unique,
  add column member_code_role form_role,
  add check ((member_code is null) = (member_code_role is null));

alter table form_members add column is_by_link boolean not null default false;

-- Who has opened a form that is for everybody. Until then it is not in its list of forms: there can be hundreds.
create table form_visits (
  form_id uuid not null references forms,
  user_id uuid not null references users,
  primary key (form_id, user_id)
);

create index on form_visits (user_id);

create or replace view form_access as
  select form_id, user_id, max(role) as role
  from (
    select form_id, user_id, role from form_members
    union all
    select form_groups.form_id, users.id, form_groups.role
    from form_groups join users on form_groups.name = any(users.groups)
    union all
    select form_id, user_id, everyone_role
    from form_visits join forms on forms.id = form_id where everyone_role is not null
  ) ways
  group by form_id, user_id;
