import { type Answers, asOffered, type Form } from '@kforms/core'
import { type Changes, changes } from './changes.ts'
import type { Database } from './database.ts'

export interface Own {
  number: string
  submittedAt: Date
  changes: Changes
  /** Until when, if it can be changed and it is known. */
  closesAt: Date | null
}
interface OwnWithTitle extends Own {
  /** The one that the form had. */
  title: string
}
interface OwnWithAnswers extends Own {
  changedAt: Date | null
  form: Form
  answers: Answers
  /** The one in which it was answered, if it had several. */
  language: string | null
}

const own = `submissions.number, submitted_at as "submittedAt", ${changes} as changes, closes_at as "closesAt"`
const ofPerson = `from submissions join forms on forms.id = form_id
  join form_versions on form_versions.form_id = forms.id and form_versions.number = version
  where person_id = $1`

/** What somebody has sent with its name, from the last one to the first one. */
export async function listOwn(database: Database, personId: string): Promise<OwnWithTitle[]> {
  const { rows } = await database.query<OwnWithTitle>(
    `select ${own}, definition ->> 'title' as title ${ofPerson} order by submitted_at desc, submissions.id desc`,
    [personId],
  )
  return rows
}

/** One of them. Nothing if there is no such number, or it is of another person. */
export async function findOwn(
  database: Database,
  personId: string,
  number: string,
): Promise<OwnWithAnswers | undefined> {
  const { rows } = await database.query<OwnWithAnswers>(
    `select ${own}, changed_at as "changedAt", definition as form, answers, submissions.language ${ofPerson} and submissions.number = $2`,
    [personId, number],
  )
  return rows[0] && { ...rows[0], form: asOffered(rows[0].form) }
}

/** The last one that somebody has sent to a form. Nothing if it was anonymous. */
export async function lastOwn(
  database: Database,
  personId: string,
  formId: string,
): Promise<Own | undefined> {
  const { rows } = await database.query<Own>(
    `select ${own} ${ofPerson} and submissions.form_id = $2 order by submitted_at desc limit 1`,
    [personId, formId],
  )
  return rows[0]
}
