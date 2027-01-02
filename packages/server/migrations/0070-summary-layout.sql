-- What is seen first in the summary of a form: `{ "parts": [{ "title": "…", "charts": [{ "question": "faculty" }] }] }`.
-- Nothing if all its questions are, as they are in the form.
alter table forms add column summary_layout jsonb;
