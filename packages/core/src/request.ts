import { type Static, Type } from 'typebox'
import type { Form } from './form.ts'
import { Id } from './questions/id.ts'
import { Label } from './questions/type.ts'
import { wordsOf } from './words/index.ts'

// A request is a form whose submissions are reviewed by somebody, one by one. Each submission is always in one state.

/** What a state means for everybody, whatever its name is. While it is waiting, it is who has sent it who has to do something. */
export const phases = ['open', 'waiting', 'accepted', 'denied', 'withdrawn'] as const
export type Phase = (typeof phases)[number]
/** While nobody has decided it, who has sent it can say that it no longer wants it. */
export const isUndecided = (phase: Phase): boolean => phase === 'open' || phase === 'waiting'

/** The ones that there are without choosing anything. */
export const usualStates = ['received', 'reviewing', 'correcting', 'accepted', 'denied', 'withdrawn'] as const
export type UsualState = (typeof usualStates)[number]

/** The ones that a form can have with other names, or several times. The others happen by themselves, or ask for something. */
export const ownKinds = ['reviewing', 'accepted', 'denied'] as const
export type OwnKind = (typeof ownKinds)[number]
export const isOwnKind = (kind: UsualState): kind is OwnKind => ownKinds.some((each) => each === kind)
export const mostOwnStates = 30
/** It is seen in a button, and in a column of a table. */
export const longestStateName = 60

/** A state that a form gives in the place of the usual one of its kind. What happens with it is the same. */
export const OwnState = Type.Object(
  {
    /** With the name of its kind, it is the usual one with another name. */
    id: Id,
    kind: Type.Enum([...ownKinds]),
    label: Type.String({ maxLength: longestStateName }),
    /** What it means, for who has sent it. */
    meaning: Type.Optional(Label),
  },
  { additionalProperties: false },
)
export type OwnState = Static<typeof OwnState>

export interface RequestState {
  /** The one that the form gives it, or the name of its kind. */
  id: string
  /** The usual one that it is as. */
  kind: UsualState
  phase: Phase
  /** Only the own ones have them here: the usual ones are in `words`. */
  label?: string
  meaning?: string
  /** Who has sent it has to read why. */
  needsReason?: boolean
}

const phaseOf: Record<UsualState, Phase> = {
  received: 'open',
  reviewing: 'open',
  correcting: 'waiting',
  accepted: 'accepted',
  denied: 'denied',
  withdrawn: 'withdrawn',
}
/** To which ones who reviews it can put it from each one. */
const nextKinds: Record<UsualState, UsualState[]> = {
  received: ['reviewing', 'correcting', 'denied', 'accepted'],
  // To another one of the same kind, if its form has several.
  reviewing: ['reviewing', 'correcting', 'denied', 'accepted'],
  // To itself, to ask for another thing or to give more time. Nobody has to wait for who does not answer.
  correcting: ['correcting', 'reviewing', 'denied', 'accepted'],
  // Anybody can be wrong: it can be reviewed again.
  accepted: ['reviewing'],
  denied: ['reviewing'],
  // Only who has sent it puts it here. It can also have been by mistake.
  withdrawn: ['reviewing'],
}

/** What is needed to say which one it is. */
export type NamedState = Pick<RequestState, 'kind' | 'label'>
/** The own ones are as the form says them, in the language in which they have been asked for. */
export const stateName = ({ kind, label }: NamedState, language?: string): string =>
  label ?? wordsOf(language).states[kind].name

type Asked = Pick<Form, 'request' | 'requestStates'>

const stateOf = (kind: UsualState, own?: OwnState): RequestState => ({
  id: own?.id ?? kind,
  kind,
  phase: phaseOf[kind],
  ...(own && { label: own.label }),
  ...(own?.meaning?.trim() && { meaning: own.meaning }),
  ...(kind === 'denied' && { needsReason: true }),
})

/** The states of a request, in order. The first one is the one in which everything arrives. Without them, it is not a request. */
export function statesOf({ request, requestStates = [] }: Asked): RequestState[] {
  if (!request) return []
  return usualStates.flatMap((kind) => {
    const own = requestStates.filter((state) => state.kind === kind)
    return own.length > 0 ? own.map((state) => stateOf(kind, state)) : [stateOf(kind)]
  })
}

/** The ones in which who reviews it puts it, without asking for anything: the others happen by themselves. */
export const statesToPut = (form: Asked): RequestState[] =>
  statesOf(form).filter(({ kind }) => isOwnKind(kind))

/**
 * All the ones in which a submission can be: also the ones that the form had before, and the usual ones that it does not use any
 * more. The versions go from the last one to the first one, that only count if the last one is a request.
 */
export function everyStateOf([latest, ...before]: Asked[]): RequestState[] {
  const now = latest ? statesOf(latest) : []
  if (now.length === 0) return []
  const all = [
    ...now,
    ...before.flatMap((form) => statesOf({ ...form, request: true })),
    ...statesOf({ request: true }),
  ]
  return usualStates.flatMap((kind) =>
    all.filter((state, index) => state.kind === kind && all.findIndex(({ id }) => id === state.id) === index),
  )
}

/** To which ones of a form it can go from another one, that can be one that the form does not have any more. */
export const nextStates = (form: Asked, { id, kind }: Pick<RequestState, 'id' | 'kind'>): RequestState[] =>
  nextKinds[kind].flatMap((next) =>
    statesOf(form).filter((state) => state.kind === next && (state.id !== id || next === 'correcting')),
  )
