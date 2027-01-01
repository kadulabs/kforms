import { type Answers, emailIn, type Form, statesOf, type UsualState } from '@kaduforms/core'
import { newCode } from './codes.ts'
import type { Database } from './database.ts'

/** Somebody has put a submission in another state. */
export interface StateChange {
  state: UsualState
  at: string
  by?: { id: string; name: string }
  message?: string
  /** Whether who has sent it reads the message. */
  isTold: boolean
  /** An email has told it that there was something new. */
  isEmailed: boolean
}

/** All of them, from the first one. In a query that has the submission. */
export const stateChangesOf = `(select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('state', state_changes.state, 'at', changed_at,
    'by', case when reviewers.id is not null then jsonb_build_object('id', reviewers.id, 'name', reviewers.name) end,
    'message', message, 'isTold', is_told, 'isEmailed', is_emailed)) order by changed_at, state_changes.id)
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
  /** An email tells who has sent it that there is something new, if it is known where. */
  isEmailed?: boolean | undefined
}

interface Found {
  /** As it is now, and as it was answered. */
  form: Form
  formThen: Form
  answers: Answers
  isNamed: boolean
  accountEmail: string | null
}
/** The one of its account, if it has been checked, or the one that it wrote if its name is not known. */
const emailOf = ({ isNamed, accountEmail, formThen, answers }: Found) =>
  isNamed ? (accountEmail ?? undefined) : emailIn(formThen, answers)

/** What is wrong, if it cannot be done. If it is not as it was being seen, nothing is done. */
export async function moveSubmission(
  database: Database,
  { formId, number, personId }: Record<'formId' | 'number' | 'personId', string>,
  { state, from, changedAt, message: said, isTold = false, isEmailed = false }: StateMove,
): Promise<'not_found' | 'invalid_state' | 'no_reason' | 'changed' | undefined> {
  const { rows } = await database.query<Found>(
    `select latest.definition as form, answered.definition as "formThen", answers, person_id is not null as "isNamed",
      case when is_email_verified then email end as "accountEmail"
    from submissions join forms on forms.id = form_id
      join form_versions as latest on latest.form_id = forms.id and latest.number = published_version
      join form_versions as answered on answered.form_id = forms.id and answered.number = version
      left join users on users.id = person_id
    where forms.id = $1 and submissions.number = $2`,
    [formId, number],
  )
  const [found] = rows
  if (!found) return 'not_found'
  const states = statesOf(found.form)
  const next = states.find(({ id }) => id === state)
  if (!next || !states.find(({ id }) => id === from)?.next.includes(next.id)) return 'invalid_state'
  const message = said?.trim() || null
  if (next.needsReason && !message) return 'no_reason'
  const to = isEmailed ? emailOf(found) : undefined
  const { rowCount } = await database.query(
    `with moved as (
      update submissions set state = $3, reply_code = coalesce(reply_code, $9::text) where form_id = $1 and number = $2 and state is not distinct from $4
        and date_trunc('milliseconds', changed_at) is not distinct from $5::timestamptz
      returning id
    ), told as (
      insert into reply_emails (submission_id, email, about) select id, $10::text, 'state' from moved where $10::text is not null
      on conflict (submission_id) do update
      set email = excluded.email, sent_by = null, about = excluded.about, send_at = now(), attempts = 0
    )
    insert into state_changes (submission_id, state, changed_by, message, is_told, is_emailed)
    select id, $3, $6, $7, $8, $10::text is not null from moved`,
    [
      formId,
      number,
      next.id,
      from === states[0]!.id ? null : from,
      changedAt ?? null,
      personId,
      message,
      next.needsReason ?? isTold,
      to && !found.isNamed ? newCode() : undefined,
      to,
    ],
  )
  return rowCount === 1 ? undefined : 'changed'
}
