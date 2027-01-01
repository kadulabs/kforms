import { byChange, byDate, byScore, type SubmissionQuery } from '@kaduforms/api'
import { usualStates } from '@kaduforms/core'

type Pile = NonNullable<SubmissionQuery['pile']>
type State = NonNullable<SubmissionQuery['state']>
const piles: Pile[] = ['pending', 'corrected', 'unreleased', 'released', 'changed']

/** What is being seen of the submissions. It is in the address, so that going back works, and it can be kept. */
export interface View extends Omit<SubmissionQuery, 'pile' | 'state'> {
  pile?: SubmissionQuery['pile'] | undefined
  state?: SubmissionQuery['state'] | undefined
  page?: number
}

/** Anybody can write an address: what is not understood is as if it was not there. */
export function readView(params: URLSearchParams): View {
  const [search, sort, order] = [params.get('search')?.trim(), params.get('sort'), params.get('order')]
  const [page, pile, state] = [Number(params.get('page')), params.get('pile'), params.get('state')]
  return {
    ...(search && { search: search.slice(0, longestSearch) }),
    ...(sort && sort !== byDate && { sort: sort.slice(0, 64) }),
    ...((order === 'asc' || order === 'desc') && { order }),
    ...(isPile(pile) && { pile }),
    ...(isState(state) && { state }),
    ...(Number.isSafeInteger(page) && page > 1 && page < 2 ** 31 && { page }),
  }
}
export const longestSearch = 200
const isPile = (value: string | null): value is Pile => piles.some((pile) => pile === value)
const isState = (value: string | null): value is State => usualStates.some((state) => state === value)

/** With its `?`, or nothing if it is what is seen at the beginning. */
export function writeView({ search, sort, order, pile, state, page }: View): string {
  const params = new URLSearchParams({
    ...(search && { search }),
    ...(sort && sort !== byDate && { sort }),
    ...(order && order !== usualOrder(sort) && { order }),
    ...(pile && { pile }),
    ...(state && { state }),
    ...(page && page > 1 && { page: `${page}` }),
  })
  return params.size > 0 ? `?${params}` : ''
}

/** Of the dates, the last ones first, and of the scores, the best ones. In the other columns, from the smallest one. */
export const usualOrder = (sort: string | undefined = byDate) =>
  [byDate, byChange, byScore].includes(sort) ? 'desc' : 'asc'

/** What is seen after pressing the title of a column: if it is already the one that says the order, the other way round. */
export function sortedBy(
  { search, sort = byDate, order = usualOrder(sort), pile, state }: View,
  column: string,
): View {
  const next = column === sort ? (order === 'asc' ? 'desc' : 'asc') : usualOrder(column)
  return {
    ...(search && { search }),
    ...(column !== byDate && { sort: column }),
    ...(next !== usualOrder(column) && { order: next }),
    ...(pile && { pile }),
    ...(state && { state }),
  }
}
