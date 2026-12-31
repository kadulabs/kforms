import { replace } from 'react-router'
import { invitationCodes } from './kept.ts'

/**
 * The link of who has been invited has something that is only of that person: `/jornadas?i=8KQ4-TM2P-XW3D`. It is kept in the tab
 * and it goes away from the address, so that who copies it to somebody else does not give it too.
 */
export function takeInvitation({ url }: Pick<Request, 'url'>, slug: string): void {
  const { pathname, searchParams } = new URL(url)
  const code = searchParams.get('i')
  if (code === null) return
  if (code) invitationCodes.keep(slug, code)
  searchParams.delete('i')
  // oxlint-disable-next-line typescript/only-throw-error -- It is how a page is left before it is seen.
  throw replace(`${pathname}${searchParams.size > 0 ? `?${searchParams}` : ''}`)
}
