import { randomInt } from 'node:crypto'
import type { LetterTitle, RefusedForm } from '@kaduforms/api'
import {
  answeredIn,
  type Answers,
  emailIn,
  type Form,
  hasLettersForPerson,
  type Result as Told,
  resultOf,
} from '@kaduforms/core'
import { isAllowed, mayAnswer } from './allowlist.ts'
import { newCode } from './codes.ts'
import { usualTimeZone } from './config.ts'
import type { Database } from './database.ts'
import { idsIn, withFiles } from './files.ts'
import { findForm, type FormVersion, messageOf, state } from './forms.ts'
import { markAnswered } from './invitees.ts'
import { lettersToRead } from './letters.ts'
import { idOfBefore } from './next-forms.ts'
import { noticesOf } from './parts.ts'
import { verifiedEmail } from './people.ts'
import { ifThereIsRoom } from './places.ts'
import { checkToday } from './today.ts'

export interface Sent {
  /** The version that was open. It can be other than the one that is published now. */
  version: number
  /** The browser chooses it, and repeats it if it does not know whether it arrived. */
  key: string
  answers: Record<string, unknown>
  /** How long ago it was begun. */
  seconds?: number
  /** The one in which it has been read. */
  language?: string
  /** What its person has been told. Nothing if it has not been told anything. */
  isAnonymous?: boolean
  /** The one of the link with which it came, if it was invited. */
  invitation?: string
  /** The key of another one, if this form was offered after it. */
  after?: string
}

export interface Kept {
  number: string
  submittedAt: Date
  /** It was not its person who sent it. */
  isTimeOver?: boolean
  /** With it, who has sent it without its name reads what it is told. */
  code?: string | null
}

export interface Receipt extends Kept {
  message?: string
  /** In the other languages of the form. */
  messageIn?: Record<string, string>
  offersAnother: boolean
  /** Who has sent it can read it again. */
  isNamed: boolean
  /** And change it. */
  canChange: boolean
  /** Where a copy is going to arrive. */
  copyTo?: string
  /** What it can know of its score. */
  result?: Told
  /** What has been written with it, if it can already be read: with its name, or with the code. */
  letters?: LetterTitle[]
  /** What it asks for is going to be accepted, or not. */
  isRequest?: boolean
  /** Of the link where it can see in which state it is, or read what has been written, if its name is not kept. */
  code?: string
  /** Nothing yet, but it will be told. */
  isScoreLater?: boolean
  /** Where the link to read it can arrive, if it has no account. */
  scoreTo?: string
}

interface Sender {
  /** Who sends it, if it has signed in. */
  personId?: string | undefined
  /** Whether there is a server of email, to send a copy. */
  sendsEmail?: boolean
  /** To know which day it is. */
  timeZone?: string
}

type Refusal =
  | 'not_found'
  | 'invalid_answers'
  | 'closed'
  | 'suspended'
  | 'key_already_used'
  | 'not_signed_in'
  | 'not_allowed'
  | 'already_answered'
  | 'conditions_changed'
  | 'not_started'
  | 'files_gone'
  | 'full'
type Result = { receipt: Receipt; isNew: boolean } | { refused: Refusal }

/** Whether somebody cannot answer a form again, because it only takes one submission from each person. */
export async function hasAnswered(database: Database, formId: string, personId: string): Promise<boolean> {
  const { rowCount } = await database.query(
    `select from respondents join forms on forms.id = form_id
    where form_id = $1 and user_id = $2 and needs_account and is_once`,
    [formId, personId],
  )
  return rowCount === 1
}

/** Why somebody cannot answer a form now. Nothing if it can. */
export async function whyNot(
  database: Database,
  { formId, state: now, isStoppedForGood, needsAccount }: FormVersion,
  personId: string | undefined,
): Promise<RefusedForm['reason'] | undefined> {
  if (isStoppedForGood) return 'closed_by_institution'
  if (now !== 'open') return now === 'scheduled' ? 'not_open_yet' : now
  if (!needsAccount) return undefined
  if (!personId) return 'not_signed_in'
  if (await hasAnswered(database, formId, personId)) return 'already_answered'
  return (await mayAnswer(database, formId, personId)) ? undefined : 'not_allowed'
}

/** What is said to who has sent something. Its person is only there if its name is kept. */
export function receiptOf(
  {
    form,
    needsAccount,
    isOnce,
    finalMessage,
    finalMessageIn,
    offersAnother,
    allowsChanges,
    timeLimit,
    told,
    isToldLater,
  }: FormVersion,
  answers: Answers,
  { number, submittedAt, isTimeOver, code }: Kept,
  {
    personId,
    copyTo,
    sendsEmail,
    language,
  }: Omit<Sender, 'personId'> & {
    personId?: string | null | undefined
    copyTo?: string | undefined
    /** The one in which it has been answered. */
    language?: string | undefined
  },
): Receipt {
  const known = resultOf(form, answers, told)
  const result = isToldLater ? undefined : known
  const isMissing = known && (!result || result.score.pending)
  const canRead = personId || code
  const letters = canRead ? lettersToRead(form, form.request ? 'received' : undefined, language) : []
  const scoreTo = isMissing && sendsEmail && !personId ? emailIn(form, answers) : undefined
  return {
    number,
    submittedAt,
    ...messageOf(form, finalMessage, finalMessageIn),
    offersAnother: offersAnother && !(needsAccount && isOnce),
    isNamed: Boolean(personId),
    canChange: Boolean(personId && allowsChanges && timeLimit === null && !result),
    ...(form.request && { isRequest: true }),
    ...(letters.length > 0 && { letters }),
    ...(!personId && code && hasLink(form) && { code }),
    ...(copyTo && { copyTo }),
    ...(isTimeOver && { isTimeOver }),
    ...(result && { result }),
    ...(known && !result && { isScoreLater: true }),
    ...(scoreTo && { scoreTo }),
  }
}

/** Check the answers again and keep them. To send the same thing twice gives the same number. */
export async function submit(
  database: Database,
  slug: string,
  sent: Sent,
  { personId, sendsEmail = false, timeZone = usualTimeZone }: Sender = {},
): Promise<Result> {
  const found = await findForm(database, slug, sent.version)
  if (!found) return { refused: 'not_found' }
  const { needsAccount, isAnonymous } = found
  const isOpen = found.state === 'open'
  if (needsAccount && !personId && isOpen) return { refused: 'not_signed_in' }
  const attached = await withFiles(database, found.form, sent.answers, {
    formId: found.formId,
    key: sent.key,
  })
  if (!attached.areAll) return { refused: 'files_gone' }
  const { answers, problems } = checkToday(found.form, attached.answers, timeZone)
  if (problems.length > 0) return { refused: 'invalid_answers' }

  const keptPerson = needsAccount && !isAnonymous ? personId : undefined
  if (keptPerson && sent.isAnonymous !== false && isOpen) return { refused: 'conditions_changed' }

  const copyTo =
    sendsEmail && found.sendsCopy && keptPerson ? await verifiedEmail(database, keptPerson) : undefined
  const receipt = (kept: Kept) =>
    receiptOf(found, answers, kept, {
      personId: keptPerson,
      copyTo,
      sendsEmail,
      language: answeredIn(found.form, sent.language),
    })

  const values = [sent.key, found.formId, found.version, JSON.stringify(answers)]
  // If it only takes one from each person, the first thing is to know that this is the first one: two at the same time wait here.
  const created = await ifThereIsRoom(database, found.formId, { id: sent.key, answers }, (connection) =>
    connection.query<Kept>(
      `with form as (
      select id, needs_account and is_once as is_once from forms
      where id = $2 and ${state} = 'open' and needs_account = $6 and is_anonymous = $7 and time_limit is null
        and (not (needs_account and is_limited) or ${isAllowed('$2', '$8')})
    ), respondent as (
      insert into respondents (form_id, user_id) select id, $8 from form
      where is_once and not exists (select from submissions where key = $1 or number = $5)
      on conflict do nothing returning form_id
    ), created as (
      insert into submissions (key, form_id, version, answers, number, person_id, language, started_at, reply_code, after_id)
      select $1, id, $3, $4, $5, $9, $12, now() - make_interval(secs => $13), $16, ${idOfBefore('$17', '$2', '$9')} from form where not is_once or exists (select from respondent)
      on conflict do nothing returning id, form_id, number, submitted_at, reply_code, answers
    ), counted as (
      update notices set pending = pending + 1 ${noticesOf('created')}
    ), copied as (
      insert into copies (submission_id) select id from created where $10
    ), attached as (
      update files set submission_id = created.id from created where files.id = any($11) and submission_id is null
    ), invited as (
      ${markAnswered('created', '$14', '$15')}
    )
    select number, submitted_at as "submittedAt", reply_code as code from created`,
      [
        ...values,
        newNumber(),
        needsAccount,
        isAnonymous,
        personId,
        keptPerson,
        Boolean(copyTo),
        idsIn(found.form, answers),
        answeredIn(found.form, sent.language),
        sent.seconds,
        sent.invitation,
        needsAccount ? personId : undefined,
        replyCodeOf(found.form, keptPerson),
        needsAccount && isAnonymous ? undefined : sent.after,
      ],
    ),
  )
  if (created !== 'full' && created.rows[0]) return { receipt: receipt(created.rows[0]), isNew: true }

  // If it had already arrived, it has its number, also when the form has been closed since then.
  const earlier = await database.query<Kept & { isSame: boolean }>(
    `select number, submitted_at as "submittedAt", reply_code as code,
      form_id = $2 and version = $3 and answers = $4::jsonb as "isSame"
    from submissions where key = $1`,
    values,
  )
  const [first] = earlier.rows
  if (first?.isSame) return { receipt: receipt(first), isNew: false }
  if (first) return { refused: 'key_already_used' }
  if (!isOpen) return { refused: found.state === 'suspended' ? 'suspended' : 'closed' }
  if (personId && (await hasAnswered(database, found.formId, personId)))
    return { refused: 'already_answered' }
  if (needsAccount && personId && !(await mayAnswer(database, found.formId, personId)))
    return { refused: 'not_allowed' }
  if (found.timeLimit !== null) return { refused: 'not_started' }
  if (created === 'full') return { refused: 'full' }
  // Then it was the number that somebody had, or its owner has just changed something.
  return submit(database, slug, sent, { personId, sendsEmail, timeZone })
}

const hasLink = (form: Pick<Form, 'request' | 'letters'>) => form.request || hasLettersForPerson(form)
/** Who asks for something without its name has no other way to know what is said of it, or to read what is written with it. */
export const replyCodeOf = (
  form: Pick<Form, 'request' | 'letters'>,
  personId: string | null | undefined,
): string | undefined => (hasLink(form) && !personId ? newCode() : undefined)

/** Without vowels, so that it is never a word, and without the signs that are confused when they are read aloud or written. */
const alphabet = '23456789BCDFGHJKMNPQRSTVWXYZ'

/** `K7QM-2VXD`: it can be said on the phone, and it does not tell how many there are. */
export function newNumber(): string {
  const signs = Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)])
  return `${signs.slice(0, 4).join('')}-${signs.slice(4).join('')}`
}
