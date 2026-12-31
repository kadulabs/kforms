import { checkPage, type Form } from '@kforms/core'
import { toValues, type Written } from './written.ts'

// The steps start in 1, as in the address. There is one for each page, and the last one is to review.

/** With only one page, all is already seen: it is sent from there. */
export const hasReview = (form: Form) => form.pages.length > 1
export const lastStep = (form: Form) => form.pages.length + (hasReview(form) ? 1 : 0)

/** The first page with something to correct, or the last step if there is none. */
export function furthestStep(form: Form, written: Written): number {
  const values = toValues(form, written)
  const page = form.pages.findIndex((each) => checkPage(each, values).problems.length > 0)
  return page === -1 ? lastStep(form) : page + 1
}

/** The step that an address asks for, if it can already be seen. */
export function stepOf(asked: string | null, furthest: number): number {
  const step = Number(asked ?? 1)
  return Number.isInteger(step) && step > 0 ? Math.min(step, furthest) : 1
}
