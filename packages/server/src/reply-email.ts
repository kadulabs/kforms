import { colourOf, type Form, readEmail, translated } from '@kaduforms/core'
import { emailPage, escaped, imageOf, quoted } from './email-page.ts'
import type { Message } from './email.ts'
import type { Sent } from './invitation-email.ts'
import { answerAddressOf } from './mailbox-addresses.ts'
import { type About, canReplyIn, type ReplyWords, replyWordsOf } from './reply-words.ts'

/** What an email to say that there is something to read is made from. */
export interface Reply {
  about: Exclude<About, 'message'>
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
  /** What its person replies comes back to the request with this one. Nothing if it has not been in contact with who reviews it. */
  emailCode: string | null
  /** Who has published the score. Nothing of a request: who reviews it is not said. */
  by: string | null
  /** Where what is replied goes. Nothing if nobody has checked that address. */
  byEmail: string | null
}

/** It does not say the score, nor what has been decided, nor anything that has been answered. */
export function replyEmailOf(
  {
    about,
    form: original,
    language,
    number,
    submittedAt,
    hasComments,
    until,
    code,
    emailCode,
    by,
    byEmail,
  }: Reply,
  { institution, publicUrl, timeZone, color, inbox }: Sent,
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
  const { note, replyTo } =
    (isOfRequest.has(about) && toAnswer(form, words, { institution, inbox, emailCode })) ||
    whomToAsk[about](form, words, { by, byEmail })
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

const isOfRequest = new Set<About>(['state', 'correction', 'received'])

/** What it replies is a message of the request, if there is a mailbox. */
function toAnswer(
  form: Form,
  words: Words,
  { institution, inbox, emailCode }: Pick<Sent, 'institution' | 'inbox'> & Pick<Reply, 'emailCode'>,
): Asking | undefined {
  const address = inbox && emailCode ? answerAddressOf(inbox, emailCode) : undefined
  if (!address) return undefined
  const name = form.responsible?.trim() || institution
  return { note: words.questions(name), replyTo: { name, address } }
}

/** What the email with what who reviews a request has written is made from. */
export interface WrittenMessage extends Pick<
  Reply,
  'form' | 'language' | 'number' | 'submittedAt' | 'code' | 'emailCode'
> {
  text: string
}

/** With all that it says: to answer it, it has to be read, and who only has an email would not see it otherwise. */
export function messageEmailOf(
  { form: original, language, number, submittedAt, code, emailCode, text }: WrittenMessage,
  sent: Sent,
): Omit<Message, 'to'> {
  const { institution, publicUrl, timeZone, color } = sent
  const form = translated(original, language ?? original.language)
  const words = replyWordsOf('message', form.language, original.language)
  const subject = words.subject(form.title)
  const address = code ? `${publicUrl}/reply/${code}` : `${publicUrl}/sent/${number}`
  const which = words.which(
    submittedAt.toLocaleDateString(words.locale, { dateStyle: 'long', timeZone }),
    number,
  )
  const back = toAnswer(form, words, { ...sent, emailCode })
  // Without the mailbox, what is replied would not arrive to the request, but it is not lost if there is somebody to ask.
  const { replyTo } = back ?? toAskTheUnit(form, words)
  const notes = [
    ...(back ? [canReplyIn(form.language, original.language)] : []),
    code ? words.onlyYours : words.needsAccount,
  ]
  return {
    subject,
    text: [
      `${institution}\n${form.title}`,
      `${words.says} ${which}`,
      text,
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
      lead: [
        `<p style="margin:0;padding:8px 0"><strong>${escaped(words.says)}</strong> ${escaped(which)}</p>`,
        quoted(text, 'inherit'),
      ].join('\n'),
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

type Words = Pick<ReplyWords, 'questions' | 'ask'>
type ToAsk = (form: Form, words: Words, sender: Pick<Reply, 'by' | 'byEmail'>) => Asking

const toAsk: ToAsk = (_form, words, { by, byEmail }) =>
  by && byEmail ? { note: words.questions(by), replyTo: { name: by, address: byEmail } } : {}

/** To who answers for the form, and not to the person who has reviewed this one. */
export const toAskTheUnit = ({ contact, responsible }: Form, words: Words): Asking => {
  const said = contact?.trim()
  if (!said) return {}
  const address = readEmail(said)
  if (!address) return { note: words.ask(said) }
  const name = responsible?.trim() || address
  return { note: words.questions(name), replyTo: { name, address } }
}

const whomToAsk: Record<Reply['about'], ToAsk> = {
  score: toAsk,
  'other-score': toAsk,
  state: toAskTheUnit,
  correction: toAskTheUnit,
  received: toAskTheUnit,
  // Who has written it knows what it says.
  delivery: (form, words, sender) =>
    form.contact?.trim() ? toAskTheUnit(form, words) : toAsk(form, words, sender),
}
