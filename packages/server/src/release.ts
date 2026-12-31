import type { OwnScore, Release } from '@kforms/api'
import { type Answers, type Form, isCorrectedAlone, type Result, resultOf, type Told } from '@kforms/core'
import type { Database } from './database.ts'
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

/** Who has sent them knows from now on what people have said of them, or no longer does. It returns how many have changed. */
export async function release(
  database: Database,
  formId: string,
  numbers: string[],
  isReleased: boolean,
): Promise<number> {
  const { rowCount } = await database.query(
    `update submissions set is_released = $3, released_at = case when $3 then coalesce(released_at, now()) else released_at end
    where form_id = $1 and number = any($2) and is_released <> $3`,
    [formId, numbers, isReleased],
  )
  return rowCount!
}
