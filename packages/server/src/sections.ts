import type {
  FormInSection,
  ListedSection,
  Section,
  SectionChange,
  SectionChoices,
  SectionPage,
} from '@kaduforms/api'
import { isSlug, simplified, slugFrom } from '@kaduforms/core'
import { isInList } from './allowlist.ts'
import { type Connection, type Database, inTransaction } from './database.ts'
import { listForms, state } from './forms.ts'

// The parts of the home page. Who runs the installation makes them, and who can change a form puts it in one of them.

const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

/** As it is written, but without what is not seen. */
const readName = (written: string) => written.trim().replace(/\s+/g, ' ')

interface Row {
  id: string
  slug: string
  name: string
  summary: string | null
  contact: string | null
}

const toSection = ({ slug, name, summary, contact }: Omit<Row, 'id'>): Section => ({
  slug,
  name,
  ...(summary !== null && { summary }),
  ...(contact !== null && { contact }),
})

/** The forms of a section that who runs it sees. Nothing is said of the ones that nobody has published yet. */
const seenForms = 'trashed_at is null and published_version is not null'

export async function listSections(database: Database): Promise<ListedSection[]> {
  const { rows } = await database.query<Row & Pick<ListedSection, 'isLimited' | 'allowed' | 'forms'>>(
    `select id, slug, name, summary, contact, is_limited as "isLimited",
      (select count(*)::integer from section_allowlist where section_id = sections.id) as allowed,
      (select count(*)::integer from forms where section_id = sections.id and ${seenForms}) as forms
    from sections`,
  )
  return rows
    .toSorted((one, other) => alphabet.compare(one.name, other.name))
    .map(({ isLimited, allowed, forms, ...section }) => ({
      ...toSection(section),
      isLimited,
      allowed,
      forms,
    }))
}

/** With any of the addresses that it has had. */
export async function findSection(
  database: Database,
  slug: string,
): Promise<(Row & { isLimited: boolean }) | undefined> {
  const { rows } = await database.query<Row & { isLimited: boolean }>(
    `select id, slug, name, summary, contact, is_limited as "isLimited" from sections
    where id = (select section_id from section_addresses where slug = $1)`,
    [slug],
  )
  return rows[0]
}

/** What anybody sees of it, with the forms that who asks can open. */
export async function openSection(
  database: Database,
  slug: string,
  personId?: string,
): Promise<SectionPage | undefined> {
  const found = await findSection(database, slug)
  if (!found) return undefined
  const { forms } = await listForms(database, personId, found.id)
  return { section: toSection(found), forms: forms.map(({ section: _here, ...form }) => form) }
}

export async function formsInSection(database: Database, id: string): Promise<FormInSection[]> {
  const { rows } = await database.query<FormInSection>(
    `select slug, definition ->> 'title' as title, ${state} as state,
      (select name from form_owners where form_owners.form_id = forms.id) as owner
    from forms join form_versions on form_id = forms.id and number = published_version
    where section_id = $1 and ${seenForms}`,
    [id],
  )
  return rows.toSorted((one, other) => alphabet.compare(one.title, other.title))
}

/** It returns its address. Nothing if there is already one with that name. */
export async function createSection(database: Database, written: string): Promise<string | undefined> {
  const name = readName(written)
  const base = slugFrom(name)
  return inTransaction(database, async (connection) => {
    for (let count = 1; ; count++) {
      const slug = count === 1 ? base : `${base}-${count}`
      if (!isSlug(slug)) continue
      const added = await addSection(connection, slug, name)
      if (added !== 'address_taken') return added === 'done' ? slug : undefined
    }
  })
}

async function addSection(
  connection: Connection,
  slug: string,
  name: string,
): Promise<'done' | 'address_taken' | 'name_taken'> {
  const { rows } = await connection.query<{ isTaken: boolean }>(
    'select exists (select from section_addresses where slug = $1) as "isTaken"',
    [slug],
  )
  if (rows[0]!.isTaken) return 'address_taken'
  const { rowCount } = await connection.query(
    `with address as (
      insert into section_addresses (slug, section_id)
      select $1, uuidv7() where not exists (select from sections where key = $3)
      returning *
    )
    insert into sections (id, slug, name, key) select section_id, slug, $2, $3 from address`,
    [slug, name, simplified(name)],
  )
  return rowCount === 1 ? 'done' : 'name_taken'
}

const taken: Record<string, 'name_taken' | 'address_taken'> = {
  sections_key_key: 'name_taken',
  section_addresses_pkey: 'address_taken',
}

/** It returns why it has not been changed, if it has not. */
export async function changeSection(
  database: Database,
  id: string,
  { slug, name: written, summary, contact, isLimited }: SectionChange,
): Promise<'name_taken' | 'address_taken' | undefined> {
  const name = written === undefined ? undefined : readName(written)
  try {
    return await inTransaction(database, async (connection) => {
      if (slug !== undefined) {
        await connection.query(
          'insert into section_addresses (slug, section_id) values ($2, $1) on conflict (section_id, slug) do nothing',
          [id, slug],
        )
      }
      await connection.query(
        `update sections set slug = coalesce($2, slug), name = coalesce($3, name), key = coalesce($4, key),
          summary = case when $5::text is null then summary else nullif(trim($5), '') end,
          contact = case when $6::text is null then contact else nullif(trim($6), '') end,
          is_limited = coalesce($7, is_limited)
        where id = $1`,
        [id, slug, name, name === undefined ? undefined : simplified(name), summary, contact, isLimited],
      )
      return undefined
    })
  } catch (error) {
    const reason = taken[(error as { constraint?: string }).constraint ?? '']
    if (reason) return reason
    throw error
  }
}

/** Its forms stay as they are, and nobody arrives with its addresses. */
export async function removeSection(database: Database, id: string): Promise<void> {
  await database.query('delete from sections where id = $1', [id])
}

/** It returns false if the form is not there. */
export async function takeOut(database: Database, id: string, slug: string): Promise<boolean> {
  const { rowCount } = await database.query(
    `update forms set section_id = null
    where section_id = $1 and id = (select form_id from form_addresses where form_addresses.slug = $2)`,
    [id, slug],
  )
  return rowCount === 1
}

interface Who {
  formId: string
  personId: string
  isAdministrator: boolean
}

/** The ones where somebody can put a form, and the one where it already is. The parameters are the ones of `Who`, in order. */
const isChoice = `($3::boolean or not is_limited or ${isInList('section', 'sections.id', '$2')}
  or id = (select section_id from forms where forms.id = $1))`

export async function choicesFor(
  database: Database,
  { formId, personId, isAdministrator }: Who,
): Promise<SectionChoices['sections']> {
  const { rows } = await database.query<{ id: string; name: string }>(
    `select id, name from sections where ${isChoice}`,
    [formId, personId, isAdministrator],
  )
  return rows.toSorted((one, other) => alphabet.compare(one.name, other.name))
}

export async function mayPutIn(
  database: Database,
  sectionId: string,
  { formId, personId, isAdministrator }: Who,
): Promise<boolean> {
  const { rowCount } = await database.query(`select from sections where id = $4 and ${isChoice}`, [
    formId,
    personId,
    isAdministrator,
    sectionId,
  ])
  return rowCount === 1
}
