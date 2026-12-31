-- What who answers a questionnaire is told of its score. The score is not kept: it is calculated from the answers each time.
alter table forms
  add column told text not null default 'marks' check (told in ('nothing', 'score', 'marks', 'everything'));
