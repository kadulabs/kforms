-- The one in which it was read, if the form had several.
alter table submissions add column language text;
alter table attempts add column language text;
