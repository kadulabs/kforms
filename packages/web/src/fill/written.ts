import {
  type Answers,
  checkAnswer,
  type Form,
  isCalculated,
  isMoney,
  isSame,
  kindOf,
  proposalOf,
  type Question,
  questionsOf,
  seenWith,
  typedNumber,
  withoutUnit,
} from '@kaduforms/core'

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
export function toValue(question: Question, value: unknown): unknown {
  if (question.type === 'matrix') return chosenIn(question, value)
  if (question.type === 'ranking') return orderIn(question, value)
  if (question.type === 'choice' || question.type === 'choices') return offeredIn(question, value)
  if (question.type === 'table') return tableIn(question, value)
  if (question.type === 'schedule') return timetableIn(value)
  if (question.type === 'number') return typedNumber(withoutUnit(value, question.unit), question.decimals)
  return kindOf(question) === 'number' ? typedNumber(value) : value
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

/**
 * What is chosen, without the options that there are not: the form can have changed since it was written, and some are only
 * offered with an answer to another question.
 */
export function offeredIn(question: Question, value: unknown): unknown {
  if (question.type !== 'choice' && question.type !== 'choices') return value
  const isThere = (chosen: unknown) => {
    const { option } = Object(chosen) as { option?: unknown }
    return question.options.some(({ id }) => id === option)
  }
  if (Array.isArray(value)) return value.filter(isThere)
  return value === undefined || isThere(value) ? value : null
}

export type Table = Extract<Question, { type: 'table' }>
/** It is in each row, for React: when one is removed, the others are still the same ones. It cannot be the name of a column. */
export const rowKey = '#'
export type WrittenRow = { [rowKey]: number } & Record<string, unknown>

/** How many are always there, also with nothing in them. */
export const leastRows = ({ minRows = 1 }: Table) => minRows

/** The ones that are seen: also the ones that nobody has touched yet. */
export function rowsIn(question: Table, value: unknown): WrittenRow[] {
  const given = (Array.isArray(value) ? value : []) as Partial<WrittenRow>[]
  const rows = given.map(
    ({ [rowKey]: key, ...cells }, index) =>
      ({ ...fromValues(cells), [rowKey]: key ?? index + 1 }) as WrittenRow,
  )
  const last = Math.max(0, ...rows.map((row) => row[rowKey]))
  const blank = Array.from({ length: Math.max(0, leastRows(question) - rows.length) }, (_, index) => ({
    [rowKey]: last + index + 1,
  }))
  return [...rows, ...blank]
}

const isBlankCell = (cell: unknown) => cell === undefined || cell === null || `${cell}`.trim() === ''
/** The ones of its columns where somebody writes. What was calculated can still be there, in what was already sent. */
const writtenIn = ({ columns }: Table, row: WrittenRow) =>
  columns.filter((column) => !isCalculated(column) && !isBlankCell(row[column.id]))
export const isBlankRow = (question: Table, row: WrittenRow): boolean => writtenIn(question, row).length === 0

/** All the rows, also the ones that are blank: what is wrong says in which one it is. */
const tableIn = (question: Table, value: unknown): unknown =>
  Array.isArray(value)
    ? (value as WrittenRow[]).map((row) =>
        Object.fromEntries(
          writtenIn(question, row).map((column) => [column.id, toValue(column as Question, row[column.id])]),
        ),
      )
    : value

export type Schedule = Extract<Question, { type: 'schedule' }>
/** The hours of each week are as the rows of a table, and the day of each one as what is chosen in a list. */
export interface WrittenSchedule {
  from: string
  to: string
  slots: WrittenRow[]
}

const text = (given: unknown) => (typeof given === 'string' ? given : '')
export function scheduleIn(value: unknown): WrittenSchedule {
  const { from, to, slots } = Object(value) as Partial<Record<keyof WrittenSchedule, unknown>>
  return {
    from: text(from),
    to: text(to),
    slots: ((Array.isArray(slots) ? slots : []) as Partial<WrittenRow>[]).map(
      ({ [rowKey]: key, day, ...hours }, index) => ({
        ...hours,
        // As it was answered, it is only its number.
        day: typeof day === 'number' ? { option: `${day}` } : day,
        [rowKey]: key ?? index + 1,
      }),
    ),
  }
}

/** As `core` reads it, also with the lines that are blank. */
function timetableIn(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return value
  const { from, to, slots } = scheduleIn(value)
  return {
    from,
    to,
    slots: slots.map(({ day, start = '', end = '' }) => {
      const { option } = Object(day) as { option?: string }
      return { ...(option && { day: Number(option) }), start, end }
    }),
  }
}

/** All of them in order. Nothing if they are not in order yet, or if they are no longer the same ones. */
export function orderIn({ options }: Ranking, value: unknown): string[] | undefined {
  const isWhole =
    Array.isArray(value) && value.length === options.length && options.every(({ id }) => value.includes(id))
  return isWhole ? (value as string[]) : undefined
}

/**
 * The other way round, with what was answered to a version of the form. What can no longer be answered is left out, and what was
 * proposed and nobody changed: it will be proposed again.
 */
export function toWritten(form: Form, answers: Answers): Written {
  const proposals = new Map(
    questionsOf(seenWith(form, answers).pages).map((question) => [question.id, proposalOf(question)]),
  )
  const written = questionsOf(form.pages)
    .map((question) => [question.id, checkAnswer(question, answers[question.id]).answer] as const)
    .filter(([id, answer]) => answer !== undefined && answer !== proposals.get(id))
  return fromValues(Object.fromEntries(written))
}

/**
 * The same, with all that was kept, also what would no longer be right. The questions are the ones of `seenWith`: what nobody has
 * written comes out by itself again.
 */
export function writtenFrom(questions: Question[], answers: Answers): Written {
  const byThemselves = new Set(
    questions
      .filter((question) => isCalculated(question) || isSame(proposalOf(question), answers[question.id]))
      .map(({ id }) => id),
  )
  return fromValues(Object.fromEntries(Object.entries(answers).filter(([id]) => !byThemselves.has(id))))
}

/** The same, without looking at what they are: what was half done still is. */
export const fromValues = (values: Record<string, unknown>): Written =>
  Object.fromEntries(
    Object.entries(values).map(([id, value]) => [
      id,
      typeof value === 'number' ? `${value}`.replace('.', ',') : value,
    ]),
  )

/** What is proposed, as somebody would write it: `181,50` if it is money. */
export function proposedIn(question: Question): string {
  const proposal = proposalOf(question)
  if (typeof proposal !== 'number') return `${proposal ?? ''}`
  const hasCents = question.type === 'number' && isMoney(question.unit) && !Number.isInteger(proposal)
  const [, cents = ''] = `${proposal}`.split('.')
  return (hasCents ? proposal.toFixed(Math.max(2, cents.length)) : `${proposal}`).replace('.', comma)
}

/** What was accepted has to be accepted again. */
export function withoutAccepted(form: Form, written: Written): Written {
  const accepted = new Set(
    questionsOf(form.pages)
      .filter(({ type }) => type === 'consent')
      .map(({ id }) => id),
  )
  return Object.fromEntries(Object.entries(written).filter(([id]) => !accepted.has(id)))
}

// In some languages the comma and the dot are the other way round. What is written is always kept in the same way, because its
// person can change the language in the middle: there the comma is of the decimals, and their thousands have a space that is not
// in any keyboard.
const comma = ','
const thin = '\u2009'

/** What there is in a field of number, from what has been typed in it. */
export const asWritten = (typed: string, sign: string): string =>
  sign === comma ? typed : typed.replaceAll(/[.,]/g, (each) => (each === comma ? thin : comma))

/** What is seen in it. */
export function asTyped(written: string, decimals: number | undefined, sign: string): string {
  if (sign === comma) return written
  // It was typed in another language, and there the dot can be of the thousands.
  const value = written.includes('.') ? typedNumber(written, decimals) : written
  return `${value}`.replaceAll(/[,\u2009]/g, (each) => (each === comma ? '.' : comma))
}
