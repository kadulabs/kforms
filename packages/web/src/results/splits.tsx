import { type Amount, isUntold } from '@kforms/core'
import { barLength, known } from './amounts.ts'
import { Gone } from './bars.tsx'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import type { ChartProps } from './chart.tsx'
import { useReader } from './reader.tsx'
import { UntoldNote, UntoldSign } from './untold.tsx'

/** Each row with all its answers, one beside the other. */
export function Splits({ summary, labelledBy }: ChartProps<'rows'>) {
  const { text, amount, percentage } = useReader()
  const { rows } = summary
  // The ones that are gone, if they are together, have no name.
  const options = summary.options.map((option) =>
    option.label === '' && option.isGone ? { ...option, label: text.others, isGone: false } : option,
  )
  // How many people have answered each one only says something if they are not always the same.
  const hasPeople = new Set(rows.map(({ count }) => count)).size > 1
  const amounts = rows.flatMap(({ count, counts }) => [count, ...counts])
  return (
    <>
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
                  <Part amount={counts[index]!} write={(each) => percentage(each, known(count))} />
                </Cell>
              ))}
              {hasPeople && (
                <Cell>
                  <Part amount={count} write={(each) => amount(each)} />
                  <span className="splits__unit" aria-hidden="true">
                    {text.unitOfPeople(known(count))}
                  </span>
                </Cell>
              )}
            </Row>
          ))}
        </ChartTable>
      </div>
      <UntoldNote of={amounts} />
    </>
  )
}

const Part = ({ amount, write }: { amount: Amount; write: (amount: number) => string }) =>
  isUntold(amount) ? <UntoldSign why={amount} /> : write(amount)

const Swatch = ({ index }: { index: number }) => <span className={`swatch tone--${index + 1}`} />

/** What is not said. It is not a colour, so that nobody takes it for an answer. */
const Stripes = ({ x, width }: { x: string; width: string }) => (
  <>
    <rect className="untold__box" x={x} width={width} height="100%" />
    <line className="untold__lines" x1={x} x2="100%" y1="50%" y2="50%" />
  </>
)

const sumOf = (some: Amount[]) => some.reduce<number>((sum, count) => sum + known(count), 0)

/** What is not said goes at the end. */
function SplitBar({ counts, total: all }: { counts: Amount[]; total: Amount }) {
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
              className={`tone--${index + 1}`}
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
