-- One more of its addresses, with a few letters, for a poster or to say it aloud. Only if somebody asks for it. It never changes.
alter table forms
  add column short text,
  add foreign key (id, short) references form_addresses (form_id, slug);
