-- Who only sees what all the submissions of a form say together, and none of them. It is less than seeing some of them.
-- The name of the new value cannot be written here: a transaction that adds it cannot use it.
alter type form_role add value 'summary' before 'partial';

-- Until now, what is less than seeing all of them was to see only some.
alter table form_members drop constraint form_members_check, add check ((role = 'partial') = (part is not null));
alter table form_invitations drop constraint form_invitations_check, add check ((role = 'partial') = (part is not null));
alter table form_groups drop constraint form_groups_check, add check ((role = 'partial') = (part is not null));

-- Without parts, somebody sees all the submissions. Who only sees the summary has none of them, and so it sees none.
create or replace view form_access as
  select form_id, user_id, max(role) as role,
    case when max(role) < 'viewer' then coalesce(jsonb_agg(part) filter (where part is not null), '[]') end as parts
  from (
    select form_id, user_id, role, part from form_members
    union all
    select form_groups.form_id, users.id, form_groups.role, form_groups.part
    from form_groups join users on form_groups.name = any(users.groups)
    union all
    select form_id, user_id, everyone_role, null
    from form_visits join forms on forms.id = form_id where everyone_role is not null
  ) ways
  group by form_id, user_id;
