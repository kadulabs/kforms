import { messages } from '../messages.ts'
import { most } from './amounts.ts'
import { Gone } from './bars.tsx'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import type { ChartProps } from './tally.tsx'

const text = messages.results

/** In what place each option was put, on average. It is a dot in a line, and not a bar: here less is better. */
export function Places({ summary, answered, labelledBy }: ChartProps<'order'>) {
  const { options } = summary
  const last = most(options.map(({ places }) => places.length))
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
                <span>1.º</span>
                <span>{last}.º</span>
              </span>
            </Heading>
            <Heading>{text.average}</Heading>
          </>
        }
      >
        {options.map(({ id, label, isGone, count, average }, index) => (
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
                {count > 0 && <circle cx={at(average)} cy="50%" r="6" />}
              </svg>
            </RowName>
            <Cell>{count > 0 ? average.toLocaleString('es-ES', oneDecimal) : <NoAverage />}</Cell>
          </Row>
        ))}
      </ChartTable>
    </>
  )
}
const oneDecimal = { minimumFractionDigits: 1, maximumFractionDigits: 1 }

const NoAverage = () => (
  <>
    <span aria-hidden="true">–</span>
    <span className="visually-hidden">{messages.unanswered}</span>
  </>
)
