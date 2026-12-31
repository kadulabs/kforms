-- The link with which others make their own copy of a form. Without a code, there is none.
alter table forms
  add column template_code text unique;
