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
