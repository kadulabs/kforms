-- The same messages in the other languages of the form, each one by its code: {"en": "Thank you"}.
alter table forms
  add column closed_message_in jsonb not null default '{}',
  add column final_message_in jsonb not null default '{}';
