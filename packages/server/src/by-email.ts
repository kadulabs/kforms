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
import { keepFromPerson } from './conversation.ts'
import { type Connection, type Database, inTransaction } from './database.ts'
import { type Attachments, receiveFile } from './files.ts'
import { codesIn, emailAddressOf, slugsIn } from './mailbox-addresses.ts'
import { noticesOf } from './parts.ts'
import { type ReadEmail, readEmail, whatIsNew } from './read-email.ts'
import { emailOf, isRequest } from './requests.ts'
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

/** A request to which an email answers. */
export interface Answered {
  id: string
  number: string
  formId: string
  isSuspended: boolean
  /** The ones from which its person can write. */
  known: string[]
}

type FoundAnswered = Omit<Answered, 'known'> &
  Parameters<typeof emailOf>[0] & { anyAccountEmail: string | null }
const answeredIn = `select submissions.id, submissions.number, forms.id as "formId", stopped_at is not null as "isSuspended", definition as "formThen", answers,
    person_id is not null as "isNamed", case when is_email_verified then email end as "accountEmail", email as "anyAccountEmail",
    delivered_to as "deliveredTo", emailed_from as "emailedFrom"
  from submissions join forms on forms.id = form_id
    join form_versions on form_versions.form_id = forms.id and form_versions.number = version
    left join users on users.id = person_id
  where trashed_at is null and ${isRequest}`
const toAnswered = ({
  id,
  number,
  formId,
  isSuspended,
  anyAccountEmail,
  ...found
}: FoundAnswered): Answered => ({
  id,
  number,
  formId,
  isSuspended,
  known: [emailOf(found), anyAccountEmail, found.deliveredTo, found.emailedFrom].flatMap((each) =>
    each ? [each.toLowerCase()] : [],
  ),
})

/** One of them, if it can still be read. */
export async function readAnswered(connection: Connection, id: string): Promise<Answered | undefined> {
  const { rows } = await connection.query<FoundAnswered>(`${answeredIn} and submissions.id = $1`, [id])
  return rows[0] && toAnswered(rows[0])
}

/** The ones whose address to answer is among the ones to which it has been sent. Only who has had an email of theirs knows it. */
async function findAnswered(database: Database, slugs: string[]): Promise<Answered[]> {
  const codes = codesIn(slugs)
  if (codes.length === 0) return []
  const { rows } = await database.query<FoundAnswered>(
    // Also the code of one that is now part of another.
    `${answeredIn} and (email_code = any($1) or submissions.id in (select submission_id from joined_requests where email_code = any($1)))`,
    [codes],
  )
  return rows.map(toAnswered)
}

/** The one of an email to which this one answers, if both are of the same person: it has written again to the address of the form. */
async function findContinued(
  database: Database,
  formId: string,
  { from, answersTo }: ReadEmail,
): Promise<Answered | undefined> {
  if (!from || answersTo.length === 0) return undefined
  const { rows } = await database.query<FoundAnswered>(
    `${answeredIn} and forms.id = $1
      and submissions.id in (select submission_id from emails where form_id = $1 and from_address = $2 and key = any($3))
    order by submitted_at desc limit 1`,
    [formId, from.address, answersTo],
  )
  return rows[0] && toAnswered(rows[0])
}

/**
 * Keep an email as a submission of its form, as an answer to one, or apart if nobody waits for an answer to it. It says to how many
 * forms it has gone: the same one can arrive twice, and it is only kept once. If it fails, it has to be tried again.
 */
export async function receiveEmail(receiving: Receiving, raw: Uint8Array): Promise<number> {
  // One that cannot be understood would not be tomorrow either.
  const email = await readEmail(raw).catch(() => undefined)
  if (!email) return 0
  const { database, address } = receiving
  const slugs = slugsIn(email.recipients, address)
  const answered = await findAnswered(database, slugs)
  const receivers = await receiversOf(database, slugs)
  // Almost always there is only one. What answers to a request goes first: it is only kept once in each form.
  // oxlint-disable-next-line no-await-in-loop -- One after another: they can have large files.
  for (const each of answered) await keep(receiving, { answered: each }, email, raw)
  for (const receiver of receivers) {
    // oxlint-disable-next-line no-await-in-loop -- The same.
    const continued = await findContinued(database, receiver.formId, email)
    // oxlint-disable-next-line no-await-in-loop -- The same.
    await keep(receiving, continued ? { answered: continued } : { receiver }, email, raw)
  }
  return answered.length + receivers.length
}

/** Something new for a form, or an answer to one of its requests. */
type Destination = { receiver: Receiver } | { answered: Answered }

async function keep(receiving: Receiving, to: Destination, email: ReadEmail, raw: Uint8Array) {
  const { database, address, attachments } = receiving
  const { formId, isSuspended } = 'answered' in to ? to.answered : to.receiver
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
    (isTooMany ? 'too-many' : isSuspended ? 'suspended' : undefined)

  const { kept, lost } = await keepFiles(database, formId, email.files, attachments)
  const original = attachments && (await keepOriginal(database, formId, raw, attachments))
  await inTransaction(database, async (connection) => {
    const { subject, text } = email
    const said = { from, subject, text, files: kept, isTold: true }
    const answeredId = 'answered' in to ? to.answered.id : undefined
    const submissionId = discarded
      ? undefined
      : 'answered' in to
        ? answeredId
        : (await createSubmission(connection, to.receiver, said, receiving.timeZone)).id
    const { rows: added } = await connection.query<{ id: string }>(
      `insert into emails (form_id, submission_id, key, sent_at, from_address, from_name, subject, text, discarded, lost, answers_to)
      values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id`,
      [
        formId,
        submissionId,
        email.key,
        email.sentAt,
        from?.address,
        from?.name,
        email.subject,
        email.wholeText,
        discarded,
        JSON.stringify(lost),
        discarded && answeredId,
      ],
    )
    const emailId = added[0]!.id
    if (submissionId && 'answered' in to)
      await keepFromPerson(connection, submissionId, {
        text,
        email: {
          id: emailId,
          from: from && !to.answered.known.includes(from.address) ? from.address : undefined,
        },
      })
    await connection.query(
      'update files set email_id = $1, submission_id = $2, is_email = id is not distinct from $4 where id = any($3)',
      [emailId, submissionId, [...kept.map(({ id }) => id), ...(original ? [original] : [])], original],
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
      insert into submissions (key, form_id, version, answers, number, reply_code, emailed_from, emailed_name, submitted_at, email_code)
      values ($1, $2, $3, $4, $5, $6, $7, $8, coalesce($10, now()), $11) returning id, number, form_id, answers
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
      // And what it answers to that email comes back to it.
      from && newCode(),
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
      and not exists (select from submission_messages where email_id = emails.id)`,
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
  const { rows } = await database.query<
    Row & { id: string; why: Discarded; files: string[]; answersTo: string | null }
  >(
    `select id, ${row}, discarded as why, (select number from submissions where submissions.id = answers_to) as "answersTo",
      array(select files.name from files where email_id = emails.id and not is_email order by files.name, files.id) as files
    from emails where form_id = $1 and submission_id is null order by arrived_at desc, id desc limit ${mostShown}`,
    [formId],
  )
  return {
    emails: rows.map(({ id, why, files, answersTo, ...email }) => ({
      id,
      ...contentOf(email),
      files,
      why,
      ...(answersTo && { answersTo }),
    })),
    total: await countDiscarded(database, formId),
    days: daysDiscarded,
  }
}

/** Who has written it is a person, and nobody has told it that it had arrived. */
const isWaiting = (why: Discarded) => ['junk', 'too-many', 'suspended'].includes(why)

/**
 * It was a request, and somebody has seen it: it is now a submission, since it arrived. Or it answered to one, and now it is part of
 * it. It returns its number, or nothing if it is no longer among the ones that were not, or if the form is not a request now.
 */
export async function submitDiscarded(
  database: Database,
  formId: string,
  id: string,
  timeZone: string,
): Promise<string | undefined> {
  return inTransaction(database, async (connection) => {
    const { rows: found } = await connection.query<
      Row & { why: Discarded; files: (SentFile & { isEmail: boolean })[]; answersTo: string | null }
    >(
      `select ${row}, discarded as why, answers_to as "answersTo", array(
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
    const { at, address, name, subject, text, why, files, answersTo } = found[0]
    if (answersTo) return addAnswer(connection, { id, answersTo, at, address, text: whatIsNew(text) })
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
    await putIn(connection, id, created.id)
    return created.number
  })
}

async function addAnswer(
  connection: Connection,
  {
    id,
    answersTo,
    at,
    address,
    text,
  }: { id: string; answersTo: string; text: string } & Pick<Row, 'at' | 'address'>,
): Promise<string | undefined> {
  const request = await readAnswered(connection, answersTo)
  if (!request) return undefined
  const { known, number } = request
  await putIn(connection, id, answersTo)
  await keepFromPerson(connection, answersTo, {
    text,
    email: { id, at, from: address && !known.includes(address) ? address : undefined },
  })
  return number
}

/** It is of a submission now, with what came with it. */
async function putIn(connection: Connection, emailId: string, submissionId: string) {
  await connection.query(
    'update emails set submission_id = $2, discarded = null, answers_to = null where id = $1',
    [emailId, submissionId],
  )
  await connection.query('update files set submission_id = $2 where email_id = $1', [emailId, submissionId])
}

/** The ones that nobody has missed. What came with them goes too. */
export async function forgetDiscarded(database: Database): Promise<void> {
  await database.query(
    `delete from emails where submission_id is null and arrived_at < now() - interval '${daysDiscarded} days'`,
  )
}
