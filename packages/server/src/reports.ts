import type { FormState, ReportReason, ReviewStatus } from '@kaduforms/api'
import { type Form, withoutKeys } from '@kaduforms/core'
import { type Database, inTransaction } from './database.ts'
import { state } from './forms.ts'
import { refusalOf } from './mailings.ts'
import { type Reported, reportedOf } from './messages.ts'
import type { Sender } from './outbox.ts'

// The forms that look like a trick: who finds one tells it, and who runs the installation decides what to do.

export interface Told {
  reasons: ReportReason[]
  details: string | null
  email: string | null
}

export interface NewTold extends Told {
  /** The same one if it is the same browser that tells it again. */
  key: string
  /** The addresses of who has to know it. */
  tell: string[]
}

/** The form with that address, that can be one that it had before. Meanwhile nobody else tells anything of it nor decides about it. */
const lockForm = `select id from forms where id = (select form_id from form_addresses where slug = $1)
  and published_version is not null and trashed_at is null for no key update`

/** Keep what somebody tells of a form. It returns false if there is no such form. */
export const report = (
  database: Database,
  slug: string,
  { key, reasons, details, email, tell }: NewTold,
): Promise<boolean> =>
  inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{ id: string }>(lockForm, [slug])
    if (!rows[0]) return false
    const { id } = rows[0]
    const { rowCount: isNew } = await connection.query(
      `insert into reports (id, form_id, reasons, details, email) values ($1, $2, $3, $4, $5) on conflict do nothing`,
      [key, id, reasons, details, email],
    )
    if (!isNew) {
      await connection.query(
        'update reports set reasons = $3, details = $4, email = $5 where id = $1 and form_id = $2',
        [key, id, reasons, details, email],
      )
      return true
    }
    await connection.query(
      `insert into reviews (form_id) values ($1)
      on conflict (form_id) do update set status = 'pending', decided_at = null where reviews.status = 'fine'`,
      [id],
    )
    await connection.query(
      `insert into report_emails (form_id, email, send_at) select $1, unnest($2::text[]), now()
      on conflict (form_id, email) do update
      set send_at = coalesce(report_emails.send_at, greatest(now(), report_emails.sent_at + interval '1 day'))`,
      [id, tell],
    )
    return true
  })

/** The reason that is told most and, if there are several, the most serious one: they are written in that order. */
const mostTold = `(select reason from reports, unnest(reasons) as reason where form_id = forms.id
  group by reason order by count(*) desc, array_position(array['passwords', 'impostor', 'personal', 'offensive', 'other'], reason) limit 1)`

export interface ReportedForm {
  slug: string
  title: string
  state: FormState
  status: ReviewStatus
  reason: ReportReason
  reports: number
  lastToldAt: Date
  owner: string
  isOfGroup: boolean
}

const reported = `slug, definition ->> 'title' as title, ${state} as state, status, ${mostTold} as reason, reports,
  "lastToldAt", form_owners.name as owner, is_group as "isOfGroup"`
const fromReported = `forms join reviews on reviews.form_id = forms.id
  join form_versions on form_versions.form_id = forms.id and number = published_version
  join form_owners on form_owners.form_id = forms.id
  cross join lateral (
    select count(*)::integer as reports, max(told_at) as "lastToldAt" from reports where reports.form_id = forms.id
  ) told`

/** Except the ones in the trash, that nobody can open. */
export async function listReported(database: Database): Promise<ReportedForm[]> {
  const { rows } = await database.query<ReportedForm>(
    `select ${reported} from ${fromReported} where trashed_at is null
    order by reports desc, "lastToldAt" desc, forms.id`,
  )
  return rows
}

/** How many of them are waiting for somebody to decide. */
export async function countToReview(database: Database): Promise<number> {
  const { rows } = await database.query<{ total: number }>(
    `select count(*)::integer as total from reviews join forms on forms.id = form_id
    where status = 'pending' and trashed_at is null`,
  )
  return rows[0]!.total
}

/**
 * Who has to know what happens with the form of the first parameter: its owner. In a group they can be hundreds, so only the ones
 * that have published it.
 */
const toWrite = `(select distinct on (lower(users.email)) lower(users.email) as email, users.name
  from form_access join users on users.id = user_id
  where form_id = $1 and role = 'owner' and is_email_verified
    and (not (select is_group from form_owners where form_owners.form_id = $1)
      or exists (select from form_versions where form_versions.form_id = $1 and published_by = users.id))
  order by lower(users.email), users.id) to_write`

export interface Action {
  what: 'fine' | 'suspended' | 'opened' | 'closed'
  by: string
  at: Date
  message: string | null
}

export interface FormToReview extends ReportedForm {
  ownerEmail: string | null
  createdAt: Date
  needsAccount: boolean
  isLimited: boolean
  isDelivered: boolean
  submissions: number
  lastSubmissionAt: Date | null
  others: number
  form: Form
  told: (Told & { toldAt: Date })[]
  hidesSubmissions: boolean
  /** The names of who would know by email what is decided. */
  writesTo: string[]
  actions: Action[]
}

/** All that is needed to decide about one, without anything of what it has received. */
export async function findToReview(database: Database, slug: string): Promise<FormToReview | undefined> {
  const { rows } = await database.query<Omit<FormToReview, 'told' | 'writesTo' | 'actions'> & { id: string }>(
    `with owned as (
      select form_id, user_id::text as who from form_members where role = 'owner'
      union all select form_id, name from form_groups where role = 'owner'
    )
    select forms.id, ${reported}, form_owners.email as "ownerEmail", uuid_extract_timestamp(forms.id) as "createdAt",
      is_delivered as "isDelivered", needs_account as "needsAccount", is_limited as "isLimited", submissions, "lastSubmissionAt", definition as form,
      hides_submissions as "hidesSubmissions",
      (select count(*)::integer from owned join forms other on other.id = form_id
        where form_id <> forms.id and other.trashed_at is null
          and who = (select who from owned where form_id = forms.id)) as others
    from ${fromReported}
      cross join lateral (
        select count(*)::integer as submissions, max(submitted_at) as "lastSubmissionAt"
        from submissions where submissions.form_id = forms.id
      ) received
    where forms.id = (select form_id from form_addresses where slug = $1) and trashed_at is null`,
    [slug],
  )
  if (!rows[0]) return undefined
  const { id, form: published, ...reportedForm } = rows[0]
  // It is not needed to decide, and somebody can still be answering it.
  const form = withoutKeys(published)
  const { rows: told } = await database.query<Told & { toldAt: Date }>(
    `select reasons, details, email, told_at as "toldAt" from reports where form_id = $1 order by told_at desc, id`,
    [id],
  )
  const { rows: actions } = await database.query<Action>(
    `select what, users.name as by, done_at as at, message from review_actions join users on users.id = done_by
    where form_id = $1 order by done_at desc, review_actions.id desc`,
    [id],
  )
  const { rows: people } = await database.query<{ name: string }>(
    `select name from ${toWrite} order by name`,
    [id],
  )
  return { ...reportedForm, form, told, actions, writesTo: people.map(({ name }) => name) }
}

/** What can be decided, from what it was. Somebody has to look at it before leaving it closed. */
const next: Record<ReviewStatus, ReviewStatus[]> = {
  pending: ['fine', 'suspended'],
  fine: ['pending', 'suspended'],
  suspended: ['fine', 'closed'],
  closed: ['fine'],
}

export interface Decided {
  status: ReviewStatus
  /** How it was for who decides it. */
  from: ReviewStatus
  /** How many reports it had read. */
  seen: number | undefined
  /** For its owner. */
  message: string | null
  hidesSubmissions: boolean
  /** Who decides it. */
  by: string
  /** Whether its owner is told by email. */
  isTold: boolean
}

/** Decide about a form. Nothing changes if meanwhile somebody else has decided, or there are other reports. */
export const decide = (
  database: Database,
  slug: string,
  { status, from, seen, message, hidesSubmissions, by, isTold }: Decided,
): Promise<'done' | 'not_found' | 'more_reports' | 'already_decided' | 'invalid_request'> =>
  inTransaction(database, async (connection) => {
    const { rows } = await connection.query<{ id: string }>(lockForm, [slug])
    const id = rows[0]?.id
    const { rows: found } = await connection.query<{ reports: number; status: ReviewStatus }>(
      `select status, (select count(*)::integer from reports where form_id = $1) as reports from reviews where form_id = $1`,
      [id],
    )
    if (!found[0]) return 'not_found'
    if (found[0].status !== from) return 'already_decided'
    if (seen !== undefined && found[0].reports !== seen) return 'more_reports'
    if (!next[from].includes(status)) return 'invalid_request'
    await connection.query(
      `update reviews set status = $2, decided_at = case when $2 <> 'pending' then now() end where form_id = $1`,
      [id, status],
    )
    // To undo it leaves no trace: nobody has been told anything.
    if (status === 'pending') {
      await connection.query(
        `delete from review_actions where id =
          (select id from review_actions where form_id = $1 order by done_at desc, id desc limit 1) and what = 'fine'`,
        [id],
      )
      return 'done'
    }
    const what = status !== 'fine' ? status : from === 'pending' ? 'fine' : 'opened'
    await connection.query(
      'insert into review_actions (form_id, what, message, done_by) values ($1, $2, $3, $4)',
      [id, what, what === 'fine' ? null : message, by],
    )
    if (what === 'fine') return 'done'
    await connection.query(
      `update forms set stopped_at = case when $2 <> 'opened' then now() end, is_stopped_for_good = $2 = 'closed',
        hides_submissions = case $2 when 'suspended' then $3 when 'closed' then hides_submissions else false end,
        stopped_message = case when $2 <> 'opened' then $4 end
      where id = $1`,
      [id, what, hidesSubmissions, message],
    )
    if (isTold)
      await connection.query(
        `insert into access_emails (form_id, email, sent_by, about) select $1, email, $2, $3 from ${toWrite}
        on conflict (form_id, email, about) do update
        set sent_by = excluded.sent_by, created_at = now(), send_at = now(), attempts = 0`,
        [id, by, what],
      )
    return 'done'
  })

/** Who told something stops being known when nobody has to ask it anything any more: a year after it was decided. */
export async function forgetTellers(database: Database): Promise<void> {
  await database.query(
    `update reports set email = null from reviews
    where reviews.form_id = reports.form_id and email is not null and decided_at < now() - interval '1 year'`,
  )
}

/** After these, in some four days, nobody tries again. */
const mostAttempts = 15

interface Taken extends Reported {
  formId: string
  to: string
  attempts: number
}

/** Take one that has to be sent, as the notices: its next hour is already written. Not if somebody has already decided. */
async function take(database: Database, administrators: string[]): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(
    `with next as (
      select report_emails.form_id, email from report_emails
        join forms on forms.id = report_emails.form_id
        join reviews on reviews.form_id = forms.id
      where send_at <= now() and trashed_at is null and status = 'pending' and email = any($1)
      order by send_at limit 1 for update of report_emails skip locked
    ), taken as (
      update report_emails
      set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ attempts, interval '1 day')
      from next where report_emails.form_id = next.form_id and report_emails.email = next.email
      returning report_emails.*
    )
    select taken.form_id as "formId", taken.email as to, attempts, ${reported}
    from taken, ${fromReported} where forms.id = taken.form_id`,
    [administrators],
  )
  return rows[0]
}

/** Tell who runs the installation that there is something to review. If the server does not work, it stops there: the rest waits for the next time. */
export async function sendReports(sender: Sender): Promise<void> {
  const { database, email, institution, publicUrl, administrators = [] } = sender
  const taken = await take(database, administrators)
  if (!taken) return
  const { formId, to, attempts } = taken
  try {
    await email.send({ to, ...reportedOf(taken, institution, publicUrl) })
    await finish(database, taken, true)
  } catch (error) {
    // It is not of this one: the rest would also fail.
    const refusal = refusalOf(error)
    if (!refusal) throw error
    if (refusal.isForEver || attempts >= mostAttempts) await finish(database, { formId, to }, false)
  }
  return sendReports(sender)
}

const finish = (database: Database, { formId, to }: Pick<Taken, 'formId' | 'to'>, isSent: boolean) =>
  database.query(
    `update report_emails set send_at = null, attempts = 0, sent_at = case when $3 then now() else sent_at end
    where form_id = $1 and email = $2`,
    [formId, to, isSent],
  )
