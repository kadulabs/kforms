import { calculationOf, isCalculated, rowCalculationOf } from '../questions/calculation.ts'
import type { Question } from '../questions/index.ts'
import { type Cell, mostRows, readCell, type TableColumn } from '../questions/table.ts'
import { type Around, calculate, type Known } from './calculate.ts'
import { questionsIn } from './parse.ts'

// In the formula of a column, the other columns of its row are as if they were questions: `{distance} * 0.26`. Only the ones that
// go before, as everywhere else, so that nothing can depend on itself.

type Table = Extract<Question, { type: 'table' }>

/** A table with what comes out in each row of what is written in it. */
export function withRowResults(table: Table, value: unknown, around: Around): Table {
  const { columns } = table
  // With more rows than the ones that fit, the answer is refused: nothing in it is worth calculating.
  if (!Array.isArray(value) || value.length > mostRows || !columns.some(isCalculated)) return table
  const rows = value.map((row) => resultsOf(Object(row) as Record<string, unknown>, columns, around))
  return {
    ...table,
    columns: columns.map((column) => {
      const calculation = rowCalculationOf(column)
      return calculation
        ? { ...column, calculation: { ...calculation, results: rows.map((row) => row.get(column.id)) } }
        : column
    }) as TableColumn[],
  }
}

/** By the identifier of its column. What depends on the day is not here when it is not known. */
function resultsOf(row: Record<string, unknown>, columns: TableColumn[], around: Around) {
  const results = new Map<string, { answer?: number | string }>()
  const known = new Map<string, Known>()
  const given = ({ id }: TableColumn) => (Object.hasOwn(row, id) ? row[id] : undefined)
  const cells = new Map<string, Cell | undefined>(
    columns.map((column) => [column.id, readCell(given(column), column).answer]),
  )
  // In a row that nobody has used there is nothing to calculate.
  const isBlank = columns.every((column) => isCalculated(column) || cells.get(column.id) === undefined)
  for (const column of columns) {
    const calculation = rowCalculationOf(column)
    if (calculation) {
      const { value, needsDay } = isBlank
        ? {}
        : calculate(calculation.formula, column as Question, {
            ...around,
            find: (id) => known.get(id) ?? around.find(id),
            today: calculation.today,
          })
      if (!needsDay) {
        results.set(column.id, value === undefined ? {} : { answer: value })
        cells.set(column.id, readCell(value, column).answer)
      }
    }
    known.set(column.id, { question: column as Question, answer: cells.get(column.id) })
  }
  return results
}

/** The questions that are used to calculate one, or the columns of a table. */
export function usedToCalculate(question: Question): string[] {
  const own = questionsIn(calculationOf(question)?.formula ?? '')
  if (question.type !== 'table') return own
  const columns = new Set(question.columns.map(({ id }) => id))
  return question.columns
    .flatMap((column) => questionsIn(rowCalculationOf(column)?.formula ?? ''))
    .filter((id) => !columns.has(id))
}
