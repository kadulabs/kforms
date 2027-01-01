-- The name that its form gives to the state in which a submission is, when it has several of the same kind. What happens with it
-- only depends on its kind, that is still in `state`.
alter table submissions add column own_state text check (own_state <> ''),
  add check (own_state is null or state in ('reviewing', 'accepted', 'denied'));
alter table state_changes add column own_state text check (own_state <> ''),
  add check (own_state is null or state in ('reviewing', 'accepted', 'denied'));
