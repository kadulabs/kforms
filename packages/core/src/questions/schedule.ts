import { type Static, Type } from 'typebox'
import { formatDay, formatNumber, formatWeekday, weekdayOf } from '../format.ts'
import { wordsOf } from '../words/index.ts'
import { Day, isDay } from './date.ts'
import { Id, newId } from './id.ts'
import { fixedOf, limit, reviewLimits } from './limits.ts'
import type { CellProblem } from './table.ts'
import { Time } from './time.ts'
import {
  defineType,
  greaterThan,
  Label,
  type Mistake,
  type Problem,
  questionSchema,
  type Reading,
} from './type.ts'

// The same hours each week, from a day until another one, such as a room for a subject. The dates come out by themselves.

/** From Monday, that is 1, to Sunday, that is 7. */
export const weekdays = [1, 2, 3, 4, 5, 6, 7] as const

const DayOff = Type.Object(
  {
    id: Id,
    /** Why, such as «Semana Santa». */
    label: Label,
    /** A draft can still be without it. */
    from: Type.Optional(Day),
    /** Until which one, also that one. Without it, only one day. */
    to: Type.Optional(Day),
  },
  { additionalProperties: false },
)
export type DayOff = Static<typeof DayOff>

/** Some hours of one day of each week. */
export interface Slot {
  day: number
  start: string
  end: string
}
export interface Timetable {
  from: string
  to: string
  /** From Monday to Sunday, and then by their hour. */
  slots: Slot[]
}

/** More than a year is another request. It is also what there is to look at, day by day. */
export const longestPeriod = 366
export const mostSlots = 30
export const mostDaysOff = 60

const schema = questionSchema('schedule', {
  /** The first day that it can begin, and the last one that it can end. */
  min: limit(Day),
  max: limit(Day),
  /** The days of the week that can be chosen. Without it, all of them. */
  days: Type.Optional(Type.Array(Type.Integer({ minimum: 1, maximum: 7 }), { uniqueItems: true })),
  /** It cannot begin before this hour, nor end after the other one. */
  earliest: Type.Optional(Time),
  latest: Type.Optional(Time),
  /** When there is nothing, although it is one of the days that are chosen. */
  daysOff: Type.Optional(Type.Array(DayOff, { maxItems: mostDaysOff })),
})
type Schedule = Static<typeof schema>

export const schedule = defineType({
  schema,
  isOnlyToSend: true,
  start: () => ({ days: [1, 2, 3, 4, 5] }),
  review: (question): Mistake[] => [
    ...reviewLimits(question),
    ...(question.days?.length === 0 ? [{ path: 'days', code: 'no-options' } as const] : []),
    ...greaterThan(question, 'earliest', 'latest'),
    ...(question.daysOff ?? []).flatMap(({ label, from, to }, index): Mistake[] => {
      const path = `daysOff[${index}]`
      return [
        ...(label.trim() ? [] : [{ path: `${path}.label`, code: 'no-text' } as const]),
        ...(from ? [] : [{ path: `${path}.from`, code: 'no-day' } as const]),
        ...(from && to && from > to
          ? [{ path: `${path}.from`, code: 'greater-than', detail: 'to' } as const]
          : []),
      ]
    }),
  ],
  read(value, question): Reading<Timetable> | undefined {
    const given = givenIn(value)
    if (!given) return { problem: { code: 'wrong-kind' } }
    const slots = given.slots.map((slot, index) => ({ slot, index })).filter(({ slot }) => !isBlankSlot(slot))
    if (!given.from && !given.to && slots.length === 0) return undefined
    const inPeriod = wrongInPeriod(given, question)
    const inSlots = slots.map(({ slot, index }) =>
      wrongInSlot(slot, question).map((each) => ({ row: index, ...each })),
    )
    const isWhole =
      [...inPeriod, ...inSlots.flat()].every(({ code }) => isOnlyALimit(code)) && slots.length > 0
    const cells: CellProblem[] = [
      ...inPeriod,
      ...(slots.length === 0 ? [{ row: 0, column: 'day', code: 'missing' } as const] : []),
      ...inSlots.flat(),
      ...overlapsIn(slots.filter((_, place) => inSlots[place]!.length === 0)),
    ]
    const answer = { from: given.from, to: given.to, slots: inOrder(slots.map(({ slot }) => slot as Slot)) }
    if (cells.length > 0)
      // What is only out of the limits is still there, to change what is wrong.
      return { problem: { code: 'wrong-rows', cells }, ...(isWhole && { answer }) }
    return sessionsOf(question, answer).sessions.length > 0
      ? { answer }
      : { problem: { code: 'no-sessions' }, answer }
  },
  lines: linesOf,
  cells: (answer, question, language) => [linesOf(answer, question, language).join('; ')],
  written: (answer, question) => linesOf(answer, question).join('; '),
})

function linesOf(answer: Timetable, question: Schedule, language?: string): string[] {
  return [
    `${formatDay(answer.from, language)} – ${formatDay(answer.to, language)}`,
    ...answer.slots.map((slot) => slotText(slot, language)),
    totalText(sessionsOf(question, answer).sessions, language),
  ]
}

/** One of the days that come out. */
export interface Session {
  day: string
  start: string
  end: string
}

/** All the ones that there are, in order, and the ones that there would be if they were not a day off. */
export function sessionsOf(
  { daysOff = [] }: Pick<Schedule, 'daysOff'>,
  { from, to, slots }: Timetable,
): { sessions: Session[]; off: { day: string; why: string }[] } {
  const sessions: Session[] = []
  const off: { day: string; why: string }[] = []
  for (const day of daysBetween(from, to)) {
    const its = slots.filter((slot) => slot.day === weekdayOf(day))
    if (its.length === 0) continue
    const why = daysOff.find((each) => each.from && day >= each.from && day <= (each.to ?? each.from))
    if (why) off.push({ day, why: why.label })
    else sessions.push(...its.map(({ start, end }) => ({ day, start, end })))
  }
  return { sessions, off }
}

const msInADay = 86_400_000
const placeOf = (day: string) => Date.parse(`${day}T00:00:00Z`) / msInADay
const lengthOf = (from: string, to: string) => placeOf(to) - placeOf(from) + 1
/** What was sent was already of a year or less. */
const daysBetween = (from: string, to: string): string[] =>
  Array.from({ length: Math.min(Math.max(lengthOf(from, to), 0), longestPeriod) }, (_, index) =>
    new Date((placeOf(from) + index) * msInADay).toISOString().slice(0, 10),
  )

/** Such as `Lunes, 10:00–12:00`. */
export function slotText({ day, start, end }: Slot, language?: string): string {
  const name = formatWeekday(day, language)
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}, ${start}–${end}`
}

const minutesOf = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}
/** Such as `28 sesiones, 56 h` or `3 sesiones, 4 h 30 min`. */
export function totalText(sessions: Session[], language?: string): string {
  const minutes = sessions.reduce((sum, { start, end }) => sum + minutesOf(end) - minutesOf(start), 0)
  const [hours, left] = [Math.floor(minutes / 60), minutes % 60]
  const length = [hours > 0 && `${formatNumber(hours, language)}\u00A0h`, left > 0 && `${left}\u00A0min`]
  const count = wordsOf(language).sessions(formatNumber(sessions.length, language), sessions.length === 1)
  return `${count}, ${length.filter(Boolean).join(' ')}`
}

/** What is written in its fields, that can be half done. */
type Given = { from: string; to: string; slots: { day?: number; start: string; end: string }[] }

/** Nothing, if it is not one. */
function givenIn(value: unknown): Given | undefined {
  const whole = partsOf(value, ['from', 'to', 'slots'])
  if (!whole) return undefined
  const { from, to, slots = [] } = whole
  if (!isText(from) || !isText(to) || !Array.isArray(slots) || slots.length > mostSlots) return undefined
  const read = slots.map((slot) => {
    const parts = partsOf(slot, ['day', 'start', 'end'])
    if (!parts || !isText(parts['start']) || !isText(parts['end'])) return undefined
    const { day, start, end } = parts
    if (!isBlank(day) && !(weekdays as readonly unknown[]).includes(day)) return undefined
    return {
      ...(!isBlank(day) && { day: day as number }),
      start: withTwoDigits((start as string | null | undefined) ?? ''),
      end: withTwoDigits((end as string | null | undefined) ?? ''),
    }
  })
  return read.includes(undefined)
    ? undefined
    : { from: (from as string) ?? '', to: (to as string) ?? '', slots: read as Given['slots'] }
}
const isBlank = (value: unknown) => value === undefined || value === null || value === ''
const isText = (value: unknown) => isBlank(value) || typeof value === 'string'
/** With only these names. */
const partsOf = (value: unknown, names: string[]): Record<string, unknown> | undefined =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).every((name) => names.includes(name))
    ? (value as Record<string, unknown>)
    : undefined
/** `9:30` is `09:30`. */
const withTwoDigits = (time: string) => time.trim().replace(/^(\d)[:.](\d\d)$/, '0$1:$2')

const isBlankSlot = ({ day, start, end }: Given['slots'][number]) => day === undefined && !start && !end

const isOnlyALimit = (code: Problem['code']) =>
  (['too-early', 'too-late', 'before-time', 'after-time', 'not-an-option'] as Problem['code'][]).includes(
    code,
  )

/** Of the two days, or of the hours of a line. Its columns are the names of the answer. */
type Wrong = Omit<CellProblem, 'row'>

function wrongInPeriod({ from, to }: Given, { min, max }: Schedule): Wrong[] {
  const [first, last] = [fixedOf(min), fixedOf(max)]
  const wrongIn = (column: 'from' | 'to', day: string): Wrong[] => {
    if (!day) return [{ column, code: 'missing' }]
    if (!isDay(day)) return [{ column, code: 'not-a-date' }]
    if (first !== undefined && day < first) return [{ column, code: 'too-early', limit: first }]
    return last !== undefined && day > last ? [{ column, code: 'too-late', limit: last }] : []
  }
  const wrong = [...wrongIn('from', from), ...wrongIn('to', to)]
  if (!isDay(from) || !isDay(to)) return wrong
  // To say both things of the same day would be too much.
  if (to < from)
    return [...wrong.filter(({ column }) => column === 'from'), { column: 'to', code: 'ends-before' }]
  return lengthOf(from, to) > longestPeriod
    ? [...wrong.filter(({ column }) => column === 'from'), { column: 'to', code: 'longer-than-a-year' }]
    : wrong
}

const isTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)

function wrongInSlot(
  { day, start, end }: Given['slots'][number],
  { days, earliest, latest }: Schedule,
): Wrong[] {
  const wrongIn = (column: 'start' | 'end', time: string): Wrong[] => {
    if (!time) return [{ column, code: 'missing' }]
    if (!isTime(time)) return [{ column, code: 'not-a-time' }]
    if (earliest !== undefined && time < earliest) return [{ column, code: 'before-time', limit: earliest }]
    return latest !== undefined && time > latest ? [{ column, code: 'after-time', limit: latest }] : []
  }
  const inDay: Wrong[] =
    day === undefined
      ? [{ column: 'day', code: 'missing' }]
      : days && !days.includes(day)
        ? [{ column: 'day', code: 'not-an-option' }]
        : []
  const inHours = [...wrongIn('start', start), ...wrongIn('end', end)]
  const isBackwards = isTime(start) && isTime(end) && end <= start
  return [
    ...inDay,
    ...(isBackwards
      ? [
          ...inHours.filter(({ column }) => column === 'start'),
          { column: 'end', code: 'ends-before' } as const,
        ]
      : inHours),
  ]
}

/** The one that is written later is the one that is wrong. */
function overlapsIn(slots: { slot: Given['slots'][number]; index: number }[]): CellProblem[] {
  return slots.flatMap(({ slot, index }, place) =>
    slots
      .slice(0, place)
      .some((each) => each.slot.day === slot.day && each.slot.start < slot.end && slot.start < each.slot.end)
      ? [{ row: index, column: 'start', code: 'overlap' } as const]
      : [],
  )
}

const inOrder = (slots: Slot[]): Slot[] =>
  slots
    .map(({ day, start, end }) => ({ day, start, end }))
    .toSorted((a, b) => a.day - b.day || (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))

export const newDayOff = (): DayOff => ({ id: newId('d'), label: '' })
