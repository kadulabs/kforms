import {
  type Expected,
  type ExpectedAnswers,
  type Mailing,
  peopleToRemind,
  stateOfExpected,
} from '@kaduforms/api'
import { type Form, type Question, questionsOf } from '@kaduforms/core'
import { newCode } from './codes.ts'
import { type Database, inTransaction } from './database.ts'
import { readExpected, type Saying } from './expected.ts'
import { state } from './forms.ts'
import { type Invitation, invitationOf } from './invitation-email.ts'
import { type Failure, leftToday } from './invitees.ts'
import { addressesOf, mostAttempts, refusalOf } from './mailings.ts'
import type { Sender } from './outbox.ts'

// Who is in charge of something that has not arrived receives one email with all that is missing of theirs, and not one for each
// thing. What is missing is looked for when it is sent: meanwhile it can have arrived.

/**
 * To who is in charge of what is missing, or only of some of it. If they are more than the ones that somebody can write to today,
 * nobody is.
 */
export async function remindWhoIsInCharge(
  database: Database,
  { formId, question, personId }: Saying,
  { subject, message, options }: Mailing & { options?: string[] },
  most: number,
): Promise<'nobody_to_remind' | 'too_many' | undefined> {
  const asked = questionIn(await readExpected(database, formId), question)
  const emails = peopleToRemind(
    asked?.options.filter(({ id }) => options === undefined || options.includes(id)) ?? [],
  ).map(({ email }) => email)
  if (emails.length === 0) return 'nobody_to_remind'
  return inTransaction(database, async (connection) => {
    // Two at the same time could be more than what there is, or write twice to the same person.
    await connection.query('select from forms where id = $1 for update', [formId])
    if (emails.length > (await leftToday(connection, personId, most))) return 'too_many'
    const { rowCount } = await connection.query(
      `with mailing as (
        insert into mailings (form_id, subject, message, is_reminder, sent_by) values ($1, $4, $5, true, $6) returning id
      )
      insert into in_charge_emails as written (form_id, email, code, question, mailing_id, asked_by)
      select $1, person.email, code, $7, mailing.id, $6 from mailing, unnest($2::text[], $3::text[]) as person (email, code)
      on conflict (form_id, email) do update
      set question = excluded.question, mailing_id = excluded.mailing_id, asked_by = excluded.asked_by, asked_at = now(),
        send_at = now(), attempts = 0, failure = null
      where not written.has_opted_out and written.send_at is null
        and (written.reminded_at is null or written.reminded_at <= now() - interval '1 day')`,
      [formId, emails, emails.map(newCode), subject, message, personId, question],
    )
    return rowCount === 0 ? 'nobody_to_remind' : undefined
  })
}

const questionIn = ({ questions }: Pick<Expected, 'questions'>, asked: string) =>
  questions.find(({ id }) => id === asked)

/** What the email of a person says that is missing. */
export function missingOf(
  { form, address }: { form: Form; address: string },
  { id: question, options }: ExpectedAnswers,
  email: string | undefined,
): NonNullable<Invitation['missing']> {
  return options
    .filter(
      (option) =>
        stateOfExpected(option) === 'missing' && option.inCharge.some((person) => person.email === email),
    )
    .map(({ id, label }) => ({
      label,
      address: `${address}#${new URLSearchParams(givenFor(questionsOf(form.pages), question, id))}`,
    }))
}

/** What its link leaves answered: that option and, if it is only offered with some answers of another question, one of them. */
export function givenFor(questions: Question[], asked: string, option: string): [string, string][] {
  const question = questions.find(({ id }) => id === asked)
  if (question?.type !== 'choice' && question?.type !== 'choices') return [[asked, option]]
  const { options, optionsBy } = question
  const before = options.find(({ id }) => id === option)?.onlyWith?.[0]
  return [
    ...(optionsBy !== undefined && before !== undefined ? givenFor(questions, optionsBy, before) : []),
    [asked, option],
  ]
}

interface Taken extends Omit<Invitation, 'address' | 'noMore' | 'missing'> {
  formId: string
  to: string
  slug: string
  code: string
  question: string
  attempts: number
}

/** Take one that has to be sent, as the invitations. Not while nobody can answer the form. */
async function take(database: Database): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(
    `with next as (
      select form_id, email from in_charge_emails join forms on forms.id = form_id
      where send_at <= now() and not has_opted_out and trashed_at is null and ${state} = 'open'
      order by send_at, email limit 1 for update of in_charge_emails skip locked
    ), taken as (
      update in_charge_emails as written
      set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ attempts, interval '1 day')
      from next where written.form_id = next.form_id and written.email = next.email returning written.*
    )
    select taken.form_id as "formId", taken.email as to, code, question, attempts, slug, definition as form,
      true as "isReminder", false as "isAnonymous", mailings.subject, message, sender.name as owner,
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
export async function sendReminders(sender: Sender, isStopped = () => false): Promise<void> {
  const { database, email, publicUrl } = sender
  while (!isStopped()) {
    const taken = await take(database)
    if (!taken) return
    const { formId, to, slug, code, question, attempts, ...written } = taken
    const links = addressesOf(publicUrl, slug, code)
    const asked = questionIn(await readExpected(database, formId), question)
    const address = `${publicUrl}/${slug}`
    const missing = asked ? missingOf({ form: written.form, address }, asked, to) : []
    try {
      if (missing.length > 0)
        await email.send({
          to,
          ...invitationOf({ ...written, missing, address, noMore: links.noMore }, sender),
        })
      await finish(database, formId, to, { isSent: missing.length > 0 })
    } catch (error) {
      const refusal = refusalOf(error)
      // It is not of this one: the rest would also fail.
      if (!refusal) {
        await waitAWhile(database)
        throw error
      }
      if (refusal.isForEver || attempts >= mostAttempts)
        await finish(database, formId, to, { isSent: false, failure: refusal.failure })
    }
  }
}

/** If everything had already arrived, nothing has been sent. */
const finish = (
  database: Database,
  formId: string,
  to: string,
  { isSent, failure }: { isSent: boolean; failure?: Failure },
) =>
  database.query(
    `update in_charge_emails set send_at = null, attempts = 0, failure = $4,
      reminded_at = case when $3::boolean then now() else reminded_at end
    where form_id = $1 and email = $2`,
    [formId, to, isSent, failure],
  )

/** If the server of email does not work, one is tried from time to time, and not all of them. */
const waitAWhile = (database: Database) =>
  database.query(
    `update in_charge_emails set send_at = greatest(send_at, now() + interval '1 minute') where send_at is not null`,
  )

/** Of who is no longer in charge of anything, nothing stays, unless it does not want more emails. */
export async function forgetWhoWasInCharge(database: Database): Promise<void> {
  await database.query(
    `delete from in_charge_emails as written
    where not has_opted_out and greatest(asked_at, reminded_at) < now() - interval '1 day' and not exists (
      select from in_charge where in_charge.form_id = written.form_id and in_charge.email = written.email)`,
  )
}
