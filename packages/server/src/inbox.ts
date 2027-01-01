import type { Inbox, InboxQuery, RequestToReview } from '@kaduforms/api'
import { statesOf } from '@kaduforms/core'
import type { Database } from './database.ts'
import { isSeen } from './parts.ts'
import { isRequest } from './requests.ts'

const states = statesOf({ request: true })
const idsOf = (phase: string) =>
  states
    .filter((state) => state.phase === phase)
    .map(({ id }) => `'${id}'`)
    .join(', ')

/**
 * Somebody has to review it: also if who had to correct it has not done it in time. In a query that has the submission.
 * There is an index with only the ones that can be like this.
 */
export const isToReview = `(submissions.state is null or submissions.state in (${idsOf('open')}) or correct_until <= now())`
/** Who has sent it still has to correct it. */
const isWaiting = `(submissions.state in (${idsOf('waiting')}) and correct_until > now())`

/** The requests of somebody: the ones whose submissions it can read, and so decide. Some of them, only in part. */
const requestsOf = `select forms.id, slug, parts, definition ->> 'title' as title
  from form_access join forms on forms.id = form_access.form_id
    join form_versions on form_versions.form_id = forms.id and number = published_version
  where form_access.user_id = $1 and trashed_at is null and not hides_submissions and ${isRequest}`

/** How many wait for somebody to review them, in all its forms. Nothing if none of them is a request. */
export async function countRequests(database: Database, personId: string): Promise<number | undefined> {
  const { rows } = await database.query<{ total: number | null }>(
    `select sum(total)::integer as total from (${requestsOf}) as mine cross join lateral (
      select count(*) as total from submissions where form_id = mine.id and ${isToReview} and ${isSeen('parts')}
    ) as counted`,
    [personId],
  )
  return rows[0]!.total ?? undefined
}

interface Row extends Pick<RequestToReview, 'number' | 'slug' | 'title' | 'state'> {
  submittedAt: Date
  person: string | null
  by: RequestToReview['by'] | null
  isLate: boolean
  isCorrected: boolean
}

/** The same ones, from the one that has waited the most. Only the ones of one form, if it is said which one. */
export async function readInbox(
  database: Database,
  personId: string,
  query: InboxQuery,
  pageSize = 50,
): Promise<Inbox> {
  const { rows: forms } = await database.query<Inbox['forms'][number]>(
    `select slug, title, "toReview", waiting from (${requestsOf}) as mine cross join lateral (
      select count(*) filter (where ${isToReview})::integer as "toReview", count(*) filter (where ${isWaiting})::integer as waiting
      from submissions where form_id = mine.id and (${isToReview} or ${isWaiting}) and ${isSeen('parts')}
    ) as counted order by lower(title), slug`,
    [personId],
  )
  // An old address can ask for one that it no longer sees, or for a page that there is no longer.
  const chosen = forms.find(({ slug }) => slug === query.form)
  const shown = chosen ? [chosen] : forms
  const total = shown.reduce((sum, { toReview }) => sum + toReview, 0)
  const page = Math.min(query.page ?? 1, Math.max(1, Math.ceil(total / pageSize)))
  const { rows } = await database.query<Row>(
    `select submissions.number, slug, title, submitted_at as "submittedAt", coalesce(submissions.state, '${states[0]!.id}') as state,
      correct_until is not null as "isLate", last.corrected is not null as "isCorrected", people.name as person,
      case when reviewers.id = $1 then jsonb_build_object('isYou', true)
        when reviewers.id is not null then jsonb_build_object('name', reviewers.name) end as by
    from (${requestsOf}) as mine join submissions on form_id = mine.id
      left join users as people on people.id = person_id
      left join lateral (
        select changed_by, corrected from state_changes where submission_id = submissions.id
        order by changed_at desc, id desc limit 1
      ) as last on submissions.state in (${idsOf('open')})
      left join users as reviewers on reviewers.id = last.changed_by
    where slug = any($2::text[]) and ${isToReview} and ${isSeen('parts')}
    order by submitted_at, submissions.id limit $3 offset $4`,
    [personId, shown.map(({ slug }) => slug), pageSize, (page - 1) * pageSize],
  )
  return {
    forms,
    ...(chosen && { form: chosen.slug }),
    requests: rows.map(({ submittedAt, person, by, isLate, isCorrected, ...request }) => ({
      ...request,
      submittedAt: submittedAt.toISOString(),
      ...(person !== null && { person }),
      ...(by && { by }),
      ...(isLate && { isLate }),
      ...(isCorrected && { isCorrected }),
    })),
    page,
    pageSize,
  }
}
