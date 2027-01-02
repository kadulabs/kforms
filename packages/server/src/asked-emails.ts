import type { Connection, Database } from './database.ts'

// How many emails each person asks for in a day. They are counted apart from what they are of: if they were counted there, it would be
// enough to remove the form, or to take somebody out and put it back, to send as many as somebody wants.

/** The most people that somebody can tell in a day that they can enter in a form. The rest of them are an option of the installation. */
export const mostAccessEmails = 100

interface Asked {
  personId: string
  /** To tell somebody that it can enter in a form. They are counted apart. */
  isAccess?: boolean
  most: number
}

/** How many more people somebody can write to today, in all the forms together. */
export async function leftToday(
  database: Pick<Database, 'query'>,
  { personId, isAccess = false, most }: Asked,
): Promise<number> {
  const { rows } = await database.query<{ total: number }>(
    `select coalesce(sum(total), 0)::integer as total from asked_emails
    where asked_by = $1 and is_access = $2 and asked_at > now() - interval '1 day'`,
    [personId, isAccess],
  )
  return Math.max(0, most - rows[0]!.total)
}

/** Within the same transaction in which they are asked for. It returns false if they are more than what is left: then none of them can be. */
export async function takeEmails(connection: Connection, total: number, asked: Asked): Promise<boolean> {
  if (total === 0) return true
  const { personId, isAccess = false } = asked
  // One after another: two at the same time could be more than what there is.
  await connection.query('select from users where id = $1 for no key update', [personId])
  if (total > (await leftToday(connection, asked))) return false
  await connection.query('insert into asked_emails (asked_by, is_access, total) values ($1, $2, $3)', [
    personId,
    isAccess,
    total,
  ])
  return true
}

/** The ones that are not counted any more. */
export async function forgetAsked(database: Database): Promise<void> {
  await database.query("delete from asked_emails where asked_at < now() - interval '1 day'")
}
