import { colourOf, type Form, readEmail, translated } from '@kaduforms/core'
import { emailPage, escaped, imageOf } from './email-page.ts'
import type { Message } from './email.ts'
import type { Sent } from './invitation-email.ts'
import { type About, type ReplyWords, replyWordsOf } from './reply-words.ts'

/** What an email to say that there is something to read is made from. */
export interface Reply {
  about: About
  form: Form
  /** The one in which it was answered. Nothing if the form only had one. */
  language: string | null
  number: string
  submittedAt: Date
  hasComments: boolean
  /** Until when it can be corrected, if it is asked. */
  until: Date | null
  /** The link that opens it without an account. Nothing if it was sent with one. */
  code: string | null
  /** Who has published the score. Nothing of a request: who reviews it is not said. */
  by: string | null
  /** Where what is replied goes. Nothing if nobody has checked that address. */
  byEmail: string | null
}

/** It does not say the score, nor what has been decided, nor anything that has been answered. */
export function replyEmailOf(
  { about, form: original, language, number, submittedAt, hasComments, until, code, by, byEmail }: Reply,
  { institution, publicUrl, timeZone, color }: Sent,
): Omit<Message, 'to'> {
  const form = translated(original, language ?? original.language)
  const words = replyWordsOf(about, form.language, original.language)
  const subject = words.subject(form.title)
  const dayOf = (date: Date) => date.toLocaleDateString(words.locale, { dateStyle: 'long', timeZone })
  const more = [
    ...(hasComments && about === 'score' ? [words.hasComments] : []),
    ...(until && about === 'correction' ? [words.until(dayOf(until))] : []),
  ]
  const address = code ? `${publicUrl}/reply/${code}` : `${publicUrl}/sent/${number}`
  const sent = dayOf(submittedAt)
  const which = words.which(sent, number)
  const isOfRequest = about === 'state' || about === 'correction'
  const { note, replyTo } = isOfRequest ? toAskTheUnit(form, words) : toAsk(words, by, byEmail)
  const notes = [code ? words.onlyYours : words.needsAccount, ...(note ? [note] : [])]
  return {
    subject,
    text: [
      `${institution}\n${form.title}`,
      [words.says, ...more].join(' '),
      which,
      `${words.see}:\n${address}`,
      `--\n${notes.join('\n')}`,
    ].join('\n\n'),
    html: emailPage({
      language: form.language,
      subject,
      institution,
      title: form.title,
      image: imageOf(form, publicUrl),
      colour: colourOf(form.look, color),
      lead: [[`<strong>${escaped(words.says)}</strong>`, ...more.map(escaped)].join(' '), escaped(which)]
        .map((line) => `<p style="margin:0;padding-top:8px">${line}</p>`)
        .join('\n'),
      button: { says: words.see, address, otherwise: words.otherwise },
      notes: notes.map(escaped),
    }),
    ...(replyTo && { replyTo }),
  }
}

interface Asking {
  note?: string
  replyTo?: NonNullable<Message['replyTo']>
}

const toAsk = (words: ReplyWords, by: string | null, byEmail: string | null): Asking =>
  by && byEmail ? { note: words.questions(by), replyTo: { name: by, address: byEmail } } : {}

/** To who answers for the form, and not to the person who has reviewed this one. */
function toAskTheUnit({ contact, responsible }: Form, words: ReplyWords): Asking {
  const said = contact?.trim()
  if (!said) return {}
  const address = readEmail(said)
  if (!address) return { note: words.ask(said) }
  const name = responsible?.trim() || address
  return { note: words.questions(name), replyTo: { name, address } }
}
