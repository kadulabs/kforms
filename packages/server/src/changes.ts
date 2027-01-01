import { answeredIn, type Answers, asOffered, type Form } from '@kaduforms/core'
import { isAllowed } from './allowlist.ts'
import { usualTimeZone } from './config.ts'
import type { Database } from './database.ts'
import { idsIn, withFiles } from './files.ts'
import { state } from './forms.ts'
import { verifiedEmail } from './people.ts'
import { isRequest } from './requests.ts'
import { checkToday } from './today.ts'

/** Whether what somebody has sent can be changed: the form does not let it, it can be done now, or not any more. */
export type Changes = 'never' | 'open' | 'over'

/** Who has seen which ones were right would only have to correct them. */
const hasScore = `(told <> 'nothing' and (not is_told_later or released_at is not null) and exists (select from form_versions as answered
  where answered.form_id = forms.id and answered.number = submissions.version and (answered.definition -> 'quiz')::boolean))`
const isPermitted = `allows_changes and needs_account and not is_anonymous and time_limit is null and not ${hasScore}`
/** Somebody has begun to review it: what it reads cannot be another thing. */
const isInReview = `(submissions.state is not null and ${isRequest})`
const isOpen = `(${state} = 'open' and not ${isInReview} and (not is_limited or ${isAllowed('forms.id', 'person_id')}))`

/** A `Changes`, in a query that has the submission and its form. */
export const changes = `case when not (${isPermitted}) then 'never' when ${isOpen} then 'open' else 'over' end`

export interface Changeable {
  /** The address of the form. */
  slug: string
  number: string
  submittedAt: Date
  closesAt: Date | null
  /** The one that is published now, that is the one that is answered. */
  version: number
  form: Form
  /** Whether it is not the one that was answered. */
  isNewVersion: boolean
  answers: Answers
  /** The one in which it was answered, if it had several. */
  language: string | null
}

type Refusal = 'not_found' | 'not_changeable' | 'closed'

const refusals = { never: 'not_changeable', over: 'closed' } as const

/** What is needed to change it. */
export async function openToChange(
  database: Database,
  personId: string,
  number: string,
): Promise<Changeable | { refused: Refusal }> {
  const { rows } = await database.query<Changeable & { changes: Changes }>(
    `select slug, submissions.number, submitted_at as "submittedAt", closes_at as "closesAt",
      form_versions.number as version, definition as form, form_versions.number <> version as "isNewVersion", answers,
      submissions.language, ${changes} as changes
    from submissions join forms on forms.id = form_id
      join form_versions on form_versions.form_id = forms.id and form_versions.number = published_version
    where submissions.number = $2 and person_id = $1`,
    [personId, number],
  )
  if (!rows[0]) return { refused: 'not_found' }
  const { changes: when, ...found } = rows[0]
  return when === 'open' ? { ...found, form: asOffered(found.form) } : { refused: refusals[when] }
}

export interface Change {
  /** The version that was open. */
  version: number
  answers: Record<string, unknown>
  /** The one in which it has been read. */
  language?: string
}

/** Keep the new answers in the place of the ones that there were. To send the same thing twice changes it once. */
export async function changeSubmission(
  database: Database,
  personId: string,
  number: string,
  change: Change,
  { sendsEmail = false, timeZone = usualTimeZone }: { sendsEmail?: boolean; timeZone?: string } = {},
): Promise<{ copyTo?: string } | { refused: Refusal | 'invalid_answers' | 'files_gone' }> {
  const { rows } = await database.query<{
    id: string
    formId: string
    form: Form
    sendsCopy: boolean
    submittedAt: Date
    changes: Changes
  }>(
    `select submissions.id, submitted_at as "submittedAt", forms.id as "formId", definition as form, sends_copy as "sendsCopy", ${changes} as changes
    from submissions join forms on forms.id = form_id
      join form_versions on form_versions.form_id = forms.id and form_versions.number = $3
    where submissions.number = $2 and person_id = $1`,
    [personId, number, change.version],
  )
  const [found] = rows
  if (!found) return { refused: 'not_found' }
  if (found.changes !== 'open') return { refused: refusals[found.changes] }
  const attached = await withFiles(database, found.form, change.answers, found)
  if (!attached.areAll) return { refused: 'files_gone' }
  // With the day when it was sent: what was right then can stay as it is.
  const { answers, problems } = checkToday(found.form, attached.answers, timeZone, [found.submittedAt])
  if (problems.length > 0) return { refused: 'invalid_answers' }

  const copyTo = sendsEmail && found.sendsCopy ? await verifiedEmail(database, personId) : undefined
  // Its owner can have closed it just now.
  const kept = await database.query<{ isChanged: boolean }>(
    `with target as (
      select submissions.id, (version, answers) is distinct from ($2, $3::jsonb) as is_changed, answers as before
      from submissions join forms on forms.id = form_id
      where submissions.id = $1 and ${changes} = 'open' for update of submissions
    ), changed as (
      update submissions set version = $2, answers = $3, changed_at = now(), language = $6 from target
      where submissions.id = target.id and is_changed returning submissions.id, form_id, before
    ), unmarked as (
      delete from marks using changed
      where submission_id = changed.id and changed.before -> question is distinct from $3::jsonb -> question
    ), counted as (
      update notices set changes = changes + 1 from changed where notices.form_id = changed.form_id
    ), copied as (
      insert into copies (submission_id) select id from changed where $4
      on conflict (submission_id) do update set send_at = now(), attempts = 0
    ), detached as (
      delete from files using changed where submission_id = changed.id and not files.id = any($5)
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
  )
  if (!kept.rows[0]) return { refused: 'closed' }
  return kept.rows[0].isChanged && copyTo ? { copyTo } : {}
}
