import { type Amount, isUntold } from '@kaduforms/core'
import { barLength, known } from './amounts.ts'
import { Gone } from './bars.tsx'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import type { ChartProps } from './chart.tsx'
import { useReader } from './reader.tsx'
import { rightInRow, RightOne } from './right.tsx'
import { UntoldNote, UntoldSign } from './untold.tsx'

interface SplitsProps extends ChartProps<'rows'> {
  kind?: 'marks'
  /** What each row is. */
  rowHeading?: string
  /** How many people each row has is always said, and not only if they are not the same in all of them. */
  isCounted?: boolean
  /** Who is in a row can have chosen several: each one has its own bar. */
  isSeveral?: boolean
  /** What says the most of each row, in one number. In a phone, `unit` is after it. */
  figures?: { heading: string; unit: string; all: string[] } | undefined
}

/** Each row with all its answers, one beside the other. */
export function Splits({
  summary,
  question,
  labelledBy,
  showsRight = false,
  kind,
  rowHeading,
  isCounted = false,
  isSeveral = false,
  figures,
}: SplitsProps) {
  const { text, amount, percentage } = useReader()
  const { rows } = summary
  // The ones that are gone, if they are together, have no name.
  const options = summary.options.map((option) =>
    option.label === '' && option.isGone ? { ...option, label: text.others, isGone: false } : option,
  )
  // How many people have answered each one only says something if they are not always the same.
  const hasPeople = isCounted || new Set(rows.map(({ count }) => count)).size > 1
  // Of the marks, the darkest one is the best one, and it goes first.
  const toneOf = (index: number) => (kind === 'marks' ? options.length - index : index + 1)
  const amounts = rows.flatMap(({ count, counts }) => [count, ...counts])
  return (
    <>
      <div className={`tones--${Math.max(options.length, 2)}`}>
        <ul className="legend" aria-hidden="true">
          {options.map(({ id, label, isGone }, index) => (
            <li key={id}>
              <Swatch tone={toneOf(index)} />
              <span>
                {label}
                <Gone isGone={isGone ?? false} />
              </span>
            </li>
          ))}
          {amounts.some(isUntold) && (
            <li>
              <svg className="untold__swatch">
                <Stripes x="0%" width="100%" />
              </svg>
              {text.untold.legend}
            </li>
          )}
        </ul>
        <ChartTable
          className={[
            'splits',
            hasPeople && 'splits--people',
            figures && 'splits--figure',
            kind && `splits--${kind}`,
          ]
            .filter(Boolean)
            .join(' ')}
          labelledBy={labelledBy}
          hasHeadings
          headings={
            <>
              <Heading>
                <span className="visually-hidden">
                  {rowHeading ?? (kind ? text.quiz.question : text.row)}
                </span>
              </Heading>
              {options.map(({ id, label }, index) => (
                <Heading key={id}>
                  {kind ? (
                    label
                  ) : (
                    <>
                      <Swatch tone={toneOf(index)} />
                      <span className="visually-hidden">{label}</span>
                    </>
                  )}
                </Heading>
              ))}
              {figures && <Heading>{figures.heading}</Heading>}
              {hasPeople && <Heading>{text.people}</Heading>}
            </>
          }
        >
          {rows.map(({ id, label, isGone, count, counts }, place) => {
            const right = showsRight ? rightInRow(question, id) : undefined
            return (
              <Row key={id}>
                <RowName>
                  <span>
                    {label}
                    <Gone isGone={isGone ?? false} />
                    {right !== undefined && <RightOne is={right} />}
                  </span>
                  {isSeveral ? (
                    <SeveralBars counts={counts} total={count} toneOf={toneOf} />
                  ) : (
                    <SplitBar counts={counts} total={count} toneOf={toneOf} />
                  )}
                </RowName>
                {options.map((option, index) => (
                  <Cell key={option.id}>
                    <Swatch tone={toneOf(index)} />
                    <Part amount={counts[index]!} write={(each) => percentage(each, known(count))} />
                  </Cell>
                ))}
                {figures && (
                  <Cell className="splits__figure">
                    <strong>{figures.all[place]}</strong>
                    <span className="splits__unit" aria-hidden="true">
                      {figures.unit}
                    </span>
                  </Cell>
                )}
                {hasPeople && (
                  <Cell>
                    <Part amount={count} write={(each) => amount(each)} />
                    <span className="splits__unit" aria-hidden="true">
                      {text.unitOfPeople(known(count))}
                    </span>
                  </Cell>
                )}
              </Row>
            )
          })}
        </ChartTable>
      </div>
      <UntoldNote of={amounts} />
    </>
  )
}

const Part = ({ amount, write }: { amount: Amount; write: (amount: number) => string }) =>
  isUntold(amount) ? <UntoldSign why={amount} /> : write(amount)

const Swatch = ({ tone }: { tone: number }) => <span className={`swatch tone--${tone}`} />

/** What is not said. It is not a colour, so that nobody takes it for an answer. */
const Stripes = ({ x, width }: { x: string; width: string }) => (
  <>
    <rect className="untold__box" x={x} width={width} height="100%" />
    <line className="untold__lines" x1={x} x2="100%" y1="50%" y2="50%" />
  </>
)

const sumOf = (some: Amount[]) => some.reduce<number>((sum, count) => sum + known(count), 0)

interface SplitBarProps {
  counts: Amount[]
  total: Amount
  toneOf: (index: number) => number
}

/** One under the other, in the same order as their names. */
const SeveralBars = ({ counts, total, toneOf }: SplitBarProps) => (
  <svg className="splits__bar splits__bar--several" aria-hidden="true">
    {counts.map((count, index) => (
      <rect
        // oxlint-disable-next-line react/no-array-index-key -- Its place is what it is.
        key={index}
        className={`tone--${toneOf(index)}`}
        y={barLength(index, counts.length)}
        width={barLength(known(count), known(total) || 1)}
        height={barLength(0.75, counts.length)}
      />
    ))}
  </svg>
)

/** What is not said goes at the end. */
function SplitBar({ counts, total: all, toneOf }: SplitBarProps) {
  // If not even how many people there are is said, all of it is stripes.
  const total = known(all) || 1
  const told = sumOf(counts)
  return (
    <svg className="splits__bar" aria-hidden="true">
      {counts.map(
        (count, index) =>
          known(count) > 0 && (
            <rect
              // oxlint-disable-next-line react/no-array-index-key -- Its place is what it is.
              key={index}
              className={`tone--${toneOf(index)}`}
              x={barLength(sumOf(counts.slice(0, index)), total)}
              width={barLength(known(count), total)}
              height="100%"
            />
          ),
      )}
      {counts.some(isUntold) && told < total && (
        <Stripes x={barLength(told, total)} width={barLength(total - told, total)} />
      )}
    </svg>
  )
}
