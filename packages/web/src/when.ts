import { es } from './words/es.ts'
import type { Words } from './words/words.ts'

// The dates that somebody reads, in its own time. The ones that who answers can read are in its language.

const day = 24 * 60 * 60 * 1000

type Reader = Pick<Words, 'when'>

/** Short, for a list: `hoy, 10:48`, `ayer, 17:30`, `28 dic, 20:14`, `28 dic 2025`. */
export function shortDate(date: Date, { when }: Reader = es, now = new Date()): string {
  const time = clockOf(date)
  const isSameDay = (other: Date) => date.toDateString() === other.toDateString()
  if (isSameDay(now)) return `${when.today}, ${time}`
  if (isSameDay(new Date(now.getTime() - day))) return `${when.yesterday}, ${time}`
  const isThisYear = date.getFullYear() === now.getFullYear()
  const written = when.short(date, !isThisYear)
  return isThisYear ? `${written}, ${time}` : written
}
const clockOf = (date: Date) => date.toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit' })

/** Always the same length, for a column: `31 dic 2026, 10:48`. */
export const tableDate = (date: Date) =>
  date.toLocaleString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

/** Of what has arrived: `28 dic`, or `28 dic 2025` if it is of another year. */
export const dayAndMonth = (date: Date, now = new Date()) =>
  date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  })

/** Always with its year, but without its hour: `30 ene 2027`. */
export const wholeShortDay = (date: Date) =>
  date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })

/** The last day of something that ends in some days: `14 de enero`. */
export const dayBefore = (date: Date) => es.when.day(date, false)

/** How many days are left until then, as they are counted in a calendar: none if it is today. */
export const daysUntil = (date: Date, now = new Date()) =>
  Math.max(0, (midnightOf(date) - midnightOf(now)) / day)
// Without the hour that some days have more, or fewer.
const midnightOf = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())

/** The same, since then. */
export const daysSince = (date: Date, now = new Date()) => daysUntil(now, date)

/** Of a day that has no hour, as somebody has answered it: `30 nov 2026`. */
export const shortDay = (answered: string) =>
  new Date(`${answered}T12:00:00Z`).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

/** `El 1 de diciembre de 2026`, `Del 1 al 30 de diciembre de 2026`, `Del 3 de noviembre al 30 de diciembre de 2026`. */
export function dayRange(first: Date, last: Date): string {
  const [start, end] = endsOf(first, last)
  return start === end ? `El ${end}` : `Del ${start} al ${end}`
}

/** Without what both have, that is said only once: `1` and `30 de diciembre de 2026`. */
export function endsOf(first: Date, last: Date, { when }: Reader = es): [start: string, end: string] {
  const end = when.day(last, true)
  if (when.day(first, true) === end) return [end, end]
  const isSameYear = first.getFullYear() === last.getFullYear()
  // In Basque the month goes before the day.
  const isDayFirst = /^\d+\b/.test(when.day(first, false))
  if (isSameYear && first.getMonth() === last.getMonth() && isDayFirst) return [`${first.getDate()}`, end]
  return [when.day(first, !isSameYear || !isDayFirst), end]
}

/** `31 de diciembre de 2026 a las 10:48`. */
export const longDate = (date: Date, { when }: Reader = es) =>
  when.moment(when.day(date, true), timeOf(date, when))

/** Without its hour: `31 de diciembre de 2026`. */
export const longDay = (date: Date, { when }: Reader = es) => when.day(date, true)

/** To say it inside a sentence. Today, the hour is enough: `a las 10:48`, `el 31 de diciembre a las 10:48`. */
export const atTime = (date: Date, { when }: Reader = es, now = new Date()) =>
  date.toDateString() === now.toDateString()
    ? timeOf(date, when)
    : when.onDay(dayOf(date, when, now), timeOf(date, when))

/** The same, when it is going to be read some other day: `hoy a las 10:48`, `el 31 de diciembre a las 10:48`. */
export const dayAndTime = (date: Date, now = new Date()) =>
  `${date.toDateString() === now.toDateString() ? 'hoy ' : ''}${atTime(date, es, now)}`

/** To say it after «desde»: `las 10:48`, `el 31 de diciembre a las 10:48`. */
export const sinceTime = (date: Date, now = new Date()) => atTime(date, es, now).replace(/^a /, '')

/** Short, when it is still to come: `hasta hoy, 14:00`, `hasta mañana, 14:00`, `hasta el 29 ene, 14:00`. */
export function shortDeadline(date: Date, { when }: Reader = es, now = new Date()): string {
  const time = clockOf(date)
  const isIn = (days: number) =>
    date.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() + days).toDateString()
  if (isIn(0)) return when.until.today(time)
  if (isIn(1)) return when.until.tomorrow(time)
  // The same day of another year is far away.
  const isFar = date.getTime() - now.getTime() > 300 * day
  return when.until.day(when.short(date, isFar), time)
}

/** For who has to be on time, always with its day: `viernes 29 de enero a las 14:00`. */
export const deadline = (date: Date, { when }: Reader = es, now = new Date()) =>
  when.deadline(date, dayOf(date, when, now), timeOf(date, when))

const timeOf = (date: Date, when: Words['when']) => when.at(clockOf(date), date.getHours() === 1)

const dayOf = (date: Date, when: Words['when'], now: Date) =>
  when.day(date, date.getFullYear() !== now.getFullYear())

/** How long something has taken, as people say it: `45 s`, `4 min`, `1 h 20 min`, `3 días`. */
export function duration(seconds: number): string {
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} s`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60]
  if (hours < 24) return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
  const days = Math.round(hours / 24)
  return days === 1 ? '1 día' : `${days.toLocaleString('es-ES')} días`
}

export const isPast = (date: string) => new Date(date) <= new Date()

/** As a field of date and time has it, that knows nothing of time zones: `2027-01-29T14:00`. */
export function toField(date: string | undefined): string {
  if (!date) return ''
  const local = new Date(date)
  const written = [local.getFullYear(), local.getMonth() + 1, local.getDate()].map(twoDigits).join('-')
  return `${written}T${twoDigits(local.getHours())}:${twoDigits(local.getMinutes())}`
}
const twoDigits = (part: number) => `${part}`.padStart(2, '0')
export const fromField = (written: string) => (written === '' ? null : new Date(written).toISOString())

/** The day after so many of work, without knowing which ones are holidays. */
export function afterWorkingDays(from: string, days: number): string {
  const last = new Date(`${from}T12:00:00Z`)
  for (let left = days; left > 0;) {
    last.setUTCDate(last.getUTCDate() + 1)
    if (last.getUTCDay() % 6 !== 0) left--
  }
  return last.toISOString().slice(0, 10)
}
