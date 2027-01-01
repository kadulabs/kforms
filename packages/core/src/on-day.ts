import type { Form } from './form.ts'
import { calculationOf } from './questions/calculation.ts'
import { isFromToday, placeOfLimit, withLimits } from './questions/limits.ts'

/** The day that it is in a place, such as `2027-03-15`. */
export function dayIn(timeZone: string, moment: Date): string {
  const parts = new Intl.DateTimeFormat('en', {
    calendar: 'gregory',
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(moment)
  const of = (name: string) => parts.find(({ type }) => type === name)?.value ?? ''
  return `${of('year')}-${of('month')}-${of('day')}`
}

/**
 * The form for who answers it on a day. Without this, a limit that depends on the day is as if it was not there, and what is
 * calculated with it is what was kept: what was sent is still right when it is read a month later.
 */
export const onDay = (form: Form, day: string): Form => ({
  ...form,
  pages: form.pages.map((page) => ({
    ...page,
    blocks: page.blocks.map((block) => ({
      ...block,
      questions: block.questions.map((question) =>
        withLimits(withToday(question, day), (from) => (isFromToday(from) ? placeOfLimit(from, day) : from)),
      ),
    })),
  })),
})

function withToday<Each extends object>(question: Each, today: string): Each {
  if ('columns' in question && Array.isArray(question.columns))
    return { ...question, columns: question.columns.map((column: object) => withToday(column, today)) }
  const calculation = calculationOf(question)
  return calculation ? { ...question, calculation: { ...calculation, today } } : question
}
