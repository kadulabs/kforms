import type { Correction } from '@kaduforms/api'
import { answeredIn, type Answers, asOffered, changedBetween, type Form, statesOf } from '@kaduforms/core'
import { isAllowed } from './allowlist.ts'
import { usualTimeZone } from './config.ts'
import type { Connection, Database } from './database.ts'
import { idsIn, withFiles } from './files.ts'
import { state } from './forms.ts'
import { noticesOf } from './parts.ts'
import { verifiedEmail } from './people.ts'
import { ifThereIsRoom, withPlacesNow } from './places.ts'
import { isRequest, statesSaid, type StatesSaid } from './requests.ts'
import { calculateAgain } from './team.ts'
import { checkToday } from './today.ts'

/** Whether what somebody has sent can be changed: the form does not let it, it can be done now, or not any more. */
export type Changes = 'never' | 'open' | 'over'

/** Who has seen which ones were right would only have to correct them. */
const hasScore = `(told <> 'nothing' and (not is_told_later or released_at is not null) and exists (select from form_versions as answered
  where answered.form_id = forms.id and answered.number = submissions.version and (answered.definition -> 'quiz')::boolean))`
const isPermitted = `allows_changes and needs_account and not is_anonymous and time_limit is null and not ${hasScore}`
/** Somebody has begun to review it, or has corrected something of it: what it reads cannot be another thing. */
const isInReview = `((submissions.state is not null or exists (select from amendments where submission_id = submissions.id)) and ${isRequest})`
const isOpen = `(${state} = 'open' and not ${isInReview} and (not is_limited or ${isAllowed('forms.id', 'person_id')}))`

/** A `Changes`, in a query that has the submission and its form. */
export const changes = `case when not (${isPermitted}) then 'never' when ${isOpen} then 'open' else 'over' end`
/** Who reviews it has asked for it, and there is still time: then it can be changed whatever its form says, also if it is closed. */
const isToCorrect = `(correct_until > now() and ${isRequest} and trashed_at is null and stopped_at is null)`

/** Which one of what has been sent: one of an account, or the one that a link opens. */
export type Which = { personId: string; number: string } | { code: string }
/** In a query that has `keysOf` as its first values. */
export const isIt = `(submissions.number = $1::text and person_id = $2::uuid or reply_code = $3::text)`
export const keysOf = (which: Which) =>
  'code' in which ? [null, null, which.code] : [which.number, which.personId, null]

export interface Changeable {
  /** The address of the form. */
  slug: string
  number: string
  submittedAt: Date
  closesAt: Date | null
  /** The one that is published now, that is the one that is answered. */
  version: number
  /** The first one with the same questions, if only the help has changed since then. */
  helpOf: number | null
  form: Form
  /** Whether it does not ask the same as the one that was answered. */
  isNewVersion: boolean
  /** If who reviews it has asked for it. */
  correction?: Correction
  answers: Answers
  /** The one in which it was answered, if it had several. */
  language: string | null
}

type Refusal = 'not_found' | 'not_changeable' | 'closed'

const refusals = { never: 'not_changeable', over: 'closed' } as const

/** What is needed to change it. To correct it, its form is the one that was answered: what has to be corrected is of that one. */
export async function openToChange(
  database: Database,
  which: Which,
): Promise<Changeable | { refused: Refusal }> {
  const { rows } = await database.query<
    Changeable & {
      id: string
      formId: string
      changes: Changes
      isToCorrect: boolean
      asked: Correction | null
    }
  >(
    `select submissions.id, forms.id as "formId", slug, submissions.number, submitted_at as "submittedAt", closes_at as "closesAt",
      form_versions.number as version, form_versions.help_of as "helpOf", definition as form, coalesce(form_versions.help_of, form_versions.number) <> (
        select coalesce(help_of, number) from form_versions as answered where answered.form_id = forms.id and answered.number = version
      ) as "isNewVersion", answers,
      submissions.language, ${changes} as changes, ${isToCorrect} as "isToCorrect", (
        select jsonb_strip_nulls(jsonb_build_object('asked', asked, 'message', message, 'until', until)) from state_changes
        where submission_id = submissions.id and asked is not null order by changed_at desc, state_changes.id desc limit 1
      ) as asked
    from submissions join forms on forms.id = form_id
      join form_versions on form_versions.form_id = forms.id
        and form_versions.number = case when ${isToCorrect} then version else published_version end
    where ${isIt}`,
    keysOf(which),
  )
  if (!rows[0]) return { refused: 'not_found' }
  const { id, formId, changes: when, isToCorrect: isAsked, asked, ...found } = rows[0]
  const isCorrection = isAsked && asked !== null
  if (!isCorrection && when !== 'open') return { refused: refusals[when] }
  const form = asOffered(await withPlacesNow(database, found.form, formId, { id, before: found.answers }))
  return { ...found, form, ...(isCorrection && { closesAt: new Date(asked.until), correction: asked }) }
}

export interface Change {
  /** The version that was open. */
  version: number
  answers: Record<string, unknown>
  /** The one in which it has been read. */
  language?: string
  /** For who reviews it. */
  message?: string
}

interface ToChange {
  id: string
  formId: string
  form: Form
  sendsCopy: boolean
  submittedAt: Date
  changes: Changes
  isToCorrect: boolean
  /** The version that was answered. */
  version: number
  before: Answers
}

interface ChangeDone {
  /** Where a copy is going to arrive. */
  copyTo?: string
  /** It had been asked for. */
  isCorrected?: true
}

/** Keep the new answers in the place of the ones that there were. To send the same thing twice changes it once. */
export async function changeSubmission(
  database: Database,
  which: Which,
  change: Change,
  { sendsEmail = false, timeZone = usualTimeZone }: { sendsEmail?: boolean; timeZone?: string } = {},
): Promise<
  ChangeDone | { refused: Refusal | 'invalid_answers' | 'files_gone' | 'nothing_changed' | 'full' }
> {
  const { rows } = await database.query<ToChange>(
    `select submissions.id, submitted_at as "submittedAt", forms.id as "formId", definition as form, sends_copy as "sendsCopy",
      ${changes} as changes, ${isToCorrect} as "isToCorrect", version, answers as before
    from submissions join forms on forms.id = form_id
      join form_versions on form_versions.form_id = forms.id and form_versions.number = $4
    where ${isIt}`,
    [...keysOf(which), change.version],
  )
  const [found] = rows
  if (!found) return { refused: 'not_found' }
  if (!found.isToCorrect && found.changes !== 'open') return { refused: refusals[found.changes] }
  // It was open to change it when it has been asked for, and its form is now another one.
  if (found.isToCorrect && change.version !== found.version) return { refused: 'not_changeable' }
  const attached = await withFiles(database, found.form, change.answers, found)
  if (!attached.areAll) return { refused: 'files_gone' }
  // With the day when it was sent: what was right then can stay as it is.
  const { answers, problems } = checkToday(found.form, attached.answers, timeZone, [found.submittedAt])
  if (problems.length > 0) return { refused: 'invalid_answers' }

  const copyTo =
    sendsEmail && found.sendsCopy && 'personId' in which
      ? await verifiedEmail(database, which.personId)
      : undefined
  const own = { id: found.id, before: found.before, answers }
  if (found.isToCorrect) {
    const done = await ifThereIsRoom(database, found.formId, own, (connection) =>
      correct(connection, found, { ...change, answers }, copyTo),
    )
    if (done === 'full') return { refused: 'full' }
    if (!('refused' in done)) await calculateAgain(database, found.id)
    return done
  }
  // Its owner can have closed it just now.
  const kept = await ifThereIsRoom(database, found.formId, own, (connection) =>
    connection.query<{ isChanged: boolean }>(
      `with target as (
      select submissions.id, (version, answers) is distinct from ($2, $3::jsonb) as is_changed, answers as before
      from submissions join forms on forms.id = form_id
      where submissions.id = $1 and ${changes} = 'open' for update of submissions
    ), changed as (
      update submissions set version = $2, answers = $3, changed_at = now(), language = $6 from target
      where submissions.id = target.id and is_changed returning submissions.id, form_id, before, answers
    ), unmarked as (
      delete from marks using changed
      where submission_id = changed.id and changed.before -> question is distinct from $3::jsonb -> question
    ), counted as (
      update notices set changes = changes + 1 ${noticesOf('changed')}
    ), copied as (
      insert into copies (submission_id) select id from changed where $4
      on conflict (submission_id) do update set send_at = now(), attempts = 0
    ), detached as (
      delete from files using changed where submission_id = changed.id and email_id is null and not files.id = any($5)
    ), attached as (
      update files set submission_id = changed.id from changed
      where files.id = any($5) and submission_id is null
    )
    select is_changed as "isChanged" from target`,
      [
        found.id,
        change.version,
        JSON.stringify(answers),
        Boolean(copyTo),
        idsIn(found.form, answers),
        answeredIn(found.form, change.language),
      ],
    ),
  )
  if (kept === 'full') return { refused: 'full' }
  if (!kept.rows[0]) return { refused: 'closed' }
  if (kept.rows[0].isChanged) await calculateAgain(database, found.id)
  return kept.rows[0].isChanged && copyTo ? { copyTo } : {}
}

/** In which state it is reviewed again: the one in which it was, if its form still has it, or the first one in which it can be. */
async function whereItGoesBack(database: Connection, id: string): Promise<string> {
  const { rows } = await database.query<{ said: StatesSaid; before: string | null }>(
    `select ${statesSaid} as said, (
        select coalesce(own_state, state) from state_changes where submission_id = submissions.id and state = 'reviewing'
        order by changed_at desc, state_changes.id desc limit 1
      ) as before
    from submissions join forms on forms.id = form_id where submissions.id = $1`,
    [id],
  )
  const { said, before } = rows[0]!
  const states = statesOf(said[0]!).filter(({ kind }) => kind === 'reviewing')
  return (states.find((each) => each.id === before) ?? states[0]!).id
}

/** What was there before is kept, also its files: who reviews it sees both things. Then it is reviewed again. */
async function correct(
  database: Connection,
  { id, form, before }: ToChange,
  { answers, message, language }: Change & { answers: Answers },
  copyTo: string | undefined,
): Promise<ChangeDone | { refused: 'closed' | 'nothing_changed' }> {
  const corrected = changedBetween(before, answers)
  const said = message?.trim() || null
  // Who cannot correct it has to say why.
  if (Object.keys(corrected).length === 0 && !said) return { refused: 'nothing_changed' }
  const back = await whereItGoesBack(database, id)
  const { rowCount } = await database.query(
    `with target as (
      select submissions.id from submissions join forms on forms.id = form_id
      where submissions.id = $1 and ${isToCorrect} for update of submissions
    ), corrected as (
      update submissions set answers = $2, language = $3, changed_at = case when $7::jsonb = '{}' then changed_at else now() end, state = 'reviewing', own_state = $8, correct_until = null from target
      where submissions.id = target.id returning submissions.id, form_id, answers
    ), counted as (
      update notices set changes = changes + 1 ${noticesOf('corrected')}
    ), copied as (
      insert into copies (submission_id) select id from corrected where $4
      on conflict (submission_id) do update set send_at = now(), attempts = 0
    ), attached as (
      update files set submission_id = corrected.id from corrected
      where files.id = any($5) and submission_id is null
    ), untold as (
      delete from reply_emails using corrected where submission_id = corrected.id
    )
    insert into state_changes (submission_id, state, own_state, message, is_told, corrected)
    select id, 'reviewing', $8, $6, true, $7::jsonb from corrected`,
    [
      id,
      JSON.stringify(answers),
      answeredIn(form, language),
      Boolean(copyTo),
      idsIn(form, answers),
      said,
      JSON.stringify(corrected),
      back === 'reviewing' ? null : back,
    ],
  )
  if (rowCount !== 1) return { refused: 'closed' }
  return { isCorrected: true, ...(copyTo && { copyTo }) }
}
