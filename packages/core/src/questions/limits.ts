import { type Static, type TSchema, Type } from 'typebox'
import { Id } from './id.ts'
import { greaterThan } from './type.ts'

// The limit of a day, of a time or of a number: always the same one, or something that is not the same for everybody.

/** What is answered to a question of before, that has to be of the same type: in a schedule, a day. */
export interface LimitFromAnswer {
  question: string
  /** How many days later, or how many minutes. Below 0, before. Not in a number. */
  plus?: number
}
/** The day when it is answered. Only for a day. */
export interface LimitFromToday {
  today: true
  plus?: number
}
export type LimitFrom = LimitFromAnswer | LimitFromToday
export type Limit<Fixed> = Fixed | LimitFrom

/**
 * In the schema there is only the one that is always the same. The other one is checked apart, as the conditions are: with the
 * two of them in a union, what is wrong would be said once for each one.
 */
export const limit = <Fixed extends TSchema>(fixed: Fixed) =>
  Type.Optional(Type.Unsafe<Limit<Static<Fixed>>>(fixed))

/** A century of days, and a day of minutes. */
const most: Record<string, number> = { date: 36_525, time: 1439 }

/** What its limits are. The ones of a schedule are two days. */
export const typeOfLimits = (type: string): string => (type === 'schedule' ? 'date' : type)

/** What can be written in a limit that is an object, by the type of its question. */
export function schemaOfLimit(type: string, from: LimitFrom): TSchema {
  const of = typeOfLimits(type)
  return Type.Object(
    {
      ...(of === 'date' && isFromToday(from) ? { today: Type.Literal(true) } : { question: Id }),
      ...(of in most && {
        plus: Type.Optional(Type.Integer({ minimum: -most[of]!, maximum: most[of]! })),
      }),
    },
    { additionalProperties: false },
  )
}
export const mostPlus = (type: 'date' | 'time'): number => most[type]!

export const isFrom = (value: unknown): value is LimitFrom =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const isFromToday = (from: LimitFrom): from is LimitFromToday => 'today' in from

/** Nothing, if it is not the same for everybody. */
export const fixedOf = <Fixed extends number | string>(value: Limit<Fixed> | undefined): Fixed | undefined =>
  isFrom(value) ? undefined : value

type Limits = { min?: Limit<number | string>; max?: Limit<number | string> }

/** Two that go together. If each one depends on something different, it cannot be known. */
export function reviewLimits({ min, max }: Limits) {
  const areOfTheSame = isFrom(min) && isFrom(max) && sourceOf(min) === sourceOf(max)
  const [from, to] = areOfTheSame ? [min.plus ?? 0, max.plus ?? 0] : [fixedOf(min), fixedOf(max)]
  return greaterThan(
    { ...(from !== undefined && { min: from }), ...(to !== undefined && { max: to }) },
    'min',
    'max',
  )
}

const sourceOf = (from: LimitFrom) => (isFromToday(from) ? from.today : from.question)

/** The limits of a question that are not the same for everybody, with their names. */
export const limitsFrom = (question: object): { name: 'min' | 'max'; from: LimitFrom }[] =>
  (['min', 'max'] as const).flatMap((name) => {
    const from = (question as Limits)[name]
    return isFrom(from) ? [{ name, from }] : []
  })

/** The same question, with the limits that are not the same for everybody changed. Nothing in place of one is to be without it. */
export function withLimits<Each extends object>(
  question: Each,
  change: (limit: LimitFrom) => Limit<number | string> | undefined,
): Each {
  const changed = new Map<string, unknown>(limitsFrom(question).map(({ name, from }) => [name, change(from)]))
  if (changed.size === 0) return question
  const next = Object.entries(question).map(([name, value]) => [
    name,
    changed.has(name) ? changed.get(name) : value,
  ])
  return Object.fromEntries(next.filter(([, value]) => value !== undefined)) as Each
}

/** What a limit is, with the answer to the other question or with the day that it is. */
export function placeOfLimit({ plus = 0 }: LimitFrom, answer: unknown): number | string | undefined {
  if (typeof answer === 'number') return answer
  if (typeof answer !== 'string') return undefined
  const [hours, minutes] = answer.split(':').map(Number)
  if (minutes !== undefined) {
    // There is nothing before the first minute of a day, nor after the last one.
    const minute = Math.min(Math.max(hours! * 60 + minutes + plus, 0), 1439)
    return `${twoDigits(Math.floor(minute / 60))}:${twoDigits(minute % 60)}`
  }
  const day = new Date(`${answer}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + plus)
  const year = day.getUTCFullYear()
  return year >= 1000 && year <= 9999 ? day.toISOString().slice(0, 10) : undefined
}

const twoDigits = (value: number) => `${value}`.padStart(2, '0')
