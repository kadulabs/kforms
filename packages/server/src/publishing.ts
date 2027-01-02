import type { PublishedVersion } from '@kaduforms/api'
import { type Form, isOnlyHelp, questionsOf, reviewForm, type Told } from '@kaduforms/core'
import { type Connection, type Database, inTransaction } from './database.ts'
import { addForm, asJson } from './editing.ts'
import type { AnswerSettings } from './forms.ts'
import { hasAnonymousInvitees } from './invitees.ts'
import { regrade } from './regrading.ts'

export interface Version {
  version: number
  publishedAt: Date
}

type Publication =
  | (Version & Pick<PublishedVersion, 'regraded'> & { isNew: boolean })
  | { refused: 'changed_elsewhere' | 'cannot_be_published' | 'no_files' }

interface ToPublish {
  personId?: string | undefined
  /** Whether something can be attached in this installation. */
  acceptsFiles?: boolean
  /** What it said then, and the version that there was. With it, that is published, also if somebody else has gone on. */
  seen?: { form: Form; version?: number | undefined } | undefined
  /** What has already been answered is corrected again with what is right now. */
  regrades?: { isTold: boolean } | undefined
  /** What is said of it to the other ones who change the form. */
  note?: string | undefined
}

/** Its draft is another version, that never changes. If it says the same as the one that is published, there is no other one. */
export async function publishDraft(
  database: Database,
  formId: string,
  /** What somebody has seen. */
  revision: number,
  { personId, acceptsFiles = true, seen, regrades, note }: ToPublish = {},
): Promise<Publication> {
  return inTransaction(database, async (connection) => {
    const { rows } = await connection.query<
      { form: Form; before: Form | null; revision: number; isSame: boolean | null } & {
        [Name in keyof Version]: Version[Name] | null
      }
    >(
      `select chosen.form, draft_revision as revision, number as version, published_at as "publishedAt",
        definition as before, definition = chosen.form as "isSame"
      from forms left join form_versions on form_id = forms.id and number = published_version,
        lateral (select case when draft_revision = $2 then draft else coalesce($3::jsonb, draft) end as form) as chosen
      where forms.id = $1 for update of forms`,
      [formId, revision, seen && asJson(seen.form)],
    )
    const { form, before, version, publishedAt, isSame, revision: last } = rows[0]!
    if (isSame) return { version: version!, publishedAt: publishedAt!, isNew: false }
    // If there is another version, what was seen could take away what is in it.
    if (last !== revision && (!seen || (seen.version ?? null) !== version))
      return { refused: 'changed_elsewhere' }
    if (reviewForm(form).length > 0) return { refused: 'cannot_be_published' }
    if (!acceptsFiles && questionsOf(form.pages).some(({ type }) => type === 'file'))
      return { refused: 'no_files' }

    const regraded =
      regrades && before && personId
        ? await regrade(connection, formId, { before, after: form }, { ...regrades, personId })
        : undefined
    const published = await addVersion(
      connection,
      formId,
      form,
      before && { form: before, version: version! },
      personId,
      note,
    )
    // What has been changed later is still to be published.
    await connection.query('delete from draft_authors where form_id = $1 and revision <= $2', [
      formId,
      revision,
    ])
    return { ...published, isNew: true, ...(regraded && { regraded }) }
  })
}

/** What is published from now on. `before` is what was there. */
export async function addVersion(
  connection: Connection,
  formId: string,
  form: Form,
  before: { form: Form; version: number } | null,
  personId: string | undefined,
  note = '',
): Promise<Version> {
  const { rows } = await connection.query<Version>(
    `insert into form_versions (form_id, number, definition, published_by, note, help_of)
    values ($1, $2::integer + 1, $4, $3, $6, case when $5::boolean then (
      select coalesce(help_of, number) from form_versions where form_id = $1 and number = $2) end)
    returning number as version, published_at as "publishedAt"`,
    [
      formId,
      before?.version ?? 0,
      personId,
      asJson(form),
      before !== null && isOnlyHelp(before.form, form),
      written(note.replaceAll('\0', '')),
    ],
  )
  const published = rows[0]!
  await connection.query('update forms set published_version = $2 where id = $1', [formId, published.version])
  return published
}

/** What is published now, to see what changes. Nothing if it is a draft. */
export async function readPublished(
  database: Database,
  formId: string,
): Promise<(Version & { form: Form }) | undefined> {
  const { rows } = await database.query<Version & { form: Form }>(
    `select number as version, published_at as "publishedAt", definition as form
    from forms join form_versions on form_id = forms.id and number = published_version where forms.id = $1`,
    [formId],
  )
  return rows[0]
}

export interface FormSettings extends Partial<AnswerSettings> {
  /** The one of the home page where it goes. Who asks has to be able to put it there. */
  section?: string | null
  /** An open one receives submissions. */
  state?: 'open' | 'closed'
  isListed?: boolean
  /** Nothing in a date is that it has none. */
  opensAt?: string | null
  closesAt?: string | null
  closedMessage?: string
  /** Only the ones that change. */
  closedMessageIn?: Record<string, string>
  /** In minutes. */
  timeLimit?: number | null
  finalMessage?: string
  finalMessageIn?: Record<string, string>
  offersAnother?: boolean
  sendsCopy?: boolean
  told?: Told
  isToldLater?: boolean
  isPractice?: boolean
}

type NotChanged = 'not_published' | 'wrong_dates' | 'told_anonymous'

/** The ones that are only kept. The rest have something to do with each other. */
const columns = {
  isListed: 'is_listed',
  section: 'section_id',
  isDelivered: 'is_delivered',
  needsAccount: 'needs_account',
  isLimited: 'is_limited',
  isAnonymous: 'is_anonymous',
  isOnce: 'is_once',
  allowsChanges: 'allows_changes',
  allowsWithdrawal: 'allows_withdrawal',
  takesDoubts: 'takes_doubts',
  closedMessage: 'closed_message',
  timeLimit: 'time_limit',
  finalMessage: 'final_message',
  offersAnother: 'offers_another',
  sendsCopy: 'sends_copy',
  told: 'told',
  isToldLater: 'is_told_later',
  isPractice: 'is_practice',
} as const
/** By language: the ones that do not come stay as they are. */
const inLanguages = { closedMessageIn: 'closed_message_in', finalMessageIn: 'final_message_in' } as const

/** A text that says nothing is not there. */
const written = (text: string) => text.trim() || null

/**
 * It returns why it has not been changed, if it has not. To open it or to close it is now, whatever its dates say. To give it a
 * date to open is to wait for it, also if it was closed.
 */
export async function changeSettings(
  database: Database,
  formId: string,
  settings: FormSettings,
): Promise<NotChanged | undefined> {
  const { state, opensAt, closesAt, needsAccount, isAnonymous } = settings
  // The emails say that nobody will know who has answered.
  if ((needsAccount === false || isAnonymous === false) && (await hasAnonymousInvitees(database, formId)))
    return 'told_anonymous'
  // It is a part of the home page: out of it, there is no section to be in.
  const all: FormSettings = settings.isListed === false ? { ...settings, section: null } : settings
  const values: unknown[] = [formId, state, opensAt !== undefined, opensAt, closesAt !== undefined, closesAt]
  const rest = Object.entries(columns).flatMap(([name, column]) => {
    const value = all[name as keyof typeof columns]
    if (value === undefined) return []
    values.push(typeof value === 'string' ? written(value) : value)
    return [`, ${column} = $${values.length}`]
  })
  for (const [name, column] of Object.entries(inLanguages)) {
    const messages = settings[name as keyof typeof inLanguages]
    if (!messages) continue
    values.push(Object.fromEntries(Object.entries(messages).map(([key, message]) => [key, written(message)])))
    rest.push(`, ${column} = jsonb_strip_nulls(${column} || $${values.length}::jsonb)`)
  }
  try {
    const { rowCount } = await database.query(
      `update forms set
        closed_at = case when $2 = 'open' or $4::timestamptz > now() then null
          when $2 = 'closed' then coalesce(closed_at, now()) else closed_at end,
        opens_at = case when $2 = 'open' and opens_at > now() then null when $3 then $4 else opens_at end,
        closes_at = case when $2 = 'open' and closes_at <= now() then null when $5 then $6 else closes_at end
        ${rest.join('')}
      where id = $1 and ($2::text is null or published_version is not null)`,
      values,
    )
    if (rowCount === 0) return 'not_published'
  } catch (error) {
    if ((error as { constraint?: string }).constraint === 'forms_dates') return 'wrong_dates'
    throw error
  }
  // Who had already answered cannot do it again. It is after, for the ones that were being sent.
  if (settings.isOnce)
    await database.query(
      `insert into respondents (form_id, user_id)
      select distinct form_id, person_id from submissions
      where form_id = $1 and person_id is not null and state is distinct from 'withdrawn'
      on conflict do nothing`,
      [formId],
    )
  return undefined
}

/** A form that somebody has written in a file: it is created if it is not there, it is published, and it is in the home page. */
export async function publishForm(
  database: Database,
  slug: string,
  form: Form,
  ownerId?: string,
): Promise<number> {
  await addForm(database, slug, form, ownerId)
  const { rows } = await database.query<{ id: string; revision: number }>(
    `update forms set draft = $2, draft_revision = draft_revision + 1, draft_saved_at = now(), is_listed = true
    where slug = $1 returning id, draft_revision as revision`,
    [slug, asJson(form)],
  )
  const { id, revision } = rows[0]!
  const result = await publishDraft(database, id, revision, { personId: ownerId })
  if ('refused' in result) throw new Error(`${slug}: ${result.refused}`)
  return result.version
}
