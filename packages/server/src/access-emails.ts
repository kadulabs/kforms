import type { Database } from './database.ts'
import { refusalOf } from './mailings.ts'
import { state } from './forms.ts'
import {
  type AccessGiven,
  accessOf,
  handoverMessages,
  type HandoverNews,
  type Review,
  reviewMessages,
} from './messages.ts'
import type { Sender } from './outbox.ts'

/** After these, in some four days, nobody tries again. */
const mostAttempts = 15

interface Taken extends Omit<AccessGiven, 'role'>, Omit<HandoverNews, 'until' | 'other'>, Review {
  id: string
  to: string
  attempts: number
  about: 'added' | keyof typeof handoverMessages | keyof typeof reviewMessages
  isStopped: boolean
  isStoppedForGood: boolean
  /** What it can do. Nothing if it has been taken out meanwhile. */
  role: AccessGiven['role'] | null
  /** If it can accept a form. Nothing if it cannot any more. */
  until: Date | null
  /** Who has not accepted one. Nothing if another one has been asked since then. */
  other: string | null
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
    select taken.id, taken.email as to, about, attempts, person.name, sender.name as by,
      case when sender.is_email_verified then sender.email end as "byEmail",
      slug, coalesce(definition, draft) ->> 'title' as title, published_version is not null as "isPublished",
      greatest(
        (select role from form_access where form_id = taken.form_id and user_id = person.id),
        (select role from form_invitations where form_id = taken.form_id and form_invitations.email = taken.email)
      ) as role,
      form_owners.name as owner, is_group as "isOfGroup", ${state} as state, stopped_at is not null as "isStopped",
      is_stopped_for_good as "isStoppedForGood", hides_submissions as "hidesSubmissions", stopped_message as message,
      (select count(*)::integer from submissions where form_id = forms.id) as submissions,
      case when handovers.email = taken.email and ended is null and until >= now() then until end as until,
      case when ended is not null then coalesce(asked.name, handovers.group_name, handovers.email) end as other
    from taken
      join forms on forms.id = taken.form_id
      join form_owners on form_owners.form_id = forms.id
      left join handovers on handovers.form_id = forms.id
      left join users asked on lower(asked.email) = handovers.email and asked.is_email_verified
      join users sender on sender.id = sent_by
      left join form_versions on form_versions.form_id = forms.id and number = published_version
      left join users person on lower(person.email) = taken.email and person.is_email_verified`,
  )
  return rows[0]
}

/** Tell people that they can enter in a form, or what happens with the ones that are handed over or reviewed. If the server does not work, it stops there: the rest waits for the next time. */
export async function sendAccess(sender: Sender): Promise<void> {
  const { database, email } = sender
  const taken = await take(database)
  if (!taken) return
  const { id, to, attempts } = taken
  try {
    const message = messageOf(taken, sender)
    if (message) await email.send({ to, ...message })
    await finish(database, id)
  } catch (error) {
    // It is not of this one: the rest would also fail.
    const refusal = refusalOf(error)
    if (!refusal) throw error
    if (refusal.isForEver || attempts >= mostAttempts) await finish(database, id)
  }
  return sendAccess(sender)
}

/** Nothing if it is not true any more. */
function messageOf(
  { about, role, until, other, isStopped, isStoppedForGood, ...news }: Taken,
  { institution, publicUrl, timeZone, contact }: Sender,
) {
  if (about === 'suspended' || about === 'opened' || about === 'closed') {
    const now = !isStopped ? 'opened' : isStoppedForGood ? 'closed' : 'suspended'
    return now === about ? reviewMessages[about](news, institution, publicUrl, contact) : null
  }
  if (about === 'added') return role && accessOf({ ...news, role }, institution, publicUrl)
  if ((about === 'asked' && !until) || ((about === 'declined' || about === 'expired') && !other)) return null
  const day = until?.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone }) ?? ''
  return handoverMessages[about]({ ...news, role, until: day, other: other ?? '' }, institution, publicUrl)
}

const finish = (database: Database, id: string) =>
  database.query('update access_emails set send_at = null where id = $1', [id])
