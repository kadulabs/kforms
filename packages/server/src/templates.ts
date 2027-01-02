import type { Form } from '@kaduforms/core'
import { newCode } from './codes.ts'
import type { Database } from './database.ts'

// A form can be shared for others to make their own copy. The copy is another form: nothing joins them afterwards.

export interface SharedTemplate {
  form: Form
  /** The name of whose it is. */
  owner: string
  /** Of its settings, the only one that its copy has: with somebody who answers it, it would be another thing. */
  isDelivered: boolean
}

/** The code of its link, that is the same one until it is cancelled. Nothing if the form is not published: there is nothing to copy. */
export async function createTemplateLink(database: Database, formId: string): Promise<string | undefined> {
  const { rows } = await database.query<{ code: string }>(
    `update forms set template_code = coalesce(template_code, $2)
    where id = $1 and published_version is not null returning template_code as code`,
    [formId, newCode()],
  )
  return rows[0]?.code
}

/** For ever: if there is another link later, it has another code. */
export async function cancelTemplateLink(database: Database, formId: string): Promise<void> {
  await database.query('update forms set template_code = null where id = $1', [formId])
}

/** What is published now, also if its owner has closed the form. The same nothing if the code has been cancelled as if it has never been one. */
export async function findTemplate(database: Database, code: string): Promise<SharedTemplate | undefined> {
  const { rows } = await database.query<SharedTemplate>(
    `select definition as form, form_owners.name as owner, is_delivered as "isDelivered"
    from forms
      join form_versions on form_versions.form_id = forms.id and number = published_version
      join form_owners on form_owners.form_id = forms.id
    where template_code = upper($1) and trashed_at is null and stopped_at is null`,
    [code],
  )
  return rows[0]
}
