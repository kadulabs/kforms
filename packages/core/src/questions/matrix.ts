import { type Static, Type } from 'typebox'
import { keyed, shareOf, whole } from './answer-key.ts'
import { Id, idPattern, newId } from './id.ts'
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
  schema: questionSchema('matrix', {
    rows: Type.Array(Item),
    options: Type.Array(Item),
    /** By the identifier of each row, the one of its option. */
    ...keyed({ right: Type.Optional(Type.Record(Type.String({ pattern: idPattern }), Id)), ...whole }),
  }),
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
  scoring: {
    right({ rows, options, answerKey: { right = {} } = {} }) {
      const lines = rows.map(({ id, label }) => {
        const option = chosenIn({ options }, right, id)
        return option && `${label}: ${option.label}`
      })
      // With a row that nobody has thought of, somebody would lose points for nothing.
      return lines.every((line) => line !== undefined) ? lines : []
    },
    share: (answer, question) => shareOf(rightRows(answer, question), question.answerKey),
    parts: rightRows,
  },
})

type Rows = { rows: Item[]; answerKey?: { right?: Record<string, string> } }
function rightRows(answer: Record<string, string>, { rows, answerKey: { right = {} } = {} }: Rows) {
  return Object.fromEntries(rows.map(({ id }) => [id, Object.hasOwn(answer, id) && answer[id] === right[id]]))
}

const chosenIn = ({ options }: { options: Item[] }, answer: Record<string, string>, row: string) =>
  Object.hasOwn(answer, row) ? options.find(({ id }) => id === answer[row]) : undefined

export const newRow = (label = ''): Item => ({ id: newId('r'), label })
