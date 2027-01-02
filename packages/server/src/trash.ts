import { daysInTrash } from '@kaduforms/api'
import { type Database, inTransaction, withoutHurry } from './database.ts'

// A form that its owner removes is in the trash for some days. Meanwhile nobody finds it, and its address is of nobody else.

export interface TrashedForm {
  id: string
  slug: string
  title: string
  trashedAt: Date
  /** When it is going to be deleted. */
  until: Date
  isPublished: boolean
  submissions: number
}

const submissions = '(select count(*)::integer from submissions where form_id = forms.id)'
const trashed = `select forms.id, slug, coalesce(definition, draft) ->> 'title' as title, trashed_at as "trashedAt",
    trashed_at + interval '${daysInTrash} days' as until, published_version is not null as "isPublished",
    ${submissions} as submissions
  from forms join form_access on form_id = forms.id and role = 'owner'
    left join form_versions on form_versions.form_id = forms.id and number = published_version
  where trashed_at is not null and user_id = $1`

/** It also stops receiving submissions. It returns nothing if it has any, and they have to be kept. */
export async function trashForm(
  database: Database,
  formId: string,
  { personId, keepsSubmissions }: { personId: string; keepsSubmissions: boolean },
): Promise<TrashedForm | undefined> {
  await database.query(
    `update forms set trashed_at = now(),
      closed_at = case when published_version is not null then coalesce(closed_at, now()) end
    where id = $1 and trashed_at is null and (not $2 or ${submissions} = 0)`,
    [formId, keepsSubmissions],
  )
  const { rows } = await database.query<TrashedForm>(`${trashed} and forms.id = $2`, [personId, formId])
  return rows[0]
}

/** The ones of somebody, from the last one to the first one. */
export async function listTrash(database: Database, personId: string): Promise<TrashedForm[]> {
  const { rows } = await database.query<TrashedForm>(`${trashed} order by trashed_at desc, forms.id`, [
    personId,
  ])
  return rows
}

const isOwn = `exists (select from form_access where form_id = forms.id and user_id = $2 and role = 'owner')`

/**
 * It is as it was, but closed: its owner decides when to open it. If it has just been removed and it is being undone, it is also
 * as open as it was. It returns its address.
 */
export async function restoreForm(
  database: Database,
  id: string,
  { personId, isUndone }: { personId: string; isUndone: boolean },
): Promise<string | undefined> {
  const { rows } = await database.query<{ slug: string }>(
    // If both are the same, it is the trash that closed it.
    `update forms set trashed_at = null,
      closed_at = case when $3 and closed_at = trashed_at then null else closed_at end
    where id = $1 and trashed_at is not null and ${isOwn} returning slug`,
    [id, personId, isUndone],
  )
  return rows[0]?.slug
}

/** For ever, with all that it has received. It returns false if it is not in the trash of who asks for it. */
export async function deleteTrashed(
  database: Database,
  id: string,
  { personId, keepsSubmissions }: { personId: string; keepsSubmissions: boolean },
): Promise<boolean> {
  return deleteOne(database, `id = $1 and ${isOwn} and (not $3 or ${submissions} = 0)`, [
    id,
    personId,
    keepsSubmissions,
  ])
}

/** The ones that have been there for too long, one after another. */
export async function emptyTrash(database: Database, keepsSubmissions: boolean): Promise<void> {
  const isOld = `trashed_at < now() - interval '${daysInTrash} days' and (not $1 or ${submissions} = 0)`
  while (await deleteOne(database, isOld, [keepsSubmissions]));
}

/** What belongs to a form, in an order in which nothing is left without what it needs. */
const belongings = [
  'emails',
  'next_forms',
  'editing_now',
  'draft_authors',
  'attempts',
  'submissions',
  'files',
  'respondents',
  'invitees',
  'in_charge_emails',
  'mailings',
  'form_members',
  'form_invitations',
  'form_groups',
  'form_visits',
  'hidden_columns',
  'doubts',
  'doubt_notices',
  'help_opinions',
  'not_needed',
  'in_charge',
  'collection_forms',
  'handovers',
  'access_emails',
  'form_allowlist',
  'removals',
  'reports',
  'reviews',
  'review_actions',
  'report_emails',
  'public_results',
  'saved_texts',
]

/** One of the ones in the trash. All or nothing. It returns false if there is none. */
async function deleteOne(database: Database, condition: string, values: unknown[]): Promise<boolean> {
  return inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{ id: string }>(
      `select id from forms where trashed_at is not null and ${condition} limit 1 for update skip locked`,
      values,
    )
    if (!rows[0]) return false
    const { id } = rows[0]
    await withoutHurry(connection)
    for (const table of belongings) await connection.query(`delete from ${table} where form_id = $1`, [id])
    await connection.query('delete from next_forms where next_id = $1', [id])
    // A form needs its address and its version, and they need it: they go away together.
    await connection.query(
      `with addresses as (delete from form_addresses where form_id = $1),
        versions as (delete from form_versions where form_id = $1)
      delete from forms where id = $1`,
      [id],
    )
    return true
  })
}
