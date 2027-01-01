import type { OwnScore, Release } from '@kaduforms/api'
import { type Answers, type Form, isCorrectedAlone, type Result, resultOf, type Told } from '@kaduforms/core'
import { newCode } from './codes.ts'
import type { Connection, Database } from './database.ts'
import { type Mark, pointsIn } from './marks.ts'

/** What the owner of a questionnaire decides that who answers it knows, and when. */
export interface Telling {
  told: Told
  /** When somebody publishes it, and not as soon as it is sent. */
  isToldLater: boolean
}

/**
 * Whether who has sent something knows what people have said of it. If its score is told as soon as it is sent, and nobody had to
 * correct anything, it already knows it. Nothing if it is never told.
 */
export function releaseOf(
  { told, isToldLater }: Telling,
  { isAlone, isReleased }: { isAlone: boolean; isReleased: boolean },
): Release | undefined {
  if (told === 'nothing') return undefined
  return isReleased || (isAlone && !isToldLater) ? 'released' : 'unreleased'
}

/** What somebody has sent, with what people have said of it. */
export interface Corrected extends Telling {
  form: Form
  answers: Answers
  isReleased: boolean
  marks: Record<string, Mark>
  comment: string | null
}

/** What who has sent it can know now of its score. */
export interface Known {
  scoreState: OwnScore
  result?: Result
  comment?: string
  /** By question. */
  comments?: Record<string, string>
}

/** Nothing if it is not a questionnaire, or if its score is never told. */
export function knownOf({
  form,
  answers,
  isReleased,
  marks,
  comment,
  ...telling
}: Corrected): Known | undefined {
  const { told, isToldLater } = telling
  const ownResult = resultOf(form, answers, told)
  if (!ownResult) return undefined
  const isAlone = isCorrectedAlone(form, answers)
  if (releaseOf(telling, { isAlone, isReleased }) === 'unreleased')
    return isToldLater ? { scoreState: 'waiting' } : { scoreState: 'partly', result: ownResult }
  const result = resultOf(form, answers, told, pointsIn(marks))!
  const comments = Object.entries(marks).flatMap(([question, { comment: said }]) =>
    said ? [[question, said] as const] : [],
  )
  return {
    scoreState: result.score.pending ? 'partly' : 'ready',
    result,
    ...(comment !== null && { comment }),
    ...(comments.length > 0 && { comments: Object.fromEntries(comments) }),
  }
}

/** Where who has sent something is told that its score is published. */
export interface ToTell {
  number: string
  email: string
}

/** Who has sent them knows from now on what people have said of them. It says how many have changed, and how many are told by email. */
export async function release(
  database: Database,
  formId: string,
  numbers: string[],
  { toTell, by }: { toTell: ToTell[]; by: string },
): Promise<{ changed: number; told: number }> {
  const { rows } = await database.query<{ changed: number; told: number }>(
    `with told as (
      select * from unnest($3::text[], $4::text[], $5::text[]) as told (number, email, code)
    ), changed as (
      update submissions set is_released = true, released_at = coalesce(released_at, now()),
        reply_code = coalesce(reply_code, (select code from told where told.number = submissions.number))
      where form_id = $1 and number = any($2) and not is_released returning id, number
    ), waiting as (
      insert into reply_emails (submission_id, email, sent_by)
      select id, email, $6 from changed join told on told.number = changed.number
      on conflict (submission_id) do update
      set email = excluded.email, sent_by = excluded.sent_by, about = 'score', send_at = now(), attempts = 0
      returning submission_id
    )
    select (select count(*)::integer from changed) as changed, (select count(*)::integer from waiting) as told`,
    [
      formId,
      numbers,
      toTell.map(({ number }) => number),
      toTell.map(({ email }) => email),
      toTell.map(() => newCode()),
      by,
    ],
  )
  return rows[0]!
}

/**
 * That a score that they could already read is another one. Who was going to be told that there is one, still is. It returns how many
 * are told.
 */
export async function tellChange(
  connection: Connection,
  formId: string,
  { toTell, by }: { toTell: ToTell[]; by: string },
): Promise<number> {
  if (toTell.length === 0) return 0
  // Who has only seen it when it was sent needs the link: with it, it is published.
  const { rowCount } = await connection.query(
    `with told as (
      update submissions set is_released = true, released_at = coalesce(released_at, now()),
        reply_code = coalesce(reply_code, code)
      from unnest($2::text[], $3::text[], $4::text[]) as next (number, email, code)
      where form_id = $1 and submissions.number = next.number returning id, email
    )
    insert into reply_emails (submission_id, email, sent_by, about) select id, email, $5, 'other-score' from told
    on conflict (submission_id) do nothing`,
    [
      formId,
      toTell.map(({ number }) => number),
      toTell.map(({ email }) => email),
      toTell.map(() => newCode()),
      by,
    ],
  )
  return rowCount ?? 0
}

/** They no longer do. What was still going to be told is not. */
export async function hide(database: Database, formId: string, numbers: string[]): Promise<number> {
  const { rows } = await database.query<{ changed: number }>(
    `with changed as (
      update submissions set is_released = false
      where form_id = $1 and number = any($2) and is_released returning id
    ), silent as (
      delete from reply_emails using changed where submission_id = changed.id
    )
    select count(*)::integer as changed from changed`,
    [formId, numbers],
  )
  return rows[0]!.changed
}
