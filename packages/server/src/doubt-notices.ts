import type { DoubtNotices, FormToAnswer } from '@kaduforms/api'
import type { Connection, Database } from './database.ts'
import { doubtNoticeOf } from './messages.ts'
import type { Sender } from './outbox.ts'

// Somebody waits for an answer to go on, so who manages a form has to know that there is a doubt without looking for it.

/** In a query that has the form and how somebody enters in it: who only sees some of the submissions does not see them. */
const seesDoubts = `form_access.role >= 'viewer' and trashed_at is null and not hides_submissions`

/** It returns false if that person has no address that has been checked. */
export async function chooseDoubtNotice(
  database: Database,
  formId: string,
  personId: string,
  isNotified: boolean,
): Promise<boolean> {
  if (!isNotified) {
    await database.query('delete from doubt_notices where form_id = $1 and user_id = $2', [formId, personId])
    return true
  }
  const { rowCount } = await database.query(
    `insert into doubt_notices (form_id, user_id) select $1, id from users where id = $2 and is_email_verified
    on conflict (form_id, user_id) do update set form_id = excluded.form_id`,
    [formId, personId],
  )
  return rowCount === 1
}

/** Who receives them, for somebody that can choose it. */
export async function readDoubtNotices(
  database: Database,
  formId: string,
  personId: string,
): Promise<DoubtNotices> {
  const { rows } = await database.query<{ isMine: boolean | null; others: string[] }>(
    `select case when is_email_verified then exists (
        select from doubt_notices where form_id = $1 and user_id = users.id) end as "isMine",
      array(select other.name from doubt_notices join form_access using (form_id, user_id) join forms on forms.id = form_id
        join users as other on other.id = user_id
        where form_id = $1 and user_id <> users.id and other.is_email_verified and ${seesDoubts}
        order by other.name) as others
    from users where id = $2`,
    [formId, personId],
  )
  const { isMine, others } = rows[0]!
  return { ...(isMine !== null && { isMine }), others }
}

/** Who answers them now is who has accepted the form, if the one before did it. */
export const passDoubtNotices = (connection: Connection, formId: string, personId: string) =>
  connection.query(
    `insert into doubt_notices (form_id, user_id, told_at)
    select form_id, $2, told_at from doubt_notices join form_members using (form_id, user_id)
    where form_id = $1 and role = 'owner'
    on conflict do nothing`,
    [formId, personId],
  )

/** How many wait for an answer, in all its forms. Nothing if none of them takes them, nor has any. */
export async function countDoubts(database: Database, personId: string): Promise<number | undefined> {
  const { rows } = await database.query<{ total: number | null }>(
    `select sum(open)::integer as total
    from form_access join forms on forms.id = form_access.form_id cross join lateral (
      select count(*) as open from doubts where doubts.form_id = forms.id and settled_at is null
    ) as waiting
    where form_access.user_id = $1 and ${seesDoubts} and (takes_doubts or open > 0)`,
    [personId],
  )
  return rows[0]!.total ?? undefined
}

/** In which ones. First, the one where somebody has waited the most. */
export async function listToAnswer(database: Database, personId: string): Promise<FormToAnswer[]> {
  const { rows } = await database.query<Omit<FormToAnswer, 'since'> & { since: Date }>(
    `select slug, definition ->> 'title' as title, open, since
    from form_access join forms on forms.id = form_access.form_id
      join form_versions on form_versions.form_id = forms.id and number = published_version
      cross join lateral (
        select count(*)::integer as open, min(asked_at) as since from doubts
        where doubts.form_id = forms.id and settled_at is null
      ) as waiting
    where form_access.user_id = $1 and ${seesDoubts} and open > 0 order by since, slug`,
    [personId],
  )
  return rows.map(({ since, ...form }) => ({ ...form, since: since.toISOString() }))
}

interface Taken {
  formId: string
  userId: string
  to: string
  name: string
  slug: string
  title: string
  /** The ones that it has not been told, and nobody has answered. */
  doubts: number
  /** As it is in the database: the clock of Node.js has fewer decimals, and the last one would be told again. */
  last: string
}

const untold = `from doubts where doubts.form_id = doubt_notices.form_id and settled_at is null and asked_at > told_at`

/** Take one that has to be sent, as the notices: its next hour is already written. */
async function take(database: Database): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(`
    with next as (
      select form_id, user_id, (select count(*)::integer ${untold}) as doubts, (select max(asked_at)::text ${untold}) as last
      from doubt_notices join form_access using (form_id, user_id)
        join forms on forms.id = form_id join users on users.id = user_id
      where send_at <= now() and is_email_verified and ${seesDoubts} and stopped_at is null and exists (select ${untold})
      order by send_at limit 1 for update of doubt_notices skip locked
    ), taken as (
      update doubt_notices
      set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ least(attempts, 20), interval '1 day')
      from next where doubt_notices.form_id = next.form_id and doubt_notices.user_id = next.user_id
      returning next.*
    )
    select form_id as "formId", user_id as "userId", email as to, name, slug, definition ->> 'title' as title, doubts, last
    from taken join users on users.id = user_id join forms on forms.id = form_id
      join form_versions using (form_id)
    where number = published_version`)
  return rows[0]
}

/** Send what there is to send. If the server does not accept one, it stops there: the rest waits for the next time. */
export async function sendDoubtNotices(sender: Sender): Promise<void> {
  const { database, email, institution, publicUrl } = sender
  const taken = await take(database)
  if (!taken) return
  const { to, formId, userId, last, ...notice } = taken
  await email.send({ to, ...doubtNoticeOf(notice, institution, publicUrl) })
  await database.query(
    `update doubt_notices set told_at = $3::timestamptz, attempts = 0, send_at = now() + interval '15 minutes'
    where form_id = $1 and user_id = $2`,
    [formId, userId, last],
  )
  return sendDoubtNotices(sender)
}
