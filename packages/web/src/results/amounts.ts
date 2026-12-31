// How what has been counted is written. All that manages a form is in Spanish.

export const amount = (value: number, decimals = 0) =>
  value.toLocaleString('es-ES', { maximumFractionDigits: decimals }).replace('-', '−')

const fraction = (count: number, total: number) => (total === 0 ? 0 : (count / total) * 100)

/** For the length of a bar: `38.03%`. */
export const barLength = (count: number, total: number) => `${Number(fraction(count, total).toFixed(2))}%`

/** To read it: `38 %`. Something is never nothing. */
export function percentage(count: number, total: number): string {
  const rounded = Math.round(fraction(count, total))
  return count > 0 && rounded === 0 ? '<1 %' : `${rounded} %`
}

/** An average says a little more than what it comes from: of 1,65 and 1,8, 1,725. */
export const averageOf = (average: number, ...of: number[]) =>
  amount(average, Math.max(...of.map((value) => `${value}`.split('.')[1]?.length ?? 0)) + 1)

export const most = (counts: number[]) => counts.reduce((max, count) => Math.max(max, count), 0)
