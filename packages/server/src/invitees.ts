import { takeEmails } from './asked-emails.ts'
import { newCode } from './codes.ts'
import { type Database, inTransaction } from './database.ts'
import { isAllowed } from './allowlist.ts'

// Who has been invited to answer a form, by email. In an anonymous one, who invites them knows how many have answered, and nothing that
// says who: neither who has been reminded, nor which reminders could not be sent.

export type InviteeState = 'answered' | 'unanswered' | 'sent' | 'waiting' | 'failed' | 'opted_out'

/** Why an email could not be sent: nobody has that address, its mailbox is full, or its server does not want it. */
export type Failure = 'unknown' | 'full' | 'refused'

export interface Invitee {
  id: string
  email: string
  state: InviteeState
  failure: Failure | null
  invitedAt: Date | null
  remindedAt: Date | null
}

export interface Invitations {
  isAnonymous: boolean
  /** All of them, whatever is being looked for. In an anonymous form, also the ones that have been taken away. */
  invited: number
  /** Nothing if they are so few that it would say who. */
  answered: number | null
  /** Of each state, with those same words. Not of `answered`, that is above. */
  states: Partial<Record<InviteeState, number>>
  /** The emails that are on their way. Of the reminders of an anonymous form, not how many there are. */
  sending: { isReminder: boolean; sent: number | null; total: number | null } | null
  /** Who can receive a reminder now. In an anonymous form, whether there is anybody that can. */
  toRemind: number | boolean
  invitees: Invitee[]
  found: number
}

/** With fewer, how many have answered would almost say who. */
const few = 5
/** In an anonymous form, how many have answered goes up in these steps: one by one, it would say whose the last submission is. */
const step = 3
/** Between an email to somebody and the next one. */
const rest = `interval '1 day'`
/** How long who has been taken away is still here, to undo it. */
const untilForgotten = `interval '1 day'`

const isAnonymous = '(needs_account and is_anonymous)'
/**
 * There is an email that has to be sent. If it has answered meanwhile, it does not need the reminder. In an anonymous form that is only
 * known when its turn comes: if there was nothing to send, it would be seen that all of them have answered.
 */
export const isWaiting = `(send_at is not null and removed_at is null and not has_opted_out
  and not (has_answered and not ${isAnonymous} and (select is_reminder from mailings where mailings.id = mailing_id)))`
/** Of an anonymous form, it does not say who has answered. */
const state = `case when has_answered and not ${isAnonymous} then 'answered' when has_opted_out then 'opted_out'
  when failure is not null then 'failed' when invited_at is null then 'waiting'
  when ${isAnonymous} then 'sent' else 'unanswered' end`
/** It could receive a reminder. Whether it has answered is apart. */
const isAwaited = `(removed_at is null and not has_opted_out and failure is null and send_at is null
  and greatest(invited_at, reminded_at) <= now() - ${rest})`

export interface Mailing {
  subject: string
  message: string
  /** Who sends it. */
  by: string
}

/**
 * The ones that had already been invited stay as they are, and are not written to again. If there are more new ones than what can
 * be invited in a day, nobody is.
 */
export async function invite(
  database: Database,
  formId: string,
  { emails, subject, message, by, most }: Mailing & { emails: string[]; most: number },
): Promise<'too_many' | undefined> {
  const asked = [...new Set(emails.map((email) => email.toLowerCase()))]
  return inTransaction(database, async (connection) => {
    // Two at the same time could write twice to the same person.
    await connection.query('select from forms where id = $1 for update', [formId])
    const unwritten = await connection.query(
      `select from invitees where form_id = $1 and email = any($2) and (removed_at is null or has_opted_out)`,
      [formId, asked],
    )
    if (!(await takeEmails(connection, asked.length - unwritten.rowCount!, { personId: by, most })))
      return 'too_many'
    await connection.query(
      `with mailing as (
        insert into mailings (form_id, subject, message, is_reminder, sent_by) values ($1, $4, $5, false, $6) returning id
      ), account as (
        -- It can have answered before being invited, if the form asks for the account. In an anonymous one it is not counted: the
        -- number would say it at once.
        select lower(users.email) as email from users join forms on forms.id = $1
        where is_email_verified and needs_account and not is_anonymous and (
          exists (select from respondents where form_id = $1 and user_id = users.id)
          or exists (select from submissions where form_id = $1 and person_id = users.id))
      )
      insert into invitees (form_id, email, code, mailing_id, has_answered)
      select $1, asked.email, code, mailing.id, asked.email in (select email from account)
      from mailing, unnest($2::text[], $3::text[]) as asked (email, code)
      on conflict (form_id, email) do update
      -- It had just been taken away.
      set removed_at = null, mailing_id = excluded.mailing_id, attempts = 0, failure = null,
        send_at = case when not invitees.has_opted_out then now() end
      where invitees.removed_at is not null`,
      [formId, asked, asked.map(newCode), subject, message, by],
    )
    return undefined
  })
}

/**
 * To everybody that has not answered, if a day has passed since the last email that it received. In an anonymous form, also who has
 * answered waits for its turn, and then nothing is sent to it.
 */
export async function remind(
  database: Database,
  formId: string,
  { subject, message, by }: Mailing,
): Promise<'nobody_to_remind' | undefined> {
  const { rows } = await database.query<{ total: number }>(
    `with form as (select id, ${isAnonymous} as is_anonymous from forms where id = $1),
      awaited as (select invitees.id, has_answered, is_anonymous from invitees, form where form_id = $1 and ${isAwaited}),
      mailing as (
        insert into mailings (form_id, subject, message, is_reminder, sent_by)
        select id, $2, $3, true, $4 from form where exists (select from awaited where is_anonymous or not has_answered) returning id
      ), written as (
        update invitees set mailing_id = mailing.id, send_at = now(), attempts = 0 from mailing
        where invitees.id in (select id from awaited where is_anonymous or not has_answered)
      )
    -- In an anonymous one, that there is nobody left would say that all have answered.
    select (select count(*) from awaited where is_anonymous or not has_answered)::integer as total from form`,
    [formId, subject, message, by],
  )
  return rows[0]!.total === 0 ? 'nobody_to_remind' : undefined
}

/** Nothing if they are so few that it would say who. */
function inSteps(reached: number, answered: number): number | null {
  return reached < few || answered < step ? null : answered - (answered % step)
}

export interface InviteeSearch {
  state?: InviteeState | undefined
  search?: string | undefined
  /** From 0. */
  from: number
  size: number
}

/** The ones of a page, by their address, and how all of them are. */
export async function readInvitations(
  database: Database,
  formId: string,
  { state: asked, search = '', from, size }: InviteeSearch,
): Promise<Invitations> {
  const [counted, listed] = await Promise.all([
    database.query<{
      isAnonymous: boolean
      state: InviteeState | null
      total: number
      answered: number
      awaited: number
      unanswered: number
      waiting: number
      isReminder: boolean
      inThose: number
    }>(
      `with all_of_them as (
        select invitees.*, ${isAnonymous} as is_hidden, removed_at is not null as is_removed, ${state} as state,
          ${isAwaited} as is_awaited, ${isWaiting} as is_waiting
        from invitees join forms on forms.id = form_id where form_id = $1
      )
      select ${isAnonymous} as "isAnonymous", states.*
      from forms left join lateral (
        select state, count(*)::integer as total, (count(*) filter (where has_answered))::integer as answered,
          (count(*) filter (where is_awaited))::integer as awaited,
          (count(*) filter (where is_awaited and not has_answered))::integer as unanswered,
          (count(*) filter (where is_waiting))::integer as waiting,
          coalesce(bool_or(is_reminder) filter (where is_waiting), false) as "isReminder",
          (count(*) filter (where not is_removed and mailing_id in (select mailing_id from all_of_them where is_waiting)))::integer as "inThose"
        from all_of_them join mailings on mailings.id = mailing_id where is_hidden or not is_removed group by state
      ) states on true
      where forms.id = $1`,
      [formId],
    ),
    database.query<Invitee & { found: number }>(
      `select invitees.id, email, ${state} as state, case when not has_answered or ${isAnonymous} then failure end as failure,
        invited_at as "invitedAt", case when not ${isAnonymous} then reminded_at end as "remindedAt",
        (count(*) over ())::integer as found
      from invitees join forms on forms.id = form_id
      where form_id = $1 and removed_at is null and ($2::text is null or ${state} = $2) and strpos(email, lower($3)) > 0
      order by email limit $4 offset $5`,
      [formId, asked, search.trim(), size, from],
    ),
  ])
  const sum = (name: 'total' | 'answered' | 'awaited' | 'unanswered' | 'waiting' | 'inThose') =>
    counted.rows.reduce((total, row) => total + (row[name] ?? 0), 0)
  const isHidden = counted.rows[0]!.isAnonymous
  const states = Object.fromEntries(
    counted.rows.flatMap((row) => (row.state ? [[row.state, row.total]] : [])),
  ) as Invitations['states']
  const { answered = 0, ...others } = states
  const invited = sum('total')
  const reached = invited - (others.failed ?? 0) - (others.waiting ?? 0)
  const isReminder = counted.rows.some((row) => row.isReminder)
  const [waiting, total] = [sum('waiting'), sum('inThose')]
  const isUntold = isHidden && isReminder
  return {
    isAnonymous: isHidden,
    invited,
    answered: isHidden ? inSteps(reached, sum('answered')) : answered,
    states: others,
    sending:
      waiting > 0
        ? { isReminder, sent: isUntold ? null : total - waiting, total: isUntold ? null : total }
        : null,
    toRemind: isHidden ? sum('awaited') > 0 && !isUntold : sum('unanswered'),
    invitees: listed.rows.map(({ found: _found, ...invitee }) => invitee),
    found: listed.rows[0]?.found ?? 0,
  }
}

/** Of some addresses, the ones that have already been invited, and the ones that could not answer if they were. */
export async function checkEmails(
  database: Database,
  formId: string,
  emails: string[],
): Promise<{ invited: string[]; notAllowed: string[] }> {
  const { rows } = await database.query<{ email: string; isInvited: boolean; isAllowed: boolean }>(
    `select asked.email, exists (
        select from invitees where form_id = $1 and invitees.email = lower(asked.email) and removed_at is null
      ) as "isInvited",
      not (needs_account and is_limited)
        or exists (select from form_allowlist where form_id = $1 and form_allowlist.email = lower(asked.email))
        or ${isAllowed('$1', 'person.id')}
        -- It is not known in which groups somebody that has never entered is.
        or (person.id is null and exists (select from form_allowlist where form_id = $1 and group_name is not null))
        as "isAllowed"
    from forms, unnest($2::text[]) as asked (email) left join lateral (
      select id from users where is_email_verified and lower(users.email) = lower(asked.email) limit 1
    ) person on true
    where forms.id = $1`,
    [formId, emails],
  )
  return {
    invited: rows.flatMap(({ email, isInvited }) => (isInvited ? [email] : [])),
    notAllowed: rows.flatMap((row) => (row.isInvited || row.isAllowed ? [] : [row.email])),
  }
}

/** Try again with one that could not be sent. */
export async function sendAgain(database: Database, formId: string, id: string): Promise<void> {
  await database.query(
    `update invitees set send_at = now(), attempts = 0, failure = null
    where form_id = $1 and id = $2 and failure is not null and removed_at is null and not has_opted_out`,
    [formId, id],
  )
}

/** Who does not want more emails stays: if it was not here, somebody could invite it again without knowing it. */
export async function removeInvitee(database: Database, formId: string, id: string): Promise<void> {
  await database.query(
    `update invitees set removed_at = now()
    where form_id = $1 and id = $2 and removed_at is null and not has_opted_out`,
    [formId, id],
  )
}

export async function restoreInvitee(database: Database, formId: string, id: string): Promise<void> {
  await database.query(
    'update invitees set removed_at = null where form_id = $1 and id = $2 and email is not null',
    [formId, id],
  )
}

/** The addresses of the ones that were taken away a while ago. */
export async function forgetRemoved(database: Database): Promise<void> {
  const isOld = `forms.id = form_id and removed_at < now() - ${untilForgotten}`
  await database.query(`delete from invitees using forms where ${isOld} and not ${isAnonymous}`)
  await database.query(
    `update invitees set email = null from forms where ${isOld} and ${isAnonymous} and invitees.email is not null`,
  )
}

/** Whether what was said to who was invited to an anonymous form would stop being true. */
export async function hasAnonymousInvitees(database: Database, formId: string): Promise<boolean> {
  const { rowCount } = await database.query(
    `select from forms where id = $1 and ${isAnonymous} and exists (select from invitees where form_id = $1)`,
    [formId],
  )
  return rowCount === 1
}

/** In an anonymous form, whether there is nothing to remind to one of `invitees`: also if it had answered before it was invited. */
export const hasNothingToAnswer = (invitee: string) => `(${invitee}.has_answered or exists (
  select from respondents join users on users.id = user_id
  where respondents.form_id = ${invitee}.form_id and is_email_verified and lower(users.email) = ${invitee}.email))`

/**
 * A part of a query: whoever has just answered had been invited. `from` has a row with the form, only if it has. It is known by the
 * link with which it came or, if the form asks for the account, by its address. The last two are parameters of the query.
 */
export const markAnswered = (from: string, code: string, accountId: string) => `
  update invitees set has_answered = true from ${from}
  where invitees.form_id = ${from}.form_id and not has_answered and (code = ${code}
    or email = (select lower(email) from users where id = ${accountId} and is_email_verified))`

export interface InvitedTo {
  /** The address that its form has now. */
  slug: string
  hasOptedOut: boolean
}

/** By what its link has. */
export async function findInvitee(database: Database, code: string): Promise<InvitedTo | undefined> {
  const { rows } = await database.query<InvitedTo>(
    `select slug, has_opted_out as "hasOptedOut" from (
      select form_id, has_opted_out from invitees where code = $1
      union all select form_id, has_opted_out from in_charge_emails where code = $1
    ) as person join forms on forms.id = form_id where trashed_at is null`,
    [code],
  )
  return rows[0]
}

/** Whether somebody wants more emails of a form: because it was invited, or is in charge of something. It returns false if that code is of nobody. */
export async function optOut(database: Database, code: string, hasOptedOut: boolean): Promise<boolean> {
  const { rows } = await database.query<{ isThere: boolean }>(
    `with invited as (update invitees set has_opted_out = $2 where code = $1 returning 1),
      in_charge as (update in_charge_emails set has_opted_out = $2 where code = $1 returning 1)
    select exists (select from invited) or exists (select from in_charge) as "isThere"`,
    [code, hasOptedOut],
  )
  return rows[0]!.isThere
}
