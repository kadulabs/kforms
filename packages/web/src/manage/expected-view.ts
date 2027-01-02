import {
  type ExpectedAnswers,
  type ExpectedOption,
  type ExpectedState,
  inChargeOfMissing,
  stateOfExpected,
} from '@kaduforms/api'
import { simplified } from '@kaduforms/core'
import { longestSearch } from '../pages/search-box.tsx'

/** What is being seen of what is awaited. It is in the address, so that going back works. */
export interface ExpectedView {
  /** If several questions say of what a submission is, and it is not the first one. */
  question?: string
  /** Without it, what is missing. */
  show?: Exclude<ExpectedState, 'missing'> | 'nobody' | 'all'
  search?: string
  page?: number
}

const shown = ['arrived', 'not-needed', 'nobody', 'all'] as const

/** Anybody can write an address: what is not understood is as if it was not there. */
export function readExpectedView(params: URLSearchParams): ExpectedView {
  const question = params.get('question')
  const show = shown.find((each) => each === params.get('show'))
  const search = params.get('search')?.trim()
  const page = Number(params.get('page'))
  return {
    ...(question && { question }),
    ...(show && { show }),
    ...(search && { search: search.slice(0, longestSearch) }),
    ...(Number.isSafeInteger(page) && page > 1 && page <= 100_000 && { page }),
  }
}

/** With its `?`, also alone: if not, it would be the same address that there is. */
export const writeExpectedView = ({ question, show, search, page }: ExpectedView): string =>
  `?${new URLSearchParams({
    ...(question && { question }),
    ...(show && { show }),
    ...(search && { search }),
    ...(page && page > 1 && { page: `${page}` }),
  })}`

/** The one that is being seen. Without it, or if it is no longer there, the first one. */
export const questionIn = (questions: ExpectedAnswers[], { question }: ExpectedView): ExpectedAnswers =>
  questions.find(({ id }) => id === question) ?? questions[0]!

/** How many there are of each one. */
export function countStates(options: ExpectedOption[]): Record<ExpectedState, number> {
  const count = (state: ExpectedState) => options.filter((each) => stateOfExpected(each) === state).length
  return { missing: count('missing'), arrived: count('arrived'), 'not-needed': count('not-needed') }
}

/** Who has to send it. */
export const emailsOf = ({ inCharge }: ExpectedOption): string[] => inCharge.map(({ email }) => email)

/** It is missing, and nobody has to send it. */
export const isOfNobody = (option: ExpectedOption) =>
  option.inCharge.length === 0 && stateOfExpected(option) === 'missing'

/** Who would receive a reminder of what is missing, and who would not. */
export function whoToRemind({ options }: ExpectedAnswers, chosen?: string[]) {
  const missing = options.filter(
    (option) => stateOfExpected(option) === 'missing' && (chosen === undefined || chosen.includes(option.id)),
  )
  const people = inChargeOfMissing(missing)
  const optedOut = people.filter(({ hasOptedOut }) => hasOptedOut).length
  const emails = people.filter(({ canBeReminded }) => canBeReminded).map(({ email }) => email)
  return {
    emails,
    /** The option of which the first one is in charge. */
    first: missing.find(({ inCharge }) => inCharge.some(({ email }) => email === emails[0]))?.id,
    /** The names of what it is about. */
    options: missing.map(({ label }) => label),
    optedOut,
    /** They have received one in the last day, or it is on its way. */
    notYet: people.length - optedOut - emails.length,
    /** How many would stay as they are, because nobody is in charge of them. */
    ofNobody: missing.filter(isOfNobody).length,
  }
}

const isShown = (option: ExpectedOption, show: ExpectedView['show'] = undefined) =>
  show === 'all' || (show === 'nobody' ? isOfNobody(option) : stateOfExpected(option) === (show ?? 'missing'))

/** The ones with the same answer to the question on which their options depend. */
export interface ExpectedGroup {
  /** Nothing for the ones that are always offered, or if they depend on nothing. */
  name: string | undefined
  /** Of all of them, and not only of the ones that are seen. */
  arrived: number
  needed: number
  options: ExpectedOption[]
}

export const pageSize = 100

/** The ones of a page, by groups, and how many there are in all the pages. */
export function findExpected(
  { options }: ExpectedAnswers,
  { show, search = '', page = 1 }: ExpectedView,
): { groups: ExpectedGroup[]; found: number; page: number; options: ExpectedOption[] } {
  const wanted = simplified(search)
  const found = options.filter(
    (option) =>
      isShown(option, show) &&
      [
        option.label,
        option.group ?? '',
        ...emailsOf(option),
        ...option.latest.flatMap(({ number, person = '' }) => [number, person]),
      ].some((each) => simplified(each).includes(wanted)),
  )
  const last = Math.max(1, Math.ceil(found.length / pageSize))
  const current = Math.min(page, last)
  const seen = found.slice((current - 1) * pageSize, current * pageSize)
  const all = Map.groupBy(options, ({ group }) => group)
  return {
    found: found.length,
    page: current,
    options: found,
    groups: [...Map.groupBy(seen, ({ group }) => group)].map(([name, own]) => {
      const { arrived, missing } = countStates(all.get(name)!)
      return { name, arrived, needed: arrived + missing, options: own }
    }),
  }
}
