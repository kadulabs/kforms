import { colourOf, type Form, over, toWrite } from '@kforms/core'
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
  image: { address: string; alt: string } | undefined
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

/** The one over the title, if it is wide: here it cannot be cut, and another one would take all the window. */
function imageOf({ look }: Form, publicUrl: string): Said['image'] {
  const { banner, cover } = look ?? {}
  if (!banner || cover === 'title' || banner.width < 2 * banner.height) return undefined
  return {
    address: `${publicUrl}/api/images/${banner.sha256}`,
    alt: banner.decorative ? '' : (banner.alt ?? ''),
  }
}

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

const plain = (text: string) => text.replaceAll('**', '')

const textOf = ({ words, institution, title, invites, about, message, address, term, notes, noMore }: Said) =>
  [
    `${institution}\n${title}`,
    [invites, about].filter(Boolean).join(' '),
    ...(message ? [message] : []),
    `${words.answer}:\n${address}`,
    ...(term ? [plain(term)] : []),
    `--\n${notes.join('\n')}`,
    ...(noMore ? [`${words.noMore}:\n${noMore}`] : []),
  ].join('\n\n')

const signs: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const escaped = (text: string) => text.replaceAll(/[&<>"]/g, (sign) => signs[sign]!)
const inLines = (text: string) => escaped(text).replaceAll(/\r?\n/g, '<br>')
const withBold = (text: string) => escaped(text).replaceAll(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')

const font = `system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif`
const table = 'role="presentation" cellpadding="0" cellspacing="0" border="0"'

/** With tables, and each style in its place: many programs of email do not know anything more modern. */
function htmlOf(said: Said, colour: string): string {
  const { words, language, institution, title, subject, image, invites, about, message, address, term } = said
  const { notes, noMore } = said
  const link = `color:${toWrite(colour)}`
  // It can be cut after these signs, if it does not fit.
  const shown = escaped(address.replace(/^https?:\/\//, '')).replaceAll(/[/?]/g, '$&<wbr>')
  const top = image ? '' : `border-top:4px solid ${colour};`
  return `<!doctype html>
<html lang="${escaped(language)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escaped(subject)}</title>
<style>
@media (max-width: 480px) {
  .mail { padding: 0 !important }
  .card { border-left: 0 !important; border-right: 0 !important }
  .part { padding-left: 16px !important; padding-right: 16px !important }
  .press { display: block !important }
}
</style>
</head>
<body style="margin:0;background:#f2f3f6">
${term ? `<div style="display:none;max-height:0;overflow:hidden">${escaped(plain(term))}</div>` : ''}
<table ${table} width="100%" style="background:#f2f3f6"><tr><td class="mail" align="center" style="padding:24px 16px">
<table class="card" ${table} width="100%" style="max-width:600px;border:1px solid #cfd3db;${top}background:#ffffff;font-family:${font};font-size:16px;line-height:24px;color:#1a1c22;text-align:left">
${
  image
    ? `<tr><td style="border-bottom:1px solid #cfd3db;font-size:0;line-height:0"><img src="${escaped(image.address)}" width="600" alt="${escaped(image.alt)}" style="display:block;width:100%;height:auto;border:0"></td></tr>`
    : ''
}
<tr><td class="part" style="padding:20px 28px 0">
<p style="margin:0;font-size:14px;line-height:20px;font-weight:600;color:#555a66">${escaped(institution)}</p>
<h1 style="margin:2px 0 0;font-size:24px;line-height:30px;font-weight:700">${escaped(title)}</h1>
<p style="margin:0;padding-top:8px"><strong>${escaped(invites)}</strong> ${inLines(about)}</p>
</td></tr>
<tr><td class="part" style="padding:16px 28px 0">
<table ${table} width="100%"><tr><td style="padding:2px 0 2px 14px;border-left:3px solid #cfd3db"><p id="message" style="margin:0">${inLines(message)}</p></td></tr></table>
</td></tr>
<tr><td class="part" style="padding:20px 28px 0">
<table class="press" ${table}><tr><td style="border-radius:3px;background:${colour}"><a class="press" href="${escaped(address)}" style="display:inline-block;padding:11px 28px;border:1px solid ${colour};border-radius:3px;font-size:16px;line-height:20px;font-weight:600;text-align:center;text-decoration:none;color:${over(colour)}">${words.answer}</a></td></tr></table>
${term ? `<p style="margin:0;padding-top:10px">${withBold(term)}</p>` : ''}
<p style="margin:0;padding-top:6px;font-size:14px;line-height:20px;color:#555a66">${words.otherwise}<br><a href="${escaped(address)}" style="${link};overflow-wrap:anywhere">${shown}</a></p>
</td></tr>
<tr><td class="part" style="padding:20px 28px 24px">
<table ${table} width="100%"><tr><td style="padding-top:14px;border-top:1px solid #e2e5ea;font-size:13px;line-height:19px;color:#555a66">
${notes.map((note, index) => `<p style="margin:0${index > 0 ? ';padding-top:6px' : ''}">${escaped(note)}</p>`).join('\n')}
${noMore ? `<p style="margin:0;padding-top:6px"><a href="${escaped(noMore)}" style="${link}">${words.noMore}</a></p>` : ''}
</td></tr></table>
</td></tr>
</table>
</td></tr></table>
</body>
</html>
`
}
