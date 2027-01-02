import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Pool, type PoolClient } from 'pg'

export type Database = Pool
/** To do something alone, or inside a transaction. */
export type Connection = Pick<PoolClient, 'query'>

/** It connects when somebody asks for something. */
export function openDatabase(url: string, onError: (error: Error) => void): Database {
  const database = new Pool({
    connectionString: url,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
    // To compile a query takes longer than any of these ones without compiling.
    options: '-c jit=off',
  })
  // A connection that nobody is using was cut. The next request opens another one.
  database.on('error', onError)
  return database
}

/** All or nothing. */
export async function inTransaction<Result>(
  database: Database,
  run: (connection: Connection) => Promise<Result>,
): Promise<Result> {
  const connection = await database.connect()
  try {
    await connection.query('begin')
    const result = await run(connection)
    await connection.query('commit')
    connection.release()
    return result
  } catch (error) {
    // It is not used again: to close it also undoes what was half done.
    connection.release(true)
    throw error
  }
}

/** To delete a lot: the files of a whole form take longer than what somebody waits for. Only until the transaction ends. */
export const withoutHurry = (connection: Connection) => connection.query('set local statement_timeout = 0')

const migrations = fileURLToPath(new URL('../migrations', import.meta.url))
/** Any number, as long as nobody else uses it in this database. */
const migrationLock = 5_367_401

/** Run the files of the directory that have not been run yet, in the order of their names. */
export async function migrate(database: Database, directory = migrations): Promise<string[]> {
  return inTransaction(database, async (connection) => {
    // If two servers start at the same time, the second one waits, and finds it done.
    await connection.query('select pg_advisory_xact_lock($1)', [migrationLock])
    await connection.query(
      'create table if not exists migrations (name text primary key, run_at timestamptz not null default now())',
    )
    const { rows } = await connection.query<{ name: string }>('select name from migrations')
    const done = new Set(rows.map(({ name }) => name))
    const pending = readdirSync(directory)
      .filter((name) => name.endsWith('.sql') && !done.has(name))
      .toSorted()
    for (const name of pending) {
      await connection.query(readFileSync(join(directory, name), 'utf8'))
      await connection.query('insert into migrations (name) values ($1)', [name])
    }
    return pending
  })
}
