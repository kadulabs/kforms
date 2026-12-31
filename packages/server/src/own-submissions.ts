import type { OwnScore } from '@kforms/api'
import { type Answers, asOffered, type Form, type Score } from '@kforms/core'
import { type Changes, changes } from './changes.ts'
import type { Database } from './database.ts'
import { marksOf } from './marks.ts'
import { type Corrected, knownOf } from './release.ts'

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
  scoreState?: OwnScore
}
interface OwnWithAnswers extends Own {
  changedAt: Date | null
  /** With what can be known of the right answers. */
  form: Form
  score?: Score
  scoreState?: OwnScore
  /** What a person has said of it, and of each answer. */
  comment?: string
  comments?: Record<string, string>
  answers: Answers
  /** The one in which it was answered, if it had several. */
  language: string | null
}

const own = `submissions.number, submitted_at as "submittedAt", ${changes} as changes, closes_at as "closesAt"`
const ofPerson = `from submissions join forms on forms.id = form_id
  join form_versions on form_versions.form_id = forms.id and form_versions.number = version
  where person_id = $1`

/** What is needed to know its score. */
const corrected = `answers, told, is_told_later as "isToldLater", is_released as "isReleased", submissions.comment, coalesce(${marksOf}, '{}') as marks`

/** What somebody has sent with its name, from the last one to the first one. */
export async function listOwn(database: Database, personId: string): Promise<OwnWithTitle[]> {
  const { rows } = await database.query<OwnWithTitle & { quiz: Corrected | null }>(
    `select ${own}, definition ->> 'title' as title,
      case when told <> 'nothing' and (definition -> 'quiz')::boolean then
        (select to_jsonb(quiz) from (select definition as form, ${corrected}) as quiz) end as quiz
      ${ofPerson} order by submitted_at desc, submissions.id desc`,
    [personId],
  )
  return rows.map(({ quiz, ...found }) => {
    const known = quiz && knownOf(quiz)
    return { ...found, ...(known && { scoreState: known.scoreState }) }
  })
}

/** One of them. Nothing if there is no such number, or it is of another person. */
export async function findOwn(
  database: Database,
  personId: string,
  number: string,
): Promise<OwnWithAnswers | undefined> {
  const { rows } = await database.query<Omit<OwnWithAnswers, 'comment'> & Corrected>(
    `select ${own}, changed_at as "changedAt", definition as form, submissions.language, ${corrected} ${ofPerson} and submissions.number = $2`,
    [personId, number],
  )
  if (!rows[0]) return undefined
  const { form, told, isToldLater, isReleased, marks, comment, ...found } = rows[0]
  const { answers } = found
  const known = knownOf({ form, answers, told, isToldLater, isReleased, marks, comment })
  const { result, ...said } = known ?? {}
  return { ...found, ...said, form: result?.form ?? asOffered(form), ...(result && { score: result.score }) }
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
