-- An email can also say that a score that could already be read is another one, because something else is right.
alter table score_emails add column is_change boolean not null default false;
