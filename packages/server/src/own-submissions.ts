import type { OwnScore } from '@kaduforms/api'
import { type Answers, asOffered, type Form, type Score } from '@kaduforms/core'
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
  /** The one that the form had, in the language in which it was answered if it had been translated. */
  title: string
  /** The one of the title. */
  language: string
  scoreState?: OwnScore
}
export interface OwnWithAnswers extends Own {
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
const inForm = `from submissions join forms on forms.id = form_id
  join form_versions on form_versions.form_id = forms.id and form_versions.number = version`

const translatedTitle = `definition #>> array['translations', submissions.language, 'texts', 'title', 'text']`

/** What is needed to know its score. */
const corrected = `answers, told, is_told_later as "isToldLater", is_released as "isReleased", submissions.comment, coalesce(${marksOf}, '{}') as marks`
type Row = Omit<OwnWithAnswers, 'comment'> & Corrected
const one = `select ${own}, changed_at as "changedAt", definition as form, submissions.language, ${corrected} ${inForm}`

/** What somebody has sent with its name, from the last one to the first one. */
export async function listOwn(database: Database, personId: string): Promise<OwnWithTitle[]> {
  const { rows } = await database.query<OwnWithTitle & { quiz: Corrected | null }>(
    `select ${own}, coalesce(${translatedTitle}, definition ->> 'title') as title,
      case when ${translatedTitle} is null then definition ->> 'language' else submissions.language end as language,
      case when told <> 'nothing' and (definition -> 'quiz')::boolean then
        (select to_jsonb(quiz) from (select definition as form, ${corrected}) as quiz) end as quiz
      ${inForm} where person_id = $1 order by submitted_at desc, submissions.id desc`,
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
  const { rows } = await database.query<Row>(`${one} where person_id = $1 and submissions.number = $2`, [
    personId,
    number,
  ])
  return rows[0] && withScore(rows[0])
}

function withScore({ form, told, isToldLater, isReleased, marks, comment, ...found }: Row): OwnWithAnswers {
  const { answers } = found
  const known = knownOf({ form, answers, told, isToldLater, isReleased, marks, comment })
  const { result, ...said } = known ?? {}
  return { ...found, ...said, form: result?.form ?? asOffered(form), ...(result && { score: result.score }) }
}

/** The one of a link, if its score is published. Not if nobody can open the form now. */
export async function findByCode(database: Database, code: string): Promise<OwnWithAnswers | undefined> {
  const { rows } = await database.query<Row>(
    `${one} where score_code = $1 and is_released and told <> 'nothing' and trashed_at is null and stopped_at is null`,
    [code],
  )
  return rows[0] && withScore(rows[0])
}

/** The last one that somebody has sent to a form. Nothing if it was anonymous. */
export async function lastOwn(
  database: Database,
  personId: string,
  formId: string,
): Promise<Own | undefined> {
  const { rows } = await database.query<Own>(
    `select ${own} ${inForm} where person_id = $1 and submissions.form_id = $2 order by submitted_at desc limit 1`,
    [personId, formId],
  )
  return rows[0]
}
