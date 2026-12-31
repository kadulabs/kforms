import type { Form } from '@kforms/core'
import { isAllowed } from './allowlist.ts'
import type { Database } from './database.ts'

/** What its owner decides, apart from what it says. The rest have no effect without the first one. */
export interface AnswerSettings {
  needsAccount: boolean
  isLimited: boolean
  isAnonymous: boolean
  isOnce: boolean
}

export interface FormVersion extends AnswerSettings {
  formId: string
  /** The one that it has now: it can be found with one that it had before. */
  slug: string
  version: number
  form: Form
  /** Then nobody can answer it. */
  isClosed: boolean
}

/** The form of the first parameter, that can be an address that it had before. */
const withAddress = '(select form_id from form_addresses where slug = $1)'

/** The ones of the home page for somebody, or for who has not signed in, in no special order. */
export async function listForms(database: Database, personId?: string) {
  const { rows } = await database.query<{ slug: string; title: string; summary: string | null }>(
    `select slug, definition ->> 'title' as title, definition ->> 'summary' as summary
    from forms join form_versions on form_id = forms.id and number = published_version
    where is_listed and closed_at is null
      and (not (needs_account and is_limited) or ${isAllowed('forms.id', '$1')})`,
    [personId],
  )
  return rows.map(({ slug, title, summary }) => ({ slug, title, ...(summary !== null && { summary }) }))
}

/** The version that is published now, or another one that was. Nothing if there is no such form. */
export async function findForm(
  database: Database,
  slug: string,
  version?: number,
): Promise<FormVersion | undefined> {
  const { rows } = await database.query<FormVersion>(
    `select form_id as "formId", slug, number as version, definition as form,
      closed_at is not null as "isClosed",
      needs_account as "needsAccount", is_limited as "isLimited", is_anonymous as "isAnonymous", is_once as "isOnce"
    from forms join form_versions on form_id = forms.id and number = coalesce($2, published_version)
    where forms.id = ${withAddress} and published_version is not null`,
    [slug, version],
  )
  return rows[0]
}

export interface ManagedForm extends AnswerSettings {
  slug: string
  title: string
  /** An open one receives submissions. A draft has never been published, and only its owner knows that it exists. */
  state: 'draft' | 'open' | 'closed'
  /** Whether it is in the home page, while it is open. */
  isListed: boolean
  /** How many people and groups are in its list. */
  allowed: number
  submissions: number
  lastSubmissionAt: Date | null
  isOwn: boolean
  /** The name of who has created it. */
  owner: string
  /** How many people receive an email with each submission. */
  notified: number
}

export interface Membership {
  formId: string
  /** The owner created it. A viewer can see its submissions. */
  role: 'owner' | 'viewer'
}

const isKnown = `(form_members.role = 'owner' or published_version is not null)`

/** What somebody can do with a form. Nothing if it does not exist, or is not its own nor shared with it. */
export async function findMembership(
  database: Database,
  slug: string,
  personId: string,
): Promise<Membership | undefined> {
  const { rows } = await database.query<Membership>(
    `select form_id as "formId", role from form_members join forms on forms.id = form_id
    where form_id = ${withAddress} and user_id = $2 and ${isKnown}`,
    [slug, personId],
  )
  return rows[0]
}

/** The ones that somebody has created or can see, or only one. First, the ones that have changed or received something later. */
export async function listFormsOf(
  database: Database,
  personId: string,
  formId?: string,
): Promise<ManagedForm[]> {
  const { rows } = await database.query<ManagedForm>(
    `select slug, coalesce(definition, draft) ->> 'title' as title, submissions, "lastSubmissionAt",
      case when published_version is null then 'draft' when closed_at is null then 'open' else 'closed' end as state,
      is_listed as "isListed", needs_account as "needsAccount", is_limited as "isLimited",
      is_anonymous as "isAnonymous", is_once as "isOnce",
      (select count(*)::integer from form_allowlist where form_allowlist.form_id = forms.id) as allowed,
      form_members.role = 'owner' as "isOwn", users.name as owner,
      (select count(*)::integer from notices where notices.form_id = forms.id) as notified
    from form_members
      join forms on forms.id = form_members.form_id
      left join form_versions on form_versions.form_id = forms.id and number = published_version
      join form_members ownership on ownership.form_id = forms.id and ownership.role = 'owner'
      join users on users.id = ownership.user_id
      cross join lateral (
        select count(*)::integer as submissions, max(submitted_at) as "lastSubmissionAt"
        from submissions where submissions.form_id = forms.id
      ) received
    where form_members.user_id = $1 and forms.id = coalesce($2, forms.id) and ${isKnown}
    order by greatest(draft_saved_at, "lastSubmissionAt") desc, forms.id desc`,
    [personId, formId],
  )
  return rows
}
