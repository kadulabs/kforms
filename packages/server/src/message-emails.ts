import type { Database } from './database.ts'
import type { Failure } from './invitees.ts'
import { refusalOf } from './mailings.ts'
import type { Sender } from './outbox.ts'
import { messageEmailOf, type WrittenMessage } from './reply-email.ts'
import { isRequest } from './requests.ts'

/** After these, in some four days, nobody tries again. */
const mostAttempts = 15

interface Taken extends WrittenMessage {
  id: string
  to: string
  attempts: number
}

/** Take one that has to be sent, as the notices: its next hour is already written. Not if nobody can open the request. */
async function take(database: Database): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(
    `with next as (
      select submission_messages.id from submission_messages
        join submissions on submissions.id = submission_id
        join forms on forms.id = form_id
      where send_at <= now() and trashed_at is null and stopped_at is null and ${isRequest}
      order by send_at, submission_messages.id limit 1 for update of submission_messages skip locked
    ), taken as (
      update submission_messages set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ attempts, interval '1 day')
      from next where submission_messages.id = next.id returning submission_messages.*
    )
    select taken.id, taken.email as to, attempts, text, definition as form, submissions.language, submissions.number,
      submitted_at as "submittedAt", case when person_id is null then reply_code end as code, email_code as "emailCode"
    from taken join submissions on submissions.id = submission_id
      join form_versions on form_versions.form_id = submissions.form_id and form_versions.number = version`,
  )
  return rows[0]
}

/** Send what who reviews a request has written to who sent it, one after another. It stops after the one that is being sent. */
export async function sendMessages(sender: Sender, isStopped = () => false): Promise<void> {
  const { database, email } = sender
  while (!isStopped()) {
    const taken = await take(database)
    if (!taken) return
    const { id, to, attempts, ...written } = taken
    try {
      await email.send({ to, ...messageEmailOf(written, sender) })
      await finish(database, id)
    } catch (error) {
      const refusal = refusalOf(error)
      // It is not of this one: the rest would also fail.
      if (!refusal) {
        await waitAWhile(database)
        throw error
      }
      if (refusal.isForEver || attempts >= mostAttempts) await finish(database, id, refusal.failure)
    }
  }
}

const finish = (database: Database, id: string, failure?: Failure) =>
  database.query(
    `update submission_messages
    set send_at = null, attempts = 0, failure = $2, sent_at = case when $2::text is null then now() end where id = $1`,
    [id, failure],
  )

/** If the server of email does not work, one is tried from time to time, and not all of them. */
const waitAWhile = (database: Database) =>
  database.query(
    `update submission_messages set send_at = greatest(send_at, now() + interval '1 minute') where send_at is not null`,
  )
