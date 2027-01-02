import { createHash, randomUUID } from 'node:crypto'
import { cleanText, readEmail as readAddress } from '@kaduforms/core'
import postalMime, { addressParser, type Email } from 'postal-mime'
import { nameOf } from './files.ts'

// What an email says, without knowing anything of the forms. Nothing of it is to be believed: who sends it writes what it wants.

/** Why it is not from somebody who waits for an answer. */
export type NotFromAPerson = 'automatic' | 'undelivered' | 'list' | 'no-reply' | 'junk'

export interface ReadEmail {
  /** What tells it from the others. */
  key: string
  /** The keys of the ones to which it answers. */
  answersTo: string[]
  from?: { address: string; name?: string }
  subject: string
  /** What its person has written in this one. */
  text: string
  /** With the emails to which it answers, and the signature. */
  wholeText: string
  sentAt?: Date
  /** To where it has been sent, or sent on. */
  recipients: string[]
  files: { name: string; content: Buffer }[]
  discarded?: NotFromAPerson
}

const mostText = 100_000
const mostFiles = 50
const mostAnswered = 50

/** It fails if it is not an email, or if it has been made to be hard to read. */
export async function readEmail(raw: Uint8Array): Promise<ReadEmail> {
  const email = await postalMime.parse(raw, {
    rfc822Attachments: true,
    maxPartCount: 1000,
    maxNestingDepth: 50,
  })
  const wholeText = clean(email.text ?? (email.html && (await textOf(email.html))) ?? '').slice(0, mostText)
  const recipients = recipientsOf(email)
  const from = senderOf(email, recipients)
  const sentAt = new Date(email.date ?? '')
  const discarded = whyDiscarded(email, from?.address, recipients)
  return {
    key: keyOf(email, raw),
    answersTo: [
      ...new Set(`${email.inReplyTo ?? ''} ${email.references ?? ''}`.match(/<[^<>\s]+>/g)?.map(hashOf)),
    ].slice(0, mostAnswered),
    ...(from && { from }),
    subject: inOneLine(email.subject ?? '').slice(0, 1000),
    text: whatIsNew(wholeText),
    wholeText,
    ...(!Number.isNaN(sentAt.valueOf()) && { sentAt }),
    recipients,
    files: email.attachments
      // What is drawn inside the text: logos, signatures and the dots that tell that it has been read.
      .filter(({ related }) => !related)
      .slice(0, mostFiles)
      .map(({ filename, content }, index) => ({
        name: nameOf(filename ?? `adjunto ${index + 1}`),
        content: Buffer.from(content as ArrayBuffer),
      })),
    ...(discarded && { discarded }),
  }
}

/** What is read in an HTML. An email that also has a text is the only thing with which the library does it. */
async function textOf(html: string): Promise<string> {
  const part = randomUUID()
  const { text = '' } = await postalMime.parse(
    [
      `content-type: multipart/mixed; boundary=${part}\n`,
      `--${part}\ncontent-type: text/plain\n\n`,
      `--${part}\ncontent-type: text/html; charset=utf-8\n\n${html}`,
      `--${part}--`,
    ].join('\n'),
  )
  return text
}

/** Without the blank lines that an HTML leaves, nor the signs that turn a text around. */
const clean = (text: string) =>
  cleanText(text.replaceAll(/[\u202a-\u202e\u2066-\u2069\ufeff]/g, ''))
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replaceAll(/\n{3,}/g, '\n\n')
const inOneLine = (text: string) => clean(text).replaceAll(/\s+/g, ' ')

/** Who wrote it. A group of people that sends it on can have put its own address there, with the real one beside it. */
function senderOf({ headers, from, replyTo = [] }: Email, recipients: string[]): ReadEmail['from'] {
  const original = addressParser(headers.find(({ key }) => key === 'x-original-from')?.value ?? '')
  const isOfGroup = from?.address && recipients.includes(from.address.toLowerCase())
  const sender = isOfGroup ? (original[0] ?? replyTo[0] ?? from) : from
  const address = sender?.address && readAddress(sender.address)?.toLowerCase()
  if (!address) return undefined
  const name = inOneLine(sender.name).slice(0, 200)
  return { address, ...(name && name.toLowerCase() !== address && { name }) }
}

/** The one that its server gave it. Without it, what it says: the same one can arrive twice. */
const keyOf = ({ messageId }: Email, raw: Uint8Array) => hashOf(messageId?.trim() || raw)
const hashOf = (said: string | Uint8Array) => createHash('sha256').update(said).digest('base64url')

/** Who sends it on keeps what it said, and only some servers write down where it has arrived. */
const whereItArrives = new Set([
  'to',
  'cc',
  'delivered-to',
  'x-delivered-to',
  'x-original-to',
  'envelope-to',
  'x-envelope-to',
  'x-forwarded-to',
  'resent-to',
  'resent-cc',
])
function recipientsOf({ headers }: Email): string[] {
  const written = headers.flatMap(({ key, value }) => {
    if (whereItArrives.has(key)) return addressParser(value, { flatten: true }).map(({ address }) => address)
    return key === 'received'
      ? [...value.matchAll(/\bfor\s+<([^<>\s]+)>/gi)].map(([, address]) => address)
      : []
  })
  return [...new Set(written.flatMap((address) => (address ? [address.toLowerCase()] : [])))]
}

const noReply =
  /^(no|do-?not|not?)[-_.]?(reply|responder|contestar|respongui|erantzun)\b|^(noreply|donotreply)/
const ofTheServer = /^(mailer-daemon|postmaster|mail-daemon)@/

/** As RFC 3834 says, and what servers and lists write in practice. */
function whyDiscarded(
  { headers }: Email,
  from: string | undefined,
  recipients: string[],
): NotFromAPerson | undefined {
  const all = new Map(headers.map(({ key, value }) => [key, value.trim().toLowerCase()]))
  const startsWith = (key: string, ...starts: string[]) =>
    starts.some((start) => all.get(key)?.startsWith(start))
  if (
    startsWith('content-type', 'multipart/report') ||
    all.has('x-failed-recipients') ||
    (from && ofTheServer.test(from))
  )
    return 'undelivered'
  if (startsWith('x-spam-flag', 'yes') || startsWith('x-spam-status', 'yes')) return 'junk'
  const isAutomatic =
    (all.has('auto-submitted') && !startsWith('auto-submitted', 'no')) ||
    all.has('x-autoreply') ||
    all.has('x-autorespond') ||
    startsWith('precedence', 'auto_reply')
  if (isAutomatic) return 'automatic'
  const isOfList =
    all.has('list-id') || all.has('list-unsubscribe') || startsWith('precedence', 'bulk', 'list', 'junk')
  // The address of a unit can be the one of a group, that sends on what is written to it: `<unit.example.org>`.
  const isOfUnit = recipients.some((each) => all.get('list-id')?.includes(`<${each.replace('@', '.')}>`))
  if (isOfList && !isOfUnit) return 'list'
  return !from || noReply.test(from) ? 'no-reply' : undefined
}

/** With what the programs of email write before what somebody answers. */
const beforeQuote = [
  /^-{2,}\s*(mensaje original|original message|missatge original|mensaxe orixinal|jatorrizko mezua|forwarded message|mensaje reenviado)\s*-{2,}$/i,
  /^_{20,}$/,
  // «El 2 de enero de 2027, Nuria Ferrer <nuria@example.org> escribió:», that can be in two lines.
  /^(el|en|on|o|le|am)\s.{5,300}(escribió|va escriure|escribiu|wrote|idatzi zuen|escreveu|a écrit|schrieb)\s?:$/is,
  // «De: … Enviado: … Para: …», with each one in its line.
  /^\*?(de|from|nork):\*?\s.+\n\*?(enviado|enviat|sent|fecha|data|date|bidalia)( el)?:\*?\s/i,
]
const signature = /^--\s?$/

/** Until what it answers to, or its signature. If there is nothing before them, all of it. */
export function whatIsNew(text: string): string {
  const lines = text.split('\n')
  const end = lines.findIndex((line, index) => {
    if (signature.test(line) || line.startsWith('>')) return true
    const [next = '', later = ''] = lines.slice(index + 1)
    return beforeQuote.some((start) =>
      [line, `${line}\n${next}`, `${line} ${next}`, `${line} ${next} ${later}`].some((some) =>
        start.test(some.trim()),
      ),
    )
  })
  const before = end < 0 ? text : lines.slice(0, end).join('\n').trim()
  return before || text
}
