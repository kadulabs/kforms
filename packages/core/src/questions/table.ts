import { type Static, type TProperties, type TSchema, Type } from 'typebox'
import { wordsOf } from '../words/index.ts'
import { calculatedInRow, isCalculated, rowCalculationOf } from './calculation.ts'
import { choice } from './choice.ts'
import { phone, web } from './contact.ts'
import { date, Day } from './date.ts'
import { email } from './email.ts'
import { Id, newId } from './id.ts'
import { number } from './number.ts'
import { iban, identity, postcode } from './official.ts'
import { type Choice, newOption, reviewOptions } from './options.ts'
import { text } from './text.ts'
import { time, Time } from './time.ts'
import {
  defineType,
  greaterThan,
  Label,
  type Mistake,
  type Problem,
  type ProblemCode,
  questionSchema,
  type QuestionType,
  type Reading,
} from './type.ts'

/** What a column can be: the types of question that fit in only one field. */
const columnTypes = {
  text,
  number,
  date,
  time,
  choice,
  email,
  phone,
  web,
  identity,
  postcode,
  iban,
}
export type ColumnType = keyof typeof columnTypes
export const columnTypeNames = Object.keys(columnTypes) as ColumnType[]
export const isColumnType = (type: unknown): type is ColumnType =>
  typeof type === 'string' && Object.hasOwn(columnTypes, type)

const columnWith = <const Name extends ColumnType, Properties extends TProperties>(
  name: Name,
  properties: Properties,
) =>
  Type.Object(
    {
      id: Id,
      type: Type.Literal(name),
      label: Label,
      /** In each row that somebody uses. Not of one that is calculated. */
      required: Type.Optional(Type.Boolean()),
      ...properties,
    },
    { additionalProperties: false },
  )

/** More does not fit in a field of only one line. */
export const longestCell = 500
const { decimals, unit } = number.schema.properties
/** What can be written in each one. Its limits are the same for everybody. */
export const columnSchemas = {
  text: columnWith('text', { ...calculatedInRow }),
  number: columnWith('number', {
    min: Type.Optional(Type.Number()),
    max: Type.Optional(Type.Number()),
    decimals,
    unit,
    ...calculatedInRow,
  }),
  date: columnWith('date', { min: Type.Optional(Day), max: Type.Optional(Day), ...calculatedInRow }),
  time: columnWith('time', { min: Type.Optional(Time), max: Type.Optional(Time), ...calculatedInRow }),
  choice: columnWith('choice', {
    options: Type.Array(Type.Object({ id: Id, label: Label }, { additionalProperties: false })),
  }),
  email: columnWith('email', {}),
  phone: columnWith('phone', {}),
  web: columnWith('web', {}),
  identity: columnWith('identity', { passport: identity.schema.properties.passport }),
  postcode: columnWith('postcode', {}),
  iban: columnWith('iban', {}),
} satisfies Record<ColumnType, TSchema>

type Columns = { [Name in ColumnType]: Static<(typeof columnSchemas)[Name]> }
/** It has the same properties as a question of its type, but less. */
export type TableColumn = Columns[ColumnType]
export type Cell = string | number | Choice
/** What there is in each column, by its identifier. The ones that are blank are not here. */
export type Row = Record<string, Cell>

/** What is wrong in a row, from 0, as they are on the screen: also the ones that are blank count. */
export interface CellProblem {
  /** The two days of a schedule are not in any. */
  row?: number
  column: string
  code: ProblemCode
  limit?: number | string
}

/** More do not fit, not even in a sheet of paper. */
export const mostTableColumns = 10
/** For more there is a spreadsheet, that can be attached. */
export const mostRows = 100
export const longestRowName = 40

const typeOfColumn = ({ type }: TableColumn) => columnTypes[type] as unknown as QuestionType<TSchema, Cell>

/** As many rows as somebody needs, with the same columns in all of them. */
export const table = defineType({
  schema: questionSchema('table', {
    /** In the schema they are any of them: each one is checked with its type, to say what is wrong. */
    columns: Type.Unsafe<TableColumn[]>(Type.Array(Type.Union(Object.values(columnSchemas)))),
    /** If somebody uses it, how many rows it has to have. */
    minRows: Type.Optional(Type.Integer({ minimum: 1, maximum: mostRows })),
    maxRows: Type.Optional(Type.Integer({ minimum: 1, maximum: mostRows })),
    /** What each row is, such as «gasto». If it is not said, a row. */
    rowName: Type.Optional(Type.String({ maxLength: longestRowName })),
  }),
  isOfSomebody: ({ columns }) => columns.some((column) => typeOfColumn(column).isOfSomebody),
  isOnlyToSend: true,
  start: () => ({
    columns: [
      { ...newColumn('text', 'Concepto'), required: true },
      { ...newColumn('number', 'Importe'), decimals: 2, unit: '€' },
    ] as TableColumn[],
  }),
  review: (question): Mistake[] => [
    ...reviewColumns(question.columns),
    ...(question.columns.length > mostTableColumns
      ? [{ path: 'columns', code: 'too-many-columns', detail: `${mostTableColumns}` } as const]
      : []),
    ...greaterThan(question, 'minRows', 'maxRows'),
  ],
  /** A row that is blank is as if it was not there. */
  read(value, { columns, minRows = 0, maxRows = mostRows }): Reading<Row[]> | undefined {
    if (!Array.isArray(value)) return { problem: { code: 'wrong-kind' } }
    const rows = value.map((row, index) => readRow(row, columns, index))
    if (rows.includes('wrong-kind')) return { problem: { code: 'wrong-kind' } }
    const read = rows as ReadRow[]
    const answer = read.map(({ row }) => row).filter((row) => Object.keys(row).length > 0)
    const cells = read.flatMap(({ problems }, index) => problems.map((each) => ({ row: index, ...each })))
    if (answer.length === 0 && cells.length === 0) return undefined
    const wrong = (problem: Problem) => ({
      problem,
      ...(answer.length > 0 && { answer: answer.slice(0, maxRows) }),
    })
    if (answer.length > maxRows) return wrong({ code: 'too-many-rows', limit: maxRows })
    if (cells.length > 0) return wrong({ code: 'wrong-rows', cells })
    return answer.length < minRows ? wrong({ code: 'too-few-rows', limit: minRows }) : { answer }
  },
  /** One line for each row, with the name of each column: two numbers by themselves would not say which one each of them is. */
  lines: (answer, { columns }, language) => linesOf(answer, columns, language),
  cells: (answer, { columns }, language) => [linesOf(answer, columns, language).join('; ')],
  written: (answer, { columns }) => linesOf(answer, columns).join('\n'),
})

const linesOf = (rows: Row[], columns: TableColumn[], language?: string): string[] =>
  rows.map((row) =>
    columns
      .filter(({ id }) => Object.hasOwn(row, id))
      .map((column) => `${column.label}: ${cellText(row[column.id]!, column, language)}`)
      .join(' · '),
  )

function reviewColumns(columns: TableColumn[]): Mistake[] {
  if (columns.length === 0) return [{ path: 'columns', code: 'no-columns' }]
  return [
    ...(columns.every(isCalculated) ? [{ path: 'columns', code: 'only-calculated' } as const] : []),
    ...reviewOptions(columns as { id: string; label: string }[], 'columns'),
    ...columns.flatMap((column, index) => [
      ...('options' in column ? reviewOptions(column.options, `columns[${index}].options`) : []),
      ...('min' in column
        ? greaterThan(column as { min?: number | string; max?: number | string }, 'min', 'max').map(
            (mistake) => ({ ...mistake, path: `columns[${index}].${mistake.path}` }),
          )
        : []),
    ]),
  ]
}

interface ReadRow {
  row: Row
  problems: Omit<CellProblem, 'row'>[]
}
function readRow(value: unknown, columns: TableColumn[], index: number): ReadRow | 'wrong-kind' {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return 'wrong-kind'
  const given = new Map(Object.entries(value))
  if ([...given.keys()].some((name) => !columns.some(({ id }) => id === name))) return 'wrong-kind'
  const read = columns.map((column) => {
    // What comes out counts, and not what is given. If it is not known, as when it is read a month later, it is what was kept.
    const result = rowCalculationOf(column)?.results?.[index]
    return { column, ...readCell(result ? result.answer : given.get(column.id), column) }
  })
  const isBlank = read.every(
    ({ column, answer, problem }) => isCalculated(column) || (answer === undefined && !problem),
  )
  if (isBlank) return { row: {}, problems: [] }
  return {
    row: Object.fromEntries(
      read.flatMap(({ column, answer }) => (answer === undefined ? [] : [[column.id, answer]])),
    ),
    problems: read.flatMap(({ column, answer, problem }) => {
      const { id, required } = column
      if (problem) return [{ column: id, ...problem }]
      const isMissing = required && !isCalculated(column) && answer === undefined
      return isMissing ? [{ column: id, code: 'missing' as const }] : []
    }),
  }
}

/** With what is right and with what is not, as an answer. */
export function readCell(value: unknown, column: TableColumn): { answer?: Cell; problem?: Problem } {
  if (value === undefined || value === null) return {}
  const whole = column.type === 'text' ? { ...column, maxLength: longestCell } : column
  return typeOfColumn(column).read(value, whole) ?? {}
}

/** What there is in one of its fields, as a person reads it. */
export const cellText = (cell: Cell, column: TableColumn, language?: string): string =>
  typeOfColumn(column).lines(cell, column, language).join(' ')

/** What each row is called, in the language of the form if nobody has said it. */
export const rowNameOf = ({ rowName }: { rowName?: string }, language?: string): string =>
  rowName?.trim() || wordsOf(language).row

/** With only what all the ones of its type need. */
export const newColumn = (type: ColumnType, label = ''): TableColumn =>
  ({
    id: newId('c'),
    type,
    label,
    ...(type === 'choice' && { options: [newOption(), newOption()] }),
  }) as TableColumn
