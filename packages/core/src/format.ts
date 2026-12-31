import { type Words, wordsOf } from './words/index.ts'

// How numbers and dates are read, in the language of who reads them. Without it, in Spanish.

const formats = new Map<string, Intl.NumberFormat>()
function numbersOf({ locale }: Words, maximumFractionDigits: number): Intl.NumberFormat {
  const key = `${locale} ${maximumFractionDigits}`
  const format = formats.get(key) ?? new Intl.NumberFormat(locale, { maximumFractionDigits })
  formats.set(key, format)
  return format
}

export const formatNumber = (value: number | string, language?: string): string =>
  numbersOf(wordsOf(language), 6).format(Number(value))

/** From `2027-03-15` to `15/03/2027`. */
export function formatDay(written: number | string, language?: string): string {
  const [year = '', month = '', day = ''] = `${written}`.split('-')
  return wordsOf(language).day(year, month, day)
}

/** Such as `318 kB` or `1,2 MB`. */
export function formatSize(bytes: number, language?: string): string {
  if (bytes < 1000) return `${formatNumber(bytes, language)} bytes`
  // Never «1000 kB».
  const isKilo = bytes < 999_500
  const amount = bytes / (isKilo ? 1000 : 1_000_000)
  const digits = isKilo || amount >= 100 ? 0 : 1
  return `${numbersOf(wordsOf(language), digits).format(amount)} ${isKilo ? 'kB' : 'MB'}`
}

export function formatYesNo(value: boolean, language?: string): string {
  const { yes, no } = wordsOf(language)
  return value ? yes : no
}
