import type { Database } from './database.ts'
import { acceptInvitations } from './sharing.ts'

export interface NewPerson {
  /** Who it is for the identity service. */
  subject: string
  name: string
  email: string
  /** Somebody has checked that the address is its own. */
  isEmailVerified: boolean
}

/** Keep who somebody is, as it is today, and give it what was waiting for it. It returns its identifier here. */
export async function keepPerson(
  database: Database,
  { subject, name, email, isEmailVerified }: NewPerson,
): Promise<string> {
  const { rows } = await database.query<{ id: string }>(
    `insert into users (subject, name, email, is_email_verified) values ($1, $2, $3, $4)
    on conflict (subject) do update
    set name = excluded.name, email = excluded.email, is_email_verified = excluded.is_email_verified
    returning id`,
    [subject, name, email, isEmailVerified],
  )
  const { id } = rows[0]!
  if (isEmailVerified) await acceptInvitations(database, id, email)
  return id
}
