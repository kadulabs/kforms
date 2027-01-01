import { isDeepStrictEqual } from 'node:util'
import {
  type AnswerProblem,
  type Answers,
  type Changed,
  changedBetween,
  checkTeam,
  dayIn,
  everyFilled,
  type Form,
  onDay,
  recalculateTeam,
} from '@kaduforms/core'
import { usualTimeZone } from './config.ts'
import type { Connection, Database } from './database.ts'

// What the unit fills in of each submission, when it has already arrived.

/** Somebody has changed it: what there was before, and what there is after, by question. */
export interface TeamChange {
  at: string
  by?: { id: string; name: string }
  changed: Changed
}

/** All of them, from the first one. In a query that has the submission. */
export const teamChangesOf = `(select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('at', team_changes.changed_at,
    'by', case when fillers.id is not null then jsonb_build_object('id', fillers.id, 'name', fillers.name) end,
    'changed', changed)) order by team_changes.changed_at, team_changes.id)
  from team_changes left join users as fillers on fillers.id = team_changes.changed_by where submission_id = submissions.id)`

/** The last version of its form, if the unit fills in something there. In a query that has the form. */
export const latestWithTeam = `(select latest.definition from form_versions as latest
  where latest.form_id = forms.id and latest.number = published_version and latest.definition ? 'team')`

interface Found {
  id: string
  /** The last version: it is the one that is filled in, whatever the one that was answered is. */
  form: Form | null
  formThen: Form
  answers: Answers
  before: Answers | null
}
const found = `select submissions.id, ${latestWithTeam} as form, answered.definition as "formThen", answers, team_answers as before
  from submissions join forms on forms.id = form_id
    join form_versions as answered on answered.form_id = forms.id and answered.number = version`

/** What is wrong, if it cannot be done. If it is not as it was being seen, nothing is done. */
export async function fillIn(
  database: Database,
  { formId, number, personId }: Record<'formId' | 'number' | 'personId', string>,
  { answers, revision }: { answers: Record<string, unknown>; revision: number },
  timeZone = usualTimeZone,
): Promise<'not_found' | 'invalid_answers' | 'changed' | undefined> {
  const { rows } = await database.query<Found>(`${found} where forms.id = $1 and submissions.number = $2`, [
    formId,
    number,
  ])
  const [row] = rows
  if (!row?.form) return 'not_found'
  const { id, form } = row
  const { next, changed, problems } = filledWith({ ...row, form }, answers, dayIn(timeZone, new Date()))
  if (problems.length > 0) return 'invalid_answers'
  const hasChanged = Object.keys(changed).length > 0
  const { rowCount } = await database.query(
    `with filled as (
      update submissions set team_answers = $3, team_revision = team_revision + $4::integer where id = $1 and team_revision = $2 returning id
    ), noted as (
      insert into team_changes (submission_id, changed_by, changed) select id, $5, $6 from filled where $4::integer = 1
    )
    select from filled`,
    [id, revision, JSON.stringify(next), hasChanged ? 1 : 0, personId, JSON.stringify(changed)],
  )
  return rowCount === 1 ? undefined : 'changed'
}

/** What is going to be kept with what has been written, if nothing is wrong. */
export function filledWith(
  { form, formThen, answers, before }: Pick<Found, 'formThen' | 'answers' | 'before'> & { form: Form },
  values: Record<string, unknown>,
  today: string,
): { next: Answers; changed: Changed; problems: AnswerProblem[] } {
  const checked = checkTeam(onDay(form, today), { form: formThen, answers }, values)
  // What was already there can stay as it is, although it could not be written today.
  const isKept = ({ question }: AnswerProblem) =>
    question !== undefined &&
    before !== null &&
    question in before &&
    isDeepStrictEqual(before[question], values[question])
  const seen = new Set(everyFilled([form], before ?? {}).map(({ question }) => question.id))
  const next: Answers = {
    // What is no longer asked, or not in that way, is not lost.
    ...Object.fromEntries(Object.entries(before ?? {}).filter(([question]) => !seen.has(question))),
    ...Object.fromEntries(
      checked.problems.filter(isKept).map(({ question }) => [question!, before![question!]!]),
    ),
    ...checked.answers,
  }
  return {
    next,
    changed: changedBetween(before ?? {}, next),
    problems: checked.problems.filter((problem) => !isKept(problem)),
  }
}

/** When what was sent is another thing, what was calculated with it is too. What people have written stays. */
export async function calculateAgain(connection: Connection, submissionId: string): Promise<void> {
  const { rows } = await connection.query<Found>(
    `${found} where submissions.id = $1 and team_answers is not null`,
    [submissionId],
  )
  const [row] = rows
  if (!row?.form || !row.before) return
  const next = recalculateTeam(row.form, { form: row.formThen, answers: row.answers }, row.before)
  if (isDeepStrictEqual(next, row.before)) return
  await connection.query(
    'update submissions set team_answers = $2, team_revision = team_revision + 1 where id = $1 and team_answers = $3::jsonb',
    [submissionId, JSON.stringify(next), JSON.stringify(row.before)],
  )
}
