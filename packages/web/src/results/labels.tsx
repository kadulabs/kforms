import type { SafeSummary } from '@kaduforms/core'
import type { ReactNode } from 'react'
import type { Reader } from './reader.tsx'

type SummaryOf<Kind extends SafeSummary['kind']> = Extract<SafeSummary, { kind: Kind }>

interface Labels {
  labels: ReactNode[]
  /** What has to be known to read them. */
  note?: string
}

/** What fits under a column. */
const longest = 6

/** `0–4`, `15 o más`. With enormous numbers, only where it begins: `2 M`. */
export function numberLabels(
  groups: SummaryOf<'numbers'>['groups'],
  { text, amount, shortAmount }: Reader,
): Labels {
  const exact = (value: number) => amount(value, 6)
  const isLong = groups
    .flatMap(({ from, to }) => [from, to])
    .some((end) => end !== undefined && exact(end).length > longest)
  const whole = ({ from, to }: (typeof groups)[number], write = exact): string =>
    from === undefined
      ? text.upTo(write(to!))
      : to === undefined
        ? text.orMore(write(from))
        : text.range(write(from), write(to))
  if (isLong)
    return {
      labels: groups.map((group) => {
        const hasEnds = group.from !== undefined && group.to !== undefined
        return (
          <>
            <span aria-hidden="true">{hasEnds ? shortAmount(group.from!) : whole(group, shortAmount)}</span>
            <span className="visually-hidden">{whole(group)}</span>
          </>
        )
      }),
      ...(groups.length > 1 && { note: text.eachBegins }),
    }
  return {
    labels: groups.map((group) => {
      const { from, to } = group
      if (from === undefined || to === undefined) return whole(group)
      return from === to ? (
        exact(from)
      ) : (
        <>
          {exact(from)}–<wbr />
          {exact(to)}
        </>
      )
    }),
  }
}

/** `09:30`, `16:00 o después`. */
export function timeLabels(groups: SummaryOf<'times'>['groups'], { text }: Reader): Labels {
  const isEach = groups.every(({ from, to }) => !from || !to || from === to)
  return {
    labels: groups.map(({ from, to }) =>
      from === undefined ? text.untilTime(to!) : to === undefined ? text.sinceTime(from) : from,
    ),
    ...(!isEach && { note: text.eachTime }),
  }
}

const yearOf = (day: string) => Number(day.slice(0, 4))
const dateOf = (day: string) => new Date(`${day}T12:00:00Z`)
/** The one after a day. */
const nextDay = (day: string) => new Date(dateOf(day).getTime() + 86_400_000).toISOString().slice(0, 10)

/** Under each column. What is the same as in the one before is not repeated, but it is still there for who listens to it. */
export function dayLabels(
  { unit, groups }: SummaryOf<'days'>,
  { text }: Reader,
): Labels & { heading: string } {
  const { heading } = text.units[unit]
  /** `9 nov`, `nov 2026`, `2026`. */
  const parts = (day: string) => {
    const date = dateOf(day)
    if (unit === 'year') return [yearOf(day)] as const
    return unit === 'month'
      ? ([text.month(date), yearOf(day)] as const)
      : ([date.getUTCDate(), text.month(date)] as const)
  }
  const isDay = unit === 'day' || unit === 'week'
  /** The ones of both ends can put together several. Then they say it with all their words. */
  const ofEnd = ({ from, to }: (typeof groups)[number]) =>
    from === undefined
      ? text.before(parts(nextDay(to!)).join(' '), isDay)
      : to === undefined
        ? text.since(parts(from).join(' '), isDay)
        : undefined
  if (unit === 'year')
    return {
      heading,
      labels: groups.map((group) => {
        const [first, last] = [group.from ?? '', group.to ?? ''].map(yearOf)
        return (
          ofEnd(group) ??
          (first === last ? (
            first
          ) : (
            <>
              {first}–<wbr />
              {last}
            </>
          ))
        )
      }),
    }
  const years = new Set(groups.map(({ from, to }) => (from ?? to!).slice(0, 4)))
  // With only one year, the note says it once.
  const isOneYear = unit === 'month' && years.size === 1
  return {
    heading,
    labels: groups.map((group, index) => {
      const { from } = group
      if (from === undefined || group.to === undefined) return ofEnd(group)
      const [first, second] = parts(from)
      const before = groups[index - 1]?.from
      const isSame = before !== undefined && parts(before)[1] === second
      return (
        <>
          {first} <span className={isOneYear || isSame ? 'visually-hidden' : undefined}>{second}</span>
        </>
      )
    }),
    ...(unit === 'week' && { note: text.eachWeek }),
    ...(unit === 'month' && { note: text.eachMonth(isOneYear ? [...years][0] : undefined) }),
  }
}
