alter table submissions
  -- When its person began to answer. Nothing if it is not known.
  add column started_at timestamptz;
