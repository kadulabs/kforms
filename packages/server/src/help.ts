import { areHelp, type Form, type HelpText, isSame, readForm, saysTheSame, withHelp } from '@kaduforms/core'
import { type Database, inTransaction } from './database.ts'
import { replaceDraft } from './editing.ts'
import { addVersion } from './publishing.ts'

interface NewHelp {
  /** The one that was published when somebody began to write. */
  version: number
  texts: HelpText[]
}

/**
 * Publish some of the help of a form, and nothing else of what there is in its draft. The draft also has it, except in what it was
 * already saying something else: then `isInDraft` is false.
 */
export async function publishHelp(
  database: Database,
  formId: string,
  { version, texts }: NewHelp,
  personId: string,
): Promise<{ version: number; isInDraft: boolean } | { refused: 'changed_elsewhere' | 'invalid_form' }> {
  return inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{ draft: Form; version: number; now: Form; seen: Form | null }>(
      `select draft, latest.number as version, latest.definition as now, seen.definition as seen
      from forms join form_versions latest on latest.form_id = forms.id and latest.number = published_version
        left join form_versions seen on seen.form_id = forms.id and seen.number = $2
      where forms.id = $1 for update of forms`,
      [formId, version],
    )
    const places = texts.map(({ place }) => place)
    const found = rows[0]
    // Somebody else can have published another thing meanwhile. Only if it is of the same text, it has to be seen again.
    if (!found?.seen || !areHelp(found.now, places)) return { refused: 'changed_elsewhere' }
    const { draft, now, seen } = found
    if (!places.every((place) => saysTheSame(seen, now, place))) return { refused: 'changed_elsewhere' }

    const read = readForm(withHelp(now, texts))
    if (!('form' in read)) return { refused: 'invalid_form' }
    const inDraft = texts.filter(({ place }) => saysTheSame(draft, now, place))
    const isInDraft = inDraft.length === texts.length
    if (isSame(read.form, now)) return { version: found.version, isInDraft }

    const form = withHelp(draft, inDraft)
    if (!isSame(form, draft)) await replaceDraft(connection, formId, { before: draft, form })
    const published = await addVersion(
      connection,
      formId,
      read.form,
      { form: now, version: found.version },
      personId,
    )
    return { version: published.version, isInDraft }
  })
}
