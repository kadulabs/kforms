import {
  type AnswerProblem,
  cellProblemText,
  cellText,
  isCalculated,
  type Question,
  rowCalculationOf,
  rowNameOf,
  type TableColumn,
} from '@kaduforms/core'
import { type ReactNode, useState } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from '../pages/parts.tsx'
import { IconButton } from '../pages/icon-button.tsx'
import { useLang, useWords } from '../words/reading-in.tsx'
import { layoutOf } from './rows-layout.ts'
import { isBlankRow, leastRows, rowKey, rowsIn, type Table, type WrittenRow } from './written.ts'

/** What one of its fields needs. Its question is its column. */
export interface CellField {
  question: Question
  id: string
  value: unknown
  problem: AnswerProblem | undefined
  describedBy: string | undefined
  onChange: (value: unknown) => void
}

interface Props {
  question: Table
  id: string
  value: unknown
  problem: AnswerProblem | undefined
  onChange: (value: WrittenRow[]) => void
  children: (field: CellField) => ReactNode
}

/**
 * As many rows as somebody needs. When there is room it is a table, with the names of the columns only at the top; when there is
 * not, each row is a card.
 */
export function Rows({ question, id, value, problem, onChange, children: fieldOf }: Props) {
  const { fill, language } = useWords()
  const langOf = useLang()
  const text = fill.rows
  const { columns, maxRows } = question
  const rowName = rowNameOf(question, language)
  const rows = rowsIn(question, value)
  /** The last one that has been removed, to put it back. */
  const [gone, setGone] = useState<{ at: number; row: WrittenRow; isReplaced: boolean }>()

  const write = (next: WrittenRow[], removed?: typeof gone) =>
    flushSync(() => {
      setGone(removed)
      onChange(next)
    })
  /** Where somebody starts to write in a row. */
  const first = columns.find((column) => !isCalculated(column)) ?? columns[0]!
  const idOf = (row: WrittenRow, column: TableColumn) => `${id}-${row[rowKey]}-${column.id}`

  const add = () => {
    const row = newRowAfter(rows)
    write([...rows, row])
    document.getElementById(idOf(row, first))?.focus()
  }
  const remove = (index: number) => {
    const row = rows[index]!
    const isReplaced = rows.length <= leastRows(question)
    const left = rows.toSpliced(index, 1)
    write(
      isReplaced ? [...left, newRowAfter(rows)] : left,
      isBlankRow(question, row) ? undefined : { at: index, row, isReplaced },
    )
    document.getElementById(isBlankRow(question, row) ? `${id}-add` : `${id}-undo`)?.focus()
  }
  const undo = () => {
    if (!gone) return
    const { at, row, isReplaced } = gone
    const last = rows.at(-1)!
    const there = isReplaced && isBlankRow(question, last) ? rows.slice(0, -1) : rows
    write(there.toSpliced(at, 0, row))
    document.getElementById(at === 0 ? id : idOf(row, first))?.focus()
  }

  const names = columns.map((column) => (
    <span key={column.id}>
      <span lang={langOf(column.label)}>{column.label}</span>
      {column.required && !isCalculated(column) && (
        <>
          {'\u00a0'}
          <span className="question__required">*</span>
        </>
      )}
    </span>
  ))
  const undoLine = gone && (
    <p className="rows__gone" key="gone">
      <span id={`${id}-gone`}>{text.removed(rowName, gone.at + 1)}</span>
      <button
        type="button"
        className="link-button"
        id={`${id}-undo`}
        aria-describedby={`${id}-gone`}
        onClick={undo}
      >
        {text.undo}
      </button>
    </p>
  )
  return (
    <div {...layoutOf(columns)}>
      <div className="rows__table">
        {/* Each field already says its name. */}
        <div className="rows__head" aria-hidden="true">
          <span />
          {names}
          <span />
        </div>
        {rows.map((row, index) => (
          <div key={row[rowKey]} className="rows__place">
            {gone?.at === index && undoLine}
            <div className="rows__row" role="group" aria-labelledby={`${id}-${row[rowKey]}`}>
              <p className="rows__name" id={`${id}-${row[rowKey]}`}>
                {text.name(rowName, index + 1)}
              </p>
              <span className="rows__number" aria-hidden="true">
                {index + 1}
              </span>
              {columns.map((column, place) => {
                const cell = index === 0 && column === first ? id : idOf(row, column)
                const wrong = problem?.cells?.find((each) => each.row === index && each.column === column.id)
                return (
                  <div key={column.id} className="rows__cell">
                    <label className="rows__label" htmlFor={cell}>
                      {names[place]}
                    </label>
                    {isCalculated(column) ? (
                      <Result column={column} row={index} id={cell} isWrong={wrong !== undefined} />
                    ) : (
                      fieldOf({
                        question: asField(column, cell),
                        id: cell,
                        value: row[column.id],
                        problem: wrong && { code: wrong.code },
                        describedBy:
                          ['unit' in column && column.unit && `${cell}-unit`, wrong && `${cell}-error`]
                            .filter(Boolean)
                            .join(' ') || undefined,
                        onChange: (next) => onChange(rows.with(index, { ...row, [column.id]: next })),
                      })
                    )}
                    {wrong && (
                      <p className="question__error" id={`${cell}-error`}>
                        <Icon name="alert" />
                        <span>
                          <span className="visually-hidden">{fill.error}</span>{' '}
                          {cellProblemText(wrong, column, language)}
                        </span>
                      </p>
                    )}
                  </div>
                )
              })}
              {(rows.length > leastRows(question) || !isBlankRow(question, row)) && (
                <IconButton
                  icon="close"
                  className="rows__remove"
                  label={text.remove(rowName, index + 1)}
                  onPress={() => remove(index)}
                />
              )}
            </div>
          </div>
        ))}
        {gone?.at === rows.length && undoLine}
      </div>
      <div className="rows__foot">
        {(maxRows === undefined || rows.length < maxRows) && (
          <button type="button" className="button" id={`${id}-add`} onClick={add}>
            <Icon name="plus" />
            {text.add(rowName)}
          </button>
        )}
        {maxRows !== undefined && (
          <p>{rows.length < maxRows ? text.count(rows.length, maxRows) : text.full(maxRows)}</p>
        )}
      </div>
    </div>
  )
}

interface ResultProps {
  column: TableColumn
  row: number
  id: string
  isWrong: boolean
}

/** What comes out in a row with what has been written in it. */
function Result({ column, row, id, isWrong }: ResultProps) {
  const { fill, language } = useWords()
  const answer = rowCalculationOf(column)?.results?.[row]?.answer
  const isBlank = answer === undefined
  return (
    <output
      id={id}
      className={`question__result${isBlank ? ' question__result--blank' : ''}`}
      // To go to it when what comes out cannot be sent.
      tabIndex={-1}
      aria-describedby={isWrong ? `${id}-error` : undefined}
    >
      {isBlank ? fill.rows.calculated : cellText(answer, column, language)}
    </output>
  )
}

/** A list of options is always closed: there is no room for all of them. */
const asField = (column: TableColumn, id: string): Question =>
  ({ ...column, id, ...(column.type === 'choice' && { dropdown: true }) }) as Question

const newRowAfter = (rows: WrittenRow[]): WrittenRow => ({
  [rowKey]: Math.max(0, ...rows.map((row) => row[rowKey])) + 1,
})
