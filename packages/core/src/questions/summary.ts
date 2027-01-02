import { type Static, type TSchema, Type } from 'typebox'

// What all the answers to a question say together: only amounts, and never who has said what.

const Count = Type.Integer({ minimum: 0 })

export const Counted = Type.Object({
  id: Type.String(),
  label: Type.String(),
  isGone: Type.Optional(Type.Boolean({ description: 'It is no longer in the form, and somebody chose it' })),
  count: Count,
})
export type Counted = Static<typeof Counted>

const levels = Type.Array(Type.Object({ level: Type.Integer(), count: Count }))

/** The numbers, the days or the times that are counted together. Both ends are in. */
const groupsOf = <End extends TSchema>(End: End) =>
  Type.Array(Type.Object({ from: End, to: End, count: Count }))

export const Summary = Type.Union([
  Type.Object({
    kind: Type.Literal('options'),
    isSeveral: Type.Boolean({ description: 'Each person could choose several' }),
    options: Type.Array(Counted),
  }),
  Type.Object({ kind: Type.Literal('levels'), average: Type.Number(), levels }),
  Type.Object({
    kind: Type.Literal('recommendation'),
    score: Type.Integer({
      minimum: -100,
      maximum: 100,
      description: 'The percentage of promoters without the one of detractors',
    }),
    detractors: Count,
    passives: Count,
    promoters: Count,
    levels,
  }),
  Type.Object({
    kind: Type.Literal('order'),
    last: Type.Integer({ description: 'The last place in which one could be' }),
    options: Type.Array(
      Type.Interface([Counted], {
        average: Type.Optional(
          Type.Number({ description: 'Its place, on average: 1 is the first one. Not if nobody has put it' }),
        ),
      }),
      { description: 'From the one that is liked the most' },
    ),
  }),
  Type.Object({
    kind: Type.Literal('rows'),
    options: Type.Array(Counted),
    rows: Type.Array(
      Type.Interface([Counted], { counts: Type.Array(Count, { description: 'The ones of each option' }) }),
    ),
  }),
  Type.Object({
    kind: Type.Literal('numbers'),
    average: Type.Number(),
    median: Type.Number(),
    min: Type.Number(),
    max: Type.Number(),
    groups: groupsOf(Type.Number()),
  }),
  Type.Object({
    kind: Type.Literal('days'),
    min: Type.String(),
    max: Type.String(),
    unit: Type.Union(
      [Type.Literal('day'), Type.Literal('week'), Type.Literal('month'), Type.Literal('year')],
      { description: 'A week begins on Monday' },
    ),
    groups: groupsOf(Type.String()),
  }),
  Type.Object({
    kind: Type.Literal('times'),
    min: Type.String(),
    max: Type.String(),
    groups: groupsOf(Type.String()),
  }),
  Type.Object({ kind: Type.Literal('files'), files: Count, size: Count }),
  Type.Object({ kind: Type.Literal('texts') }),
])
export type Summary = Static<typeof Summary>
type SummaryOf<Kind extends Summary['kind']> = Extract<Summary, { kind: Kind }>

interface Item {
  id: string
  label: string
}

/** The ones that there are now, and then the ones that there were, with the last name that they had. */
export function withGone(now: Item[], before: Item[][]): (Item & { isGone?: true })[] {
  const all = new Map(now.map(({ id, label }) => [id, { id, label } as Item & { isGone?: true }]))
  for (const { id, label } of before.flat()) if (!all.has(id)) all.set(id, { id, label, isGone: true })
  return [...all.values()]
}

/** One that is gone and that nobody chose says nothing. */
const isWorthIt = ({ isGone, count }: { isGone?: boolean; count: number }) => !isGone || count > 0

export function summarizeOptions(
  options: ReturnType<typeof withGone>,
  chosen: string[][],
  isSeveral = false,
): SummaryOf<'options'> {
  const counts = countOf(chosen.flat())
  return {
    kind: 'options',
    isSeveral,
    options: options.map((option) => ({ ...option, count: counts.get(option.id) ?? 0 })).filter(isWorthIt),
  }
}

export const summarizeLevels = (given: number[], first: number, last: number) => {
  const counts = countOf(given)
  return Array.from({ length: last - first + 1 }, (_, index) => ({
    level: first + index,
    count: counts.get(first + index) ?? 0,
  }))
}

export function summarizeOrder(options: ReturnType<typeof withGone>, given: string[][]): SummaryOf<'order'> {
  const last = given.reduce((most, { length }) => Math.max(most, length), 0)
  return {
    kind: 'order',
    last,
    options: options
      .map((option) => {
        const places = given.map((each) => each.indexOf(option.id) + 1).filter((place) => place > 0)
        const count = places.length
        return { ...option, count, ...(count > 0 && { average: sum(places) / count }) }
      })
      .filter(isWorthIt)
      // With the same one, as they are in the form. Without any answer, at the end.
      .toSorted((a, b) => (a.average ?? last + 1) - (b.average ?? last + 1)),
  }
}

export function summarizeRows(
  rows: ReturnType<typeof withGone>,
  options: ReturnType<typeof withGone>,
  given: Record<string, string>[],
): SummaryOf<'rows'> {
  const chosen = options
    .map((option) => ({
      ...option,
      count: given.flatMap((each) => Object.values(each)).filter((id) => id === option.id).length,
    }))
    .filter(isWorthIt)
  const isLong = chosen.length > mostTones
  const fold = (counts: number[]) =>
    isLong ? [...counts.slice(0, mostTones - 1), sum(counts.slice(mostTones - 1))] : counts
  return {
    kind: 'rows',
    options: isLong
      ? [
          ...chosen.slice(0, mostTones - 1),
          { id: '', label: '', isGone: true, count: fold(chosen.map(({ count }) => count)).at(-1)! },
        ]
      : chosen,
    rows: rows
      .map((row) => {
        const counts = countOf(given.flatMap((each) => (Object.hasOwn(each, row.id) ? [each[row.id]!] : [])))
        const own = fold(chosen.map(({ id }) => counts.get(id) ?? 0))
        return { ...row, count: sum(own), counts: own }
      })
      .filter(isWorthIt),
  }
}
/** Now there are seven at the most. If there are more that are gone, they are counted together, in one without a name. */
const mostTones = 8

/** With as many decimals as they have, and no more: 0.1 + 0.2 is 0.3. */
export const tidy = (value: number) => Number(value.toFixed(6))
const mostGroups = 12
/** An enormous one is written as `1.7e+308`, and has none. */
const decimalsOf = (value: number) => /\.(\d+)$/.exec(`${tidy(value)}`)?.[1]?.length ?? 0

export function summarizeNumbers(given: number[]): SummaryOf<'numbers'> {
  const values = given.toSorted((a, b) => a - b)
  const [min, max] = [values[0]!, values.at(-1)!]
  const middle = values.length / 2
  const median = Number.isInteger(middle)
    ? values[middle - 1]! / 2 + values[middle]! / 2
    : values[Math.floor(middle)]!
  return {
    kind: 'numbers',
    // Dividing first, the sum is never too big for a number.
    average: tidy(sum(values.map((value) => value / values.length))),
    median: tidy(median),
    min,
    max,
    groups: groupNumbers(values, min, max),
  }
}

/** One by one if there are only a few. If not, in groups that people would do: of 5, of 10, of 200… */
function groupNumbers(values: number[], min: number, max: number) {
  // The smallest difference that there can be between two of them.
  const decimals = values.reduce((most, value) => Math.max(most, decimalsOf(value)), 0)
  const smallest = 10 ** -decimals
  let step = smallest
  if (max - min === Infinity) return [{ from: min, to: max, count: values.length }]
  if ((max - min) / step >= mostGroups) {
    step = stepsFrom(max - min).find((each) => fitsIn(each, min, max))!
  }
  const first = Math.floor(tidy(min / step))
  const total = Math.floor(tidy(max / step)) - first + 1
  const counts = countOf(values.map((value) => Math.floor(tidy(value / step)) - first))
  return Array.from({ length: total }, (_, index) => ({
    from: tidy((first + index) * step),
    to: tidy((first + index + 1) * step - smallest),
    count: counts.get(index) ?? 0,
  }))
}
/** The ones that people would do, to put together what there is in a distance. */
export const stepsFrom = (distance: number) => {
  const power = 10 ** Math.floor(Math.log10(distance / mostGroups))
  return [1, 2, 5, 10, 20].map((times) => times * power)
}
export const fitsIn = (step: number, min: number, max: number) =>
  Math.floor(tidy(max / step)) - Math.floor(tidy(min / step)) < mostGroups

const aDay = 86_400_000
/** How days can be put together. Each unit has a number, and all of them are one after the other. */
const units = [
  {
    unit: 'day' as const,
    placeOf: (day: string) => Date.parse(day) / aDay,
    startOf: (place: number) => place * aDay,
  },
  {
    unit: 'week' as const,
    // The first day of all was a Thursday.
    placeOf: (day: string) => Math.floor((Date.parse(day) / aDay + 3) / 7),
    startOf: (place: number) => (place * 7 - 3) * aDay,
  },
  {
    unit: 'month' as const,
    placeOf: (day: string) => yearOf(day) * 12 + Number(day.slice(5, 7)) - 1,
    startOf: (place: number) => Date.UTC(Math.floor(place / 12), place % 12),
  },
  ...[1, 5, 10, 50, 100, 1000].map((years) => ({
    unit: 'year' as const,
    placeOf: (day: string) => Math.floor(yearOf(day) / years),
    startOf: (place: number) => Date.UTC(place * years, 0),
  })),
]
const yearOf = (day: string) => Number(day.slice(0, 4))
/** The last week of all ends after the last day that a question admits. */
const dayAt = (time: number) => new Date(Math.min(time, lastDay)).toISOString().slice(0, 10)
const lastDay = Date.UTC(9999, 11, 31)

/** By days, by weeks, by months, by years or by several years: the first one with which there are only a few. */
export function summarizeDays(given: string[]): SummaryOf<'days'> {
  const days = given.toSorted()
  const [min, max] = [days[0]!, days.at(-1)!]
  const { unit, placeOf, startOf } = units.find(
    (each) => each.placeOf(max) - each.placeOf(min) < mostGroups + 2,
  )!
  const first = placeOf(min)
  const counts = countOf(days.map(placeOf))
  return {
    kind: 'days',
    min,
    max,
    unit,
    groups: Array.from({ length: placeOf(max) - first + 1 }, (_, index) => ({
      from: dayAt(startOf(first + index)),
      to: dayAt(startOf(first + index + 1) - aDay),
      count: counts.get(first + index) ?? 0,
    })),
  }
}

/** How many minutes people round a time to, and how many can be put together. */
const minutes = [120, 60, 30, 15, 10, 5, 1]
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
const timeAt = (minute: number) =>
  [Math.floor(minute / 60), minute % 60].map((part) => `${part}`.padStart(2, '0')).join(':')

const placeIn = (step: number, minute: number) => Math.floor(minute / step)

/** One by one if there are only a few. If not, by quarters, by half hours, by hours or by two hours. */
export function summarizeTimes(given: string[]): SummaryOf<'times'> {
  const times = given.toSorted()
  const [min, max] = [times[0]!, times.at(-1)!]
  const values = times.map(minutesOf)
  // The smallest difference that there can be between two of them.
  const smallest = minutes.find((each) => each <= 60 && values.every((value) => value % each === 0))!
  const step = minutes.findLast(
    (each) => each % smallest === 0 && placeIn(each, values.at(-1)!) - placeIn(each, values[0]!) < mostGroups,
  )!
  const first = placeIn(step, values[0]!)
  const counts = countOf(values.map((value) => placeIn(step, value)))
  return {
    kind: 'times',
    min,
    max,
    groups: Array.from({ length: placeIn(step, values.at(-1)!) - first + 1 }, (_, index) => ({
      from: timeAt((first + index) * step),
      to: timeAt((first + index + 1) * step - smallest),
      count: counts.get(first + index) ?? 0,
    })),
  }
}

export const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0)

export function countOf<Value>(values: Value[]): Map<Value, number> {
  const counts = new Map<Value, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return counts
}
