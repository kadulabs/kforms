import type { Amount } from '@kaduforms/core'
import type { ResultWords } from './words/es.ts'

// How what has been counted is written, and how long it is drawn.

const fraction = (count: number, total: number) => (total === 0 ? 0 : (count / total) * 100)

/** For the length of a bar: `38.03%`. */
export const barLength = (count: number, total: number) => `${Number(fraction(count, total).toFixed(2))}%`

/** What is not said is not drawn. */
export const known = (amount: Amount): number => (typeof amount === 'number' ? amount : 0)

export const most = (counts: Amount[]) =>
  counts.reduce<number>((max, count) => Math.max(max, known(count)), 0)

/** The numbers in the language of the words. */
export function numbersIn({ locale, percent }: Pick<ResultWords, 'locale' | 'percent'>) {
  const amount = (value: number, digits = 0, least = 0) =>
    value
      .toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: least })
      .replace('-', '−')
  const short = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
  return {
    amount,
    /** `2 M`. */
    shortAmount: (value: number) => short.format(value).replace('-', '−'),
    /** `38 %`. Something is never nothing. */
    percentage(count: number, total: number): string {
      const rounded = Math.round(fraction(count, total))
      return percent(count > 0 && rounded === 0 ? '<1' : `${rounded}`)
    },
    /** An average says a little more than what it comes from: of 1,65 and 1,8, 1,725. */
    averageOf: (average: number, ...of: number[]) =>
      amount(average, Math.max(...of.map((value) => `${value}`.split('.')[1]?.length ?? 0)) + 1),
  }
}
