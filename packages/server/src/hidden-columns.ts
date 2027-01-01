import type { Database } from './database.ts'

interface Whose {
  formId: string
  personId: string
}

/** The columns of the table of submissions that a person does not want to see. */
export async function hiddenColumnsOf(database: Database, { formId, personId }: Whose): Promise<string[]> {
  const { rows } = await database.query<{ columns: string[] }>(
    'select columns from hidden_columns where form_id = $1 and user_id = $2',
    [formId, personId],
  )
  return rows[0]?.columns ?? []
}

/** All of them, each time: none is to see the whole table. */
export async function hideColumns(
  database: Database,
  { formId, personId }: Whose,
  columns: string[],
): Promise<void> {
  await database.query(
    columns.length > 0
      ? `insert into hidden_columns (form_id, user_id, columns) values ($1, $2, $3)
        on conflict (form_id, user_id) do update set columns = excluded.columns`
      : 'delete from hidden_columns where form_id = $1 and user_id = $2',
    columns.length > 0 ? [formId, personId, columns] : [formId, personId],
  )
}
