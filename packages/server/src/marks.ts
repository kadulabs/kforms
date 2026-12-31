import { type Answers, canBeGiven, type Form, type GivenPoints, scoreOf } from '@kaduforms/core'
import type { Database } from './database.ts'

/** What a person says of an answer. */
export interface Mark {
  /** Nothing if they are the ones that it has by itself, or if it is still to be corrected. */
  points?: number
  givenBy?: { id: string; name: string }
  comment?: string
}

/** By question. In a query that has the submission. */
export const marksOf = `(select jsonb_object_agg(question, jsonb_strip_nulls(jsonb_build_object('points', points, 'comment', marks.comment,
    'givenBy', case when givers.id is not null then jsonb_build_object('id', givers.id, 'name', givers.name) end)))
  from marks left join users as givers on givers.id = given_by where submission_id = submissions.id)`

export const pointsIn = (marks: Record<string, Mark>): GivenPoints =>
  Object.fromEntries(
    Object.entries(marks).flatMap(([question, { points }]) =>
      points === undefined ? [] : [[question, points]],
    ),
  )

/** What is said of its answers, for one of the people who correct them. */
export const marksFor = (marks: Record<string, Mark>, personId: string) =>
  Object.fromEntries(
    Object.entries(marks).map(([question, { givenBy, ...mark }]) => [
      question,
      { ...mark, ...(givenBy && { givenBy: { name: givenBy.name, isYou: givenBy.id === personId } }) },
    ]),
  )

/** Only what is said changes. */
export interface MarkChange {
  /** With `null`, the ones that it has by itself. */
  points?: number | null
  /** Blank, to say nothing. */
  comment?: string
}

/** What is wrong, if it cannot be done. */
export async function markAnswer(
  database: Database,
  { formId, number, question, personId }: Record<'formId' | 'number' | 'question' | 'personId', string>,
  { points, comment }: MarkChange,
): Promise<'not_found' | 'invalid_points' | undefined> {
  const { rows } = await database.query<{ id: string; form: Form; answers: Answers }>(
    `select submissions.id, definition as form, answers
    from submissions join form_versions on form_versions.form_id = submissions.form_id and form_versions.number = version
    where submissions.form_id = $1 and submissions.number = $2`,
    [formId, number],
  )
  const [found] = rows
  const scored = found && scoreOf(found.form, found.answers).questions.find(({ id }) => id === question)
  if (!scored) return 'not_found'
  if (typeof points === 'number' && !canBeGiven(points, scored.of)) return 'invalid_points'
  await database.query(
    `insert into marks (submission_id, question, points, given_by, comment)
    values ($1, $2, $3, case when $3::numeric is not null then $4::uuid end, $5)
    on conflict (submission_id, question) do update set
      points = case when $6 then excluded.points else marks.points end,
      given_by = case when $6 then excluded.given_by else marks.given_by end,
      comment = case when $7 then excluded.comment else marks.comment end`,
    [
      found!.id,
      question,
      points ?? null,
      personId,
      comment?.trim() || null,
      points !== undefined,
      comment !== undefined,
    ],
  )
  return undefined
}

/** Of all of it together. It returns whether there is such a submission. */
export async function commentSubmission(
  database: Database,
  formId: string,
  number: string,
  comment: string,
): Promise<boolean> {
  const { rowCount } = await database.query(
    'update submissions set comment = $3 where form_id = $1 and number = $2',
    [formId, number, comment.trim() || null],
  )
  return rowCount === 1
}
