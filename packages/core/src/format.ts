import { type Words, wordsOf } from './words/index.ts'

// How numbers and dates are read, in the language of who reads them. Without it, in Spanish.

const formats = new Map<string, Intl.NumberFormat>()
function numbersOf(
  { locale }: Words,
  maximumFractionDigits: number,
  minimumFractionDigits = 0,
): Intl.NumberFormat {
  const key = `${locale} ${minimumFractionDigits} ${maximumFractionDigits}`
  const format =
    formats.get(key) ?? new Intl.NumberFormat(locale, { minimumFractionDigits, maximumFractionDigits })
  formats.set(key, format)
  return format
}

export const formatNumber = (value: number | string, language?: string): string =>
  numbersOf(wordsOf(language), 6).format(Number(value))

/** With a space that does not leave the unit alone in the next line. */
export const withUnit = (amount: string, unit: string | undefined): string =>
  unit ? `${amount}\u00A0${unit}` : amount

export const isMoney = (unit: string | undefined): boolean => /^[€$£]$/.test(unit ?? '')

/** A number and what it is of. Some money has two decimals, or more, or none: `1200,50 €` and `1200 €`. */
export function formatAmount(value: number | string, unit: string | undefined, language?: string): string {
  const hasCents = isMoney(unit) && !Number.isInteger(Number(value))
  const amount = hasCents
    ? numbersOf(wordsOf(language), 6, 2).format(Number(value))
    : formatNumber(value, language)
  return withUnit(amount, unit)
}

/** From `2027-03-15` to `15/03/2027`. */
export function formatDay(written: number | string, language?: string): string {
  const [year = '', month = '', day = ''] = `${written}`.split('-')
  return wordsOf(language).day(year, month, day)
}

/** From `2027-03-15` to `15 de marzo de 2027`. */
export function formatLongDay(written: string, language?: string): string {
  const [year = 0, month = 1, day = 1] = written.split('-').map(Number)
  return wordsOf(language).longDay(year, month, day)
}

/** From 1 to `lunes`, and from 7 to `domingo`. */
export const formatWeekday = (day: number, language?: string): string => wordsOf(language).weekdays[day - 1]!

/** From `2027-03-15`, that is a Monday, to 1. Sunday is 7. */
export const weekdayOf = (day: string): number => new Date(`${day}T00:00:00Z`).getUTCDay() || 7

/** From `2027-03-15` to `lunes, 15 de marzo de 2027`. */
export const formatWithWeekday = (written: string, language?: string): string =>
  wordsOf(language).withWeekday(formatWeekday(weekdayOf(written), language), formatLongDay(written, language))

/** Such as `318 kB` or `1,2 MB`. */
export function formatSize(bytes: number, language?: string): string {
  if (bytes < 1000) return `${formatNumber(bytes, language)} bytes`
  // Never «1000 kB».
  const isKilo = bytes < 999_500
  const amount = bytes / (isKilo ? 1000 : 1_000_000)
  const digits = isKilo || amount >= 100 ? 0 : 1
  return `${numbersOf(wordsOf(language), digits).format(amount)} ${isKilo ? 'kB' : 'MB'}`
}

export const formatAccepted = (language?: string): string => wordsOf(language).agreed

export function formatYesNo(value: boolean, language?: string): string {
  const { yes, no } = wordsOf(language)
  return value ? yes : no
}
