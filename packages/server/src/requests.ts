import type { Asked } from '@kaduforms/api'
import {
  type Answers,
  type Changed,
  emailIn,
  everyStateOf,
  type Form,
  isOwnKind,
  missingFor,
  nextStates,
  questionsOf,
  type RequestState,
  type Translatable,
  translated,
  type UsualState,
} from '@kaduforms/core'
import { newCode } from './codes.ts'
import { usualTimeZone } from './config.ts'
import type { Database } from './database.ts'
import type { KeptApart } from './kept-apart.ts'
import { latestWithTeam } from './team.ts'

/** Somebody has put a submission in another state. */
export interface StateChange {
  state: UsualState
  /** The one that its form gave it, if it is not the usual one of its kind. */
  own?: string
  at: string
  by?: { id: string; name: string }
  message?: string
  /** Whether who has sent it reads the message. */
  isTold: boolean
  /** An email has told it that there was something new. */
  isEmailed: boolean
  /** What it has to correct: why, by question. */
  asked?: Asked
  until?: string
  /** It is who has sent it who has done it: what it has changed, by question. */
  corrected?: Changed
}

/** All of them, from the first one. */
export const stateChangesOf: KeptApart = {
  what: `jsonb_agg(jsonb_strip_nulls(jsonb_build_object('state', state_changes.state, 'own', state_changes.own_state, 'at', changed_at,
    'by', case when reviewers.id is not null then jsonb_build_object('id', reviewers.id, 'name', reviewers.name) end,
    'message', message, 'isTold', is_told, 'isEmailed', is_emailed, 'asked', asked, 'until', until, 'corrected', corrected)) order by changed_at, state_changes.id)`,
  from: 'state_changes left join users as reviewers on reviewers.id = changed_by',
}

/** Whether the form is a request now, whatever it was when it was answered. In a query that has the form. */
export const isRequest = `coalesce((select (latest.definition -> 'request')::boolean from form_versions as latest
  where latest.form_id = forms.id and latest.number = published_version), false)`

/** What its versions say of the states of a form: the one that is published, and the others that say something. In a query that has the form. */
export const statesSaid = `(select jsonb_agg(said.definition - 'pages' - 'team' - 'look' order by number desc) from form_versions as said
  where said.form_id = forms.id and (said.number = published_version or said.definition ? 'requestStates'))`
export type StatesSaid = Translatable[]
/** All the ones in which a submission of the form can be, as they are called in a language. None if it is not a request now. */
export const statesIn = (said: StatesSaid, language?: string | null): RequestState[] =>
  everyStateOf(language ? said.map((form) => translated(form, language)) : said)

/** The one in which a submission is, or was. Nothing if its form is not a request. */
export const stateAmong = (
  states: RequestState[],
  kind: string | null = null,
  own: string | null = null,
): RequestState | undefined =>
  states.find(({ id }) => id === own) ?? states.find(({ id }) => id === kind) ?? states[0]
/** As it is kept. */
const keptAs = ({ id, kind }: RequestState): [string | null, string | null] => [
  kind === 'received' ? null : kind,
  isOwnKind(kind) && id !== kind ? id : null,
]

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
  /** Only to ask who has sent it to correct it: why, by question, and the last day, in the time zone of the installation. */
  asked?: Asked | undefined
  until?: string | undefined
}

interface Found {
  said: StatesSaid
  /** As it was answered. */
  formThen: Form
  answers: Answers
  /** The last version, if the unit fills in something there, and what it has filled in. */
  latest: Form | null
  filled: Answers | null
  filledTimes: number
  isNamed: boolean
  hasCode: boolean
  accountEmail: string | null
  deliveredTo: string | null
  emailedFrom: string | null
  /** When that day ends, if it can be that one: neither past nor after some months. */
  end: Date | null
}
/** The one of its account, if it has been checked. Without it, where it was given, from where it was sent, or the one that it wrote. */
export const emailOf = ({
  isNamed,
  accountEmail,
  deliveredTo,
  emailedFrom,
  formThen,
  answers,
}: Pick<Found, 'isNamed' | 'accountEmail' | 'deliveredTo' | 'emailedFrom' | 'formThen' | 'answers'>) =>
  isNamed ? (accountEmail ?? undefined) : (deliveredTo ?? emailedFrom ?? emailIn(formThen, answers))

type MoveProblem =
  | 'not_found'
  | 'invalid_state'
  | 'no_reason'
  | 'missing_answers'
  | 'invalid_until'
  | 'unknown_question'
  | 'unreachable'
  | 'changed'

/** What is wrong, if it cannot be done. If it is not as it was being seen, nothing is done. */
export async function moveSubmission(
  database: Database,
  { formId, number, personId }: Record<'formId' | 'number' | 'personId', string>,
  { state, from, changedAt, message: said, isTold = false, isEmailed = false, asked = {}, until }: StateMove,
  timeZone = usualTimeZone,
): Promise<MoveProblem | undefined> {
  const { rows } = await database.query<Found>(
    `select ${statesSaid} as said, answered.definition as "formThen", answers, ${latestWithTeam} as latest,
      team_answers as filled, team_revision as "filledTimes", person_id is not null as "isNamed",
      reply_code is not null as "hasCode", case when is_email_verified then email end as "accountEmail", delivered_to as "deliveredTo", emailed_from as "emailedFrom", (
        select moment from (select ($3::date + 1)::timestamp at time zone $4 - interval '1 minute' as moment) as day
        where moment between now() and now() + interval '1 year'
      ) as end
    from submissions join forms on forms.id = form_id
      join form_versions as answered on answered.form_id = forms.id and answered.number = version
      left join users on users.id = person_id
    where forms.id = $1 and submissions.number = $2`,
    [formId, number, until, timeZone],
  )
  const [found] = rows
  if (!found) return 'not_found'
  const now = statesIn(found.said).find(({ id }) => id === from)
  const next = now && nextStates(found.said[0]!, now).find(({ id }) => id === state)
  if (!next) return 'invalid_state'
  const message = said?.trim() || null
  if (next.needsReason && !message) return 'no_reason'
  const { latest, formThen, answers } = found
  if (latest && missingFor(latest, { form: formThen, answers }, found.filled ?? {}, next.id).length > 0)
    return 'missing_answers'
  const to = isEmailed ? emailOf(found) : undefined
  const isToCorrect = next.phase === 'waiting'
  const reasons = Object.entries(asked).map(([id, why]) => [id, why.trim()] as const)
  if (isToCorrect) {
    const known = new Set(questionsOf(formThen.pages).map(({ id }) => id))
    if (reasons.some(([id]) => !known.has(id))) return 'unknown_question'
    if (reasons.some(([, why]) => !why) || (reasons.length === 0 && !message)) return 'no_reason'
    if (!found.end) return 'invalid_until'
    // Nobody would know that it has to be corrected, nor could do it.
    if (!found.isNamed && !found.hasCode && !to) return 'unreachable'
  }
  const { rowCount } = await database.query(
    `with moved as (
      update submissions set state = $3, own_state = $14, correct_until = $11::timestamptz, reply_code = coalesce(reply_code, $9::text) where form_id = $1 and number = $2 and state is not distinct from $4 and own_state is not distinct from $15 and team_revision = $16
        and date_trunc('milliseconds', changed_at) is not distinct from $5::timestamptz
      returning id
    ), told as (
      insert into reply_emails (submission_id, email, about) select id, $10::text, $12 from moved where $10::text is not null
      on conflict (submission_id) do update
      set email = excluded.email, sent_by = null, about = excluded.about, send_at = now(), attempts = 0
    )
    insert into state_changes (submission_id, state, own_state, changed_by, message, is_told, is_emailed, asked, until)
    select id, $3, $14, $6, $7, $8, $10::text is not null, $13::jsonb, $11 from moved`,
    [
      formId,
      number,
      next.kind,
      keptAs(now)[0],
      changedAt ?? null,
      personId,
      message,
      next.needsReason || isToCorrect || isTold,
      to && !found.isNamed ? newCode() : undefined,
      to,
      isToCorrect ? found.end : null,
      isToCorrect ? 'correction' : 'state',
      isToCorrect ? JSON.stringify(Object.fromEntries(reasons)) : null,
      keptAs(next)[1],
      keptAs(now)[1],
      found.filledTimes,
    ],
  )
  return rowCount === 1 ? undefined : 'changed'
}
