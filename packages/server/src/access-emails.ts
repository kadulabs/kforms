import type { Database } from './database.ts'
import { refusalOf } from './mailings.ts'
import { type AccessGiven, accessOf } from './messages.ts'
import type { Sender } from './outbox.ts'

/** After these, in some four days, nobody tries again. */
const mostAttempts = 15

interface Taken extends Omit<AccessGiven, 'role'> {
  id: string
  to: string
  attempts: number
  /** Nothing if it has been taken out meanwhile. */
  role: AccessGiven['role'] | null
}

/** Take one that has to be sent, as the notices: its next hour is already written. */
async function take(database: Database): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(
    `with next as (
      select access_emails.id from access_emails join forms on forms.id = form_id
      where send_at <= now() and trashed_at is null
      order by send_at limit 1 for update of access_emails skip locked
    ), taken as (
      update access_emails
      set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ attempts, interval '1 day')
      from next where access_emails.id = next.id returning access_emails.*
    )
    select taken.id, taken.email as to, attempts, person.name, sender.name as by,
      case when sender.is_email_verified then sender.email end as "byEmail",
      slug, coalesce(definition, draft) ->> 'title' as title, published_version is not null as "isPublished",
      greatest(
        (select role from form_members where form_id = taken.form_id and user_id = person.id),
        (select role from form_invitations where form_id = taken.form_id and form_invitations.email = taken.email)
      ) as role
    from taken
      join forms on forms.id = taken.form_id
      join users sender on sender.id = sent_by
      left join form_versions on form_versions.form_id = forms.id and number = published_version
      left join users person on lower(person.email) = taken.email and person.is_email_verified`,
  )
  return rows[0]
}

/** Tell people that they can enter in a form. If the server does not work, it stops there: the rest waits for the next time. */
export async function sendAccess(sender: Sender): Promise<void> {
  const { database, email, institution, publicUrl } = sender
  const taken = await take(database)
  if (!taken) return
  const { id, to, attempts, role, ...given } = taken
  try {
    if (role) await email.send({ to, ...accessOf({ ...given, role }, institution, publicUrl) })
    await finish(database, id)
  } catch (error) {
    // It is not of this one: the rest would also fail.
    const refusal = refusalOf(error)
    if (!refusal) throw error
    if (refusal.isForEver || attempts >= mostAttempts) await finish(database, id)
  }
  return sendAccess(sender)
}

const finish = (database: Database, id: string) =>
  database.query('update access_emails set send_at = null where id = $1', [id])
