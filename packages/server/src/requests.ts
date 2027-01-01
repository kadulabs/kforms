import { type Form, statesOf, type UsualState } from '@kaduforms/core'
import type { Database } from './database.ts'

/** Somebody has put a submission in another state. */
export interface StateChange {
  state: UsualState
  at: string
  by?: { id: string; name: string }
  message?: string
  /** Whether who has sent it reads the message. */
  isTold: boolean
}

/** All of them, from the first one. In a query that has the submission. */
export const stateChangesOf = `(select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('state', state_changes.state, 'at', changed_at,
    'by', case when reviewers.id is not null then jsonb_build_object('id', reviewers.id, 'name', reviewers.name) end,
    'message', message, 'isTold', is_told)) order by changed_at, state_changes.id)
  from state_changes left join users as reviewers on reviewers.id = changed_by where submission_id = submissions.id)`

/** Whether the form is a request now, whatever it was when it was answered. In a query that has the form. */
export const isRequest = `coalesce((select (latest.definition -> 'request')::boolean from form_versions as latest
  where latest.form_id = forms.id and latest.number = published_version), false)`

export interface StateMove {
  state: string
  /** The one that is being seen. */
  from: string
  /** When what is being seen was changed by who sent it. */
  changedAt?: string | undefined
  message?: string | undefined
  isTold?: boolean | undefined
}

/** What is wrong, if it cannot be done. If it is not as it was being seen, nothing is done. */
export async function moveSubmission(
  database: Database,
  { formId, number, personId }: Record<'formId' | 'number' | 'personId', string>,
  { state, from, changedAt, message: said, isTold = false }: StateMove,
): Promise<'not_found' | 'invalid_state' | 'no_reason' | 'changed' | undefined> {
  const { rows } = await database.query<{ form: Form }>(
    `select definition as form from forms join form_versions on form_id = forms.id and number = published_version
    where forms.id = $1 and exists (select from submissions where form_id = forms.id and submissions.number = $2)`,
    [formId, number],
  )
  if (!rows[0]) return 'not_found'
  const states = statesOf(rows[0].form)
  const next = states.find(({ id }) => id === state)
  if (!next || !states.find(({ id }) => id === from)?.next.includes(next.id)) return 'invalid_state'
  const message = said?.trim() || null
  if (next.needsReason && !message) return 'no_reason'
  const { rowCount } = await database.query(
    `with moved as (
      update submissions set state = $3 where form_id = $1 and number = $2 and state is not distinct from $4
        and date_trunc('milliseconds', changed_at) is not distinct from $5::timestamptz
      returning id
    )
    insert into state_changes (submission_id, state, changed_by, message, is_told) select id, $3, $6, $7, $8 from moved`,
    [
      formId,
      number,
      next.id,
      from === states[0]!.id ? null : from,
      changedAt ?? null,
      personId,
      message,
      next.needsReason ?? isTold,
    ],
  )
  return rowCount === 1 ? undefined : 'changed'
}
