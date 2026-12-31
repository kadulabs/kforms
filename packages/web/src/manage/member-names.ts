import type { Member, Remaining } from '@kaduforms/api'
import { messages } from '../messages.ts'

/** Somebody that has not entered yet has no name. */
export const nameOf = ({ name, email }: Pick<Member, 'name' | 'email'>) => name ?? email!
export const isGroup = ({ email }: Pick<Member, 'email'>) => email === undefined

/** How somebody that is no longer in the list still can enter. */
export const waysOf = ({ groups, isForEveryone }: Remaining) => [
  ...groups,
  ...(isForEveryone ? [messages.members.everyoneIsIn] : []),
]
