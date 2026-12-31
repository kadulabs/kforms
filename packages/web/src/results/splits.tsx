import { mostColumns, type Summary } from '@kforms/core'
import { messages } from '../messages.ts'
import { amount, barLength, percentage } from './amounts.ts'
import { Gone } from './bars.tsx'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import type { ChartProps } from './tally.tsx'

const text = messages.results

type Rows = Extract<Summary, { kind: 'rows' }>

/** Of the ones that there are now, there are seven at the most. If there are more that are gone, they are counted together. */
const mostTones = mostColumns + 1

function foldGone({ options, rows }: Rows): Pick<Rows, 'options' | 'rows'> {
  if (options.length <= mostTones) return { options, rows }
  const fold = (counts: number[]) => [
    ...counts.slice(0, mostTones - 1),
    counts.slice(mostTones - 1).reduce((sum, count) => sum + count, 0),
  ]
  const totals = fold(options.map(({ count }) => count))
  return {
    options: [...options.slice(0, mostTones - 1), { id: '', label: text.others, count: totals.at(-1)! }],
    rows: rows.map((row) => ({ ...row, counts: fold(row.counts) })),
  }
}

/** Each row with all its answers, one beside the other. */
export function Splits({ summary, labelledBy }: ChartProps<'rows'>) {
  const { options, rows } = foldGone(summary)
  // How many people have answered each one only says something if they are not always the same.
  const hasPeople = new Set(rows.map(({ count }) => count)).size > 1
  return (
    <div className={`tones--${Math.max(options.length, 2)}`}>
      <ul className="legend" aria-hidden="true">
        {options.map(({ id, label, isGone }, index) => (
          <li key={id}>
            <Swatch index={index} />
            <span>
              {label}
              <Gone isGone={isGone ?? false} />
            </span>
          </li>
        ))}
      </ul>
      <ChartTable
        className={hasPeople ? 'splits splits--people' : 'splits'}
        labelledBy={labelledBy}
        hasHeadings
        headings={
          <>
            <Heading>
              <span className="visually-hidden">{text.row}</span>
            </Heading>
            {options.map(({ id, label }, index) => (
              <Heading key={id}>
                <Swatch index={index} />
                <span className="visually-hidden">{label}</span>
              </Heading>
            ))}
            {hasPeople && <Heading>{text.people}</Heading>}
          </>
        }
      >
        {rows.map(({ id, label, isGone, count, counts }) => (
          <Row key={id}>
            <RowName>
              <span>
                {label}
                <Gone isGone={isGone ?? false} />
              </span>
              <SplitBar counts={counts} total={count} />
            </RowName>
            {options.map((option, index) => (
              <Cell key={option.id}>
                <Swatch index={index} />
                {percentage(counts[index]!, count)}
              </Cell>
            ))}
            {hasPeople && (
              <Cell>
                {amount(count)}
                <span className="splits__unit" aria-hidden="true">
                  {text.unitOfPeople(count)}
                </span>
              </Cell>
            )}
          </Row>
        ))}
      </ChartTable>
    </div>
  )
}

const Swatch = ({ index }: { index: number }) => <span className={`swatch tone--${index + 1}`} />

function SplitBar({ counts, total }: { counts: number[]; total: number }) {
  const before = (index: number) => counts.slice(0, index).reduce((sum, count) => sum + count, 0)
  return (
    <svg className="splits__bar" aria-hidden="true">
      {counts.map(
        (count, index) =>
          count > 0 && (
            <rect
              // oxlint-disable-next-line react/no-array-index-key -- Its place is what it is.
              key={index}
              className={`tone--${index + 1}`}
              x={barLength(before(index), total)}
              width={barLength(count, total)}
              height="100%"
            />
          ),
      )}
    </svg>
  )
}
