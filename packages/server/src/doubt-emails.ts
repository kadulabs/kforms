import { colourOf, type Form, partsIn, translated } from '@kaduforms/core'
import type { Database } from './database.ts'
import { doubtWordsOf } from './doubt-words.ts'
import { emailPage, escaped, imageOf } from './email-page.ts'
import type { Message } from './email.ts'
import { state } from './forms.ts'
import type { Sent } from './invitation-email.ts'
import type { Failure } from './invitees.ts'
import { refusalOf } from './mailings.ts'
import type { Sender } from './outbox.ts'
import { toAskTheUnit } from './reply-email.ts'

/** What the email with the answer to what somebody has asked is made from. */
export interface RepliedDoubt {
  form: Form
  /** The one in which it was being read. Nothing if the form only had one. */
  language: string | null
  slug: string
  /** What it is about. */
  part: string
  text: string
  answer: string
  /** It asked with its account. */
  isKnown: boolean
  /** The form can be answered now. */
  isOpen: boolean
}

/** With the lines that somebody has written. */
const inLines = (text: string) => escaped(text).replaceAll('\n', '<br>')
const quoted = (text: string) =>
  `<p style="margin:0;padding:2px 0 2px 12px;border-left:3px solid #cfd3db;color:#555a66">${inLines(text)}</p>`

const line = (html: string, space = 8) => `<p style="margin:0;padding-top:${space}px">${html}</p>`

/** All of it is in the email: who asked without an account has no other place where to read it. */
export function doubtEmailOf(
  { form: original, language, slug, part, text, answer, isKnown, isOpen }: RepliedDoubt,
  { institution, publicUrl, color }: Pick<Sent, 'institution' | 'publicUrl' | 'color'>,
): Omit<Message, 'to'> {
  const form = translated(original, language ?? original.language)
  const words = doubtWordsOf(form.language, original.language)
  const subject = words.subject(form.title)
  const asked = words.asked(partsIn(form).find(({ id }) => id === part)?.name || undefined)
  const button = isOpen
    ? { says: words.openForm, address: `${publicUrl}/${slug}` }
    : isKnown
      ? { says: words.seeOwn, address: `${publicUrl}/sent` }
      : undefined
  const { note, replyTo } = toAskTheUnit(form, words)
  const notes = [...(isKnown && button ? [words.needsAccount] : []), ...(note ? [note] : [])]
  return {
    subject,
    text: [
      `${institution}\n${form.title}`,
      words.says,
      `${asked}\n${text}`,
      `${words.answer}\n${answer}`,
      ...(button ? [`${button.says}:\n${button.address}`] : []),
      ...(notes.length > 0 ? [`--\n${notes.join('\n')}`] : []),
    ].join('\n\n'),
    html: emailPage({
      language: form.language,
      subject,
      institution,
      title: form.title,
      image: imageOf(form, publicUrl),
      colour: colourOf(form.look, color),
      lead: [
        line(`<strong>${escaped(words.says)}</strong>`),
        line(escaped(asked), 16),
        quoted(text),
        line(`<strong>${escaped(words.answer)}</strong>`, 16),
        line(inLines(answer), 0),
      ].join('\n'),
      ...(button && { button: { ...button, otherwise: words.otherwise } }),
      notes: notes.map(escaped),
    }),
    ...(replyTo && { replyTo }),
  }
}

/** After these, in some four days, nobody tries again. */
const mostAttempts = 15

interface Taken extends RepliedDoubt {
  id: string
  to: string
  attempts: number
}

/** Take one that has to be sent, as the notices: its next hour is already written. Not if the form has been stopped or removed. */
async function take(database: Database): Promise<Taken | undefined> {
  const { rows } = await database.query<Taken>(
    `with next as (
      select doubts.id from doubts join forms on forms.id = form_id
      where send_at <= now() and trashed_at is null and stopped_at is null
      order by send_at limit 1 for update of doubts skip locked
    ), taken as (
      update doubts set attempts = attempts + 1, send_at = now() + least(interval '1 minute' * 2 ^ attempts, interval '1 day')
      from next where doubts.id = next.id returning doubts.*
    )
    select taken.id, coalesce(users.email, taken.email) as to, attempts, definition as form, taken.language, slug, part, text, answer,
      person_id is not null as "isKnown", ${state} = 'open' as "isOpen"
    from taken join forms on forms.id = form_id
      join form_versions on form_versions.form_id = forms.id and number = version
      left join users on users.id = person_id`,
  )
  return rows[0]
}

/** Send what has been answered, one after another. It stops after the one that is being sent. */
export async function sendDoubtReplies(sender: Sender, isStopped = () => false): Promise<void> {
  const { database, email } = sender
  while (!isStopped()) {
    const taken = await take(database)
    if (!taken) return
    const { id, to, attempts, ...replied } = taken
    try {
      await email.send({ to, ...doubtEmailOf(replied, sender) })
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
    `update doubts set send_at = null, attempts = 0, failure = $2, sent_at = case when $2::text is null then now() end
    where id = $1`,
    [id, failure],
  )

/** If the server of email does not work, one is tried from time to time, and not all of them. */
const waitAWhile = (database: Database) =>
  database.query(
    `update doubts set send_at = greatest(send_at, now() + interval '1 minute') where send_at is not null`,
  )
