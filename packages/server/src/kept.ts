import { documentsOf, type Form, imagesOf } from '@kaduforms/core'
import type { Database } from './database.ts'

// What a form has that is not in its definition, that only says which one it is: its images, and the documents that it gives.

/** How long one that no form has is kept: who took it away can still think better of it. */
const daysUnused = 7
const tables = ['images', 'form_documents'] as const
type Kept = (typeof tables)[number]

/** What a form says that it has, and is not here. From now on, all the rest is needed. */
export async function missingIn(
  database: Database,
  form: Form,
): Promise<'missing_image' | 'missing_document' | undefined> {
  const images = imagesOf(form).map(({ image }) => image.sha256)
  if (!(await areHere(database, 'images', images))) return 'missing_image'
  const documents = documentsOf(form).map(({ document }) => document.sha256)
  return (await areHere(database, 'form_documents', documents)) ? undefined : 'missing_document'
}

async function areHere(database: Database, table: Kept, used: string[]): Promise<boolean> {
  const needed = new Set(used)
  if (needed.size === 0) return true
  const { rows } = await database.query<{ found: number }>(
    `with needed as (
      update ${table} set used_at = now() where sha256 = any($1) and used_at < now() - interval '1 day'
    )
    select count(*)::integer as found from ${table} where sha256 = any($1)`,
    [[...needed]],
  )
  return rows[0]!.found === needed.size
}

/** The ones that no form has, neither now nor in what it published before. */
export async function removeUnused(database: Database): Promise<void> {
  await Promise.all(tables.map((table) => removeUnusedIn(database, table)))
}

async function removeUnusedIn(database: Database, table: Kept): Promise<void> {
  const isOld = `used_at < now() - interval '${daysUnused} days'`
  // To look inside all the forms takes a while, and almost always there is no reason to do it.
  const { rowCount } = await database.query(`select from ${table} where ${isOld} limit 1`)
  if (rowCount === 0) return
  await database.query(
    `with used as (
      select jsonb_path_query(draft, '$.**.sha256') #>> '{}' as sha256 from forms
      union select jsonb_path_query(definition, '$.**.sha256') #>> '{}' from form_versions
    ), needed as (
      update ${table} set used_at = now() where ${isOld} and sha256 in (select sha256 from used)
    )
    delete from ${table} where ${isOld} and sha256 not in (select sha256 from used)`,
  )
}
