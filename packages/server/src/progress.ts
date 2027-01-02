import type { Progress } from '@kaduforms/api'
import { dayIn, summarizeDays, summarizeNumbers, workingDaysBetween } from '@kaduforms/core'
import type { Database } from './database.ts'
import { isToReview } from './inbox.ts'
import { isSeenWith, type Parts, toParameter } from './parts.ts'
import { stateAmong, statesIn, statesSaid, type StatesSaid } from './requests.ts'

// How a form goes: when what it receives arrives and, if they are requests, in which state they are and how long they take.

interface Row {
  /** In the time zone of the installation. */
  sentOn: string
  kind: string | null
  own: string | null
  isToReview: boolean
  /** The last time that it was accepted or denied, if it still is. */
  resolvedOn: string | null
}

/** Nothing while nothing has arrived. */
export async function readProgress(
  database: Database,
  formId: string,
  { parts, timeZone }: { parts: Parts | undefined; timeZone: string },
): Promise<Progress | undefined> {
  const { rows: sent } = await database.query<Row>(
    `select (submitted_at at time zone $3)::date::text as "sentOn", state as kind, own_state as own, ${isToReview} as "isToReview",
      case when state in ('accepted', 'denied') then (
        select (max(changed_at) at time zone $3)::date::text from state_changes
        where submission_id = submissions.id and state_changes.state in ('accepted', 'denied')
      ) end as "resolvedOn"
    from submissions where form_id = $1 and ${isSeenWith('$2')} order by submitted_at`,
    [formId, toParameter(parts), timeZone],
  )
  if (sent.length === 0) return undefined
  const { rows: forms } = await database.query<{ said: StatesSaid }>(
    `select ${statesSaid} as said from forms where id = $1`,
    [formId],
  )
  const states = statesIn(forms[0]!.said)
  const days = sent.map(({ sentOn }) => sentOn)
  if (states.length === 0) return { arrivals: summarizeDays(days) }

  const byState = Map.groupBy(sent, ({ kind, own }) => stateAmong(states, kind, own)!)
  const resolved = sent.filter(({ resolvedOn }) => resolvedOn !== null)
  const toReview = sent.filter((each) => each.isToReview)
  // Both with the same days, so that they can be compared.
  const both = summarizeDays([...days, ...resolved.map(({ resolvedOn }) => resolvedOn!)])
  const countIn = (some: string[]) =>
    both.groups.map(({ from, to }) => some.filter((day) => day >= from && day <= to).length)
  const arrived = countIn(days)
  return {
    arrivals: { ...both, groups: both.groups.map((group, index) => ({ ...group, count: arrived[index]! })) },
    requests: {
      states: states
        .map((state) => ({ state, count: byState.get(state)?.length ?? 0 }))
        // The ones that the form does not have any more only matter if there is something in them.
        .filter(({ count }) => count > 0)
        .map(({ state: { id, kind, label }, count }) => ({ id, kind, ...(label && { label }), count })),
      toReview: toReview.length,
      ...(toReview[0] && { waiting: workingDaysBetween(toReview[0].sentOn, dayIn(timeZone, new Date())) }),
      ...(resolved.length > 0 && {
        resolved: {
          total: resolved.length,
          groups: countIn(resolved.map(({ resolvedOn }) => resolvedOn!)),
          days: summarizeNumbers(
            resolved.map(({ sentOn, resolvedOn }) => workingDaysBetween(sentOn, resolvedOn!)),
          ),
        },
      }),
    },
  }
}
