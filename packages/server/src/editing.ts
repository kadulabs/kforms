import { type Form, isSlug, slugFrom } from '@kforms/core'
import { type Database, inTransaction } from './database.ts'

// What who creates a form does with it, until it is published.

export interface Draft {
  id: string
  form: Form
  revision: number
  savedAt: Date
}
export type SavedDraft = Omit<Draft, 'id' | 'form'>

/** What PostgreSQL does not accept inside a text goes away. Nobody writes it, but it can come from a file. */
const asJson = (form: Form) =>
  JSON.stringify(form, (_name, value: unknown) =>
    typeof value === 'string' ? value.toWellFormed().replaceAll('\0', '') : value,
  )

/** A form that nobody can answer yet. It returns its address, that comes from its title. */
export async function createForm(database: Database, form: Form, ownerId: string): Promise<string> {
  const proposed = slugFrom(form.title)
  for (let number = 1; ; number++) {
    const slug = number === 1 ? proposed : `${proposed}-${number}`
    if (isSlug(slug) && (await addForm(database, slug, form, ownerId))) return slug
  }
}

/** All in one sentence, so that it is done whole or not at all. It returns false if somebody already has the address. */
async function addForm(database: Database, slug: string, form: Form, ownerId?: string): Promise<boolean> {
  const { rowCount } = await database.query(
    `with address as (
      insert into form_addresses (slug, form_id) values ($1, uuidv7()) on conflict do nothing returning *
    ), form as (
      insert into forms (id, slug, draft) select form_id, slug, $2 from address returning id
    ), owner as (
      insert into form_members (form_id, user_id, role) select id, $3, 'owner' from form where $3::uuid is not null
    )
    select from address`,
    [slug, asJson(form), ownerId],
  )
  return rowCount === 1
}

export async function readDraft(database: Database, formId: string): Promise<Draft> {
  const { rows } = await database.query<Draft>(
    `select id, draft as form, draft_revision as revision, draft_saved_at as "savedAt" from forms where id = $1`,
    [formId],
  )
  return rows[0]!
}

/** Nothing if it was not made from the last revision: somebody would lose what is there. */
export async function saveDraft(
  database: Database,
  formId: string,
  form: Form,
  revision: number,
): Promise<SavedDraft | undefined> {
  const definition = asJson(form)
  const saved = await database.query<SavedDraft>(
    `update forms set draft = $2, draft_revision = draft_revision + 1, draft_saved_at = now()
    where id = $1 and draft_revision = $3
    returning draft_revision as revision, draft_saved_at as "savedAt"`,
    [formId, definition, revision],
  )
  if (saved.rows[0]) return saved.rows[0]
  // It could be the same thing again, because the answer did not arrive.
  const same = await database.query<SavedDraft>(
    `select draft_revision as revision, draft_saved_at as "savedAt" from forms where id = $1 and draft = $2`,
    [formId, definition],
  )
  return same.rows[0]
}

/** The ones that it had while it was published still arrive to it. It returns false if the address is of another form. */
export async function changeAddress(database: Database, formId: string, slug: string): Promise<boolean> {
  return inTransaction(database, async (connection) => {
    await connection.query(
      'insert into form_addresses (slug, form_id) values ($2, $1) on conflict do nothing',
      [formId, slug],
    )
    const { rowCount } = await connection.query(
      `update forms set slug = $2
      where id = $1 and exists (select from form_addresses where form_id = $1 and slug = $2)`,
      [formId, slug],
    )
    if (rowCount === 0) return false
    await connection.query(
      `delete from form_addresses using forms
      where form_id = $1 and id = $1 and published_version is null and form_addresses.slug <> forms.slug`,
      [formId],
    )
    return true
  })
}

/** Create it if it is not there, and publish it. If it says the same as the one that is published, there is no other version. */
export async function publishForm(
  database: Database,
  slug: string,
  form: Form,
  ownerId?: string,
): Promise<number> {
  await addForm(database, slug, form, ownerId)
  const definition = asJson(form)
  return inTransaction(database, async (connection) => {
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
    await connection.query(
      `update forms
      set published_version = $2, draft = $3, draft_revision = draft_revision + 1, draft_saved_at = now()
      where id = $1`,
      [id, next, definition],
    )
    return next
  })
}
