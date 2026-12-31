import { colourOf, type Form } from '@kaduforms/core'
import {
  emailPage,
  type EmailPage,
  escaped,
  imageOf,
  linkTo,
  table,
  withBold,
  withoutBold,
} from './email-page.ts'
import type { Message } from './email.ts'
import { type InvitationWords, invitationWordsOf } from './invitation-words.ts'

/** What an email to who has been invited is made from. */
export interface Invitation {
  form: Form
  isReminder: boolean
  /** Its owner knows how many have answered, but not who. */
  isAnonymous: boolean
  subject: string
  message: string
  owner: string
  /** Where what is replied goes. Nothing if nobody has checked that address. */
  ownerEmail: string | undefined
  opensAt: Date | null
  closesAt: Date | null
  /** Where it is answered. */
  address: string
  /** Where somebody says that it does not want more emails. Nothing if it is only a trial. */
  noMore?: { page: string; oneClick: string } | undefined
}

/** What the installation says. */
export interface Sent {
  institution: string
  publicUrl: string
  timeZone: string
  /** The colour of the university. */
  color?: string | undefined
}

/** What is proposed to who is going to write it, in the language of the form. */
export function proposalOf(form: Form, owner: string, isReminder: boolean) {
  const words = invitationWordsOf(form.language)
  return isReminder
    ? { subject: words.reminderSubject(form.title), message: words.reminder(owner) }
    : { subject: words.subject(form.title), message: words.message(owner) }
}

export const senderOf = (form: Form, owner: string, institution: string) =>
  invitationWordsOf(form.language).from(owner, institution)

/** The same in text and in HTML. */
export function invitationOf(invitation: Invitation, installation: Sent): Omit<Message, 'to'> {
  const { form, owner, ownerEmail, subject, noMore } = invitation
  const said = whatIsSaid(invitation, installation)
  return {
    subject,
    text: textOf(said),
    html: htmlOf(said, colourOf(form.look, installation.color)),
    fromName: said.words.from(owner, installation.institution),
    ...(ownerEmail && { replyTo: { name: owner, address: ownerEmail } }),
    ...(noMore && {
      headers: {
        'List-Unsubscribe': `<${noMore.oneClick}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    }),
  }
}

/** What there is in the email, in its order. */
interface Said {
  words: InvitationWords
  language: string
  institution: string
  title: string
  subject: string
  image: EmailPage['image']
  invites: string
  about: string
  message: string
  address: string
  term: string | undefined
  notes: string[]
  noMore: string | undefined
}

function whatIsSaid(
  { form, isReminder, isAnonymous, owner, ownerEmail, noMore, ...invitation }: Invitation,
  { institution, publicUrl, timeZone }: Sent,
): Said {
  const words = invitationWordsOf(form.language)
  const { subject, message, address } = invitation
  return {
    words,
    language: form.language,
    institution,
    title: form.title,
    subject,
    image: imageOf(form, publicUrl),
    invites: isReminder ? words.reminds(owner) : words.invites(owner),
    about: aboutOf(form),
    message: message.trim(),
    address,
    term: termOf(invitation, words, timeZone),
    notes: [
      isAnonymous ? words.personalAnonymous : words.personal,
      [...(isReminder ? [words.alreadyAnswered] : []), ...(ownerEmail ? [words.questions(owner)] : [])].join(
        ' ',
      ),
    ].filter(Boolean),
    noMore: noMore?.page,
  }
}

/** Its line of the lists or, without it, the beginning of what it says. */
const aboutOf = ({ summary, description = '' }: Form) =>
  summary?.trim() ||
  description
    .trim()
    .split(/\n\s*\n/)[0]!
    .trim()

function termOf(
  { opensAt, closesAt }: Pick<Invitation, 'opensAt' | 'closesAt'>,
  words: InvitationWords,
  timeZone: string,
): string | undefined {
  const [opens, closes] = [
    opensAt && opensAt > new Date() ? written(opensAt, words, timeZone) : undefined,
    closesAt ? written(closesAt, words, timeZone, { isEnd: true }) : undefined,
  ]
  if (opens) return closes ? words.between(opens, closes) : words.since(opens)
  return closes && words.until(closes)
}

/** Its hour is only said if it is not the one in which a day begins or ends. */
function written(
  date: Date,
  { locale, at }: InvitationWords,
  timeZone: string,
  { isEnd = false }: { isEnd?: boolean } = {},
): string {
  const time = date.toLocaleTimeString('es-ES', { hour: 'numeric', minute: '2-digit', timeZone })
  const isWholeDay = time === '0:00' || (isEnd && time === '23:59')
  // Until the first moment of a day is until the end of the one before.
  const day = isEnd && time === '0:00' ? new Date(date.getTime() - 60_000) : date
  const said = day.toLocaleDateString(locale, { dateStyle: 'long', timeZone })
  return isWholeDay ? said : at(said, time)
}

const textOf = ({ words, institution, title, invites, about, message, address, term, notes, noMore }: Said) =>
  [
    `${institution}\n${title}`,
    [invites, about].filter(Boolean).join(' '),
    ...(message ? [message] : []),
    `${words.answer}:\n${address}`,
    ...(term ? [withoutBold(term)] : []),
    `--\n${notes.join('\n')}`,
    ...(noMore ? [`${words.noMore}:\n${noMore}`] : []),
  ].join('\n\n')

const inLines = (text: string) => escaped(text).replaceAll(/\r?\n/g, '<br>')

function htmlOf(said: Said, colour: string): string {
  const { words, invites, about, message, address, term, notes, noMore } = said
  return emailPage({
    ...said,
    colour,
    preview: term && withoutBold(term),
    lead: `<p style="margin:0;padding-top:8px"><strong>${escaped(invites)}</strong> ${inLines(about)}</p>`,
    before: `<tr><td class="part" style="padding:16px 28px 0">
<table ${table} width="100%"><tr><td style="padding:2px 0 2px 14px;border-left:3px solid #cfd3db"><p id="message" style="margin:0">${inLines(message)}</p></td></tr></table>
</td></tr>
`,
    button: { says: words.answer, address, under: term && withBold(term), otherwise: words.otherwise },
    notes: [...notes.map(escaped), ...(noMore ? [linkTo(noMore, words.noMore, colour)] : [])],
  })
}
