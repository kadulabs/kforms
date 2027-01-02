import { type Form, isSlug, slugFrom, touchedIn } from '@kaduforms/core'
import { randomInt } from 'node:crypto'
import { type Connection, type Database, inTransaction } from './database.ts'

// What who creates a form does with it, until it is published.

export interface Draft {
  id: string
  form: Form
  revision: number
  savedAt: Date
}
export type SavedDraft = Omit<Draft, 'id' | 'form'>

/** What PostgreSQL does not accept inside a text goes away. Nobody writes it, but it can come from a file. */
export const asJson = (form: Form) =>
  JSON.stringify(form, (_name, value: unknown) =>
    typeof value === 'string' ? value.toWellFormed().replaceAll('\0', '') : value,
  )

/** A form that nobody can answer yet. It returns its address, that comes from its title. */
export async function createForm(
  database: Connection,
  form: Form,
  ownerId: string,
  isDelivered = false,
): Promise<string> {
  const proposed = slugFrom(form.title)
  for (let number = 1; ; number++) {
    const slug = number === 1 ? proposed : `${proposed}-${number}`
    if (isSlug(slug) && (await addForm(database, slug, form, ownerId, isDelivered))) return slug
  }
}

/** All in one sentence, so that it is done whole or not at all. It returns false if somebody already has the address. */
export async function addForm(
  database: Connection,
  slug: string,
  form: Form,
  ownerId?: string,
  isDelivered = false,
): Promise<boolean> {
  const { rowCount } = await database.query(
    `with address as (
      insert into form_addresses (slug, form_id) values ($1, uuidv7()) on conflict do nothing returning *
    ), form as (
      insert into forms (id, slug, draft, is_delivered) select form_id, slug, $2, $4 from address returning id
    ), owner as (
      insert into form_members (form_id, user_id, role) select id, $3, 'owner' from form where $3::uuid is not null
    )
    select from address`,
    [slug, asJson(form), ownerId, isDelivered],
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
  personId: string,
): Promise<SavedDraft | undefined> {
  const definition = asJson(form)
  return inTransaction(database, async (connection) => {
    const last = await connection.query<Omit<Draft, 'id'> & { isSame: boolean }>(
      `select draft as form, draft_revision as revision, draft_saved_at as "savedAt", draft = $2 as "isSame"
      from forms where id = $1 for update`,
      [formId, definition],
    )
    const { form: before, isSame, ...kept } = last.rows[0]!
    // It can be the same thing again, because the answer did not arrive.
    if (isSame) return kept
    if (kept.revision !== revision) return undefined
    return replaceDraft(connection, formId, { before, form, personId })
  })
}

/** Another revision, with who has changed each part. */
export async function replaceDraft(
  connection: Connection,
  formId: string,
  /** Without anybody, what is changed is already published. */
  { before, form, personId }: { before: Form; form: Form; personId?: string },
): Promise<SavedDraft> {
  const saved = await connection.query<SavedDraft>(
    `update forms set draft = $2, draft_revision = draft_revision + 1, draft_saved_at = now()
    where id = $1 returning draft_revision as revision, draft_saved_at as "savedAt"`,
    [formId, asJson(form)],
  )
  if (!personId) return saved.rows[0]!
  await connection.query(
    `insert into draft_authors (form_id, part, user_id, revision) select $1, unnest($2::text[]), $3, $4
    on conflict (form_id, part, user_id) do update set revision = excluded.revision`,
    [formId, touchedIn(before, form), personId, saved.rows[0]!.revision],
  )
  return saved.rows[0]!
}

/** Somebody that has changed a part of the draft since it was published, or since there is one. */
export interface DraftAuthor {
  /** As `touchedIn` says it. */
  part: string
  name: string
  email: string
  isYou: boolean
  /** The last one in which they changed it. */
  revision: number
}

/** For who asks, that is `personId`. First, who has done it last. */
export async function draftAuthors(
  database: Database,
  formId: string,
  personId: string,
): Promise<DraftAuthor[]> {
  const { rows } = await database.query<DraftAuthor>(
    `select part, name, email, user_id = $2 as "isYou", revision
    from draft_authors join users on users.id = user_id where form_id = $1 order by revision desc, part, name`,
    [formId, personId],
  )
  return rows
}

/** Without vowels, so that it is never a word, and without what is mistaken for another letter in a poster. */
const shortLetters = '23456789bcdfghjkmnpqrstvwxz'
/** So many that nobody finds the ones of others by trying, and still they can be dictated. */
const newShort = () => Array.from({ length: 7 }, () => shortLetters[randomInt(shortLetters.length)]).join('')

/** The same one each time that it is asked for. Nothing if the form is not published yet: nobody could open it. */
export async function shortAddress(database: Database, formId: string): Promise<string | undefined> {
  return inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{ short: string | null }>(
      'select short from forms where id = $1 and published_version is not null for update',
      [formId],
    )
    if (!rows[0]) return undefined
    if (rows[0].short) return rows[0].short
    for (;;) {
      const short = newShort()
      const { rowCount } = await connection.query(
        `with address as (
          insert into form_addresses (slug, form_id) values ($2, $1) on conflict do nothing returning slug
        )
        update forms set short = address.slug from address where id = $1`,
        [formId, short],
      )
      if (rowCount === 1) return short
    }
  })
}

/**
 * The ones that it had while it was published still arrive to it, and the one that somebody else is editing with now. It returns
 * false if the address is of another form.
 */
export async function changeAddress(
  database: Database,
  formId: string,
  slug: string,
  personId: string,
): Promise<boolean> {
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
      where form_id = $1 and id = $1 and published_version is null and form_addresses.slug <> forms.slug
        and not exists (select from editing_now where editing_now.form_id = $1 and user_id <> $2 and until > now())`,
      [formId, personId],
    )
    return true
  })
}
