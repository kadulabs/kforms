import { Gone } from './bars.tsx'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import type { ChartProps } from './chart.tsx'
import { useReader } from './reader.tsx'
import { UntoldNote, UntoldSign } from './untold.tsx'

/** In what place each option was put, on average. It is a dot in a line, and not a bar: here less is better. */
export function Places({ summary, answered, labelledBy }: ChartProps<'order'>) {
  const { text, amount } = useReader()
  const { options, last } = summary
  const at = (place: number) => `${Number((((place - 1) / Math.max(last - 1, 1)) * 100).toFixed(2))}%`
  return (
    <>
      {answered > 1 && <p className="tally__note">{text.aboutPlaces}</p>}
      <ChartTable
        className="places"
        labelledBy={labelledBy}
        hasHeadings
        headings={
          <>
            <Heading>
              <span className="visually-hidden">{text.place}</span>
            </Heading>
            <Heading>
              <span className="visually-hidden">{text.option}</span>
              <span className="places__ends" aria-hidden="true">
                <span>{text.ordinal(1)}</span>
                <span>{text.ordinal(last)}</span>
              </span>
            </Heading>
            <Heading>{text.average}</Heading>
          </>
        }
      >
        {options.map(({ id, label, isGone, average }, index) => (
          <Row key={id}>
            <Cell>{index + 1}</Cell>
            <RowName>
              <span>
                {label}
                <Gone isGone={isGone ?? false} />
              </span>
              <svg className="places__line" aria-hidden="true">
                <line x2="100%" y1="50%" y2="50%" />
                {Array.from({ length: last }, (_, place) => at(place + 1)).map((x) => (
                  <line key={x} x1={x} x2={x} y1="30%" y2="70%" />
                ))}
                {average !== undefined && <circle cx={at(average)} cy="50%" r="6" />}
              </svg>
            </RowName>
            <Cell>{average === undefined ? <UntoldSign why="kept" /> : amount(average, 1, 1)}</Cell>
          </Row>
        ))}
      </ChartTable>
      <UntoldNote of={options.map(({ average }) => average ?? 'kept')} />
    </>
  )
}
