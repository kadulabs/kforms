import type { Database } from './database.ts'
import { refusalOf } from './mailings.ts'
import type { Sender } from './outbox.ts'
import { type ReadyScore, scoreEmailOf } from './score-email.ts'

/** After these, in some four days, nobody tries again. */
const mostAttempts = 15

interface Taken extends ReadyScore {
  id: string
  to: string
  attempts: number
}

/** Take one that has to be sent, as the notices: its next hour is already written. Not if nobody can open the form. */
async function take(database: Database): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(
    `with next as (
      select submission_id from score_emails
        join submissions on submissions.id = submission_id
        join forms on forms.id = form_id
      where send_at <= now() and trashed_at is null and stopped_at is null and told <> 'nothing'
      order by send_at limit 1 for update of score_emails skip locked
    ), taken as (
      update score_emails
      set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ attempts, interval '1 day')
      from next where score_emails.submission_id = next.submission_id returning score_emails.*
    )
    select submission_id as id, taken.email as to, attempts, definition as form, submissions.language,
      submissions.number, submitted_at as "submittedAt", case when person_id is null then score_code end as code,
      submissions.comment is not null or exists (
        select from marks where marks.submission_id = submissions.id and marks.comment is not null
      ) as "hasComments",
      is_change as "isChange", sender.name as by, case when sender.is_email_verified then sender.email end as "byEmail"
    from taken
      join submissions on submissions.id = submission_id
      join form_versions on form_versions.form_id = submissions.form_id and form_versions.number = version
      join users sender on sender.id = sent_by`,
  )
  return rows[0]
}

/** Tell who has answered that its score is published, one after another. It stops after the one that is being sent. */
export async function sendScores(sender: Sender, isStopped = () => false): Promise<void> {
  const { database, email } = sender
  while (!isStopped()) {
    const taken = await take(database)
    if (!taken) return
    const { id, to, attempts, ...ready } = taken
    try {
      await email.send({ to, ...scoreEmailOf(ready, sender) })
      await finish(database, id)
    } catch (error) {
      const refusal = refusalOf(error)
      // It is not of this one: the rest would also fail.
      if (!refusal) {
        await waitAWhile(database)
        throw error
      }
      if (refusal.isForEver || attempts >= mostAttempts) await finish(database, id)
    }
  }
}

/** If it has been published again meanwhile, there is another one to send. */
const finish = (database: Database, id: string) =>
  database.query('delete from score_emails where submission_id = $1 and attempts > 0', [id])

/** If the server of email does not work, one is tried from time to time, and not all of them. */
const waitAWhile = (database: Database) =>
  database.query(`update score_emails set send_at = greatest(send_at, now() + interval '1 minute')`)
