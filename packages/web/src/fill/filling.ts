import type { Receipt, Respondent, Submission } from '@kforms/api'
import type { Form } from '@kforms/core'
import { type Refusal, sendSubmission } from '../api.ts'
import { clearDraft, type Draft, placeOf, readDraft, saveDraft } from './draft.ts'
import type { Written } from './written.ts'

/** A form that is only tried. */
export interface Trial {
  form: Form
  closesAt?: string | undefined
  respondent?: Respondent
  /** What would be said after sending it. */
  finish: Finish
}
type Finish = Omit<Receipt, 'number' | 'submittedAt'>

/** Where a form is being answered: for real, or only to try it. */
export interface Filling {
  /** The one of its first page. */
  address: string
  isTrial: boolean
  read: () => Draft
  save: (written: Written, key?: string) => Draft
  clear: () => void
  /** The receipt, or what is wrong. It fails if there is no answer. */
  send: (submission: Submission) => Promise<Receipt | Refusal>
}

export function forReal(slug: string, respondent?: Respondent): Filling {
  const place = placeOf(slug, respondent?.id)
  return {
    address: `/${slug}`,
    isTrial: false,
    read: () => readDraft(place),
    save: (written, key) => saveDraft(place, written, key),
    clear: () => clearDraft(place),
    send: (submission) =>
      sendSubmission(slug, { ...submission, ...(respondent && { isAnonymous: respondent.isAnonymous }) }),
  }
}

export const trialAddress = (slug: string) => `/manage/${slug}/preview/form`

/** Nothing leaves the page, and nothing is there the next time. */
export const asTrial = (slug: string, finish: Finish): Filling => ({
  address: trialAddress(slug),
  isTrial: true,
  read: () => ({ written: {} }),
  save: (written, key) => ({ written, key }),
  clear: () => undefined,
  send: async () => ({ number: 'K7QM-2VXD', submittedAt: new Date().toISOString(), ...finish }),
})
