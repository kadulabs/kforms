import type { Database } from './database.ts'

// Who else is changing a form at this moment.

/** What the browser of who has the editor open says every few seconds. */
export interface Presence {
  /** What is chosen: a part of the form, or something of the whole form, with a `/` before. Without it, its data. */
  place?: string | undefined
  /** The text that is being written. */
  writing?: string | undefined
  /** Something has been done since the last time. */
  isActive: boolean
  /** The window is in front. If not, only that it is still open: another one of the same person can be. */
  isInFront: boolean
}

export interface OtherEditor {
  id: string
  name: string
  email: string
  colour: number
  place?: string
  writing?: string
  isIdle: boolean
}

/** In seconds. The browsers ask much less often for a window that is behind another one. */
const lasts = { inFront: 15, behind: 90 }
const untilIdle = '2 minutes'
const colours = 5

/** The colour that fewer of the others have. */
const freeColour = `(
  select number from generate_series(1, ${colours}) as number
    left join editing_now as other
      on other.form_id = $1 and other.user_id <> $2 and other.colour = number and other.until > now()
  group by number order by count(other.user_id), number limit 1
)`

export async function stayInEditor(
  database: Database,
  formId: string,
  personId: string,
  { place, writing, isActive, isInFront }: Presence,
): Promise<void> {
  await database.query(
    `insert into editing_now as now_there (form_id, user_id, colour, place, writing, until)
    values ($1, $2, ${freeColour}, $3, $4, now() + make_interval(secs => $5))
    on conflict (form_id, user_id) do update set
      colour = case when now_there.until > now() then now_there.colour else excluded.colour end,
      came_at = case when now_there.until > now() then now_there.came_at else now() end,
      active_at = case when $6 or now_there.until <= now() then now() else now_there.active_at end,
      place = case when $7 then excluded.place else now_there.place end,
      writing = case when $7 then excluded.writing else null end,
      until = greatest(now_there.until, excluded.until)`,
    [formId, personId, place, writing, isInFront ? lasts.inFront : lasts.behind, isActive, isInFront],
  )
}

/** It also forgets the ones that left without saying it. */
export async function leaveEditor(database: Database, formId: string, personId: string): Promise<void> {
  await database.query('delete from editing_now where (form_id = $1 and user_id = $2) or until <= now()', [
    formId,
    personId,
  ])
}

/** The others, in the order in which they came. */
export async function otherEditors(
  database: Database,
  formId: string,
  personId: string,
): Promise<{ slug: string; revision: number; people: OtherEditor[] }> {
  const forms = await database.query<{ slug: string; revision: number }>(
    'select slug, draft_revision as revision from forms where id = $1',
    [formId],
  )
  const people = await database.query<OtherEditor & Record<'place' | 'writing', string | null>>(
    `select users.id, name, email, colour, place, writing, active_at < now() - $3::interval as "isIdle"
    from editing_now join users on users.id = user_id
    where form_id = $1 and user_id <> $2 and until > now() order by came_at, users.id`,
    [formId, personId, untilIdle],
  )
  return {
    ...forms.rows[0]!,
    people: people.rows.map(({ place, writing, ...person }) => ({
      ...person,
      ...(place !== null && { place }),
      ...(writing !== null && { writing }),
    })),
  }
}
