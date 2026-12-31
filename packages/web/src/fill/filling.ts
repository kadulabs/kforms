import type { Receipt, Submission } from '@kforms/api'
import { sendSubmission } from '../api.ts'
import { clearDraft, type Draft, readDraft, saveDraft } from './draft.ts'
import type { Written } from './written.ts'

/** Where a form is being answered: for real, or only to try it. */
export interface Filling {
  /** The one of its first page. */
  address: string
  isTrial: boolean
  read: () => Draft
  save: (written: Written, key?: string) => Draft
  clear: () => void
  /** The receipt, or the status of what is wrong. It fails if there is no answer. */
  send: (submission: Submission) => Promise<Receipt | number>
}

export const forReal = (slug: string): Filling => ({
  address: `/${slug}`,
  isTrial: false,
  read: () => readDraft(slug),
  save: (written, key) => saveDraft(slug, written, key),
  clear: () => clearDraft(slug),
  send: (submission) => sendSubmission(slug, submission),
})

/** Nothing leaves the page, and nothing is there the next time. */
export const asTrial = (slug: string): Filling => ({
  address: `/manage/${slug}/preview/form`,
  isTrial: true,
  read: () => ({ written: {} }),
  save: (written, key) => ({ written, key }),
  clear: () => undefined,
  send: async () => ({ number: 'K7QM-2VXD', submittedAt: new Date().toISOString() }),
})
