import type { Summary } from '@kforms/core'
import type { ReactNode } from 'react'
import { messages } from '../messages.ts'
import { amount } from './amounts.ts'

const text = messages.results

type Groups<Kind extends 'numbers' | 'days'> = Extract<Summary, { kind: Kind }>['groups']

interface Labels {
  labels: ReactNode[]
  /** What has to be known to read them. */
  note?: string
}

/** What fits under a column. */
const longest = 6

/** `0–4`. With enormous numbers, only where it begins: `2 M`. */
export function numberLabels(groups: Groups<'numbers'>): Labels {
  const written = groups.map(({ from, to }) => [amount(from, 6), amount(to, 6)] as const)
  if (written.flat().some(({ length }) => length > longest))
    return {
      labels: written.map(([from, to], index) => (
        <>
          <span aria-hidden="true">{short.format(groups[index]!.from).replace('-', '−')}</span>
          <span className="visually-hidden">{text.range(from, to)}</span>
        </>
      )),
      ...(groups.length > 1 && { note: text.eachBegins }),
    }
  return {
    labels: written.map(([from, to]) =>
      from === to ? (
        from
      ) : (
        <>
          {from}–<wbr />
          {to}
        </>
      ),
    ),
  }
}
const short = new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 })

type DaysSummary = Extract<Summary, { kind: 'days' }>

/** Under each column. What is the same as in the one before is not repeated, but it is still there for who listens to it. */
export function dayLabels({ unit, groups }: DaysSummary): Labels & { heading: string } {
  const heading = text.units[unit].heading
  if (unit === 'year')
    return {
      heading,
      labels: groups.map(({ from, to }) => {
        const [first, last] = [Number(from.slice(0, 4)), Number(to.slice(0, 4))]
        return first === last ? (
          first
        ) : (
          <>
            {first}–<wbr />
            {last}
          </>
        )
      }),
    }
  const parts = groups.map(({ from }) => {
    const date = new Date(`${from}T12:00:00Z`)
    const [day, month] = [date.getUTCDate(), monthName.format(date)]
    const year = date.getUTCFullYear()
    return unit === 'month' ? { first: month, second: year } : { first: day, second: month }
  })
  const years = new Set(groups.map(({ from }) => from.slice(0, 4)))
  // With only one year, the note says it once.
  const isOneYear = unit === 'month' && years.size === 1
  return {
    heading,
    labels: parts.map(({ first, second }, index) => (
      <>
        {first}{' '}
        <span className={isOneYear || parts[index - 1]?.second === second ? 'visually-hidden' : undefined}>
          {second}
        </span>
      </>
    )),
    ...(unit === 'week' && { note: text.eachWeek }),
    ...(unit === 'month' && { note: text.eachMonth(isOneYear ? [...years][0] : undefined) }),
  }
}
const monthName = new Intl.DateTimeFormat('es-ES', { month: 'short', timeZone: 'UTC' })
