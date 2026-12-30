// How numbers, dates and the rest are read. With the other text of the package, in `messages.ts`, it is what changes in another language.

const numbers = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 6 })
export const formatNumber = (value: number | string) => numbers.format(Number(value))

/** From `2027-03-15` to `15/03/2027`. */
export const formatDay = (day: number | string) => `${day}`.split('-').toReversed().join('/')

export const formatYesNo = (value: boolean) => (value ? 'Sí' : 'No')
