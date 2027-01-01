import type { Database } from './database.ts'

/** What somebody has written down of a submission, for who sees the submissions. */
export interface Note {
  id: string
  at: string
  by?: { id: string; name: string }
  text: string
}

/** All of them, from the first one. In a query that has the submission. */
export const notesOf = `(select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', submission_notes.id, 'at', written_at,
    'by', case when writers.id is not null then jsonb_build_object('id', writers.id, 'name', writers.name) end,
    'text', submission_notes.text)) order by written_at, submission_notes.id)
  from submission_notes left join users as writers on writers.id = written_by where submission_id = submissions.id)`

type Place = Record<'formId' | 'number' | 'personId', string>

/** It returns whether that submission exists. */
export async function addNote(
  database: Database,
  { formId, number, personId }: Place,
  text: string,
): Promise<boolean> {
  const { rowCount } = await database.query(
    `insert into submission_notes (submission_id, written_by, text)
    select id, $3, $4 from submissions where form_id = $1 and number = $2`,
    [formId, number, personId, text.trim()],
  )
  return rowCount === 1
}

/** One's own. Who owns the form, any of them. It returns whether there was one. */
export async function removeNote(
  database: Database,
  { formId, number, personId }: Place,
  id: string,
  { isOwner }: { isOwner: boolean },
): Promise<boolean> {
  const { rowCount } = await database.query(
    `delete from submission_notes using submissions
    where submission_notes.id = $4 and submission_id = submissions.id and form_id = $1 and number = $2
      and (written_by = $3 or $5)`,
    [formId, number, personId, id, isOwner],
  )
  return rowCount === 1
}
