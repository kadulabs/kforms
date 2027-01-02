import type { InviteeQuery, InviteeState } from '@kaduforms/api'
import { longestSearch } from '../pages/search-box.tsx'

/** In the order in which they are counted. The first ones are only of a form that is not anonymous, or only of one that is. */
export const inviteeStates = [
  'answered',
  'unanswered',
  'sent',
  'failed',
  'opted_out',
  'waiting',
] as const satisfies InviteeState[]

/** What is being seen of who has been invited, that is in the address. What is not understood is as if it was not there. */
export function readInviteeView(params: URLSearchParams): InviteeQuery {
  const search = params.get('search')?.trim()
  const state = inviteeStates.find((each) => each === params.get('state'))
  const page = Number(params.get('page'))
  return {
    ...(state && { state }),
    ...(search && { search: search.slice(0, longestSearch) }),
    ...(Number.isSafeInteger(page) && page > 1 && page <= 100_000 && { page }),
  }
}

/** With its `?`, or nothing if they are all of them. */
export function writeInviteeView({ state, search, page }: InviteeQuery): string {
  const params = new URLSearchParams({
    ...(state && { state }),
    ...(search && { search }),
    ...(page && page > 1 && { page: `${page}` }),
  })
  return params.size > 0 ? `?${params}` : ''
}
