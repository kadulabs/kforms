import type { Progress } from '@kaduforms/api'
import {
  type Compared,
  compareKinds,
  compareNumbers,
  dayIn,
  type Group,
  stateName,
  summarizeDays,
  summarizeNumbers,
  workingDaysBetween,
} from '@kaduforms/core'
import type { Database } from './database.ts'
import { isToReview } from './inbox.ts'
import { isSeenWith, type Parts, toParameter } from './parts.ts'
import type { Filter } from './results.ts'
import { stateAmong, statesIn, statesSaid, type StatesSaid } from './requests.ts'

// How a form goes: when what it receives arrives and, if they are requests, in which state they are and how long they take.

interface Row {
  number: string
  /** In the time zone of the installation. */
  sentOn: string
  kind: string | null
  own: string | null
  isToReview: boolean
  /** The last time that it was accepted or denied, if it still is. */
  resolvedOn: string | null
}

type Groups = Group<{ number: string }>[]
interface Read {
  /** With what each one of the groups has, if they are compared. */
  of: (groups: Groups | undefined) => Progress
  /** Only if they are requests. */
  compare?: (groups: Groups) => { states: Compared; time?: Compared }
}

/**
 * Nothing if there is nothing to say. Of some days, the ones that arrived on them are counted, and apart the ones that were
 * resolved on them, although they had arrived before: what a month of work has been.
 */
export async function readProgress(
  database: Database,
  formId: string,
  {
    parts,
    filter,
    numbers,
  }: {
    parts: Parts | undefined
    filter: Filter
    numbers?: Set<string> | undefined
  },
): Promise<Read | undefined> {
  const { from, to, timeZone } = filter
  const { rows } = await database.query<Row>(
    `select number, (submitted_at at time zone $3)::date::text as "sentOn", state as kind, own_state as own, ${isToReview} as "isToReview",
      case when state in ('accepted', 'denied') then (
        select (max(changed_at) at time zone $3)::date::text from state_changes
        where submission_id = submissions.id and state_changes.state in ('accepted', 'denied')
      ) end as "resolvedOn"
    from submissions where form_id = $1 and ${isSeenWith('$2')} order by submitted_at`,
    [formId, toParameter(parts), timeZone],
  )
  const isInPeriod = (day: string) => (!from || day >= from) && (!to || day <= to)
  const asked = numbers ? rows.filter(({ number }) => numbers.has(number)) : rows
  const sent = asked.filter(({ sentOn }) => isInPeriod(sentOn))
  const resolved = asked.filter(({ resolvedOn }) => resolvedOn !== null && isInPeriod(resolvedOn))
  if (sent.length + resolved.length === 0) return undefined
  const { rows: forms } = await database.query<{ said: StatesSaid }>(
    `select ${statesSaid} as said from forms where id = $1`,
    [formId],
  )
  const states = statesIn(forms[0]!.said)
  const days = sent.map(({ sentOn }) => sentOn)
  if (states.length === 0)
    return days.length > 0 ? { of: () => ({ arrivals: summarizeDays(days) }) } : undefined

  const byState = Map.groupBy(sent, ({ kind, own }) => stateAmong(states, kind, own)!)
  const seen = states
    .map(({ id, kind, label }) => ({ id, kind, ...(label && { label }) }))
    .map((state, index) => ({ ...state, count: byState.get(states[index]!)?.length ?? 0 }))
    // The ones that the form does not have any more only matter if there is something in them.
    .filter(({ count }) => count > 0)
  const took = resolved.map(({ number, sentOn, resolvedOn }) => ({
    from: number,
    value: workingDaysBetween(sentOn, resolvedOn!),
  }))
  const compare = (all: Groups) => {
    const groups = all.map((group) => ({
      ...group,
      has: new Set([...group.has].map(({ number }) => number)),
    }))
    return {
      states: compareKinds(
        sent.map(({ number, kind, own }) => ({ from: number, option: stateAmong(states, kind, own)!.id })),
        groups,
        seen.map((state) => ({ id: state.id, label: stateName(state), count: state.count })),
      ),
      ...(took.length > 0 && { time: compareNumbers(took, groups) }),
    }
  }
  const toReview = sent.filter((each) => each.isToReview)
  // Both with the same days, so that they can be compared.
  const both = summarizeDays([...days, ...resolved.map(({ resolvedOn }) => resolvedOn!)])
  const countIn = (some: string[]) =>
    both.groups.map((group) => some.filter((day) => day >= group.from && day <= group.to).length)
  const arrived = countIn(days)
  const of = (groups: Groups | undefined) => {
    const compared = groups && compare(groups)
    return {
      arrivals: {
        ...both,
        groups: both.groups.map((group, index) => ({ ...group, count: arrived[index]! })),
      },
      requests: {
        states: seen,
        ...(compared && { compared: compared.states }),
        toReview: toReview.length,
        ...(toReview[0] && { waiting: workingDaysBetween(toReview[0].sentOn, dayIn(timeZone, new Date())) }),
        ...(resolved.length > 0 && {
          resolved: {
            total: resolved.length,
            groups: countIn(resolved.map(({ resolvedOn }) => resolvedOn!)),
            days: summarizeNumbers(took.map(({ value }) => value)),
            ...(compared?.time && { compared: compared.time }),
          },
        }),
      },
    }
  }
  return { of, compare }
}
