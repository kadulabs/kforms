import { type Amount, isUntold, scaleOf } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { shortDay } from '../when.ts'
import { barLength, known, most } from './amounts.ts'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import type { ChartProps } from './chart.tsx'
import { dayLabels, numberLabels } from './labels.tsx'
import { useReader } from './reader.tsx'
import { UntoldNote, UntoldSign } from './untold.tsx'

interface Column {
  key: string | number
  label: ReactNode
  count: Amount
  tone?: number
}

interface ColumnsProps {
  kind?: 'joined' | 'groups'
  labelledBy: string
  heading: string
  columns: Column[]
}

export function Columns({ kind, labelledBy, heading, columns }: ColumnsProps) {
  const { text, amount } = useReader()
  const highest = most(columns.map(({ count }) => count))
  return (
    <ChartTable
      className={kind ? `columns columns--${kind}` : 'columns'}
      labelledBy={labelledBy}
      headings={
        <>
          <Heading>{heading}</Heading>
          <Heading>{text.answers}</Heading>
        </>
      }
    >
      {columns.map(({ key, label, count, tone }) => (
        <Row key={key} tone={tone}>
          <RowName>{label}</RowName>
          <Cell>
            {isUntold(count) ? <UntoldSign why={count} /> : amount(count)}
            {known(count) > 0 && (
              <svg className="columns__bar" height={barLength(known(count), highest)} aria-hidden="true">
                <rect width="100%" height="100%" />
              </svg>
            )}
          </Cell>
        </Row>
      ))}
    </ChartTable>
  )
}

/** The name of the first one, or of the last one, can say that it puts together several. Then it is longer than the others. */
export const columnsOf = (
  ranges: { from?: string | number; to?: string | number; count: Amount }[],
  labels: ReactNode[],
): Column[] =>
  ranges.map(({ from, to, count }, index) => ({
    key: from ?? 'first',
    label:
      from === undefined || to === undefined ? (
        <span className="columns__end">{labels[index]}</span>
      ) : (
        labels[index]
      ),
    count,
  }))

/** What says the most, beside its chart. */
export const Figures = ({ children }: { children: ReactNode }) => <dl className="figures">{children}</dl>
export const Figure = ({
  name,
  isMain,
  children,
}: {
  name: ReactNode
  isMain?: boolean
  children: ReactNode
}) => (
  <div className={isMain ? 'figures__main' : undefined}>
    <dt>{name}</dt>
    <dd>{children}</dd>
  </div>
)

/** A rating. */
export function Levels({ summary, question, answered, labelledBy }: ChartProps<'levels'>) {
  const { text, amount } = useReader()
  const { average, levels } = summary
  const { lowLabel, highLabel } = (question && scaleOf(question)) ?? {}
  const chart = (
    <div className="columns__chart">
      <Columns
        labelledBy={labelledBy}
        heading={text.level}
        columns={levels.map(({ level, count }) => ({ key: level, label: level, count }))}
      />
      {(lowLabel || highLabel) && (
        <p className="columns__ends">
          <span>{lowLabel}</span>
          <span>{highLabel}</span>
        </p>
      )}
    </div>
  )
  return (
    <>
      {average === undefined ? (
        chart
      ) : (
        <div className="tally__body">
          <Figures>
            <Figure isMain name={text.ofLevels(levels.at(-1)!.level, answered)}>
              {amount(average, 1)}
            </Figure>
          </Figures>
          <div>{chart}</div>
        </div>
      )}
      <UntoldNote of={levels.map(({ count }) => count)} />
    </>
  )
}

/** The three groups in which the marks of a recommendation are read, from the lowest one. */
const groups = [
  { name: 'detractors', last: 6, tone: 1 },
  { name: 'passives', last: 8, tone: 2 },
  { name: 'promoters', last: 10, tone: 3 },
] as const
/** With fewer, one person moves it too much. */
const enough = 10

export function Recommendation({ summary, answered, labelledBy }: ChartProps<'recommendation'>) {
  const { text, amount, percentage } = useReader()
  const { score, levels } = summary
  const chart = (
    <>
      <Columns
        kind="groups"
        labelledBy={labelledBy}
        heading={text.mark}
        columns={levels.map(({ level, count }) => ({
          key: level,
          label: level,
          count,
          tone: groups.find(({ last }) => level <= last)!.tone,
        }))}
      />
      <ChartTable
        className="groups"
        labelledBy={labelledBy}
        headings={
          <>
            <Heading>{text.group}</Heading>
            <Heading>{text.percentage}</Heading>
            <Heading>{text.answers}</Heading>
          </>
        }
      >
        {groups.map(({ name, tone }) => {
          const count = summary[name]
          return (
            <Row key={name} tone={tone}>
              <RowName>
                {text.groups[name].name} <span>{text.groups[name].marks}</span>
              </RowName>
              {isUntold(count) ? (
                <Cell className="untold" span={2}>
                  {text.untold[count]}
                </Cell>
              ) : (
                <>
                  <Cell>{percentage(count, answered)}</Cell>
                  <Cell>{amount(count)}</Cell>
                </>
              )}
            </Row>
          )
        })}
      </ChartTable>
    </>
  )
  return (
    <>
      <div className="tones--3">
        {score === undefined ? (
          chart
        ) : (
          <div className="tally__body">
            <Figures>
              <Figure
                isMain
                name={
                  <>
                    <span className="visually-hidden">{text.score}</span> {text.scoreRange}
                  </>
                }
              >
                {score > 0 ? `+${score}` : amount(score)}
              </Figure>
            </Figures>
            <div>{chart}</div>
          </div>
        )}
      </div>
      {score !== undefined && (
        <p className="tally__note">
          {text.aboutScore} {answered < enough && text.fewForScore}
        </p>
      )}
      <UntoldNote of={levels.map(({ count }) => count)} />
    </>
  )
}

export function Numbers({ summary, answered, labelledBy }: ChartProps<'numbers'>) {
  const reader = useReader()
  const { text, amount, averageOf } = reader
  const { average, median, min, max, groups: ranges } = summary
  /** As it was answered. */
  const written = (value: number) => amount(value, 6)
  if (answered === 1 && min !== undefined)
    return (
      <Figures>
        <Figure name={text.value}>{written(min)}</Figure>
      </Figures>
    )
  const { labels, note } = numberLabels(ranges, reader)
  const ends = [min, max, ...ranges.map(({ from }) => from)].filter((end) => end !== undefined)
  return (
    <>
      <div className={ranges.length > 0 ? 'tally__body' : undefined}>
        <Figures>
          {average !== undefined && (
            <Figure isMain name={text.onAverage}>
              {averageOf(average, ...ends)}
            </Figure>
          )}
          <Figure name={text.median}>{written(median)}</Figure>
          {min !== undefined && <Figure name={text.min}>{written(min)}</Figure>}
          {max !== undefined && <Figure name={text.max}>{written(max)}</Figure>}
        </Figures>
        {ranges.length > 0 && (
          <div>
            <Columns
              kind="joined"
              labelledBy={labelledBy}
              heading={text.value}
              columns={columnsOf(ranges, labels)}
            />
            {note && <p className="columns__ends">{note}</p>}
          </div>
        )}
      </div>
      <UntoldNote of={ranges.map(({ count }) => count)} />
    </>
  )
}

const Day = ({ date }: { date: string }) => <time dateTime={date}>{shortDay(date)}</time>

export function Days({ summary, answered, labelledBy }: ChartProps<'days'>) {
  const reader = useReader()
  const { text } = reader
  const { min, max, groups: ranges } = summary
  if (answered === 1 && min !== undefined)
    return (
      <Figures>
        <Figure name={text.date}>
          <Day date={min} />
        </Figure>
      </Figures>
    )
  // Nothing that could be drawn without saying the day of somebody.
  if (ranges.length === 0) return <p className="tally__note">{text.noDays}</p>
  const { heading, labels, note } = dayLabels(summary, reader)
  const chart = (
    <>
      <Columns kind="joined" labelledBy={labelledBy} heading={heading} columns={columnsOf(ranges, labels)} />
      {note && <p className="columns__ends">{note}</p>}
    </>
  )
  return (
    <>
      {min === undefined || max === undefined ? (
        chart
      ) : (
        <div className="tally__body">
          <Figures>
            <Figure name={text.from}>
              <Day date={min} />
            </Figure>
            <Figure name={text.to}>
              <Day date={max} />
            </Figure>
          </Figures>
          <div>{chart}</div>
        </div>
      )}
      <UntoldNote of={ranges.map(({ count }) => count)} />
    </>
  )
}
