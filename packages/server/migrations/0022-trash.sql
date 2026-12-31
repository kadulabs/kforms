alter table forms
  -- Since when it is in the trash: nobody finds it, and after some days it is deleted with all that it has.
  add column trashed_at timestamptz;

create index on forms (trashed_at) where trashed_at is not null;
