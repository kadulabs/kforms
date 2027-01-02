import {
  type Answers,
  canBeAmended,
  type Changed,
  changedBetween,
  checkAmended,
  dayIn,
  type Form,
  onDay,
} from '@kaduforms/core'
import { newCode } from './codes.ts'
import { usualTimeZone } from './config.ts'
import type { Database } from './database.ts'
import type { KeptApart } from './kept-apart.ts'
import { emailOf, isRequest, stateAmong, statesIn, statesSaid, type StatesSaid } from './requests.ts'
import { calculateAgain } from './team.ts'

/** Somebody who reviews a request has corrected something of what was sent. */
export interface Amendment {
  at: string
  by?: { id: string; name: string }
  reason: string
  changed: Changed
  /** An email has told who sent it that there was something new. */
  isEmailed: boolean
}

/** All of them, from the first one. */
export const amendmentsOf: KeptApart = {
  what: `jsonb_agg(jsonb_strip_nulls(jsonb_build_object('at', amended_at,
    'by', case when amenders.id is not null then jsonb_build_object('id', amenders.id, 'name', amenders.name) end,
    'reason', reason, 'changed', changed, 'isEmailed', is_emailed)) order by amended_at, amendments.id)`,
  from: 'amendments left join users as amenders on amenders.id = amended_by',
}

interface Found {
  id: string
  said: StatesSaid
  stateKind: string | null
  ownState: string | null
  submittedAt: Date
  formThen: Form
  answers: Answers
  isNamed: boolean
  accountEmail: string | null
  deliveredTo: string | null
  emailedFrom: string | null
}

export interface Amending {
  /** All of them, also the ones that stay as they were. */
  answers: Record<string, unknown>
  /** When what is being seen was changed the last time. */
  changedAt?: string | undefined
  reason: string
  /** An email tells who has sent it that there is something new, if it is known where. */
  isEmailed?: boolean | undefined
}

/** What is wrong, if it cannot be done. If it is not as it was being seen, nothing is done. */
export async function amend(
  database: Database,
  { formId, number, personId }: Record<'formId' | 'number' | 'personId', string>,
  { answers: values, changedAt, reason, isEmailed = false }: Amending,
  timeZone = usualTimeZone,
): Promise<
  'not_found' | 'invalid_state' | 'no_reason' | 'invalid_answers' | 'nothing_changed' | 'changed' | undefined
> {
  const { rows } = await database.query<Found>(
    `select submissions.id, ${statesSaid} as said, submissions.state as "stateKind", own_state as "ownState",
      submitted_at as "submittedAt", answered.definition as "formThen", answers, person_id is not null as "isNamed",
      case when is_email_verified then email end as "accountEmail", delivered_to as "deliveredTo", emailed_from as "emailedFrom"
    from submissions join forms on forms.id = form_id
      join form_versions as answered on answered.form_id = forms.id and answered.number = version
      left join users on users.id = person_id
    where forms.id = $1 and submissions.number = $2`,
    [formId, number],
  )
  const [found] = rows
  if (!found) return 'not_found'
  const state = stateAmong(statesIn(found.said), found.stateKind, found.ownState)
  if (!state || !canBeAmended(state)) return 'invalid_state'
  const said = reason.trim()
  if (!said) return 'no_reason'
  // With the day when it was sent: what was right then can stay as it is.
  const form = onDay(found.formThen, dayIn(timeZone, found.submittedAt))
  const { answers, problems } = checkAmended(form, found.answers, values)
  if (problems.length > 0) return 'invalid_answers'
  const changed = changedBetween(found.answers, answers)
  if (Object.keys(changed).length === 0) return 'nothing_changed'
  // With what has just been corrected: what was wrong can be the address.
  const to = isEmailed ? emailOf({ ...found, answers }) : undefined
  const { rowCount } = await database.query(
    `with amended as (
      update submissions set answers = $2, changed_at = now(), reply_code = coalesce(reply_code, $5::text)
      from forms where submissions.id = $1 and forms.id = form_id and ${isRequest}
        and submissions.state is not distinct from $3 and date_trunc('milliseconds', changed_at) is not distinct from $4::timestamptz
      returning submissions.id
    ), told as (
      insert into reply_emails (submission_id, email, about) select id, $6::text, 'state' from amended where $6::text is not null
      on conflict (submission_id) do update
      set email = excluded.email, sent_by = null, about = excluded.about, send_at = now(), attempts = 0
    )
    insert into amendments (submission_id, amended_by, reason, changed, is_emailed)
    select id, $7, $8, $9, $6::text is not null from amended`,
    [
      found.id,
      JSON.stringify(answers),
      found.stateKind,
      changedAt ?? null,
      to && !found.isNamed ? newCode() : undefined,
      to,
      personId,
      said,
      JSON.stringify(changed),
    ],
  )
  if (rowCount !== 1) return 'changed'
  await calculateAgain(database, found.id)
  return undefined
}
