import { type Amount, formatAmount, isMoney, isUntold, scaleOf, withUnit } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { shortDay } from '../when.ts'
import { barLength, known, most } from './amounts.ts'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import type { ChartProps } from './chart.tsx'
import { dayLabels, numberLabels, timeLabels } from './labels.tsx'
import { Pickable, usePicking } from './picking.tsx'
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
  /** The one of several charts, so that they can be compared. */
  highest?: number
}

export function Columns({
  kind,
  labelledBy,
  heading,
  columns,
  highest = most(columns.map(({ count }) => count)),
}: ColumnsProps) {
  const { text, amount } = useReader()
  const picking = usePicking()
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
        <Row key={key} tone={tone} isOut={picking?.isOut([`${key}`])}>
          {/* In a phone, the ones that are in groups are too narrow: what is chosen is the group. */}
          <RowName>{kind ? label : <Pickable answers={[`${key}`]}>{label}</Pickable>}</RowName>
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
/** Each one with its marks. */
export const groupsOfMarks = groups.map(({ name, last }, index) => {
  const from = index === 0 ? 0 : groups[index - 1]!.last + 1
  return { name, marks: Array.from({ length: last - from + 1 }, (_, mark) => `${from + mark}`) }
})
/** With fewer, one person moves it too much. */
const enough = 10

export function Recommendation({ summary, answered, labelledBy }: ChartProps<'recommendation'>) {
  const { text, amount, percentage } = useReader()
  const picking = usePicking()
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
        {groups.map(({ name, tone }, index) => {
          const count = summary[name]
          const { marks } = groupsOfMarks[index]!
          return (
            <Row key={name} tone={tone} isOut={picking?.isOut(marks)}>
              <RowName>
                <Pickable answers={marks}>{text.groups[name].name}</Pickable>{' '}
                <span>{text.groups[name].marks}</span>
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

/** Such as «€», «kg» or «min». */
const longestBehind = 3

export function Numbers({ summary, question, answered, labelledBy }: ChartProps<'numbers'>) {
  const { unit, decimals = 0 } = question?.type === 'number' ? question : {}
  const reader = useReader()
  const { text, averageOf } = reader
  const { average, median, min, max, groups: ranges } = summary
  if (answered === 1 && min !== undefined)
    return (
      <Figures>
        <Figure name={text.value}>{formatAmount(min, unit, text.language)}</Figure>
      </Figures>
    )
  // A long one is only said once, under the average: there is no room for it behind each number.
  const isBehind = (unit?.length ?? 0) <= longestBehind || average === undefined
  const behind = isBehind ? unit : undefined
  /** As it was answered. What is worked out of some money has no parts of a cent. */
  const written = (value: number) =>
    formatAmount(isMoney(unit) ? Number(value.toFixed(Math.max(2, decimals))) : value, behind, text.language)
  const { labels, note } = numberLabels(ranges, reader)
  const ends = [min, max, ...ranges.map(({ from }) => from)].filter((end) => end !== undefined)
  return (
    <>
      <div className={ranges.length > 0 ? 'tally__body' : undefined}>
        <Figures>
          {average !== undefined && (
            <Figure isMain name={isBehind ? text.onAverage : `${unit} ${text.onAverage}`}>
              {isMoney(unit) ? written(average) : withUnit(averageOf(average, ...ends), behind)}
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

export function Times({ summary, answered, labelledBy }: ChartProps<'times'>) {
  const reader = useReader()
  const { text } = reader
  const { min, max, groups: ranges } = summary
  if (answered === 1 && min !== undefined)
    return (
      <Figures>
        <Figure name={text.time}>{min}</Figure>
      </Figures>
    )
  // Nothing that could be drawn without saying the time of somebody.
  if (ranges.length === 0) return <p className="tally__note">{text.noTimes}</p>
  const { labels, note } = timeLabels(ranges, reader)
  const chart = (
    <>
      <Columns
        kind="joined"
        labelledBy={labelledBy}
        heading={text.time}
        columns={columnsOf(ranges, labels)}
      />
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
            <Figure name={text.from}>{min}</Figure>
            <Figure name={text.to}>{max}</Figure>
          </Figures>
          <div>{chart}</div>
        </div>
      )}
      <UntoldNote of={ranges.map(({ count }) => count)} />
    </>
  )
}
