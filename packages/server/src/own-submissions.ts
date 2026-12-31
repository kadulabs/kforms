import type { Answers, Form } from '@kforms/core'
import type { Database } from './database.ts'

interface Own {
  number: string
  submittedAt: Date
}

/** What somebody has sent with its name, from the last one to the first one. */
export async function listOwn(database: Database, personId: string): Promise<(Own & { title: string })[]> {
  const { rows } = await database.query<Own & { title: string }>(
    `select submissions.number, submitted_at as "submittedAt", definition ->> 'title' as title
    from submissions join form_versions
      on form_versions.form_id = submissions.form_id and form_versions.number = version
    where person_id = $1 order by submitted_at desc, submissions.id desc`,
    [personId],
  )
  return rows
}

/** One of them. Nothing if there is no such number, or it is of another person. */
export async function findOwn(
  database: Database,
  personId: string,
  number: string,
): Promise<(Own & { form: Form; answers: Answers }) | undefined> {
  const { rows } = await database.query<Own & { form: Form; answers: Answers }>(
    `select submissions.number, submitted_at as "submittedAt", definition as form, answers
    from submissions join form_versions
      on form_versions.form_id = submissions.form_id and form_versions.number = version
    where submissions.number = $2 and person_id = $1`,
    [personId, number],
  )
  return rows[0]
}

/** The last one that somebody has sent to a form. Nothing if it was anonymous. */
export async function lastOwn(
  database: Database,
  personId: string,
  formId: string,
): Promise<Own | undefined> {
  const { rows } = await database.query<Own>(
    `select number, submitted_at as "submittedAt" from submissions
    where form_id = $2 and person_id = $1 order by submitted_at desc limit 1`,
    [personId, formId],
  )
  return rows[0]
}
