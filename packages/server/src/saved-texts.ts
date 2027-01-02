import { mostSavedTexts, type NewSavedText, type SavedText } from '@kaduforms/api'
import { type Database, inTransaction } from './database.ts'

// What who reviews a form writes again and again. All the ones who review it can use it.

interface Who {
  personId: string
  /** It can change the ones of the others. */
  canEdit: boolean
}

/** By name. */
export async function listSavedTexts(
  database: Database,
  formId: string,
  { personId, canEdit }: Who,
): Promise<SavedText[]> {
  const { rows } = await database.query<Omit<SavedText, 'isYours'> & { isYours: boolean | null }>(
    `select id, name, text, written_by = $2 or $3 as "isYours" from saved_texts where form_id = $1 order by lower(name)`,
    [formId, personId, canEdit],
  )
  return rows.map(({ isYours, ...saved }) => ({ ...saved, ...(isYours && { isYours }) }))
}

/** Keep one. If there is already one with that name, it is changed: only by who wrote it, or by who can edit the form. */
export async function saveText(
  database: Database,
  formId: string,
  { name, text }: NewSavedText,
  { personId, canEdit }: Who,
): Promise<'taken' | 'too_many' | undefined> {
  return inTransaction(database, async (connection) => {
    // One after another: two people could go over the limit.
    await connection.query('select from forms where id = $1 for update', [formId])
    const { rows } = await connection.query<{ total: number; isNew: boolean; isYours: boolean }>(
      `select count(*)::integer as total, count(*) filter (where lower(name) = lower($2)) = 0 as "isNew",
        $4 or count(*) filter (where lower(name) = lower($2) and written_by = $3) > 0 as "isYours"
      from saved_texts where form_id = $1`,
      [formId, name.trim(), personId, canEdit],
    )
    const { total, isNew, isYours } = rows[0]!
    if (!isNew && !isYours) return 'taken'
    if (isNew && total >= mostSavedTexts) return 'too_many'
    await connection.query(
      `insert into saved_texts (form_id, name, text, written_by) values ($1, $2, $3, $4)
      on conflict (form_id, lower(name)) do update set name = excluded.name, text = excluded.text, written_by = excluded.written_by`,
      [formId, name.trim(), text.trim(), personId],
    )
    return undefined
  })
}

/** It returns whether there was one that it could remove. */
export async function removeSavedText(
  database: Database,
  formId: string,
  id: string,
  { personId, canEdit }: Who,
): Promise<boolean> {
  const { rowCount } = await database.query(
    'delete from saved_texts where form_id = $1 and id = $2 and (written_by = $3 or $4)',
    [formId, id, personId, canEdit],
  )
  return rowCount === 1
}
