import { type Answer, cellText, type Row, rowNameOf } from '@kaduforms/core'
import { layoutOf } from '../fill/rows-layout.ts'
import type { Table } from '../fill/written.ts'
import { useLang, useWords } from '../words/reading-in.tsx'

/** The rows that somebody has written in a table, seen as it was when they wrote them. */
export function GivenRows({ question, answer }: { question: Table; answer: Answer }) {
  const { fill, language } = useWords()
  const langOf = useLang()
  const { columns } = question
  const rows = answer as Row[]
  const rowName = rowNameOf(question, language)
  const { className, style } = layoutOf(columns)
  return (
    <div className={`${className} rows--given`} style={style}>
      <div className="rows__table">
        <div className="rows__head" aria-hidden="true">
          <span />
          {columns.map(({ id, label }) => (
            <span key={id} lang={langOf(label)}>
              {label}
            </span>
          ))}
          <span />
        </div>
        {rows.map((row, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- They do not change, and two can be the same.
          <div key={index} className="rows__place">
            <div className="rows__row">
              <p className="rows__name">{fill.rows.name(rowName, index + 1)}</p>
              <span className="rows__number" aria-hidden="true">
                {index + 1}
              </span>
              {columns.map((column) => {
                const cell = row[column.id]
                return (
                  <p key={column.id} className={`rows__cell rows__cell--${column.type}`}>
                    <span className="rows__label">
                      <span lang={langOf(column.label)}>{column.label}</span>
                      <span className="visually-hidden">: </span>
                    </span>
                    {cell === undefined ? (
                      <span aria-hidden="true">–</span>
                    ) : (
                      cellText(cell, column, language)
                    )}
                  </p>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
