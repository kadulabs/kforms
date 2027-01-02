import type { Database } from './database.ts'
import { state } from './forms.ts'
import { type Invitation, invitationOf } from './invitation-email.ts'
import { type Failure, hasNothingToAnswer, isWaiting } from './invitees.ts'
import type { Sender } from './outbox.ts'

/** After these, in some four days, nobody tries again. */
export const mostAttempts = 15

/** Where who has been invited answers, and where it says that it does not want more emails. */
export const addressesOf = (publicUrl: string, slug: string, code: string) => ({
  address: `${publicUrl}/${slug}?i=${code}`,
  noMore: {
    page: `${publicUrl}/${slug}/no-more-emails?i=${code}`,
    oneClick: `${publicUrl}/api/invitations/${code}/opt-out`,
  },
})

interface Taken extends Omit<Invitation, 'address' | 'noMore'> {
  id: string
  to: string
  slug: string
  code: string
  attempts: number
  /** It is a reminder for somebody that has already answered. */
  isNotNeeded: boolean
}

/** Take one that has to be sent, as the notices: its next hour is already written. Not if the form is closed. */
async function take(database: Database): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(
    `with next as (
      select invitees.id from invitees join forms on forms.id = form_id
      where send_at <= now() and ${isWaiting} and trashed_at is null and ${state} in ('open', 'scheduled')
      order by send_at, invitees.id limit 1 for update of invitees skip locked
    ), taken as (
      update invitees set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ attempts, interval '1 day')
      from next where invitees.id = next.id returning invitees.*
    )
    select taken.id, taken.email as to, code, attempts, slug, definition as form, is_reminder as "isReminder",
      needs_account and is_anonymous as "isAnonymous", is_reminder and ${hasNothingToAnswer('taken')} as "isNotNeeded", mailings.subject, message, sender.name as owner,
      case when sender.is_email_verified then sender.email end as "ownerEmail", opens_at as "opensAt", closes_at as "closesAt"
    from taken
      join mailings on mailings.id = mailing_id
      join forms on forms.id = taken.form_id
      join form_versions on form_versions.form_id = forms.id and number = published_version
      join users sender on sender.id = mailings.sent_by`,
  )
  return rows[0]
}

/** Send all the ones that are waiting, one after another. It stops after the one that is being sent. */
export async function sendInvitations(sender: Sender, isStopped = () => false): Promise<void> {
  const { database, email, publicUrl } = sender
  while (!isStopped()) {
    const taken = await take(database)
    if (!taken) return
    const { id, to, slug, code, attempts, isNotNeeded, ...invitation } = taken
    try {
      if (!isNotNeeded)
        await email.send({
          to,
          ...invitationOf({ ...invitation, ...addressesOf(publicUrl, slug, code) }, sender),
        })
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

async function finish(database: Database, id: string, failure?: Failure) {
  await database.query(
    // In an anonymous form, that a reminder could not be sent would say that its person had not answered.
    `update invitees set send_at = null, attempts = 0,
      failure = case when not (is_reminder and needs_account and is_anonymous) then $2 end,
      invited_at = case when $2::text is null then coalesce(invited_at, now()) else invited_at end,
      reminded_at = case when is_reminder then now() else reminded_at end
    from mailings, forms where invitees.id = $1 and mailings.id = mailing_id and forms.id = invitees.form_id`,
    [id, failure],
  )
}

/** If the server of email does not work, one is tried from time to time, and not all of them. */
const waitAWhile = (database: Database) =>
  database.query(
    `update invitees set send_at = greatest(send_at, now() + interval '1 minute') where send_at is not null`,
  )

/** Why the server of email does not want one, if it is because of who had to receive it. */
export function refusalOf(error: unknown): { failure: Failure; isForEver: boolean } | undefined {
  const { command, responseCode, response } = error as {
    command?: string
    responseCode?: number
    response?: string
  }
  if (!responseCode || !['RCPT TO', 'DATA'].includes(command ?? '')) return undefined
  const isForEver = responseCode >= 500
  // Such as `550 5.1.1 User unknown`: the second one says of what it is.
  const [, subject, detail] = /\b[45]\.(\d{1,3})\.(\d{1,3})\b/.exec(response ?? '') ?? []
  if ((subject === '2' && detail === '2') || responseCode === 552 || (!subject && responseCode === 452))
    return { failure: 'full', isForEver }
  const isUnknown = subject
    ? subject === '1'
    : /unknown|not exist|no such|not found|invalid/i.test(response ?? '')
  return { failure: command === 'RCPT TO' && isUnknown ? 'unknown' : 'refused', isForEver }
}
