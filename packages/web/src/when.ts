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

/** To say it inside a sentence. Today, the hour is enough. */
export function atTime(date: Date): string {
  const isToday = date.toDateString() === new Date().toDateString()
  const hour = date.toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit' })
  const time = `${date.getHours() === 1 ? 'a la' : 'a las'} ${hour}`
  return isToday ? time : `el ${date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} ${time}`
}
