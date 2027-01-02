import { colourOf, type Form, toWrite } from '@kaduforms/core'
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
  /** To who is in charge of something: what has not arrived of theirs, each one with the link where it is already chosen. */
  missing?: { label: string; address: string }[] | undefined
  /** Where somebody says that it does not want more emails. Nothing if it is only a trial. */
  noMore?: { page: string; oneClick: string } | undefined
}

/** What the installation says. */
export interface Sent {
  institution: string
  publicUrl: string
  timeZone: string
  /** The address of the mailbox, if what people send by email arrives here. */
  inbox?: string | undefined
  /** The colour of the university. */
  color?: string | undefined
}

/** The same, to who is in charge of something that has not arrived. */
export function proposalToWhoIsInCharge(form: Form, owner: string) {
  const words = invitationWordsOf(form.language)
  return { subject: words.reminderSubject(form.title), message: words.askForIt(owner) }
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
  missing: Invitation['missing']
  term: string | undefined
  notes: string[]
  noMore: string | undefined
}

function whatIsSaid(
  { form, isReminder, isAnonymous, owner, ownerEmail, noMore, ...invitation }: Invitation,
  { institution, publicUrl, timeZone }: Sent,
): Said {
  const words = invitationWordsOf(form.language)
  const { subject, message, address, missing } = invitation
  return {
    words,
    language: form.language,
    institution,
    title: form.title,
    subject,
    image: imageOf(form, publicUrl),
    invites: missing
      ? words.remindsWhatIsMissing(owner)
      : isReminder
        ? words.reminds(owner)
        : words.invites(owner),
    about: aboutOf(form),
    message: message.trim(),
    address,
    missing,
    term: termOf(invitation, words, timeZone),
    notes: [
      missing ? words.inCharge : isAnonymous ? words.personalAnonymous : words.personal,
      [
        ...(missing ? [words.alreadySent] : isReminder ? [words.alreadyAnswered] : []),
        ...(ownerEmail ? [words.questions(owner)] : []),
      ].join(' '),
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

/** The ones that are said. With many more, some programs cut the email. */
const mostMissing = 50
const whatIsMissing = ({ words, missing = [] }: Said) => ({
  heading: words.missing(missing.length),
  shown: missing.slice(0, mostMissing),
  rest: missing.length > mostMissing ? words.more(missing.length - mostMissing) : undefined,
})

function missingInText(said: Said): string {
  const { heading, shown, rest } = whatIsMissing(said)
  return [
    heading,
    ...shown.map(({ label, address }) => `- ${label}\n  ${address}`),
    ...(rest ? [rest] : []),
  ].join('\n')
}

/** Each one with its own button: they are different submissions. */
function missingInPage(said: Said, colour: string): string {
  const { heading, shown, rest } = whatIsMissing(said)
  const cell = 'padding:8px 0;border-top:1px solid #e2e5ea'
  const rows = shown.map(
    ({ label, address }) =>
      `<tr><td style="${cell};padding-right:12px">${escaped(label)}</td><td align="right" style="${cell};white-space:nowrap"><a href="${escaped(address)}" style="display:inline-block;padding:5px 14px;border:1px solid ${toWrite(colour)};border-radius:3px;font-size:14px;line-height:20px;font-weight:600;text-decoration:none;color:${toWrite(colour)}">${escaped(said.words.answer)}</a></td></tr>`,
  )
  return `<tr><td class="part" style="padding:20px 28px 0">
<p style="margin:0;padding-bottom:6px;font-weight:600">${escaped(heading)}</p>
<table ${table} width="100%">
${rows.join('\n')}
</table>
${rest ? `<p style="margin:0;padding-top:6px">${escaped(rest)}</p>` : ''}
${said.term ? `<p style="margin:0;padding-top:10px">${withBold(said.term)}</p>` : ''}
</td></tr>
`
}

const textOf = (said: Said) => {
  const { words, institution, title, invites, about, message, address, term, notes, noMore } = said
  return [
    `${institution}\n${title}`,
    [invites, about].filter(Boolean).join(' '),
    ...(message ? [message] : []),
    said.missing ? missingInText(said) : `${words.answer}:\n${address}`,
    ...(term ? [withoutBold(term)] : []),
    `--\n${notes.join('\n')}`,
    ...(noMore ? [`${words.noMore}:\n${noMore}`] : []),
  ].join('\n\n')
}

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
${said.missing ? missingInPage(said, colour) : ''}`,
    ...(!said.missing && {
      button: { says: words.answer, address, under: term && withBold(term), otherwise: words.otherwise },
    }),
    notes: [...notes.map(escaped), ...(noMore ? [linkTo(noMore, words.noMore, colour)] : [])],
  })
}
