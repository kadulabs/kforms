import {
  cellText,
  everyPage,
  formatWeekday,
  type Question,
  questionsOf,
  type Row,
  sessionsOf,
  type TableColumn,
  type Timetable,
  weekdayOf,
  wordsOf,
} from '@kaduforms/core'
import type { Received, Table } from '../received.ts'
import { headingOf, type Value } from './sheet.ts'

/** What is needed of each submission. */
type Filled = Pick<Received, 'number' | 'version' | 'answers' | 'team'>

/** The rows that people have added to a table, or the dates that come out of a schedule, one under the other. */
export interface RowsSheet {
  /** The question. */
  label: string
  headings: string[]
  /** The number of the submission goes first, to find it in the other sheets. */
  rowsOf: (submissions: Filled[]) => Value[][]
}

/** One for each table and each schedule of the form, also the ones that are no longer in it. */
export const rowsSheetsOf = (table: Pick<Table, 'versions'>, language?: string): RowsSheet[] => [
  ...tablesOf(table, language),
  ...schedulesOf(table, language),
]

function tablesOf({ versions }: Pick<Table, 'versions'>, language?: string): RowsSheet[] {
  const words = wordsOf(language).sent
  const tables = new Map<string, { label: string; columns: Map<string, TableColumn> }>()
  // As it is in each version: who chose an option read its name there.
  const columnsIn = new Map<number, Map<string, TableColumn[]>>()
  for (const [version, form] of versions) {
    const own = new Map<string, TableColumn[]>()
    for (const question of questionsOf(everyPage(form))) {
      if (question.type !== 'table') continue
      own.set(question.id, question.columns)
      const known = tables.get(question.id) ?? { label: question.label, columns: new Map() }
      for (const column of question.columns) {
        if (!known.columns.has(column.id)) known.columns.set(column.id, column)
      }
      tables.set(question.id, known)
    }
    columnsIn.set(version, own)
  }
  return [...tables].map(([id, { label, columns }]) => ({
    label,
    headings: [words.number, words.row, ...[...columns.values()].map(headingOfColumn)],
    rowsOf: (submissions) =>
      submissions.flatMap(({ number, version, answers, team }) => {
        // What the unit fills in is not of the version that was answered.
        const filled = team.find(({ question }) => question.id === id)
        const own =
          filled?.question.type === 'table' ? filled.question.columns : columnsIn.get(version)?.get(id)
        const rows = (filled?.answer ?? answers[id]) as Row[] | undefined
        if (!own || !rows) return []
        return rows.map((row, index) => [
          number,
          index + 1,
          ...[...columns.keys()].map((column) =>
            valueOf(
              row,
              own.find((each) => each.id === column),
              language,
            ),
          ),
        ])
      }),
  }))
}

type Schedule = Extract<Question, { type: 'schedule' }>

/** With one row for each date, and not for each week, so that each one can be looked for. */
function schedulesOf({ versions }: Pick<Table, 'versions'>, language?: string): RowsSheet[] {
  const words = wordsOf(language).sent
  const labels = new Map<string, string>()
  // The days off of each version are the ones that were read there.
  const inVersion = new Map<number, Map<string, Schedule>>()
  for (const [version, form] of versions) {
    const own = questionsOf(everyPage(form)).filter((question) => question.type === 'schedule')
    inVersion.set(version, new Map(own.map((question) => [question.id, question])))
    for (const { id, label } of own) if (!labels.has(id)) labels.set(id, label)
  }
  return [...labels].map(([id, label]) => ({
    label,
    headings: [words.number, words.date, words.weekday, words.start, words.end],
    rowsOf: (submissions) =>
      submissions.flatMap(({ number, version, answers, team }) => {
        const filled = team.find(({ question }) => question.id === id)
        const question =
          filled?.question.type === 'schedule' ? filled.question : inVersion.get(version)?.get(id)
        const answer = (filled?.answer ?? answers[id]) as Timetable | undefined
        if (!question || !answer) return []
        return sessionsOf(question, answer).sessions.map(({ day, start, end }) => [
          number,
          { day },
          formatWeekday(weekdayOf(day), language),
          { time: start },
          { time: end },
        ])
      }),
  }))
}

const headingOfColumn = (column: TableColumn): string =>
  headingOf(column.label, column.type === 'number' ? column.unit : undefined)

function valueOf(row: Row, column: TableColumn | undefined, language?: string): Value {
  const cell = column && row[column.id]
  if (cell === undefined) return undefined
  if (column!.type === 'number') return cell as number
  if (column!.type === 'date') return { day: cell as string }
  return column!.type === 'time' ? { time: cell as string } : cellText(cell, column!, language)
}
