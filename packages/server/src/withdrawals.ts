import { isUndecided, statesOf } from '@kaduforms/core'
import { isIt, keysOf, type Which } from './changes.ts'
import type { Database } from './database.ts'
import { noticesOf } from './parts.ts'
import { isRequest } from './requests.ts'

const [first, ...others] = statesOf({ request: true }).filter(({ phase }) => isUndecided(phase))
const undecided = [first!, ...others].map(({ id }) => `'${id}'`).join(', ')

/** Its form lets it, and nobody has decided it yet. In a query that has the submission and its form. */
export const canWithdraw = `(allows_withdrawal and ${isRequest} and trashed_at is null and stopped_at is null
  and coalesce(submissions.state, '${first!.id}') in (${undecided}))`

/**
 * Who has sent a request no longer wants it. What it answered stays, for who reviews it. If its form only takes one from each
 * person, it can send another one, unless it is not known whose it was.
 */
export async function withdraw(
  database: Database,
  which: Which,
  said?: string,
): Promise<'not_found' | 'closed' | undefined> {
  const { rows } = await database.query<{ isDone: boolean }>(
    `with found as (
      select submissions.id, ${canWithdraw} as is_possible from submissions join forms on forms.id = form_id
      where ${isIt} for update of submissions
    ), withdrawn as (
      update submissions set state = 'withdrawn', own_state = null, correct_until = null from found
      where submissions.id = found.id and is_possible returning submissions.id, form_id, person_id, answers
    ), written as (
      insert into state_changes (submission_id, state, message, is_told) select id, 'withdrawn', $4, true from withdrawn
    ), counted as (
      update notices set withdrawn = notices.withdrawn + 1 ${noticesOf('withdrawn')}
    ), untold as (
      delete from reply_emails using withdrawn where submission_id = withdrawn.id
    ), freed as (
      delete from respondents using withdrawn
      where respondents.form_id = withdrawn.form_id and user_id = withdrawn.person_id and not exists (
        select from submissions as others where others.form_id = withdrawn.form_id and others.person_id = withdrawn.person_id
          and others.id <> withdrawn.id and others.state is distinct from 'withdrawn'
      )
    )
    select is_possible as "isDone" from found`,
    [...keysOf(which), said?.trim() || null],
  )
  if (!rows[0]) return 'not_found'
  return rows[0].isDone ? undefined : 'closed'
}
