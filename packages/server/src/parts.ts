import type { MemberList, Part } from '@kaduforms/api'
import type { Database } from './database.ts'
import { type Form, type Question, questionsOf } from '@kaduforms/core'

/** Which submissions of a form somebody sees: the ones with some answers. All of them, if there is nothing. */
export type Parts = Part[] | null | undefined

/**
 * Whether the submission of a query is one of the ones that somebody sees. Without any parts nothing is looked at, so for who sees
 * all of them it costs nothing.
 */
export const isSeen = (parts: string, answers = 'submissions.answers') =>
  `(${parts} is null or is_in_parts(${answers}, ${parts}))`

/** The same, for a parameter of a query. */
export const isSeenWith = (parameter: string) => isSeen(`${parameter}::jsonb`)
export const toParameter = (parts: Parts) => (parts ? JSON.stringify(parts) : null)

/** Whether a submission of a form is in those parts. */
export async function seesSubmission(
  database: Database,
  formId: string,
  number: string,
  parts: Part[],
): Promise<boolean> {
  const { rowCount } = await database.query(
    `select from submissions where form_id = $1 and number = $2 and ${isSeenWith('$3')}`,
    [formId, number, toParameter(parts)],
  )
  return rowCount === 1
}

/** To tell somebody that something has happened with a submission, only if it can see it. In an `update` of the notices. */
export const noticesOf = (submission: string) =>
  `from ${submission} join form_access using (form_id)
  where notices.form_id = ${submission}.form_id and form_access.user_id = notices.user_id
    and ${isSeen('form_access.parts', `${submission}.answers`)}`

/** The questions with which the submissions can be shared out. */
const isForParts = (question: Question): question is Extract<Question, { type: 'choice' | 'choices' }> =>
  question.type === 'choice' || question.type === 'choices'

/**
 * With which ones somebody can say which submissions another person sees: the ones of the last version, that is the first of the
 * list. With the options that they had before, because there can be submissions with them.
 */
export function questionsForParts(forms: Form[]): MemberList['questions'] {
  const all = forms.map(({ pages }) => questionsOf(pages).filter(isForParts))
  return (all[0] ?? []).map(({ id, label }) => {
    const options = all.flatMap((questions) => questions.find((each) => each.id === id)?.options ?? [])
    const last = new Map(options.toReversed().map((option) => [option.id, option.label]))
    return {
      id,
      label,
      options: [...new Set(options.map((option) => option.id))].map((option) => ({
        id: option,
        label: last.get(option)!,
      })),
    }
  })
}

/** Of a form, also if it is still a draft. */
export async function readQuestions(database: Database, formId: string): Promise<MemberList['questions']> {
  const { rows } = await database.query<{ form: Form }>(
    `select form from (
      select number, definition as form from form_versions where form_id = $1
      union all select 0, draft from forms where id = $1 and published_version is null
    ) as versions order by number desc`,
    [formId],
  )
  return questionsForParts(rows.map(({ form }) => form))
}

/** Whether there are answers like those. */
export const isPartOf = (questions: MemberList['questions'], { question, options }: Part): boolean => {
  const known = questions.find(({ id }) => id === question)?.options.map(({ id }) => id)
  return known !== undefined && options.every((option) => known.includes(option))
}

/** What is said of them to who only sees those. What is no longer in the form has no name. */
export const namesOf = (questions: MemberList['questions'], parts: Part[]) =>
  parts.flatMap(({ question, options }) => {
    const found = questions.find(({ id }) => id === question)
    if (!found) return []
    return {
      question: found.label,
      options: found.options.filter(({ id }) => options.includes(id)).map(({ label }) => label),
    }
  })
