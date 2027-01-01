import type { Database } from './database.ts'
import { claimDeliveries } from './deliveries.ts'
import { acceptInvitations } from './sharing.ts'

export interface NewPerson {
  /** Who it is for the identity service. */
  subject: string
  name: string
  email: string
  /** Somebody has checked that the address is its own. */
  isEmailVerified: boolean
  /** The ones that it is in, in the identity service. */
  groups: string[]
}

/** Keep who somebody is, as it is today, and give it what was waiting for it. It returns its identifier here. */
export async function keepPerson(
  database: Database,
  { subject, name, email, isEmailVerified, groups }: NewPerson,
): Promise<string> {
  const { rows } = await database.query<{ id: string }>(
    `insert into users (subject, name, email, is_email_verified, groups) values ($1, $2, $3, $4, $5)
    on conflict (subject) do update
    set name = excluded.name, email = excluded.email, is_email_verified = excluded.is_email_verified,
      groups = excluded.groups
    returning id`,
    [subject, name, email, isEmailVerified, groups],
  )
  const { id } = rows[0]!
  if (isEmailVerified) {
    await acceptInvitations(database, id, email)
    await claimDeliveries(database, id, email)
  }
  return id
}

/** The address of somebody, if the identity service has checked that it is its own. */
export async function verifiedEmail(database: Database, personId: string): Promise<string | undefined> {
  const { rows } = await database.query<{ email: string }>(
    'select email from users where id = $1 and is_email_verified',
    [personId],
  )
  return rows[0]?.email
}
