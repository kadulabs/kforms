import { checkPage, type Form } from '@kforms/core'
import { toValues, type Written } from './written.ts'

// The steps start in 1, as in the address. There is one for each page, and the last one is to review.

/** The first page with something to correct, or the review if there is none. */
export function furthestStep(form: Form, written: Written): number {
  const values = toValues(form, written)
  const page = form.pages.findIndex((each) => checkPage(each, values).problems.length > 0)
  return (page === -1 ? form.pages.length : page) + 1
}

/** The step that an address asks for, if it can already be seen. */
export function stepOf(asked: string | null, furthest: number): number {
  const step = Number(asked ?? 1)
  return Number.isInteger(step) && step > 0 ? Math.min(step, furthest) : 1
}
