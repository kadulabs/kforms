import type { ToldQuestion } from '@kforms/api'
import {
  canBePublished,
  enoughToPublish,
  fewest,
  type Form,
  formOfResults,
  safeSummaryOf,
  summaryOf,
} from '@kforms/core'
import type { Database } from './database.ts'
import { readAnswers } from './results.ts'

// The results that anybody can read. They are not calculated each time: they are as they were when they were published.

/** What could be told at a time, of all the questions that can be published. */
interface Picture {
  takenAt: Date
  /** The last one that the form had. */
  version: number
  total: number
  firstDay: string
  lastDay: string
  told: ToldQuestion[]
}

interface Chosen {
  /** The ones that are seen. */
  questions: string[]
  message: string | null
}

export interface PublicResults extends Picture, Chosen {
  isRetired: boolean
  /** How many submissions there are that were not there. */
  arrived: number
  /** Whether another picture can be taken. With fewer changes, with both, it would be known what they say. */
  canUpdate: boolean
}

/** Nothing if they have never been published. */
export async function findPublicResults(
  database: Database,
  formId: string,
): Promise<PublicResults | undefined> {
  const { rows } = await database.query<PublicResults>(
    `select taken_at as "takenAt", version, total, first_day::text as "firstDay", last_day::text as "lastDay", told, questions,
      message, is_retired as "isRetired", arrived,
      arrived + changed + greatest(total - remaining, 0) >= $2 and arrived + remaining >= $3 as "canUpdate"
    from public_results cross join lateral (
      select count(*) filter (where submitted_at > taken_at)::integer as arrived,
        count(*) filter (where submitted_at <= taken_at)::integer as remaining,
        count(*) filter (where submitted_at <= taken_at and changed_at > taken_at)::integer as changed
      from submissions where submissions.form_id = public_results.form_id
    ) counted
    where form_id = $1`,
    [formId, fewest, enoughToPublish],
  )
  return rows[0]
}

/** Nothing if there are not enough submissions. */
async function takePicture(
  database: Database,
  formId: string,
  timeZone: string,
): Promise<Picture | undefined> {
  // A date of JavaScript has no microseconds: without one more, the last submission would be later.
  const { rows } = await database.query<{ takenAt: Date }>(
    `select date_trunc('milliseconds', now()) + interval '1 millisecond' as "takenAt"`,
  )
  const { takenAt } = rows[0]!
  const { submissions, versions, gathered } = await readAnswers(database, formId, takenAt)
  if (submissions.length < enoughToPublish) return undefined
  const dayOf = ({ submittedAt }: { submittedAt: Date }) =>
    submittedAt.toLocaleDateString('sv-SE', { timeZone })
  return {
    takenAt,
    version: Math.max(...versions.keys()),
    total: submissions.length,
    firstDay: dayOf(submissions.at(-1)!),
    lastDay: dayOf(submissions[0]!),
    told: gathered
      .filter(({ question, isGone }) => !isGone && canBePublished(question))
      .flatMap((each) => {
        const summary = summaryOf(each)
        const answered = each.given.length
        const safe = summary && safeSummaryOf(summary, answered)
        return safe ? [{ id: each.question.id, answered, summary: safe }] : []
      }),
  }
}

/** What would be published now. Nothing if there are not enough submissions. */
export async function readyToPublish(database: Database, formId: string, timeZone: string) {
  const last = await findPublicResults(database, formId)
  // Also if they were retired: somebody can have kept them.
  const picture = last && !last.canUpdate ? last : await takePicture(database, formId, timeZone)
  return picture && { picture, last }
}

type Refusal = 'few_submissions' | 'nothing_to_tell'

/** Anybody can read them, from now on. The questions that cannot be told are not seen. */
export async function publishResults(
  database: Database,
  formId: string,
  { questions, message, timeZone }: Chosen & { timeZone: string },
): Promise<Refusal | undefined> {
  const ready = await readyToPublish(database, formId, timeZone)
  if (!ready) return 'few_submissions'
  const { takenAt, version, total, firstDay, lastDay, told } = ready.picture
  const seen = told.map(({ id }) => id).filter((id) => questions.includes(id))
  if (seen.length === 0) return 'nothing_to_tell'
  await database.query(
    `insert into public_results (form_id, taken_at, version, total, first_day, last_day, told, questions, message)
    values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    on conflict (form_id) do update set taken_at = excluded.taken_at, version = excluded.version, total = excluded.total,
      first_day = excluded.first_day, last_day = excluded.last_day, told = excluded.told, questions = excluded.questions,
      message = excluded.message, is_retired = false`,
    [formId, takenAt, version, total, firstDay, lastDay, JSON.stringify(told), seen, message],
  )
  return undefined
}

/** Or, to undo it, let them be read again. It returns false if they have never been published. */
export async function retireResults(
  database: Database,
  formId: string,
  isRetired: boolean,
): Promise<boolean> {
  const { rowCount } = await database.query('update public_results set is_retired = $2 where form_id = $1', [
    formId,
    isRetired,
  ])
  return rowCount === 1
}

/**
 * The form with which some results are seen: its questions, as they were then. What is around them is as it is now, because a
 * wrong address to ask has to be corrected also there.
 */
export async function formOfPicture(
  database: Database,
  formId: string,
  { version }: Pick<Picture, 'version'>,
): Promise<Form> {
  const { rows } = await database.query<{ then: Form; now: Form }>(
    `select old.definition as then, last.definition as now
    from forms join form_versions last on last.form_id = forms.id and last.number = published_version
      join form_versions old on old.form_id = forms.id and old.number = $2
    where forms.id = $1`,
    [formId, version],
  )
  const { then, now } = rows[0]!
  const { look: _look, contact: _contact, responsible: _responsible, ...rest } = then
  const { look, contact, responsible } = now
  return {
    ...rest,
    title: then.language === now.language ? now.title : then.title,
    ...(look && { look }),
    ...(contact !== undefined && { contact }),
    ...(responsible !== undefined && { responsible }),
  }
}

/** The page of the results of the form of an address. Nothing if they have never been published. */
export async function readPublicResults(database: Database, slug: string) {
  const { rows } = await database.query<{ formId: string; slug: string }>(
    `select id as "formId", slug from forms
    where id = (select form_id from form_addresses where slug = $1) and trashed_at is null and stopped_at is null`,
    [slug],
  )
  const results = rows[0] && (await findPublicResults(database, rows[0].formId))
  if (!results) return undefined
  const { formId, slug: own } = rows[0]!
  const { questions, told, ...rest } = results
  const form = await formOfPicture(database, formId, results)
  return {
    ...rest,
    slug: own,
    form: formOfResults(form, questions),
    told: told.filter(({ id }) => questions.includes(id)),
  }
}
