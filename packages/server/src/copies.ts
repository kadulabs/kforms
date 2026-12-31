import type { Database } from './database.ts'
import { type Copy, copyOf } from './messages.ts'
import type { Sender } from './outbox.ts'

/** After these, in some four days, nobody tries again. */
const mostAttempts = 15

interface Taken extends Copy {
  id: string
  to: string
}

/** Take one that has to be sent, as the notices: its next hour is already written. */
async function take(database: Database): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(
    `with next as (
      select submission_id from copies where send_at <= now() and attempts < $1
      order by send_at limit 1 for update skip locked
    ), taken as (
      update copies set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ attempts, interval '1 day')
      from next where copies.submission_id = next.submission_id returning copies.submission_id as id
    )
    select taken.id, email as to, name, submissions.number, submitted_at as "submittedAt", changed_at as "changedAt", case when final_message is not null then coalesce(final_message_in ->> submissions.language, final_message) end as message,
      definition as form, answers, submissions.language
    from taken
      join submissions on submissions.id = taken.id
      join users on users.id = person_id
      join forms on forms.id = form_id
      join form_versions on form_versions.form_id = forms.id and form_versions.number = version`,
    [mostAttempts],
  )
  return rows[0]
}

/** Send what people have answered to who has answered it. If the server does not accept one, it stops there. */
export async function sendCopies(sender: Sender): Promise<void> {
  const { database, email, institution, publicUrl, timeZone } = sender
  const taken = await take(database)
  if (!taken) return
  const { id, to, ...copy } = taken
  await email.send({ to, ...copyOf(copy, institution, publicUrl, timeZone) })
  // If it has been changed meanwhile, there is another one to send.
  await database.query('delete from copies where submission_id = $1 and attempts > 0', [id])
  return sendCopies(sender)
}
