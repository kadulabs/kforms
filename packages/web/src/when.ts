// The dates that somebody reads, in its own time.

const day = 24 * 60 * 60 * 1000

/** Short, for a list: `hoy, 10:48`, `ayer, 17:30`, `28 dic, 20:14`, `28 dic 2025`. */
export function shortDate(date: Date, now = new Date()): string {
  const time = date.toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit' })
  const isSameDay = (other: Date) => date.toDateString() === other.toDateString()
  if (isSameDay(now)) return `hoy, ${time}`
  if (isSameDay(new Date(now.getTime() - day))) return `ayer, ${time}`
  const isThisYear = date.getFullYear() === now.getFullYear()
  const written = date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    ...(!isThisYear && { year: 'numeric' }),
  })
  return isThisYear ? `${written}, ${time}` : written
}

/** Always the same length, for a column: `31 dic 2026, 10:48`. */
export const tableDate = (date: Date) =>
  date.toLocaleString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

/** `31 de diciembre de 2026 a las 10:48`. */
export const longDate = (date: Date) =>
  date.toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' })

/** To say it inside a sentence. Today, the hour is enough: `a las 10:48`, `el 31 de diciembre a las 10:48`. */
export const atTime = (date: Date, now = new Date()) =>
  date.toDateString() === now.toDateString() ? timeOf(date) : `el ${dayOf(date, now)} ${timeOf(date)}`

/** Short, when it is still to come, to say it after «hasta»: `hoy, 14:00`, `mañana, 14:00`, `el 29 ene, 14:00`. */
export function shortDeadline(date: Date, now = new Date()): string {
  const time = date.toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit' })
  const isIn = (days: number) =>
    date.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() + days).toDateString()
  if (isIn(0)) return `hoy, ${time}`
  if (isIn(1)) return `mañana, ${time}`
  // The same day of another year is far away.
  const isFar = date.getTime() - now.getTime() > 300 * day
  const written = date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    ...(isFar && { year: 'numeric' }),
  })
  return `el ${written}, ${time}`
}

/** For who has to be on time, always with its day: `viernes 29 de enero a las 14:00`. */
export const deadline = (date: Date, now = new Date()) =>
  `${date.toLocaleDateString('es-ES', { weekday: 'long' })} ${dayOf(date, now)} ${timeOf(date)}`

const timeOf = (date: Date) =>
  `${date.getHours() === 1 ? 'a la' : 'a las'} ${date.toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit' })}`

const dayOf = (date: Date, now: Date) =>
  date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  })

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
