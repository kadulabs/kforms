import type { Collection, NewCollection, Placement, PlacementChange } from '@kaduforms/api'
import { type Form, simplified } from '@kaduforms/core'
import { type Connection, type Database, inTransaction } from './database.ts'
import { createForm } from './editing.ts'

// The forms that somebody puts together. It is only for who does it: nobody else knows, and it lets nobody do anything.

/** As it is written, but without what is not seen. */
const readName = (written: string) => written.trim().replace(/\s+/g, ' ')

const alphabet = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

/** The forms of each parameter that $1 can enter in, with the address that they have now. */
const known = `form_access join forms on forms.id = form_access.form_id
  where form_access.user_id = $1 and trashed_at is null
    and (form_access.role > 'viewer' or published_version is not null)`

/** By their name. The forms that who asks cannot enter in any more, or that are in the trash, are not said. */
export async function listCollections(database: Connection, personId: string): Promise<Collection[]> {
  const { rows } = await database.query<Collection>(
    `with known as (select forms.id, slug from ${known})
    select collections.id, name, coalesce(array_agg(slug order by slug) filter (where slug is not null), '{}') as forms
    from collections left join (collection_forms join known on known.id = form_id) on collection_id = collections.id
    where user_id = $1 group by collections.id, name`,
    [personId],
  )
  return rows.toSorted((one, other) => alphabet.compare(one.name, other.name))
}

/** Nothing if it already has one with that name. */
export const createCollection = (
  database: Database,
  personId: string,
  { name, forms = [] }: NewCollection,
): Promise<string | undefined> =>
  inTransaction(database, async (connection) => {
    const id = await addCollection(connection, personId, name)
    if (id && forms.length > 0)
      await putInside(
        connection,
        personId,
        forms.map((form) => ({ collection: id, form })),
      )
    return id
  })

async function addCollection(
  connection: Connection,
  personId: string,
  written: string,
): Promise<string | undefined> {
  const name = readName(written)
  const { rows } = await connection.query<{ id: string }>(
    'insert into collections (user_id, name, key) values ($1, $2, $3) on conflict do nothing returning id',
    [personId, name, simplified(name)],
  )
  return rows[0]?.id
}

export async function renameCollection(
  database: Database,
  personId: string,
  id: string,
  written: string,
): Promise<'done' | 'not_found' | 'name_taken'> {
  const name = readName(written)
  try {
    const { rowCount } = await database.query(
      'update collections set name = $3, key = $4 where id = $2 and user_id = $1',
      [personId, id, name, simplified(name)],
    )
    return rowCount ? 'done' : 'not_found'
  } catch (error) {
    if ((error as { constraint?: string }).constraint === 'collections_user_id_key_key') return 'name_taken'
    throw error
  }
}

/** The forms stay where they were. It returns false if there is no such collection. */
export async function deleteCollection(database: Database, personId: string, id: string): Promise<boolean> {
  const { rowCount } = await database.query('delete from collections where id = $2 and user_id = $1', [
    personId,
    id,
  ])
  return rowCount === 1
}

const columnsOf = (placements: Placement[]) => [
  placements.map(({ collection }) => collection),
  placements.map(({ form }) => form),
]
/** What is asked for, if the collection and the form are of who asks. */
const wanted = `unnest($2::uuid[], $3::text[]) as wanted (collection, slug)
  join collections on collections.id = collection and collections.user_id = $1
  join form_addresses using (slug)`

/** It returns what has really changed, to be able to undo it: something may have been already like that. */
export async function changePlacements(
  database: Database,
  personId: string,
  { add = [], remove = [] }: PlacementChange,
): Promise<Required<PlacementChange>> {
  return inTransaction(database, async (connection) => {
    const removed = await connection.query<Placement>(
      `with gone as (
        delete from collection_forms where (collection_id, form_id) in (select collection, form_id from ${wanted})
        returning collection_id, form_id
      )
      select collection_id as collection, slug as form from gone join forms on forms.id = form_id`,
      [personId, ...columnsOf(remove)],
    )
    return { add: await putInside(connection, personId, add), remove: removed.rows }
  })
}

/** Only the ones that were not there. */
async function putInside(
  connection: Connection,
  personId: string,
  placements: Placement[],
): Promise<Placement[]> {
  const { rows } = await connection.query<Placement>(
    `with known as (select forms.id, slug from ${known}), put as (
      insert into collection_forms (collection_id, form_id)
      select distinct collection, form_id from ${wanted} join known on known.id = form_id
      on conflict do nothing returning collection_id, form_id
    )
    select collection_id as collection, slug as form from put join forms on forms.id = form_id`,
    [personId, ...columnsOf(placements)],
  )
  return rows
}

/**
 * Another one, with a draft like each one of its forms, that is of who asks. Only of the ones that it can change: what a draft
 * says is only for them.
 */
export async function copyCollection(
  database: Database,
  personId: string,
  id: string,
  name: string,
): Promise<{ id: string; copied: number; left: number } | 'not_found' | 'name_taken'> {
  return inTransaction(database, async (connection) => {
    const { rowCount } = await connection.query('select from collections where id = $2 and user_id = $1', [
      personId,
      id,
    ])
    if (!rowCount) return 'not_found'
    const copy = await addCollection(connection, personId, name)
    if (!copy) return 'name_taken'
    const { rows } = await connection.query<{ form: Form; isDelivered: boolean; mayCopy: boolean }>(
      `select draft as form, is_delivered as "isDelivered", form_access.role > 'viewer' as "mayCopy" from ${known}
        and forms.id in (select form_id from collection_forms where collection_id = $2)
      order by draft_saved_at, forms.id`,
      [personId, id],
    )
    const mine = rows.filter(({ mayCopy }) => mayCopy)
    for (const { form, isDelivered } of mine) {
      const slug = await createForm(connection, form, personId, isDelivered)
      await connection.query(
        'insert into collection_forms (collection_id, form_id) select $1, id from forms where slug = $2',
        [copy, slug],
      )
    }
    return { id: copy, copied: mine.length, left: rows.length - mine.length }
  })
}
