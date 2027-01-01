import { type NamedState, stateName, type UsualState } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { longDate } from '../when.ts'
import { useWords } from '../words/reading-in.tsx'
import { Icon, type IconName } from './parts.tsx'

const icons: Record<UsualState, IconName> = {
  received: 'pending',
  reviewing: 'partly',
  correcting: 'pencil',
  accepted: 'hit',
  denied: 'missed',
  withdrawn: 'withdrawn',
}

/** In which state a request is. Always with its drawing: it is never only a colour. */
export function StateName({ state }: { state: NamedState }) {
  const { language } = useWords()
  return (
    <span className={`state state--${state.kind}`}>
      <StateIcon kind={state.kind} />
      {stateName(state, language)}
    </span>
  )
}

/** Without its name, that has to be beside. */
export const StateIcon = ({ kind }: { kind: UsualState }) => <Icon name={icons[kind]} />

/** A state in which a request is, or was. Or something that has been done with it, that is still in the same one. */
export interface Stay {
  state?: NamedState
  /** What has been done, if it is that. */
  action?: string
  at: string
  message?: string | undefined
  /** Who has put it there, for the ones that review it. */
  by?: string | undefined
  /** What is said of the message. */
  note?: string | undefined
  /** Whose message it is, if it is not of who reviews it. */
  saidBy?: string | undefined
  /** What else there is to read of it. */
  more?: ReactNode
}

/** All of them, in any order, from the last one to the first one. Under the one in which it is now, something else. */
export function Stays({ stays, children }: { stays: Stay[]; children?: ReactNode }) {
  const words = useWords()
  const sorted = stays.toSorted((one, other) => Date.parse(other.at) - Date.parse(one.at))
  const now = sorted.findIndex(({ state }) => state)
  return (
    <ol className="stays">
      {sorted.map(({ state, action, at, message, by, note, saidBy, more }, index) => (
        <li key={at} className={index === now ? 'stay stay--now' : 'stay'}>
          <p className="stay__head">
            {state ? (
              <StateName state={state} />
            ) : (
              <span className="state state--amended">
                <Icon name="pencil" />
                {action}
              </span>
            )}
            <time dateTime={at}>{longDate(new Date(at), words)}</time>
            {by && <span>{by}</span>}
          </p>
          {index === now && children}
          {message && (
            <div className="remark">
              <p className="remark__who">
                {saidBy ?? (!state || state.kind === 'denied' ? words.own.request.why : words.marks.comment)}
                {note && ` · ${note}`}
              </p>
              <p className="remark__said">{message}</p>
            </div>
          )}
          {more}
        </li>
      ))}
    </ol>
  )
}
