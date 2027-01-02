import {
  answeredIn,
  type Answers,
  asOffered,
  type Form,
  offeredScore,
  type OfferedScore,
  type Told,
  withPlacesLeft,
} from '@kaduforms/core'
import { usualTimeZone } from './config.ts'
import { type Database, inTransaction } from './database.ts'
import { idsIn, withFiles } from './files.ts'
import { findForm, state } from './forms.ts'
import { markAnswered } from './invitees.ts'
import { noticesOf } from './parts.ts'
import { verifiedEmail } from './people.ts'
import { holdPlacesLeft, withPlacesNow } from './places.ts'
import { type Kept, newNumber, type Receipt, receiptOf, replyCodeOf } from './submissions.ts'
import { checkToday } from './today.ts'

// To answer a form with a time limit. What is written is kept here while the time runs, and when it is over it is sent, with
// what there is. Nobody else sees it until then.

/** What was written in the last moment can take a while to arrive. In seconds. */
const grace = 30
/** The clock of the browser is not exactly this one. In seconds. */
const margin = 2

/**
 * The minutes that there were when it began, or less if the form is closed before that, on its date or by hand. While who runs
 * the installation has it stopped, it waits: it is sent when it is opened again.
 */
const endsAt = `least(started_at + minutes * interval '1 minute', closes_at, closed_at)`
const secondsLeft = `extract(epoch from ${endsAt} - now())::float`

/** What has been written, by the identifier of each question. It can be half done. */
type Unchecked = Record<string, unknown>

/**
 * Begin, or go on with what somebody had begun with its name. It returns its identifier. Nothing if the form has just been
 * closed, or if it takes one from each person, without its name, and this one has already begun: it is not known which one it is.
 */
export async function startAttempt(
  database: Database,
  formId: string,
  {
    personId,
    language,
    invitation,
  }: { personId?: string | undefined; language?: string | undefined; invitation?: string | undefined },
): Promise<string | undefined> {
  const { rows } = await database.query<{ id: string }>(
    `with form as (
      select id, published_version, time_limit, needs_account and not is_anonymous as is_named,
        needs_account and is_anonymous and is_once as is_only_one
      from forms where id = $1 and time_limit is not null and ${state} = 'open'
    ), respondent as (
      -- When it is sent it would be late: it could have begun again in another browser.
      insert into respondents (form_id, user_id) select id, $2 from form where is_only_one
      on conflict do nothing returning form_id
    ), begun as (
      insert into attempts (form_id, version, minutes, person_id, language)
      select id, published_version, time_limit, case when is_named then $2::uuid end, $3 from form
      where not is_only_one or exists (select from respondent)
      on conflict (form_id, person_id) do nothing returning id, form_id
    ), invited as (
      -- It is going to be sent in any case, and by then it would not be known with which link it came.
      ${markAnswered('begun', '$4', '(select $2::uuid from forms where id = $1 and needs_account)')}
    )
    select id from begun`,
    [formId, personId, language, invitation],
  )
  return rows[0]?.id ?? (personId && (await runningAttempt(database, formId, personId)))
}

/** The one that somebody has begun with its name, if it has not been sent yet. */
export async function runningAttempt(
  database: Database,
  formId: string,
  personId: string,
): Promise<string | undefined> {
  const { rows } = await database.query<{ id: string }>(
    'select id from attempts where form_id = $1 and person_id = $2',
    [formId, personId],
  )
  return rows[0]?.id
}

/** Whether there is one, that can have been sent, and whose it is. Without a name, it is of who has its identifier. */
export async function findAttempt(
  database: Database,
  id: string,
): Promise<{ personId: string | null } | undefined> {
  const { rows } = await database.query<{ personId: string | null }>(
    `select person_id as "personId" from attempts where id = $1
    union all select person_id from submissions where key = $1`,
    [id],
  )
  return rows[0]
}

/** The form of the one that somebody is answering now. Nothing if there is no time, or if it is of somebody else. */
export async function findRunning(
  database: Database,
  id: string,
  personId: string | undefined,
): Promise<{ formId: string; form: Form } | undefined> {
  const { rows } = await database.query<{ formId: string; form: Form }>(
    `select forms.id as "formId", definition as form
    from attempts join forms on forms.id = form_id
      join form_versions on form_versions.form_id = forms.id and number = version
    where attempts.id = $1 and (person_id is null or person_id = $2) and ${secondsLeft} > 0`,
    [id, personId],
  )
  return rows[0]
}

export interface RunningAttempt {
  id: string
  slug: string
  version: number
  form: Form
  score?: OfferedScore
  minutes: number
  /** Less than nothing, if it is about to be sent. */
  secondsLeft: number
  answers: Unchecked
  needsAccount: boolean
  isAnonymous: boolean
  isOnce: boolean
}

export interface SentAttempt {
  slug: string
  form: Form
  answers: Answers
  receipt: Receipt
}

/** How it is now. */
export async function readAttempt(
  database: Database,
  id: string,
  sendsEmail: boolean,
): Promise<RunningAttempt | SentAttempt | undefined> {
  const { rows } = await database.query<RunningAttempt & { formId: string; told: Told }>(
    `select attempts.id, forms.id as "formId", slug, version, definition as form, minutes, ${secondsLeft} as "secondsLeft", answers,
      needs_account as "needsAccount", is_anonymous or person_id is null as "isAnonymous", is_once as "isOnce", told
    from attempts join forms on forms.id = form_id
      join form_versions on form_versions.form_id = forms.id and number = version
    where attempts.id = $1`,
    [id],
  )
  if (!rows[0]) return sentAttempt(database, id, sendsEmail)
  const { formId, told, form, ...found } = rows[0]
  const score = offeredScore(form, told)
  const offered = asOffered(await withPlacesNow(database, form, formId))
  return { ...found, form: offered, ...(score && { score }) }
}

async function sentAttempt(
  database: Database,
  id: string,
  sendsEmail: boolean,
): Promise<SentAttempt | undefined> {
  const { rows } = await database.query<
    Kept & {
      slug: string
      version: number
      answers: Answers
      personId: string | null
      isTimeOver: boolean
      language: string | null
    }
  >(
    `select slug, version, answers, submissions.number, submitted_at as "submittedAt", person_id as "personId",
      is_time_over as "isTimeOver", reply_code as code, submissions.language
    from submissions join forms on forms.id = form_id where key = $1`,
    [id],
  )
  if (!rows[0]) return undefined
  const { slug, version, answers, personId, language, ...kept } = rows[0]
  const form = await findForm(database, slug, version)
  // Meanwhile, its owner has removed it.
  if (!form) return undefined
  const copyTo =
    sendsEmail && form.sendsCopy && personId ? await verifiedEmail(database, personId) : undefined
  return {
    slug,
    form: asOffered(form.form),
    answers,
    receipt: receiptOf(form, answers, kept, {
      personId,
      copyTo,
      sendsEmail,
      language: language ?? undefined,
    }),
  }
}

/** Keep what is being written. It returns the seconds that are left, or nothing if there is no time. */
export async function saveAttempt(
  database: Database,
  id: string,
  { answers, language }: { answers: Unchecked; language?: string },
): Promise<number | undefined> {
  const { rows } = await database.query<{ secondsLeft: number }>(
    `update attempts set answers = $2, language = coalesce($3, language) from forms
    where attempts.id = $1 and forms.id = form_id and ${secondsLeft} > -${grace}
    returning ${secondsLeft} as "secondsLeft"`,
    [id, JSON.stringify(answers), language],
  )
  return rows[0]?.secondsLeft
}

type Refusal = 'not_found' | 'suspended' | 'already_answered' | 'invalid_answers' | 'files_gone' | 'full'

interface Finish {
  /** What there is in the page. Without it, or if it arrives too late, it is what was kept. */
  answers?: Unchecked
  language?: string
  sendsEmail: boolean
  timeZone?: string
}

/**
 * Send it. While there is time, all of it has to be right. When there is none, it is what can be kept of it. To ask for it
 * again gives the same receipt.
 */
export async function finishAttempt(
  database: Database,
  id: string,
  { answers, language, sendsEmail, timeZone = usualTimeZone }: Finish,
): Promise<SentAttempt | { refused: Refusal }> {
  const refused = await inTransaction(database, async (connection) => {
    // If two arrive at the same time, the second one waits here, and finds nothing.
    const { rows } = await connection.query<{
      form: Form
      formId: string
      saved: Unchecked
      savedLanguage: string | null
      secondsLeft: number
      startedAt: Date
      isStopped: boolean
      isSecond: boolean
    }>(
      `select started_at as "startedAt", stopped_at is not null as "isStopped",
        needs_account and is_once and not is_anonymous and exists (
          select from respondents where respondents.form_id = forms.id and user_id = person_id) as "isSecond",
        definition as form, forms.id as "formId", answers as saved, language as "savedLanguage", ${secondsLeft} as "secondsLeft"
      from attempts join forms on forms.id = form_id
        join form_versions on form_versions.form_id = forms.id and number = version
      where attempts.id = $1 for update of attempts`,
      [id],
    )
    const [found] = rows
    if (!found) return undefined
    if (found.isStopped) return 'suspended'
    // It was begun in another browser while the first one was being sent.
    if (found.isSecond) {
      await connection.query('delete from attempts where id = $1', [id])
      return 'already_answered'
    }
    const isTimeOver = found.secondsLeft <= margin
    const isLate = found.secondsLeft <= -grace
    const attached = await withFiles(
      connection,
      found.form,
      answers && !isLate ? answers : found.saved,
      found,
    )
    if (!attached.areAll && !isTimeOver) return 'files_gone'
    const left = await holdPlacesLeft(connection, found.formId)
    const form = left ? withPlacesLeft(found.form, left) : found.form
    const checked = checkToday(form, attached.answers, timeZone, [new Date(), found.startedAt])
    if (checked.problems.length > 0 && !isTimeOver)
      return checked.problems.some(({ code }) => code === 'full') ? 'full' : 'invalid_answers'

    // Its number can be the one of another: then there is nothing in `created`, and it is tried with another number.
    let isKept = false
    while (!isKept) {
      const { rowCount } = await connection.query(
        `with attempt as (
          select attempts.id, form_id, version, started_at, ${endsAt} as ends_at, is_once,
            case when needs_account and not is_anonymous then person_id end as person_id,
            sends_copy and is_email_verified and $4 as is_copied
          from attempts join forms on forms.id = form_id left join users on users.id = person_id
          where attempts.id = $1
        ), created as (
          insert into submissions (key, form_id, version, answers, number, person_id, is_time_over, submitted_at, language, started_at, reply_code)
          select id, form_id, version, $2, $3, person_id, $5, least(now(), ends_at), $7, started_at, case when person_id is null then $8 end from attempt
          on conflict (number) do nothing returning id, form_id, person_id, answers
        ), respondent as (
          insert into respondents (form_id, user_id)
          select form_id, person_id from attempt where is_once and person_id is not null
          on conflict do nothing
        ), counted as (
          update notices set pending = pending + 1 ${noticesOf('created')}
        ), copied as (
          insert into copies (submission_id) select created.id from created, attempt where is_copied and created.person_id is not null
        ), attached as (
          update files set submission_id = created.id from created
          where files.id = any($6) and submission_id is null
        )
        delete from attempts using created where attempts.id = $1`,
        [
          id,
          JSON.stringify(checked.answers),
          newNumber(),
          sendsEmail,
          isTimeOver,
          idsIn(found.form, checked.answers),
          answeredIn(found.form, language ?? found.savedLanguage),
          replyCodeOf(found.form, undefined),
        ],
      )
      isKept = rowCount === 1
    }
    return undefined
  })
  if (refused) return { refused }
  return (await sentAttempt(database, id, sendsEmail)) ?? { refused: 'not_found' }
}

/** Send the ones that nobody has sent when their time was over: the page was closed, or it had no connection. */
export async function finishOverdue(
  { database, ...options }: { database: Database; sendsEmail: boolean; timeZone?: string },
  onError: (error: unknown) => void,
): Promise<void> {
  const { rows } = await database.query<{ id: string }>(
    `select attempts.id from attempts join forms on forms.id = form_id
    where ${secondsLeft} <= -${grace} and stopped_at is null order by started_at limit 100`,
  )
  // One that cannot be sent does not stop the others.
  for (const { id } of rows) await finishAttempt(database, id, options).catch(onError)
}
