import type { ChangeableForm, Receipt, Respondent } from '@kforms/api'
import { type Answers, checkAnswers, type Form } from '@kforms/core'
import { type Refusal, sendChange, sendSubmission } from '../api.ts'
import { clearDraft, type Draft, placeOf, readDraft, saveDraft } from './draft.ts'
import { keepJustSent } from './just-sent.ts'
import { toWritten, type Written } from './written.ts'

/** A form that is only tried. */
export interface Trial {
  form: Form
  closesAt?: string | undefined
  respondent?: Respondent
  /** What would be said after sending it. */
  finish: Finish
}
type Finish = Omit<Receipt, 'number' | 'submittedAt'>

interface Finished {
  version: number
  key: string
  answers: Record<string, unknown>
}

/** Where to go after sending it, with what is said there. */
interface Arrived {
  to: string
  state: object
}

/** Where a form is being answered: for real, to change what was sent, or only to try it. */
export interface Filling {
  /** The one of its first page. */
  address: string
  isTrial: boolean
  /** What was sent, if this is to change it. */
  change?: Pick<ChangeableForm, 'number' | 'submittedAt' | 'isNewVersion'>
  read: () => Draft
  save: (written: Written, key?: string) => Draft
  clear: () => void
  /** What is wrong, if something is. It fails if there is no answer. */
  send: (finished: Finished) => Promise<Arrived | Refusal>
}

/** In the browser, until it is sent. */
const keptIn = (place: string) => ({
  read: () => readDraft(place),
  save: (written: Written, key?: string) => saveDraft(place, written, key),
  clear: () => clearDraft(place),
})

function arrived(address: string, form: Form, answers: Finished['answers'], receipt: Receipt): Arrived {
  keepJustSent({ number: receipt.number, form, answers: checkAnswers(form, answers).answers })
  return { to: `${address}/sent`, state: { receipt } }
}

export function forReal(slug: string, form: Form, respondent?: Respondent): Filling {
  const address = `/${slug}`
  return {
    address,
    isTrial: false,
    ...keptIn(placeOf(slug, respondent?.id)),
    send: async (finished) => {
      const told = respondent && { isAnonymous: respondent.isAnonymous }
      const receipt = await sendSubmission(slug, { ...finished, ...told })
      return 'status' in receipt ? receipt : arrived(address, form, finished.answers, receipt)
    },
  }
}

export const trialAddress = (slug: string) => `/manage/${slug}/preview/form`

/** Nothing leaves the page, and nothing is there the next time. */
export function asTrial(slug: string, { form, finish }: Pick<Trial, 'form' | 'finish'>): Filling {
  const address = trialAddress(slug)
  return {
    address,
    isTrial: true,
    read: () => ({ written: {}, isUntouched: true }),
    save: (written, key) => ({ written, key }),
    clear: () => undefined,
    send: async ({ answers }) => {
      const receipt = { number: 'K7QM-2VXD', submittedAt: new Date().toISOString(), ...finish }
      return arrived(address, form, answers, receipt)
    },
  }
}

/** It begins with what was sent, until something is written. */
export function toChange({ number, submittedAt, isNewVersion, form, answers }: ChangeableForm): Filling {
  const kept = keptIn(number)
  const ownAddress = `/sent/${number}`
  return {
    ...kept,
    address: `${ownAddress}/change`,
    isTrial: false,
    change: { number, submittedAt, isNewVersion },
    read: () => {
      const draft = kept.read()
      return draft.isUntouched ? { ...draft, written: toWritten(form, answers as Answers) } : draft
    },
    send: async ({ version, answers: next }) => {
      const receipt = await sendChange(number, { version, answers: next })
      return 'status' in receipt ? receipt : { to: ownAddress, state: { change: receipt } }
    },
  }
}
