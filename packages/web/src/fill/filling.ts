import type { ChangeableForm, Receipt, Respondent, RunningAttempt, TimedForm } from '@kforms/api'
import { type Answers, checkAnswers, type Form, isShuffled } from '@kforms/core'
import { type Refusal, sendChange, sendSubmission } from '../api.ts'
import type { Attempt } from './attempt.ts'
import { type Clock, startClock } from './clock.ts'
import { clearDraft, type Draft, placeOf, readDraft, saveDraft } from './draft.ts'
import { keepJustSent } from './just-sent.ts'
import { attempts, seeds } from './kept.ts'
import { toWritten, type Written } from './written.ts'

/** A form that is only tried. */
export interface Trial {
  form: Form
  closesAt?: string | undefined
  respondent?: Respondent
  /** What would be said after sending it. */
  finish: Finish
  /** What would be read before beginning, with a time limit. */
  timed?: TimedForm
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
  /** What the order of the questions comes from, for this person. */
  seed: string
  /** What was sent, if this is to change it. */
  change?: Pick<ChangeableForm, 'number' | 'submittedAt' | 'isNewVersion'>
  read: () => Draft
  save: (written: Written, key?: string) => Draft
  clear: () => void
  /** With a time limit. When it is over, what there is has to be sent. */
  clock?: Clock
  /** What is wrong, if something is. It fails if there is no answer. */
  send: (finished: Finished) => Promise<Arrived | Refusal>
}

/** In the browser, until it is sent. */
const keptIn = (place: string) => ({
  read: () => readDraft(place),
  save: (written: Written, key?: string) => saveDraft(place, written, key),
  clear: () => clearDraft(place),
})

export function arrived(
  address: string,
  form: Form,
  answers: Finished['answers'],
  receipt: Receipt,
): Arrived {
  keepJustSent({ number: receipt.number, form, answers: checkAnswers(form, answers).answers })
  return { to: `${address}/sent`, state: { receipt } }
}

export function forReal(slug: string, form: Form, respondent?: Respondent): Filling {
  const address = `/${slug}`
  const place = placeOf(slug, respondent?.id)
  return {
    address,
    isTrial: false,
    seed: isShuffled(form) ? seedIn(place) : '',
    ...keptIn(place),
    send: async (finished) => {
      const told = respondent && { isAnonymous: respondent.isAnonymous }
      const receipt = await sendSubmission(slug, { ...finished, ...told })
      if ('status' in receipt) return receipt
      seeds.forget(place)
      return arrived(address, form, finished.answers, receipt)
    },
  }
}

/** The same one until it is sent. */
function seedIn(place: string): string {
  const seed = seeds.find(place) ?? crypto.randomUUID()
  seeds.keep(place, seed)
  return seed
}

/** With a time limit. What is written is in the server, and not here. */
export const inAttempt = ({ slug, form, id }: RunningAttempt, place: string, attempt: Attempt): Filling => ({
  // In another browser, the same one.
  seed: id,
  address: `/${slug}`,
  isTrial: false,
  clock: attempt,
  read: () => ({
    written: attempt.written(),
    isUntouched: Object.keys(attempt.written()).length === 0,
  }),
  save: (written) => {
    attempt.write(written)
    return { written }
  },
  clear: () => attempt.write({}),
  send: async ({ answers }) => {
    const result = await attempt.finish(answers)
    if ('status' in result) return result
    attempts.forget(place)
    return arrived(`/${slug}`, form, result.answers, result.receipt)
  },
})

export const trialAddress = (slug: string) => `/manage/${slug}/preview/form`

/** Nothing leaves the page, and nothing is there the next time. */
export function asTrial(slug: string, { form, finish, timed }: Trial): Filling {
  const address = trialAddress(slug)
  const clock = timed && startClock(timed.available)
  return {
    ...(clock && { clock }),
    address,
    isTrial: true,
    seed: crypto.randomUUID(),
    read: () => ({ written: {}, isUntouched: true }),
    save: (written, key) => ({ written, key }),
    clear: () => undefined,
    send: async ({ answers }) => {
      const isTimeOver = clock && clock.read().endsAt <= Date.now()
      const receipt = {
        number: 'K7QM-2VXD',
        submittedAt: new Date().toISOString(),
        ...finish,
        ...(isTimeOver && { isTimeOver }),
      }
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
    seed: number,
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
