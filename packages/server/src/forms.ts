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

export interface ManagedForm {
  slug: string
  title: string
  submissions: number
  lastSubmissionAt: Date | null
  isOwn: boolean
  /** The name of who has created it. */
  owner: string
}

export interface Membership {
  formId: string
  /** The owner created it. A viewer can see its submissions. */
  role: 'owner' | 'viewer'
}

/** What somebody can do with a form. Nothing if it does not exist, or is not its own nor shared with it. */
export async function findMembership(
  database: Database,
  slug: string,
  personId: string,
): Promise<Membership | undefined> {
  const { rows } = await database.query<Membership>(
    `select form_id as "formId", role from form_members join forms on forms.id = form_id
    where slug = $1 and user_id = $2`,
    [slug, personId],
  )
  return rows[0]
}

/** The ones that somebody has created or can see, or only one. First, the ones that have received something later. */
export async function listFormsOf(
  database: Database,
  personId: string,
  slug?: string,
): Promise<ManagedForm[]> {
  const { rows } = await database.query<ManagedForm>(
    `select slug, definition ->> 'title' as title, submissions, "lastSubmissionAt",
      member.role = 'owner' as "isOwn", users.name as owner
    from form_members member
      join forms on forms.id = member.form_id
      join form_versions on form_versions.form_id = forms.id and number = published_version
      join form_members ownership on ownership.form_id = forms.id and ownership.role = 'owner'
      join users on users.id = ownership.user_id
      cross join lateral (
        select count(*)::integer as submissions, max(submitted_at) as "lastSubmissionAt"
        from submissions where submissions.form_id = forms.id
      ) received
    where member.user_id = $1 and slug = coalesce($2, slug)
    order by "lastSubmissionAt" desc nulls last, forms.id desc`,
    [personId, slug],
  )
  return rows
}

/** A form that is the same as the one that is published does not create another version. */
export async function publishForm(
  database: Database,
  slug: string,
  form: Form,
  ownerId?: string,
): Promise<number> {
  const definition = JSON.stringify(form)
  return inTransaction(database, async (connection) => {
    const created = await connection.query<{ id: string }>(
      'insert into forms (slug) values ($1) on conflict do nothing returning id',
      [slug],
    )
    if (created.rows[0] && ownerId)
      await connection.query(`insert into form_members (form_id, user_id, role) values ($1, $2, 'owner')`, [
        created.rows[0].id,
        ownerId,
      ])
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
