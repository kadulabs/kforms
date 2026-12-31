import type { Database } from './database.ts'
import { type Notice, noticeOf } from './messages.ts'
import type { Sender } from './outbox.ts'

/**
 * Choose whether somebody receives an email with each submission of a form. Only who can see them, with an address that
 * has been checked: if not, it is false and nothing changes.
 */
export async function chooseNotice(
  database: Database,
  formId: string,
  userId: string,
  isNotified: boolean,
): Promise<boolean> {
  const { rowCount } = await database.query(
    isNotified
      ? `insert into notices (form_id, user_id)
        select form_id, user_id from form_members join users on users.id = user_id
        where form_id = $1 and user_id = $2 and is_email_verified
        on conflict (form_id, user_id) do update set form_id = excluded.form_id`
      : `with removed as (delete from notices where form_id = $1 and user_id = $2)
        select from form_members where form_id = $1 and user_id = $2`,
    [formId, userId],
  )
  return Boolean(rowCount)
}

interface Taken extends Notice {
  formId: string
  userId: string
  to: string
}

/**
 * Take one that has to be sent. Its next hour is already written, so nobody else takes it meanwhile, and if it cannot be
 * sent there is nothing more to do.
 */
async function take(database: Database): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(`
    with next as (
      select form_id, user_id from notices join users on users.id = user_id join forms on forms.id = form_id
      where trashed_at is null and (pending > 0 or changes > 0) and send_at <= now() and is_email_verified
      order by send_at limit 1 for update of notices skip locked
    ), taken as (
      update notices
      set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ least(attempts, 20), interval '1 day')
      from next where notices.form_id = next.form_id and notices.user_id = next.user_id
      returning notices.*
    )
    select taken.form_id as "formId", taken.user_id as "userId", pending, changes, person.email as to, person.name, slug,
      definition ->> 'title' as title, owner.name as owner, owner.id = person.id as "isOwner"
    from taken
      join users person on person.id = taken.user_id
      join forms on forms.id = taken.form_id
      join form_versions on form_versions.form_id = forms.id and number = published_version
      join form_members ownership on ownership.form_id = forms.id and ownership.role = 'owner'
      join users owner on owner.id = ownership.user_id`)
  return rows[0]
}

/** Send what there is to send. If the server does not accept one, it stops there: the rest waits for the next time. */
export async function sendNotices(sender: Sender): Promise<void> {
  const { database, email, institution, publicUrl } = sender
  const taken = await take(database)
  if (!taken) return
  const { to, formId, userId, ...notice } = taken
  await email.send({ to, ...noticeOf(notice, institution, publicUrl) })
  await database.query(
    // Meanwhile, others can have arrived.
    `update notices set pending = greatest(pending - $3, 0), changes = greatest(changes - $4, 0), attempts = 0,
      send_at = now() + interval '15 minutes'
    where form_id = $1 and user_id = $2`,
    [formId, userId, notice.pending, notice.changes],
  )
  return sendNotices(sender)
}
