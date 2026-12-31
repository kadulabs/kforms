import type { Form } from '@kforms/core'
import { type Database, inTransaction } from './database.ts'

export interface FormVersion {
  formId: string
  version: number
  form: Form
}

/** What is read in a list, in no special order. */
export async function listForms(database: Database) {
  const { rows } = await database.query<{ slug: string; title: string; summary: string | null }>(`
    select slug, definition ->> 'title' as title, definition ->> 'summary' as summary
    from forms join form_versions on form_id = forms.id and number = published_version`)
  return rows.map(({ slug, title, summary }) => ({ slug, title, ...(summary !== null && { summary }) }))
}

/** The version that is published now, or another one that was. Nothing if there is no such form. */
export async function findForm(
  database: Database,
  slug: string,
  version?: number,
): Promise<FormVersion | undefined> {
  const { rows } = await database.query<FormVersion>(
    `select form_id as "formId", number as version, definition as form
    from forms join form_versions on form_id = forms.id and number = coalesce($2, published_version)
    where slug = $1 and published_version is not null`,
    [slug, version],
  )
  return rows[0]
}

/** A form that is the same as the one that is published does not create another version. */
export async function publishForm(database: Database, slug: string, form: Form): Promise<number> {
  const definition = JSON.stringify(form)
  return inTransaction(database, async (connection) => {
    await connection.query('insert into forms (slug) values ($1) on conflict do nothing', [slug])
    const { rows } = await connection.query<{ id: string; version: number | null }>(
      'select id, published_version as version from forms where slug = $1 for update',
      [slug],
    )
    const { id, version } = rows[0]!
    const same = await connection.query(
      'select from form_versions where form_id = $1 and number = $2 and definition = $3',
      [id, version, definition],
    )
    if (version !== null && same.rowCount) return version
    const next = (version ?? 0) + 1
    await connection.query('insert into form_versions (form_id, number, definition) values ($1, $2, $3)', [
      id,
      next,
      definition,
    ])
    await connection.query('update forms set published_version = $2 where id = $1', [id, next])
    return next
  })
}
