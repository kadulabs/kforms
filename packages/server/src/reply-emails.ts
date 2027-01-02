import type { Database } from './database.ts'
import type { Failure } from './invitees.ts'
import { refusalOf } from './mailings.ts'
import type { Sender } from './outbox.ts'
import { type Reply, replyEmailOf } from './reply-email.ts'
import { isRequest } from './requests.ts'

/** After these, in some four days, nobody tries again. */
const mostAttempts = 15

interface Taken extends Reply {
  id: string
  to: string
  attempts: number
}

/** Take one that has to be sent, as the notices: its next hour is already written. Not if nobody can open the form. */
async function take(database: Database): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(
    `with next as (
      select submission_id from reply_emails
        join submissions on submissions.id = submission_id
        join forms on forms.id = form_id
      where send_at <= now() and trashed_at is null and stopped_at is null
        and case when about = 'delivery' then true when about in ('state', 'correction', 'received') then ${isRequest} else told <> 'nothing' end
      order by send_at limit 1 for update of reply_emails skip locked
    ), taken as (
      update reply_emails
      set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ attempts, interval '1 day')
      from next where reply_emails.submission_id = next.submission_id returning reply_emails.*
    )
    select submission_id as id, taken.email as to, attempts, definition as form, submissions.language,
      submissions.number, submitted_at as "submittedAt", case when person_id is null then reply_code end as code, email_code as "emailCode",
      submissions.comment is not null or exists (
        select from marks where marks.submission_id = submissions.id and marks.comment is not null
      ) as "hasComments",
      case when about = 'correction' and correct_until is null then 'state' else about end as about, correct_until as until,
      sender.name as by, case when sender.is_email_verified then sender.email end as "byEmail"
    from taken
      join submissions on submissions.id = submission_id
      join form_versions on form_versions.form_id = submissions.form_id and form_versions.number = version
      left join users sender on sender.id = sent_by`,
  )
  return rows[0]
}

/** Tell who has sent something that its score is published, or that its request is in another state, and to others that there is something for them, one after another. It stops after the one that is being sent. */
export async function sendReplies(sender: Sender, isStopped = () => false): Promise<void> {
  const { database, email } = sender
  while (!isStopped()) {
    const taken = await take(database)
    if (!taken) return
    const { id, to, attempts, ...ready } = taken
    try {
      await email.send({ to, ...replyEmailOf(ready, sender) })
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

/** If something else has been said meanwhile, there is another one to send. */
const finish = (database: Database, id: string, failure?: Failure) =>
  database.query(
    `with done as (
      delete from reply_emails where submission_id = $1 and attempts > 0 returning about
    )
    update submissions
    set notice_sent_at = case when $2::text is null then now() end, notice_failure = $2
    from done where submissions.id = $1 and about = 'delivery'`,
    [id, failure],
  )

/** If the server of email does not work, one is tried from time to time, and not all of them. */
const waitAWhile = (database: Database) =>
  database.query(`update reply_emails set send_at = greatest(send_at, now() + interval '1 minute')`)
