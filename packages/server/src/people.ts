import type { Database } from './database.ts'

export interface NewPerson {
  /** Who it is for the identity service. */
  subject: string
  name: string
  email: string
}

/** Keep who somebody is, as it is today. It returns its identifier here. */
export async function keepPerson(database: Database, { subject, name, email }: NewPerson): Promise<string> {
  const { rows } = await database.query<{ id: string }>(
    `insert into users (subject, name, email) values ($1, $2, $3)
    on conflict (subject) do update set name = excluded.name, email = excluded.email returning id`,
    [subject, name, email],
  )
  return rows[0]!.id
}
