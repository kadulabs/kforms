import type { Form } from './form.ts'

// A request is a form whose submissions are reviewed by somebody, one by one. Each submission is always in one state.

/** What a state means for everybody, whatever its name is. */
export const phases = ['open', 'accepted', 'denied'] as const
export type Phase = (typeof phases)[number]

/** The ones that there are without choosing anything. */
export const usualStates = ['received', 'reviewing', 'accepted', 'denied'] as const
export type UsualState = (typeof usualStates)[number]

export interface RequestState {
  id: UsualState
  phase: Phase
  /** To which ones it can go from it. */
  next: UsualState[]
  /** Who has sent it has to read why. */
  needsReason?: true
}

const all: Record<UsualState, RequestState> = {
  received: { id: 'received', phase: 'open', next: ['reviewing', 'denied', 'accepted'] },
  reviewing: { id: 'reviewing', phase: 'open', next: ['denied', 'accepted'] },
  // Anybody can be wrong: it can be reviewed again.
  accepted: { id: 'accepted', phase: 'accepted', next: ['reviewing'] },
  denied: { id: 'denied', phase: 'denied', next: ['reviewing'], needsReason: true },
}

/** The states of a request, in order. The first one is the one in which everything arrives. Without them, it is not a request. */
export const statesOf = ({ request }: Pick<Form, 'request'>): RequestState[] =>
  request ? usualStates.map((id) => all[id]) : []
