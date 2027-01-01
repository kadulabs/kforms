import { mostRemovals } from '@kaduforms/api'
import { type Connection, type Database, inTransaction, withoutHurry } from './database.ts'

// To remove submissions is forever: only who has done it, and when, is kept.

export interface Removal {
  removedAt: Date
  /** When it was only one. */
  number: string | null
  total: number
  /** The name of who did it. */
  by: string
}

/** Remove one. It returns false if there is no such number. */
export async function removeSubmission(
  database: Database,
  formId: string,
  { number, personId }: { number: string; personId: string },
): Promise<boolean> {
  return inTransaction(database, async (connection) => {
    // Its files, and the copy that has not been sent, go with it.
    const { rows } = await connection.query<{ sender: string | null }>(
      'delete from submissions where form_id = $1 and number = $2 returning person_id as sender',
      [formId, number],
    )
    if (!rows[0]) return false
    // Who sent it can answer again. If it was anonymous, it is not known who it was.
    await connection.query(
      `delete from respondents where form_id = $1 and user_id = $2
        and not exists (select from submissions where form_id = $1 and person_id = $2 and state is distinct from 'withdrawn')`,
      [formId, rows[0].sender],
    )
    await writeDown(connection, formId, { personId, number, total: 1 })
    return true
  })
}

/**
 * Remove all of them, if there are as many as who asks for it has been told. It returns false if there are not. The ones that
 * arrive meanwhile stay.
 */
export async function removeSubmissions(
  database: Database,
  formId: string,
  { total, personId }: { total: number; personId: string },
): Promise<boolean> {
  return inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{ id: string }>('select id from submissions where form_id = $1', [
      formId,
    ])
    if (total === 0 || rows.length !== total) return false
    await withoutHurry(connection)
    const { rowCount } = await connection.query('delete from submissions where id = any($1)', [
      rows.map(({ id }) => id),
    ])
    // Somebody else has done it at the same time.
    if (!rowCount) return false
    await connection.query(
      `delete from respondents where form_id = $1
        and not exists (select from submissions where form_id = $1 and person_id = user_id and state is distinct from 'withdrawn')`,
      [formId],
    )
    await writeDown(connection, formId, { personId, number: null, total: rowCount })
    return true
  })
}

async function writeDown(
  connection: Connection,
  formId: string,
  { personId, number, total }: { personId: string; number: string | null; total: number },
): Promise<void> {
  await connection.query('insert into removals (form_id, user_id, number, total) values ($1, $2, $3, $4)', [
    formId,
    personId,
    number,
    total,
  ])
  // Nobody is told that something new has arrived if it is no longer there.
  await connection.query(
    `update notices set pending = least(pending, there), changes = least(changes, there)
    from (select count(*)::integer as there from submissions where form_id = $1) counted where form_id = $1`,
    [formId],
  )
}

/** The last ones first. */
export async function listRemovals(database: Database, formId: string): Promise<Removal[]> {
  const { rows } = await database.query<Removal>(
    `select removed_at as "removedAt", number, total, name as by
    from removals join users on users.id = user_id where form_id = $1 order by removals.id desc limit $2`,
    [formId, mostRemovals],
  )
  return rows
}

/** The ones of what has been sent, that go with it. */
export async function hasFiles(database: Database, formId: string): Promise<boolean> {
  const { rowCount } = await database.query(
    `select from submissions join files on submission_id = submissions.id
    where submissions.form_id = $1 limit 1`,
    [formId],
  )
  return rowCount === 1
}
