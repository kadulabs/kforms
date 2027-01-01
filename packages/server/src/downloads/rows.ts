import { cellText, everyPage, questionsOf, type Row, type TableColumn, wordsOf } from '@kaduforms/core'
import type { Received, Table } from '../received.ts'
import { headingOf, type Value } from './sheet.ts'

/** What is needed of each submission. */
type Filled = Pick<Received, 'number' | 'version' | 'answers' | 'team'>

/** The rows that people have added to a table, one under the other. */
export interface RowsSheet {
  /** The question. */
  label: string
  headings: string[]
  /** The number of the submission goes first, to find it in the other sheets. */
  rowsOf: (submissions: Filled[]) => Value[][]
}

/** One for each table of the form, also the ones that are no longer in it. */
export function rowsSheetsOf({ versions }: Pick<Table, 'versions'>, language?: string): RowsSheet[] {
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

const headingOfColumn = (column: TableColumn): string =>
  headingOf(column.label, column.type === 'number' ? column.unit : undefined)

function valueOf(row: Row, column: TableColumn | undefined, language?: string): Value {
  const cell = column && row[column.id]
  if (cell === undefined) return undefined
  if (column!.type === 'number') return cell as number
  if (column!.type === 'date') return { day: cell as string }
  return column!.type === 'time' ? { time: cell as string } : cellText(cell, column!, language)
}
