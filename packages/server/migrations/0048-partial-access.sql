-- Who sees only some of the submissions of a form: the ones with some answers to one of its questions. It is less than seeing all.
-- The name of the new value cannot be written here: a transaction that adds it cannot use it.
alter type form_role add value 'partial' before 'viewer';

-- `{ "question": "faculty", "options": ["law", "education"] }`. Only for the ones that do not see all of them.
alter table form_members add column part jsonb, add check ((role < 'viewer') = (part is not null));
alter table form_invitations add column part jsonb, add check ((role < 'viewer') = (part is not null));
alter table form_groups add column part jsonb, add check ((role < 'viewer') = (part is not null));

-- If somebody can enter in several ways, it sees what it would see in each one of them. Without parts, it sees all.
create or replace view form_access as
  select form_id, user_id, max(role) as role,
    case when max(role) < 'viewer' then jsonb_agg(part) end as parts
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

-- The answer to a question of options is `{ "option": "law" }`, or a list of them.
create function is_in_parts(answers jsonb, parts jsonb) returns boolean language sql immutable parallel safe
  return exists (
    select from jsonb_array_elements(parts) as part
      cross join lateral jsonb_path_query(answers -> (part ->> 'question'), '$.option') as chosen
    where part -> 'options' @> chosen
  );
