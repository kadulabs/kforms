import { type Static, Type } from 'typebox'
import { Id, newId } from './id.ts'
import { newOption, optionsOf, reviewOptions } from './options.ts'
import { summarizeRows, withGone } from './summary.ts'
import { defineType, Label, type Mistake, questionSchema } from './type.ts'

/** A row, or an option. */
const Item = Type.Object({ id: Id, label: Label }, { additionalProperties: false })
type Item = Static<typeof Item>

/** More than these do not fit side by side. */
export const mostColumns = 7

const usualOptions = [
  'Muy en desacuerdo',
  'En desacuerdo',
  'Ni una cosa ni otra',
  'De acuerdo',
  'Muy de acuerdo',
]

/** Several sentences, and the same options for each one. */
export const matrix = defineType({
  schema: questionSchema('matrix', { rows: Type.Array(Item), options: Type.Array(Item) }),
  start: () => ({ rows: [newRow(), newRow()], options: usualOptions.map(newOption) }),
  review: ({ rows, options }): Mistake[] => [
    ...reviewOptions(rows, 'rows'),
    ...reviewOptions(options),
    ...(options.length > mostColumns
      ? [{ path: 'options', code: 'too-many-options', detail: `${mostColumns}` } as const]
      : []),
  ],
  /** For each row, by its identifier, the option that is chosen. */
  read(value, { rows, options, required }) {
    if (typeof value !== 'object' || value === null || Array.isArray(value))
      return { problem: { code: 'wrong-kind' } }
    const chosen = new Map(Object.entries(value))
    if (chosen.size === 0) return undefined
    const given = rows.filter(({ id }) => chosen.has(id))
    if (given.length < chosen.size) return { problem: { code: 'wrong-kind' } }
    if (given.some((row) => !options.some(({ id }) => id === chosen.get(row.id))))
      return { problem: { code: 'not-an-option' } }
    const answer = Object.fromEntries(given.map(({ id }) => [id, chosen.get(id) as string]))
    return required && given.length < rows.length ? { problem: { code: 'missing-rows' }, answer } : { answer }
  },
  lines: (answer, question) =>
    question.rows.flatMap(({ id, label }) => {
      const option = chosenIn(question, answer, id)
      return option ? [`${label}: ${option.label}`] : []
    }),
  columns: ({ id, label, rows }) =>
    // What is different goes first: a long title is cut.
    rows.map((row) => ({ id: `${id}.${row.id}`, label: `${row.label} · ${label}` })),
  cells: (answer, question) => question.rows.map(({ id }) => chosenIn(question, answer, id)?.label ?? ''),
  summarize: (given, { rows, options }, before) =>
    summarizeRows(
      withGone(
        rows,
        before.map((each) => each.rows),
      ),
      withGone(options, before.map(optionsOf)),
      given,
    ),
})

const chosenIn = ({ options }: { options: Item[] }, answer: Record<string, string>, row: string) =>
  Object.hasOwn(answer, row) ? options.find(({ id }) => id === answer[row]) : undefined

export const newRow = (label = ''): Item => ({ id: newId('r'), label })
