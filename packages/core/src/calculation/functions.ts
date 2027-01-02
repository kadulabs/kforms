import { placeOfLimit } from '../questions/limits.ts'

// Everything that a formula can do. None of it knows anything but what it is given.

/** What a piece of a formula is, that is known before anybody answers. */
export type Kind = One | Many
type One = 'number' | 'day' | 'time' | 'text' | 'boolean' | 'option'
/** Several things at once: what is checked, what is attached, the rows of a table, and what there is in one of its columns. */
const many = ['options', 'files', 'rows', 'numbers', 'days', 'times', 'texts'] as const
export type Many = (typeof many)[number]
/** What there is in each row of a column. */
export const columnKinds = { numbers: 'number', days: 'day', times: 'time', texts: 'text' } as const
/** What a function takes: one of those, or anything, or anything that can be read as a text. */
export type Wanted = Kind | 'any' | 'readable'

/** A day is as `2027-03-15`, and a time as `09:30`. Nothing, while it is not known. */
export type Value = number | string | boolean | undefined

export interface Way {
  /** What it takes, when it is given so many things. Nothing, if it cannot be so many. */
  takes(count: number): Wanted[] | undefined
  gives: Kind
  /** A column of a table is given as if all that there is in it was written one by one. */
  joins?: boolean
  /** It gives one of the things that it is given. A limit that is written in the formula is not one until something is answered. */
  chooses?: boolean
  run(values: Value[], today: () => string | undefined): Value
}

const just =
  (...wanted: Wanted[]) =>
  (count: number) =>
    count === wanted.length ? wanted : undefined
const some = (wanted: Wanted) => (count: number) =>
  count > 0 ? Array.from({ length: count }, () => wanted) : undefined

/** Without one of the things that it needs, nothing comes out. */
const strict =
  <Args extends unknown[]>(run: (...args: Args) => Value) =>
  (values: Value[]): Value =>
    values.includes(undefined) ? undefined : run(...(values as Args))
/** Only with the ones that there are, if there is any. */
const ofAll =
  <Each>(run: (values: Each[]) => Value) =>
  (values: Value[]): Value => {
    const known = values.filter((value) => value !== undefined) as Each[]
    return known.length > 0 ? run(known) : undefined
  }

/** Without what a computer adds: 0.1 three times is 0.30000000000000004 for it. */
export const tidy = (value: number): number => Number(value.toPrecision(14))
/** Half a unit goes away from zero, as people do it. */
export function roundTo(
  value: number,
  decimals: number,
  how: (amount: number) => number = Math.round,
): number {
  const unit = 10 ** Math.min(Math.max(Math.trunc(decimals), 0), 6)
  // Nobody writes minus zero.
  return (Math.sign(value) * how(tidy(Math.abs(value) * unit))) / unit || 0
}
const total = (values: number[]) => values.reduce((sum, value) => sum + value, 0)

const dayLength = 86_400_000
const noon = (day: string) => Date.parse(`${day}T12:00:00Z`)
const daysBetween = (from: string, to: string) => Math.round((noon(to) - noon(from)) / dayLength)
const addDays = (day: string, days: number) => placeOfLimit({ today: true, plus: Math.trunc(days) }, day)

/** From 31 January, a month later is the last day of February. */
function addMonths(day: string, months: number): string | undefined {
  const [year = 0, month = 0, date = 0] = day.split('-').map(Number)
  const last = new Date(Date.UTC(year, month - 1 + Math.trunc(months) + 1, 0))
  if (Number.isNaN(last.getTime())) return undefined
  last.setUTCDate(Math.min(date, last.getUTCDate()))
  return last.getUTCFullYear() >= 1000 && last.getUTCFullYear() <= 9999
    ? last.toISOString().slice(0, 10)
    : undefined
}

/** Whole ones, as an age is said. */
function yearsBetween(from: string, to: string): number {
  if (to < from) return 0 - yearsBetween(to, from)
  const years = Number(to.slice(0, 4)) - Number(from.slice(0, 4))
  return to.slice(5) < from.slice(5) ? years - 1 : years
}

const minuteOf = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}
const minutesBetween = (from: string, to: string) => minuteOf(to) - minuteOf(from)
/** The next day is not known: nothing comes out. */
function addMinutes(time: string, minutes: number): string | undefined {
  const minute = minuteOf(time) + Math.trunc(minutes)
  return minute < 0 || minute > 1439
    ? undefined
    : (placeOfLimit({ today: true, plus: Math.trunc(minutes) }, time) as string)
}

/** If one of them is not known, the other one can be enough. */
function isEvery(values: Value[]): Value {
  if (values.includes(false)) return false
  return values.includes(undefined) ? undefined : true
}
function isSome(values: Value[]): Value {
  if (values.includes(true)) return true
  return values.includes(undefined) ? undefined : false
}

/** `if(one, a, another, b, c)`: a with one, b with another, and c with none of them. */
function choose(values: Value[]): Value {
  for (let at = 0; at + 1 < values.length; at += 2) {
    if (values[at] === undefined) return undefined
    if (values[at] === true) return values[at + 1]
  }
  return values.at(-1)
}
const pairs = (wanted: Wanted) => (count: number) =>
  count >= 3 && count % 2 === 1
    ? Array.from({ length: count }, (_, at) => (at % 2 === 0 && at < count - 1 ? 'boolean' : wanted))
    : undefined

const number = (takes: Way['takes'], run: Way['run']): Way => ({ takes, gives: 'number', run })
const day = (takes: Way['takes'], run: Way['run']): Way => ({ takes, gives: 'day', run })
const time = (takes: Way['takes'], run: Way['run']): Way => ({ takes, gives: 'time', run })
const text = (takes: Way['takes'], run: Way['run']): Way => ({ takes, gives: 'text', run })
const boolean = (takes: Way['takes'], run: Way['run']): Way => ({ takes, gives: 'boolean', run })

const inOrder = ['number', 'day', 'time'] as const
const compared = (run: (one: number | string, other: number | string) => boolean): Way[] =>
  [...inOrder, 'text' as const].map((kind) => boolean(just(kind, kind), strict(run)))
const exact = (value: number | string) => (typeof value === 'number' ? tidy(value) : value)
const compare = (one: number | string, other: number | string) =>
  exact(one) === exact(other) ? 0 : exact(one) < exact(other) ? -1 : 1
const extreme = (sign: 1 | -1): Way[] =>
  inOrder.map((gives) => ({
    takes: some(gives),
    gives,
    joins: true,
    chooses: true,
    run: ofAll<number | string>((values) =>
      values.reduce((best, value) => (compare(value, best) === sign ? value : best)),
    ),
  }))
const eachKind = (takes: (wanted: Wanted) => Way['takes'], run: Way['run']): Way[] => [
  ...inOrder.map((gives) => ({ takes: takes(gives), gives, run })),
  text(takes('readable'), run),
]

// Some can be done with several kinds of things: the first way that fits is the one that is used.

const operators: Record<string, Way[]> = {
  // What is blank does not count in a sum, as in a bill where not everything has been bought.
  '+': [
    number(just('number', 'number'), ofAll(total)),
    day(just('day', 'number'), strict(addDays)),
    day(
      just('number', 'day'),
      strict((days: number, from: string) => addDays(from, days)),
    ),
  ],
  '-': [
    number(just('number', 'number'), ([one, other]) =>
      one === undefined ? undefined : (one as number) - ((other as number | undefined) ?? 0),
    ),
    number(
      just('day', 'day'),
      strict((to: string, from: string) => daysBetween(from, to)),
    ),
    day(
      just('day', 'number'),
      strict((from: string, days: number) => addDays(from, -days)),
    ),
  ],
  '*': [
    number(
      just('number', 'number'),
      strict((one: number, other: number) => one * other),
    ),
  ],
  '/': [
    number(
      just('number', 'number'),
      strict((one: number, other: number) => one / other),
    ),
  ],
  '%': [
    number(
      just('number'),
      strict((value: number) => value / 100),
    ),
  ],
  /** The one of `-3`. */
  '±': [
    number(
      just('number'),
      strict((value: number) => 0 - value),
    ),
  ],
  '&': [
    text(
      just('readable', 'readable'),
      strict((one: string, other: string) => one + other),
    ),
  ],
  '=': compared((one, other) => compare(one, other) === 0),
  '<>': compared((one, other) => compare(one, other) !== 0),
  '<': compared((one, other) => compare(one, other) < 0),
  '<=': compared((one, other) => compare(one, other) <= 0),
  '>': compared((one, other) => compare(one, other) > 0),
  '>=': compared((one, other) => compare(one, other) >= 0),
}

/** By their name in the definition. */
const functions = {
  sum: [{ ...number(some('number'), ofAll(total)), joins: true }],
  average: [
    {
      ...number(
        some('number'),
        ofAll((values: number[]) => total(values) / values.length),
      ),
      joins: true,
    },
  ],
  min: extreme(-1),
  max: extreme(1),
  round: [
    number(
      just('number'),
      strict((value: number) => roundTo(value, 0)),
    ),
    number(
      just('number', 'number'),
      strict((value: number, decimals: number) => roundTo(value, decimals)),
    ),
  ],
  roundUp: [
    number(
      just('number'),
      strict((value: number) => roundTo(value, 0, Math.ceil)),
    ),
  ],
  roundDown: [
    number(
      just('number'),
      strict((value: number) => roundTo(value, 0, Math.floor)),
    ),
  ],
  count: many.map((kind) => number(just(kind), ([count]) => count)),

  today: [day(just(), (_, today) => today())],
  daysBetween: [number(just('day', 'day'), strict(daysBetween))],
  yearsBetween: [number(just('day', 'day'), strict(yearsBetween))],
  addDays: [day(just('day', 'number'), strict(addDays))],
  addMonths: [day(just('day', 'number'), strict(addMonths))],
  year: [
    number(
      just('day'),
      strict((value: string) => Number(value.slice(0, 4))),
    ),
  ],
  month: [
    number(
      just('day'),
      strict((value: string) => Number(value.slice(5, 7))),
    ),
  ],
  /** From 1, for Monday, to 7. */
  weekday: [
    number(
      just('day'),
      strict((value: string) => new Date(noon(value)).getUTCDay() || 7),
    ),
  ],
  minutesBetween: [number(just('time', 'time'), strict(minutesBetween))],
  hoursBetween: [
    number(
      just('time', 'time'),
      strict((from: string, to: string) => minutesBetween(from, to) / 60),
    ),
  ],
  addMinutes: [time(just('time', 'number'), strict(addMinutes))],

  upper: [
    text(
      just('readable'),
      strict((value: string) => value.toUpperCase()),
    ),
  ],
  lower: [
    text(
      just('readable'),
      strict((value: string) => value.toLowerCase()),
    ),
  ],

  if: eachKind(pairs, choose),
  and: [boolean(some('boolean'), isEvery)],
  or: [boolean(some('boolean'), isSome)],
  not: [
    boolean(
      just('boolean'),
      strict((value: boolean) => !value),
    ),
  ],
  isBlank: [
    ...many.map((kind) => boolean(just(kind), ([count]) => count === 0)),
    boolean(just('any'), ([value]) => value === undefined),
  ],
  ifBlank: eachKind(
    (wanted) => just(wanted, wanted),
    ([value, other]) => value ?? other,
  ),
} satisfies Record<string, Way[]>

export type FunctionName = keyof typeof functions
export const functionNames = Object.keys(functions) as FunctionName[]

const table = new Map<string, readonly Way[]>([...Object.entries(operators), ...Object.entries(functions)])
export const waysOf = (name: string): readonly Way[] | undefined => table.get(name)
