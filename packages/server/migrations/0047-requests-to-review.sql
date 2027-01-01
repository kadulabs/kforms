-- The ones that somebody may have to review are few among all that have arrived, and the header of all the pages says how many.
create index submissions_to_review_idx on submissions (form_id, submitted_at)
  where state is null or state in ('received', 'reviewing') or correct_until is not null;
