import { byChange, byDate, type SubmissionQuery } from '@kforms/api'

/** What is being seen of the submissions. It is in the address, so that going back works, and it can be kept. */
export interface View extends SubmissionQuery {
  page?: number
}

/** Anybody can write an address: what is not understood is as if it was not there. */
export function readView(params: URLSearchParams): View {
  const [search, sort, order] = [params.get('search')?.trim(), params.get('sort'), params.get('order')]
  const page = Number(params.get('page'))
  return {
    ...(search && { search: search.slice(0, longestSearch) }),
    ...(sort && sort !== byDate && { sort: sort.slice(0, 64) }),
    ...((order === 'asc' || order === 'desc') && { order }),
    ...(Number.isSafeInteger(page) && page > 1 && page < 2 ** 31 && { page }),
  }
}
export const longestSearch = 200

/** With its `?`, or nothing if it is what is seen at the beginning. */
export function writeView({ search, sort, order, page }: View): string {
  const params = new URLSearchParams({
    ...(search && { search }),
    ...(sort && sort !== byDate && { sort }),
    ...(order && order !== usualOrder(sort) && { order }),
    ...(page && page > 1 && { page: `${page}` }),
  })
  return params.size > 0 ? `?${params}` : ''
}

/** Of the dates, the last ones first. In the other columns, from the smallest one. */
export const usualOrder = (sort: string | undefined = byDate) =>
  sort === byDate || sort === byChange ? 'desc' : 'asc'

/** What is seen after pressing the title of a column: if it is already the one that says the order, the other way round. */
export function sortedBy({ search, sort = byDate, order = usualOrder(sort) }: View, column: string): View {
  const next = column === sort ? (order === 'asc' ? 'desc' : 'asc') : usualOrder(column)
  return {
    ...(search && { search }),
    ...(column !== byDate && { sort: column }),
    ...(next !== usualOrder(column) && { order: next }),
  }
}
