import { colourOf, type Form, translated } from '@kaduforms/core'
import { emailPage, escaped, imageOf } from './email-page.ts'
import type { Message } from './email.ts'
import type { Sent } from './invitation-email.ts'
import { scoreWordsOf } from './score-words.ts'

/** What an email to say that there is a score is made from. */
export interface ReadyScore {
  form: Form
  /** The one in which it was answered. Nothing if the form only had one. */
  language: string | null
  number: string
  submittedAt: Date
  hasComments: boolean
  /** It could already read one, and now it is another one. */
  isChange: boolean
  /** The link that opens it without an account. Nothing if it was sent with one. */
  code: string | null
  /** Who has published it. */
  by: string
  /** Where what is replied goes. Nothing if nobody has checked that address. */
  byEmail: string | null
}

/** It does not say the score, nor anything that has been answered. */
export function scoreEmailOf(
  { form: original, language, number, submittedAt, hasComments, isChange, code, by, byEmail }: ReadyScore,
  { institution, publicUrl, timeZone, color }: Sent,
): Omit<Message, 'to'> {
  const form = translated(original, language ?? original.language)
  const words = scoreWordsOf(form.language, original.language)
  const { subject: subjectOf, says } = isChange ? words.changed : words.ready
  const subject = subjectOf(form.title)
  const comments = hasComments && !isChange ? [words.hasComments] : []
  const address = code ? `${publicUrl}/score/${code}` : `${publicUrl}/sent/${number}`
  const sent = submittedAt.toLocaleDateString(words.locale, { dateStyle: 'long', timeZone })
  const which = words.which(sent, number)
  const notes = [code ? words.onlyYours : words.needsAccount, ...(byEmail ? [words.questions(by)] : [])]
  return {
    subject,
    text: [
      `${institution}\n${form.title}`,
      [says, ...comments].join(' '),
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
      lead: [[`<strong>${escaped(says)}</strong>`, ...comments.map(escaped)].join(' '), escaped(which)]
        .map((line) => `<p style="margin:0;padding-top:8px">${line}</p>`)
        .join('\n'),
      button: { says: words.see, address, otherwise: words.otherwise },
      notes: notes.map(escaped),
    }),
    ...(byEmail && { replyTo: { name: by, address: byEmail } }),
  }
}
