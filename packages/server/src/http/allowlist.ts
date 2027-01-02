import type { Allowlist, NewAllowed } from '@kaduforms/api'
import { readEmail } from '@kaduforms/core'
import { groupsToAllow, listAllowed } from '../allowlist.ts'
import type { Database } from '../database.ts'

const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

/** First the groups, and then the people. */
export async function allowlistOf(
  database: Database,
  id: string,
  kind?: 'form' | 'section',
): Promise<Allowlist> {
  const [allowed, groups] = await Promise.all([
    listAllowed(database, id, kind),
    groupsToAllow(database, id, kind),
  ])
  return {
    allowed: allowed
      .toSorted(
        (a, b) =>
          Number(a.email !== null) - Number(b.email !== null) ||
          alphabet.compare(a.name ?? a.email!, b.name ?? b.email!),
      )
      .map(({ name, email, ...one }) => ({
        ...one,
        ...(name !== null && { name }),
        ...(email !== null && { email }),
      })),
    groups: groups.toSorted(alphabet.compare),
  }
}

/** What is going to be added to a list, or what is wrong with it. */
export function readAllowed(added: NewAllowed) {
  const emails = (added.emails ?? []).map(readEmail)
  const group = added.group?.trim()
  if (emails.includes(undefined)) return { error: 'not_an_email' }
  if (group === '') return { error: 'not_a_group' }
  return { added: { emails: emails as string[], ...(group && { group }) } }
}
