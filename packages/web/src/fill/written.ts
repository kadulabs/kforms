import { type Answers, checkAnswer, type Form, kindOf, type Question, questionsOf } from '@kforms/core'

/** What there is in each field, by the identifier of its question. It is kept as it is, also half done. */
export type Written = Record<string, unknown>

/** What `core` checks. */
export function toValues(form: Form, written: Written): Record<string, unknown> {
  const values = questionsOf(form.pages)
    .filter(({ id }) => Object.hasOwn(written, id))
    .map((question) => [question, written[question.id]] as const)
    .map(([question, value]) => [question.id, toValue(question, value)])
  return Object.fromEntries(values)
}

/** The numbers, that are written in a field of text, are numbers. Almost all the rest is already as it has to be. */
function toValue(question: Question, value: unknown): unknown {
  if (question.type === 'matrix') return chosenIn(question, value)
  if (question.type === 'ranking') return orderIn(question, value)
  return kindOf(question) === 'number' ? toNumber(value) : value
}

export type Matrix = Extract<Question, { type: 'matrix' }>
export type Ranking = Extract<Question, { type: 'ranking' }>

/** The option of each row, without what the form no longer has: it can have changed since it was written. */
export function chosenIn({ rows, options }: Matrix, value: unknown): Record<string, string> {
  const chosen = new Map(Object.entries(Object(value) as Record<string, string>))
  const isOption = (option: string | undefined) => options.some(({ id }) => id === option)
  return Object.fromEntries(
    rows.filter(({ id }) => isOption(chosen.get(id))).map(({ id }) => [id, chosen.get(id)!]),
  )
}

/** All of them in order. Nothing if they are not in order yet, or if they are no longer the same ones. */
export function orderIn({ options }: Ranking, value: unknown): string[] | undefined {
  const isWhole =
    Array.isArray(value) && value.length === options.length && options.every(({ id }) => value.includes(id))
  return isWhole ? (value as string[]) : undefined
}

/** The other way round, with what was answered to a version of the form. What can no longer be answered is left out. */
export function toWritten(form: Form, answers: Answers): Written {
  const written = questionsOf(form.pages)
    .map((question) => [question.id, checkAnswer(question, answers[question.id]).answer] as const)
    .filter(([, answer]) => answer !== undefined)
  return fromValues(Object.fromEntries(written))
}

/** The same, without looking at what they are: what was half done still is. */
export const fromValues = (values: Record<string, unknown>): Written =>
  Object.fromEntries(
    Object.entries(values).map(([id, value]) => [
      id,
      typeof value === 'number' ? `${value}`.replace('.', ',') : value,
    ]),
  )

/** With a comma or a dot, but not with both: it would not be known which one is of the decimals. */
function toNumber(value: unknown): unknown {
  const text = typeof value === 'string' ? value.trim() : value
  return typeof text === 'string' && /^-?\d+([.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : text
}
