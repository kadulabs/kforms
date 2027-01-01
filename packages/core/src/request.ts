import type { Form } from './form.ts'

// A request is a form whose submissions are reviewed by somebody, one by one. Each submission is always in one state.

/** What a state means for everybody, whatever its name is. While it is waiting, it is who has sent it who has to do something. */
export const phases = ['open', 'waiting', 'accepted', 'denied', 'withdrawn'] as const
export type Phase = (typeof phases)[number]
/** While nobody has decided it, who has sent it can say that it no longer wants it. */
export const isUndecided = (phase: Phase): boolean => phase === 'open' || phase === 'waiting'

/** The ones that there are without choosing anything. */
export const usualStates = ['received', 'reviewing', 'correcting', 'accepted', 'denied', 'withdrawn'] as const
export type UsualState = (typeof usualStates)[number]

export interface RequestState {
  id: UsualState
  phase: Phase
  /** To which ones who reviews it can put it from it. */
  next: UsualState[]
  /** Who has sent it has to read why. */
  needsReason?: true
}

const all: Record<UsualState, RequestState> = {
  received: { id: 'received', phase: 'open', next: ['reviewing', 'correcting', 'denied', 'accepted'] },
  reviewing: { id: 'reviewing', phase: 'open', next: ['correcting', 'denied', 'accepted'] },
  // To itself, to ask for another thing or to give more time. Nobody has to wait for who does not answer.
  correcting: { id: 'correcting', phase: 'waiting', next: ['correcting', 'reviewing', 'denied', 'accepted'] },
  // Anybody can be wrong: it can be reviewed again.
  accepted: { id: 'accepted', phase: 'accepted', next: ['reviewing'] },
  denied: { id: 'denied', phase: 'denied', next: ['reviewing'], needsReason: true },
  // Only who has sent it puts it here. It can also have been by mistake.
  withdrawn: { id: 'withdrawn', phase: 'withdrawn', next: ['reviewing'] },
}

/** The states of a request, in order. The first one is the one in which everything arrives. Without them, it is not a request. */
export const statesOf = ({ request }: Pick<Form, 'request'>): RequestState[] =>
  request ? usualStates.map((id) => all[id]) : []
