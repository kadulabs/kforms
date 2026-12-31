// How numbers, dates and the rest are read. With the other text of the package, in `messages.ts`, it is what changes in another language.

const numbers = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 6 })
export const formatNumber = (value: number | string) => numbers.format(Number(value))

/** From `2027-03-15` to `15/03/2027`. */
export const formatDay = (day: number | string) => `${day}`.split('-').toReversed().join('/')

/** Such as `318 kB` or `1,2 MB`. */
export function formatSize(bytes: number): string {
  if (bytes < 1000) return `${formatNumber(bytes)} bytes`
  // Never «1000 kB».
  const isKilo = bytes < 999_500
  const amount = bytes / (isKilo ? 1000 : 1_000_000)
  const digits = isKilo || amount >= 100 ? 0 : 1
  return `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: digits }).format(amount)} ${isKilo ? 'kB' : 'MB'}`
}

export const formatYesNo = (value: boolean) => (value ? 'Sí' : 'No')
