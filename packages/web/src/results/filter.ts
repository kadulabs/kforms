import { byPattern, onlyPattern, readOnly, writeOnly } from '@kaduforms/api'
import type { Only } from '@kaduforms/core'
import { useLocation, useNavigate, useNavigation } from 'react-router'

/** Which submissions a summary counts. It is in the address, so that going back works, and it can be kept. */
export interface Filter {
  from?: string | undefined
  to?: string | undefined
  /** All of them have to be true. */
  only: Only[]
  /** The question whose answers make the groups that are compared. */
  by?: string | undefined
  /** All the questions, although some charts have been chosen to be seen first. */
  isWhole?: boolean
}

export const isFiltering = ({ from, to, only }: Filter) => Boolean(from || to || only.length > 0)

const isOnly = (written: string) => new RegExp(onlyPattern).test(written)
const isQuestion = (written: string) => new RegExp(byPattern).test(written)
/** Such as `2027-01-31`. */
function dayOf(written: string | null): string | undefined {
  const time = /^\d{4}-\d\d-\d\d$/.test(written ?? '') ? Date.parse(written!) : Number.NaN
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(written!) ? written! : undefined
}
const most = 20

/** Anybody can write an address: what is not understood is as if it was not there. */
export const readFilter = (params: URLSearchParams): Filter => ({
  from: dayOf(params.get('from')),
  to: dayOf(params.get('to')),
  only: params.getAll('only').filter(isOnly).slice(0, most).map(readOnly),
  by: params.getAll('by').find(isQuestion),
  ...(params.get('show') === 'all' && { isWhole: true }),
})

/** With its `?`, or nothing if it counts all of them. */
export function writeFilter({ from, to, only, by, isWhole }: Filter, page = 1): string {
  const params = new URLSearchParams({
    ...(from && { from }),
    ...(to && { to }),
    ...(by && { by }),
    ...(isWhole && { show: 'all' }),
    ...(page > 1 && { page: `${page}` }),
  })
  for (const each of only) params.append('only', writeOnly(each))
  return params.size > 0 ? `?${params}` : ''
}

/** What is asked of a question, if something is. */
export const answersIn = ({ only }: Filter, question: string): string[] =>
  only.find((each) => each.question === question)?.answers ?? []

/** With those answers, or without them if they were already there. A question without any is not asked for. */
export function toggled(filter: Filter, question: string, answers: string[]): Filter {
  const before = answersIn(filter, question)
  const rest = before.filter((each) => !answers.includes(each))
  const next = answers.every((each) => before.includes(each)) ? rest : [...rest, ...answers]
  const isNew = before.length === 0
  return {
    ...filter,
    only: (isNew ? [...filter.only, { question, answers: next }] : filter.only)
      .map((each) => (each.question === question ? { question, answers: next } : each))
      .filter((each) => each.answers.length > 0),
  }
}

/**
 * The one of the page, and how to change it without going to another place of it. While it is being counted it is already the next
 * one: if not, of two things that are pressed one just after the other, the first one would be lost.
 */
export function useFilter() {
  const here = useLocation()
  const next = useNavigation().location
  const { search } = next?.pathname === here.pathname ? next : here
  const filter = readFilter(new URLSearchParams(search))
  const navigate = useNavigate()
  return {
    filter,
    look: (other: Filter) => void navigate({ search: writeFilter(other) }, { preventScrollReset: true }),
  }
}
