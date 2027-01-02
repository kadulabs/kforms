import type {
  ChangeableForm,
  CheckedAnswer,
  Doubts,
  HelpOpinion,
  NewDoubt,
  PublishedForm,
  Receipt,
  Respondent,
  RunningAttempt,
  TimedForm,
} from '@kaduforms/api'
import {
  type Answers,
  checkAnswers,
  dayIn,
  onDay,
  emailIn,
  type Form,
  isShuffled,
  type OfferedScore,
  resultOf,
  type Told,
  tryAnswer,
} from '@kaduforms/core'
import {
  askDoubt,
  checkAnswer,
  filesOfAttempt,
  filesOfForm,
  filesOfReply,
  filesOfSubmission,
  forgetFile,
  type Refusal,
  sayOfHelp,
  sendChange,
  sendCorrection,
  sendFile,
  sendSubmission,
} from '../api.ts'
import type { Attempt } from './attempt.ts'
import { type Clock, startClock } from './clock.ts'
import { type Draft, keptIn, secondsSinceBegun } from './draft.ts'
import { languageToSend } from '../words/choice.ts'
import { keepJustSent } from './just-sent.ts'
import { attempts, invitationCodes, seeds } from './kept.ts'
import { type Before, beforeOf, givenIn, prefilled } from './prefilled.ts'
import type { Attach } from './uploads.ts'
import { toWritten, withoutAccepted, type Written } from './written.ts'

/** A form that is only tried. */
export interface Trial {
  /** The page to try it. */
  address: string
  form: Form
  /** The same, with its right answers, and what is told of the score. Only for who can already see them. */
  quiz?: { form: Form; told: Told }
  score?: OfferedScore | undefined
  closesAt?: string | undefined
  respondent?: Respondent
  /** What would be said after sending it. */
  finish: Finish
  /** Whether there is a server of email, to send a link to who answers without its account. */
  sendsEmail?: boolean
  /** What would be read before beginning, with a time limit. */
  timed?: TimedForm
  doubts?: Doubts
}
type Finish = Omit<Receipt, 'number' | 'submittedAt'>

interface Finished {
  version: number
  key: string
  answers: Record<string, unknown>
  /** For who reviews it, when it is to correct it. */
  message?: string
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
  change?: Change
  /** What the link with which it was opened brought, or what was sent another time. */
  given?: Written
  /** It is the second one. */
  isCopy?: boolean
  /** It goes after something else that was sent. */
  before?: Before
  /** It was opened with the link that its person received by email. */
  isInvited?: boolean
  read: () => Draft
  save: (written: Written, key?: string) => Draft
  clear: () => void
  /** With a time limit. When it is over, what there is has to be sent. */
  clock?: Clock
  /** Whether an answer is right, in a questionnaire to practise. Nothing if it could not be known. */
  check?: Check
  attach: Attach
  asking?: Asking
  /** One that was attached, and is not going to be sent. */
  forgetFile: (id: string) => void
  /** What is wrong, if something is. It fails if there is no answer. */
  send: (finished: Finished) => Promise<Arrived | Refusal>
}

export interface Change extends Pick<
  ChangeableForm,
  'number' | 'submittedAt' | 'isNewVersion' | 'correction'
> {
  /** The address where it is read. */
  page: string
  /** As it was. */
  sent: Written
}

/** To ask something about the form, if it takes doubts. */
export interface Asking extends Doubts {
  /** What is answered has no name. */
  isAnonymous: boolean
  isTrial: boolean
  /** It fails with the status of what is wrong. */
  ask: (doubt: Omit<NewDoubt, 'version' | 'language'>) => Promise<void>
  /** Whether the help of a part was enough. Also fails. */
  sayOfHelp: (opinion: Omit<HelpOpinion, 'version'>) => Promise<void>
}

const askingIn = (
  {
    slug,
    version,
    form,
    respondent,
    doubts,
  }: Pick<PublishedForm, 'slug' | 'version' | 'form' | 'respondent' | 'doubts'>,
  before?: string,
): Pick<Filling, 'asking'> =>
  doubts
    ? {
        asking: {
          ...doubts,
          isAnonymous: respondent?.isAnonymous ?? false,
          isTrial: false,
          ask: (doubt) => {
            const language = languageToSend(form, { before })
            return askDoubt(slug, { ...doubt, version, ...(language && { language }) })
          },
          sayOfHelp: (opinion) => sayOfHelp(slug, { ...opinion, version }),
        },
      }
    : {}

export type Check = (question: string, answer: unknown) => Promise<CheckedAnswer | undefined>

/** Where they go until the answers are sent. */
const filesTo = (address: string, query: Record<string, string> = {}) => ({
  attach: ((question, file, watch) => sendFile(address, { ...query, question }, file, watch)) as Attach,
  forgetFile,
})

export function arrived(
  address: string,
  form: Form,
  answers: Finished['answers'],
  { result, code, next, ...receipt }: Receipt,
): Arrived {
  // Neither the score, nor the link, nor what goes to the next form are in the history: they are as private as the answers.
  keepJustSent({
    number: receipt.number,
    form: result?.form ?? form,
    answers: checkAnswers(form, answers).answers,
    score: result?.score,
    code,
    next,
  })
  return { to: `${address}/sent`, state: { receipt } }
}

export function forReal(
  published: PublishedForm,
  { address, place }: { address: string; place: string },
): Filling {
  const { slug, version, helpOf = version, form, respondent } = published
  const invitation = invitationCodes.find(slug)
  return {
    address,
    isTrial: false,
    isInvited: invitation !== undefined,
    ...askingIn(published),
    seed: isShuffled(form) ? seedIn(place) : '',
    ...prefilled(slug, place, { form, version: helpOf }),
    ...filesTo(filesOfForm(slug), { version: `${version}` }),
    check: async (question, answer) => {
      const found = await checkAnswer(slug, { version, question, answer })
      return 'status' in found ? undefined : found
    },
    send: async (finished) => {
      const told = respondent && { isAnonymous: respondent.isAnonymous }
      const receipt = await sendSubmission(slug, {
        ...finished,
        ...told,
        invitation,
        after: beforeOf(slug, place)?.after,
        seconds: secondsSinceBegun(place),
        language: languageToSend(form),
      })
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
export const inAttempt = (
  { id, ...running }: RunningAttempt,
  { address, place }: { address: string; place: string },
  attempt: Attempt,
): Filling => ({
  // In another browser, the same one.
  seed: id,
  ...askingIn(running),
  address,
  isTrial: false,
  clock: attempt,
  given: givenIn(running.form, running.slug),
  read: () => ({
    written: attempt.written(),
    isUntouched: Object.keys(attempt.written()).length === 0,
  }),
  save: (written) => {
    attempt.write(written)
    return { written }
  },
  clear: () => attempt.write({}),
  ...filesTo(filesOfAttempt(id)),
  send: async ({ answers }) => {
    const result = await attempt.finish(answers)
    if ('status' in result) return result
    attempts.forget(place)
    return arrived(address, running.form, result.answers, result.receipt)
  },
})

export const trialAddress = (slug: string) => `/manage/${slug}/preview/form`
export const versionTrialAddress = (slug: string, version: number | string) =>
  `/manage/${slug}/versions/${version}/form`
export const templateTrialAddress = (name: string) => `/manage/new/${name}/form`
export const sharedTrialAddress = (code: string) => `/template/${code}/form`
export const reportedTrialAddress = (slug: string) => `/reports/${slug}/form`

const nothing = async () => undefined

/** Nothing leaves the page, and nothing is there the next time. */
export function asTrial({
  address,
  form,
  quiz,
  finish,
  sendsEmail,
  timed,
  doubts,
  ...trial
}: Trial): Filling {
  const isAnonymous = (timed ?? trial).respondent?.isAnonymous ?? false
  const clock = timed && startClock(timed.available)
  return {
    ...(clock && { clock }),
    ...(doubts && { asking: { ...doubts, isAnonymous, isTrial: true, ask: nothing, sayOfHelp: nothing } }),
    address,
    isTrial: true,
    seed: crypto.randomUUID(),
    read: () => ({ written: {}, isUntouched: true }),
    save: (written, key) => ({ written, key }),
    clear: () => undefined,
    check: async (question, answer) => quiz && tryAnswer(quiz.form, question, answer),
    attach: pretendToAttach,
    forgetFile: () => undefined,
    send: async ({ answers }) => {
      const isTimeOver = clock && clock.read().endsAt <= Date.now()
      const checked = quiz && checkAnswers(quiz.form, answers).answers
      const result = quiz && resultOf(quiz.form, checked!, quiz.told)
      const isMissing = finish.isScoreLater || result?.score.pending
      const scoreTo = isMissing && sendsEmail && !finish.isNamed ? emailIn(form, checked!) : undefined
      const receipt = {
        number: 'K7QM-2VXD',
        submittedAt: new Date().toISOString(),
        ...finish,
        ...(isTimeOver && { isTimeOver }),
        ...(result && { result }),
        ...(scoreTo && { scoreTo }),
        ...(form.request && { isRequest: true, ...(!finish.isNamed && { code: noCode }) }),
      }
      return arrived(address, form, answers, receipt)
    },
  }
}

/** The link of a trial opens nothing. */
const noCode = '····-····-····'

/** The file does not leave the browser, and nobody looks at what it has inside. */
const pretendToAttach: Attach = async (_question, { name, size }, { onProgress, signal }) => {
  for (const part of [0.3, 0.6, 1]) {
    await new Promise((resolve) => setTimeout(resolve, 200))
    if (!signal.aborted) onProgress(part)
  }
  await new Promise((resolve) => setTimeout(resolve, 400))
  return { id: crypto.randomUUID(), name, size, until: new Date(Date.now() + 86_400_000).toISOString() }
}

/** With the link of a request, if it was sent without an account. */
export type OpenedChange = ChangeableForm & { code?: string }

/** It begins with what was sent, until something is written. */
export function toChange(found: OpenedChange, timeZone: string): Filling {
  const {
    number,
    submittedAt,
    version,
    helpOf = version,
    isNewVersion,
    correction,
    form,
    answers,
    code,
  } = found
  const kept = keptIn(number, { form, version: helpOf })
  const page = code ? `/reply/${code}` : `/sent/${number}`
  const then = onDay(form, dayIn(timeZone, new Date(submittedAt)))
  const written = toWritten(then, answers as Answers)
  const sent = isNewVersion ? withoutAccepted(form, written) : written
  return {
    ...kept,
    address: `${page}/change`,
    ...filesTo(code ? filesOfReply(code) : filesOfSubmission(number), { version: `${version}` }),
    isTrial: false,
    seed: number,
    change: { number, submittedAt, isNewVersion, page, sent, ...(correction && { correction }) },
    ...askingIn(found, found.language),
    read: () => {
      const draft = kept.read()
      return draft.isUntouched ? { ...draft, written: sent } : draft
    },
    send: async ({ answers: next, message }) => {
      const changed = {
        version,
        answers: next,
        language: languageToSend(form, { before: found.language }),
        ...(message && { message }),
      }
      const receipt = await (code ? sendCorrection(code, changed) : sendChange(number, changed))
      return 'status' in receipt ? receipt : { to: page, state: { change: receipt } }
    },
  }
}
