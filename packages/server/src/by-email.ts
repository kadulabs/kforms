import { randomUUID } from 'node:crypto'
import type { ByEmail, Discarded, DiscardedEmails, LostFile, SubmissionEmail } from '@kaduforms/api'
import {
  type Answers,
  answersOfEmail,
  type EmailAnswers,
  emailParts,
  fileProblem,
  type Form,
  knownEmailAnswers,
  mostFilesOf,
  questionsForEmail,
  questionsOf,
  type SentFile,
  usualEmailAnswers,
} from '@kaduforms/core'
import { newCode } from './codes.ts'
import { type Connection, type Database, inTransaction } from './database.ts'
import { type Attachments, receiveFile } from './files.ts'
import { noticesOf } from './parts.ts'
import { type ReadEmail, readEmail, whatIsNew } from './read-email.ts'
import { isRequest } from './requests.ts'
import { newNumber } from './submissions.ts'
import { checkToday } from './today.ts'

// The requests that arrive by email. All of them come to the same mailbox, and the address says of which form each one is.

/** From the same person to the same form, in an hour: two programs that answer each other would never end. */
const mostInAnHour = 20
/** What has not been a submission is here for these days, in case it should have been one. */
export const daysDiscarded = 30
const megabyte = 1_000_000

export interface Receiving {
  database: Database
  /** The one of the mailbox, without the one of any form. */
  address: string
  attachments: Attachments | undefined
  timeZone: string
}

/** What can go before the `@`, in all the servers. */
const longestLocal = 64

/** `solicitudes+ayudas@example.org`: where the requests of a form arrive. Nothing if none of its addresses fits in an email. */
export function emailAddressOf(address: string, slugs: (string | null)[]): string | undefined {
  const [local = '', domain] = address.split('@')
  const slug = slugs.find((each) => each && local.length + 1 + each.length <= longestLocal)
  return slug ? `${local}+${slug}@${domain}` : undefined
}

/** The addresses of the forms to which an email has been sent. */
export function slugsIn(recipients: string[], address: string): string[] {
  const [name = '', domain = ''] = address.toLowerCase().split('@')
  return recipients.flatMap((recipient) => {
    const [local = '', at] = recipient.split('@')
    return at === domain && local.startsWith(`${name}+`) ? [local.slice(name.length + 1)] : []
  })
}

interface Receiver {
  formId: string
  version: number
  form: Form
  /** Nothing if nobody has chosen it. */
  chosen: EmailAnswers | null
  isSuspended: boolean
}
const receiverIn = `forms.id as "formId", published_version as version, definition as form, email_answers as chosen,
  stopped_at is not null as "isSuspended"`

/** The forms that take it. None if it is not known of which one it is. */
async function receiversOf(database: Database, slugs: string[]): Promise<Receiver[]> {
  if (slugs.length === 0) return []
  const { rows } = await database.query<Receiver>(
    `select ${receiverIn} from forms join form_versions on form_id = forms.id and number = published_version
    where forms.id in (select form_id from form_addresses where form_addresses.slug = any($1))
      and takes_email and trashed_at is null and not is_delivered and ${isRequest}`,
    [slugs],
  )
  return rows
}

/**
 * Keep an email as a submission of its form, or apart if nobody waits for an answer to it. It says to how many forms it has gone:
 * the same one can arrive twice, and it is only kept once. If it fails, it has to be tried again.
 */
export async function receiveEmail(receiving: Receiving, raw: Uint8Array): Promise<number> {
  // One that cannot be understood would not be tomorrow either.
  const email = await readEmail(raw).catch(() => undefined)
  if (!email) return 0
  const receivers = await receiversOf(receiving.database, slugsIn(email.recipients, receiving.address))
  // oxlint-disable-next-line no-await-in-loop -- Almost always there is only one.
  for (const receiver of receivers) await keep(receiving, receiver, email, raw)
  return receivers.length
}

async function keep(receiving: Receiving, receiver: Receiver, email: ReadEmail, raw: Uint8Array) {
  const { database, address, attachments } = receiving
  const { formId } = receiver
  const { from } = email
  const isOwn = from && (from.address === address || slugsIn([from.address], address).length > 0)
  const { rows } = await database.query<{ isKept: boolean; isTooMany: boolean }>(
    `select exists (select from emails where form_id = $1 and key = $2) as "isKept",
      (select count(*) >= $4 from emails where form_id = $1 and from_address = $3 and arrived_at > now() - interval '1 hour') as "isTooMany"`,
    [formId, email.key, from?.address, mostInAnHour],
  )
  const { isKept, isTooMany } = rows[0]!
  if (isKept) return
  const discarded: Discarded | undefined =
    (isOwn ? 'automatic' : email.discarded) ??
    (isTooMany ? 'too-many' : receiver.isSuspended ? 'suspended' : undefined)

  const { kept, lost } = await keepFiles(database, formId, email.files, attachments)
  const original = attachments && (await keepOriginal(database, formId, raw, attachments))
  await inTransaction(database, async (connection) => {
    const { subject, text } = email
    const said = { from, subject, text, files: kept, isTold: true }
    const created = discarded
      ? undefined
      : await createSubmission(connection, receiver, said, receiving.timeZone)
    const { rows: added } = await connection.query<{ id: string }>(
      `insert into emails (form_id, submission_id, key, sent_at, from_address, from_name, subject, text, discarded, lost)
      values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id`,
      [
        formId,
        created?.id,
        email.key,
        email.sentAt,
        from?.address,
        from?.name,
        email.subject,
        email.wholeText,
        discarded,
        JSON.stringify(lost),
      ],
    )
    await connection.query(
      'update files set email_id = $1, submission_id = $2, is_email = id is not distinct from $4 where id = any($3)',
      [added[0]!.id, created?.id, [...kept.map(({ id }) => id), ...(original ? [original] : [])], original],
    )
  })
}

/** Any file that is not a program, as if nobody had asked for anything else. */
const anyFile = { id: '', type: 'file', label: '' } as const

/** One after another: they can be large. What cannot be kept is told to who reads the email. */
async function keepFiles(
  database: Database,
  formId: string,
  files: ReadEmail['files'],
  attachments: Attachments | undefined,
): Promise<{ kept: SentFile[]; lost: LostFile[] }> {
  const kept: SentFile[] = []
  const lost: LostFile[] = []
  for (const { name, content } of files) {
    if (content.length === 0) continue
    const file = { name, size: content.length }
    const problem = fileProblem({ ...anyFile, maxSize: attachments?.limit ?? 1 }, file, attachments?.limit)
    if (!attachments || problem) {
      lost.push({ name, why: problem?.code === 'program' ? 'program' : problem ? 'too-heavy' : 'no-files' })
      continue
    }
    // oxlint-disable-next-line no-await-in-loop -- The antivirus also takes them one after another.
    const arrived = await receiveFile(database, piecesOf(content), {
      formId,
      name,
      largest: attachments.limit * megabyte,
      scan: attachments.scan,
    })
    if (!('refused' in arrived)) kept.push({ id: arrived.id, name, size: arrived.size })
    else if (arrived.refused === 'not_scanned') throw arrived.error
    else lost.push({ name, why: arrived.refused === 'infected' ? 'virus' : 'too-heavy' })
  }
  return { kept, lost }
}

/** As it came. Not if it has a virus inside, and its text is kept anyway. */
async function keepOriginal(
  database: Database,
  formId: string,
  raw: Uint8Array,
  { scan }: Attachments,
): Promise<string | undefined> {
  const arrived = await receiveFile(database, piecesOf(Buffer.from(raw)), {
    formId,
    name: 'correo.eml',
    largest: raw.length,
    scan,
  })
  if (!('refused' in arrived)) return arrived.id
  if (arrived.refused === 'not_scanned') throw arrived.error
  return undefined
}

async function* piecesOf(content: Buffer): AsyncGenerator<Buffer> {
  yield content
}

interface Said {
  from: ReadEmail['from']
  subject: string
  text: string
  files: SentFile[]
  /** When it arrived, if it was before. */
  at?: Date
  /** An email tells who has written it that it has arrived. */
  isTold: boolean
}

/** With what the email answers, and without asking for the rest: nobody saw the questions. */
async function createSubmission(
  connection: Connection,
  { formId, version, form, chosen }: Omit<Receiver, 'isSuspended'>,
  { from, subject, text, files, at, isTold }: Said,
  timeZone: string,
): Promise<{ id: string; number: string }> {
  const answering = chosen ?? usualEmailAnswers(form)
  const answers = rightIn(
    form,
    answersOfEmail(form, answering, {
      text,
      subject: subject || undefined,
      name: from?.name,
      address: from?.address,
      files: acceptedBy(form, answering.files, files),
    }),
    timeZone,
  )
  const { rows } = await connection.query<{ id: string; number: string }>(
    `with created as (
      insert into submissions (key, form_id, version, answers, number, reply_code, emailed_from, emailed_name, submitted_at)
      values ($1, $2, $3, $4, $5, $6, $7, $8, coalesce($10, now())) returning id, number, form_id, answers
    ), counted as (
      update notices set pending = pending + 1 ${noticesOf('created')}
    ), told as (
      insert into reply_emails (submission_id, email, about) select id, $7, 'received' from created where $9 and $7::text is not null
    )
    select id, number from created`,
    [
      randomUUID(),
      formId,
      version,
      JSON.stringify(answers),
      newNumber(),
      // The link that tells in which state it is arrives by email.
      from && newCode(),
      from?.address,
      from?.name,
      isTold,
      at,
    ],
  )
  return rows[0]!
}

/** The ones that the question takes. The others are only in the email. */
function acceptedBy(form: Form, id: string | undefined, files: SentFile[]): SentFile[] | undefined {
  const question = questionsOf(form.pages).find((each) => each.id === id)
  if (question?.type !== 'file') return undefined
  const accepted = files.filter((file) => !fileProblem(question, file)).slice(0, mostFilesOf(question))
  return accepted.length > 0 ? accepted : undefined
}

/** What is wrong is left out, as if it had not been answered. What is missing is still missing. */
function rightIn(form: Form, answers: Answers, timeZone: string): Answers {
  const { problems } = checkToday(form, answers, timeZone)
  const wrong = new Set(problems.flatMap(({ code, question }) => (code === 'missing' ? [] : [question])))
  const right = Object.entries(answers).filter(([id]) => !wrong.has(id))
  return checkToday(form, Object.fromEntries(right), timeZone).answers
}

// What is decided of it, and what was not a submission.

/** How it is now, for who can change it. Nothing if the form is not a request. */
export async function byEmailOf(
  database: Database,
  formId: string,
  address: string,
): Promise<ByEmail | undefined> {
  const { rows } = await database.query<{
    isOn: boolean
    form: Form
    chosen: EmailAnswers | null
    slugs: (string | null)[]
  }>(
    `select takes_email as "isOn", definition as form, email_answers as chosen, array[slug, short] as slugs
    from forms join form_versions on form_id = forms.id and number = published_version
    where forms.id = $1 and ${isRequest}`,
    [formId],
  )
  if (!rows[0]) return undefined
  const { isOn, form, chosen, slugs } = rows[0]
  const own = emailAddressOf(address, slugs)
  return {
    isOn,
    ...(own && { address: own }),
    answers: knownEmailAnswers(form, chosen ?? usualEmailAnswers(form)),
    questions: Object.fromEntries(
      emailParts.map((part) => [part, questionsForEmail(form, part).map(({ id, label }) => ({ id, label }))]),
    ) as ByEmail['questions'],
  }
}

export async function changeByEmail(
  database: Database,
  formId: string,
  { isOn, answers }: { isOn: boolean; answers?: EmailAnswers | undefined },
): Promise<void> {
  await database.query(
    'update forms set takes_email = $2, email_answers = coalesce($3, email_answers) where id = $1',
    [formId, isOn, answers && JSON.stringify(answers)],
  )
}

interface Row {
  at: Date
  address: string | null
  name: string | null
  subject: string
  text: string
  lost: LostFile[]
}
const row = 'arrived_at as at, from_address as address, from_name as name, subject, text, lost'
const contentOf = ({ at, address, name, subject, text, lost }: Row) => ({
  at: at.toISOString(),
  ...(address && { from: { address, ...(name && { name }) } }),
  subject,
  text,
  lost,
})

/** The email with which a submission began. Nothing if it did not arrive by email. */
export async function emailOfSubmission(
  database: Database,
  formId: string,
  number: string,
): Promise<SubmissionEmail | undefined> {
  const { rows } = await database.query<Row & { files: (SentFile & { isEmail: boolean })[] }>(
    `select ${row}, (
      select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', files.name, 'size', size, 'isEmail', is_email) order by files.name, id), '[]')
      from files where email_id = emails.id
    ) as files
    from emails where form_id = $1 and submission_id = (select id from submissions where form_id = $1 and number = $2)
    order by arrived_at limit 1`,
    [formId, number],
  )
  if (!rows[0]) return undefined
  const { files, ...email } = rows[0]
  const original = files.find(({ isEmail }) => isEmail)
  return {
    ...contentOf(email),
    files: files.flatMap(({ isEmail, ...file }) => (isEmail ? [] : [file])),
    ...(original && { original: original.id }),
  }
}

export async function countDiscarded(database: Database, formId: string): Promise<number> {
  const { rows } = await database.query<{ total: number }>(
    'select count(*)::integer as total from emails where form_id = $1 and submission_id is null',
    [formId],
  )
  return rows[0]!.total
}

const mostShown = 200

/** What did not look like a request, from the last one. */
export async function listDiscarded(database: Database, formId: string): Promise<DiscardedEmails> {
  const { rows } = await database.query<Row & { id: string; why: Discarded; files: string[] }>(
    `select id, ${row}, discarded as why,
      array(select files.name from files where email_id = emails.id and not is_email order by files.name, files.id) as files
    from emails where form_id = $1 and submission_id is null order by arrived_at desc, id desc limit ${mostShown}`,
    [formId],
  )
  return {
    emails: rows.map(({ id, why, files, ...email }) => ({ id, ...contentOf(email), files, why })),
    total: await countDiscarded(database, formId),
    days: daysDiscarded,
  }
}

/** Who has written it is a person, and nobody has told it that it had arrived. */
const isWaiting = (why: Discarded) => ['junk', 'too-many', 'suspended'].includes(why)

/**
 * It was a request, and somebody has seen it: it is now a submission, since it arrived. It returns its number, or nothing if it is
 * no longer among the ones that were not, or if the form is not a request now.
 */
export async function submitDiscarded(
  database: Database,
  formId: string,
  id: string,
  timeZone: string,
): Promise<string | undefined> {
  return inTransaction(database, async (connection) => {
    const { rows: found } = await connection.query<
      Row & { why: Discarded; files: (SentFile & { isEmail: boolean })[] }
    >(
      `select ${row}, discarded as why, array(
        select jsonb_build_object('id', files.id, 'name', files.name, 'size', size, 'isEmail', is_email)
        from files where email_id = emails.id order by files.name, files.id
      ) as files
      from emails where form_id = $1 and id = $2 and submission_id is null for update`,
      [formId, id],
    )
    const { rows: receivers } = await connection.query<Receiver>(
      `select ${receiverIn} from forms join form_versions on form_id = forms.id and number = published_version
      where forms.id = $1 and stopped_at is null and ${isRequest}`,
      [formId],
    )
    if (!found[0] || !receivers[0]) return undefined
    const { at, address, name, subject, text, why, files } = found[0]
    const created = await createSubmission(
      connection,
      receivers[0],
      {
        from: address ? { address, ...(name && { name }) } : undefined,
        subject,
        text: whatIsNew(text),
        files: files.flatMap(({ isEmail, ...file }) => (isEmail ? [] : [file])),
        at,
        isTold: isWaiting(why),
      },
      timeZone,
    )
    await connection.query('update emails set submission_id = $2, discarded = null where id = $1', [
      id,
      created.id,
    ])
    await connection.query('update files set submission_id = $2 where email_id = $1', [id, created.id])
    return created.number
  })
}

/** The ones that nobody has missed. What came with them goes too. */
export async function forgetDiscarded(database: Database): Promise<void> {
  await database.query(
    `delete from emails where submission_id is null and arrived_at < now() - interval '${daysDiscarded} days'`,
  )
}
