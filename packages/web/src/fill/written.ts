import { type Answers, checkAnswer, type Form, kindOf, questionsOf } from '@kforms/core'

/** What there is in each field, by the identifier of its question. It is kept as it is, also half done. */
export type Written = Record<string, unknown>

/** What `core` checks: the numbers, that are written in a field of text, are numbers. The rest is already as it has to be. */
export function toValues(form: Form, written: Written): Record<string, unknown> {
  const values = questionsOf(form.pages)
    .filter(({ id }) => Object.hasOwn(written, id))
    .map((question) => [question, written[question.id]] as const)
    .map(([question, value]) => [question.id, kindOf(question) === 'number' ? toNumber(value) : value])
  return Object.fromEntries(values)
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
