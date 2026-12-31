import { type Form, questionsOf } from '@kforms/core'

/** What there is in each field, by the identifier of its question. It is kept as it is, also half done. */
export type Written = Record<string, unknown>

/** What `core` checks: the numbers, that are written in a field of text, are numbers. The rest is already as it has to be. */
export function toValues(form: Form, written: Written): Record<string, unknown> {
  const values = questionsOf(form.pages)
    .filter(({ id }) => Object.hasOwn(written, id))
    .map(({ id, type }) => [id, type === 'number' ? toNumber(written[id]) : written[id]] as const)
  return Object.fromEntries(values)
}

/** With a comma or a dot, but not with both: it would not be known which one is of the decimals. */
function toNumber(value: unknown): unknown {
  const text = typeof value === 'string' ? value.trim() : value
  return typeof text === 'string' && /^-?\d+([.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : text
}
