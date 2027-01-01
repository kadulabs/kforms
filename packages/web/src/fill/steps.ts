import { checkPage, type Form, seenWith, withNumbers } from '@kaduforms/core'
import { toValues, type Written } from './written.ts'

// The steps start in 1, as in the address. There is one for each page that is seen, and the last one is to review.

export interface Way {
  /** Only with what is seen with what is written. */
  form: Form
  /** With only one page, all is already seen: it is sent from there. */
  hasReview: boolean
  last: number
  /** The first page with something to correct, or the last step if there is none. */
  furthest: number
}

/** What goes with a link to a step. */
export interface Going {
  /** Who comes from the review goes back to it. */
  toReview?: boolean
  /** The one to which it goes, and not to the beginning of its page. */
  question?: string
}

/** What somebody goes through. It changes while they answer, always after the page where they are. */
export function wayOf(whole: Form, written: Written): Way {
  const form = withNumbers(seenWith(whole, toValues(whole, written)))
  // An option that was chosen, and is not offered any more, is as if it was blank.
  const values = toValues(form, written)
  const hasReview = whole.pages.length > 1
  const last = form.pages.length + (hasReview ? 1 : 0)
  const page = form.pages.findIndex((each) => checkPage(each, values).problems.length > 0)
  return { form, hasReview, last, furthest: page === -1 ? last : page + 1 }
}

/** The step that an address asks for, if it can already be seen. */
export function stepOf(asked: string | null, furthest: number): number {
  const step = Number(asked ?? 1)
  return Number.isInteger(step) && step > 0 ? Math.min(step, furthest) : 1
}
