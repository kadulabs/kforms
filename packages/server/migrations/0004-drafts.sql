-- What its owner is writing. Nobody answers it: they answer the version that is published.
alter table forms
  add column draft jsonb,
  -- It goes up each time that the draft is kept, to know whether what is being changed is the last one.
  add column draft_revision integer not null default 1,
  add column draft_saved_at timestamptz not null default now();

update forms set draft = definition, draft_saved_at = published_at
from form_versions where form_id = forms.id and number = published_version;

alter table forms alter column draft set not null;

-- The one of each form, and the ones that it had before while it was published: somebody may have them on a poster.
create table form_addresses (
  slug text primary key,
  form_id uuid not null references forms,
  unique (form_id, slug)
);

insert into form_addresses (slug, form_id) select slug, id from forms;

alter table forms add foreign key (id, slug) references form_addresses (form_id, slug);
