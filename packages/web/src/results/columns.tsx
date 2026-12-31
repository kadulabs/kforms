import { scaleOf } from '@kforms/core'
import type { ReactNode } from 'react'
import { messages } from '../messages.ts'
import { shortDay } from '../when.ts'
import { amount, averageOf, barLength, most, percentage } from './amounts.ts'
import { Cell, ChartTable, Heading, Row, RowName } from './chart-table.tsx'
import { dayLabels, numberLabels } from './labels.tsx'
import type { ChartProps } from './tally.tsx'

const text = messages.results

interface Column {
  key: string | number
  label: ReactNode
  count: number
  tone?: number
}

interface ColumnsProps {
  kind?: 'joined' | 'groups'
  labelledBy: string
  heading: string
  columns: Column[]
}

function Columns({ kind, labelledBy, heading, columns }: ColumnsProps) {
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
            {amount(count)}
            {count > 0 && (
              <svg className="columns__bar" height={barLength(count, highest)} aria-hidden="true">
                <rect width="100%" height="100%" />
              </svg>
            )}
          </Cell>
        </Row>
      ))}
    </ChartTable>
  )
}

/** What says the most, beside its chart. */
const Figures = ({ children }: { children: ReactNode }) => <dl className="figures">{children}</dl>
const Figure = ({ name, isMain, children }: { name: ReactNode; isMain?: boolean; children: ReactNode }) => (
  <div className={isMain ? 'figures__main' : undefined}>
    <dt>{name}</dt>
    <dd>{children}</dd>
  </div>
)

/** A rating. */
export function Levels({ summary, question, answered, labelledBy }: ChartProps<'levels'>) {
  const { average, levels } = summary
  const { lowLabel, highLabel } = (question && scaleOf(question)) ?? {}
  return (
    <div className="tally__body">
      <Figures>
        <Figure isMain name={text.ofLevels(levels.at(-1)!.level, answered)}>
          {amount(average, 1)}
        </Figure>
      </Figures>
      <div>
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
      </div>
    </div>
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
  const { score, levels } = summary
  return (
    <>
      <div className="tones--3">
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
          <div>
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
              {groups.map(({ name, tone }) => (
                <Row key={name} tone={tone}>
                  <RowName>
                    {text.groups[name].name} <span>{text.groups[name].marks}</span>
                  </RowName>
                  <Cell>{percentage(summary[name], answered)}</Cell>
                  <Cell>{amount(summary[name])}</Cell>
                </Row>
              ))}
            </ChartTable>
          </div>
        </div>
      </div>
      <p className="tally__note">
        {text.aboutScore} {answered < enough && text.fewForScore}
      </p>
    </>
  )
}

/** As it was answered. */
const written = (value: number) => amount(value, 6)

export function Numbers({ summary, answered, labelledBy }: ChartProps<'numbers'>) {
  const { average, median, min, max, groups: ranges } = summary
  if (answered === 1)
    return (
      <Figures>
        <Figure name={text.value}>{written(min)}</Figure>
      </Figures>
    )
  const { labels, note } = numberLabels(ranges)
  return (
    <div className="tally__body">
      <Figures>
        <Figure isMain name={text.onAverage}>
          {averageOf(average, min, max, ...ranges.map(({ from }) => from))}
        </Figure>
        <Figure name={text.median}>{written(median)}</Figure>
        <Figure name={text.min}>{written(min)}</Figure>
        <Figure name={text.max}>{written(max)}</Figure>
      </Figures>
      <div>
        <Columns
          kind="joined"
          labelledBy={labelledBy}
          heading={text.value}
          columns={ranges.map(({ from, count }, index) => ({ key: from, label: labels[index], count }))}
        />
        {note && <p className="columns__ends">{note}</p>}
      </div>
    </div>
  )
}

const Day = ({ date }: { date: string }) => <time dateTime={date}>{shortDay(date)}</time>

export function Days({ summary, answered, labelledBy }: ChartProps<'days'>) {
  const { min, max, groups: ranges } = summary
  if (answered === 1)
    return (
      <Figures>
        <Figure name={text.date}>
          <Day date={min} />
        </Figure>
      </Figures>
    )
  const { heading, labels, note } = dayLabels(summary)
  return (
    <div className="tally__body">
      <Figures>
        <Figure name={text.from}>
          <Day date={min} />
        </Figure>
        <Figure name={text.to}>
          <Day date={max} />
        </Figure>
      </Figures>
      <div>
        <Columns
          kind="joined"
          labelledBy={labelledBy}
          heading={heading}
          columns={ranges.map(({ from, count }, index) => ({ key: from, label: labels[index], count }))}
        />
        {note && <p className="columns__ends">{note}</p>}
      </div>
    </div>
  )
}
