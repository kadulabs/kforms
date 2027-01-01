import { changeForm } from './edit.ts'
import type { Form } from './form.ts'
import { newId } from './questions/id.ts'
import { type OwnKind, type OwnState, statesOf } from './request.ts'
import { teamQuestionsOf } from './team.ts'
import { removeTranslations } from './translate.ts'
import { wordsOf } from './words/index.ts'

// The states that a form gives to a request. As in `edit.ts`, each function returns another form.

const ofKind = ({ requestStates = [] }: Form, kind: OwnKind) =>
  requestStates.filter((state) => state.kind === kind)

/** Nothing, if there are none: then they are the usual ones. */
const withStates = (form: Form, states: OwnState[]): Form =>
  changeForm(form, { requestStates: states.length > 0 ? states : undefined })

/**
 * The usual one, to be called something else. It has its identifier: what was already in it is called as it is called now. It is
 * written in the language of the form.
 */
export function renameUsual(form: Form, kind: OwnKind): Form {
  if (ofKind(form, kind).length > 0) return form
  const { name, meaning } = wordsOf(form.language).states[kind]
  return withStates(form, [...(form.requestStates ?? []), { id: kind, kind, label: name, meaning }])
}

/** One more, after the ones of its kind. The usual one is still there, that now is also of the form. */
export function addState(form: Form, kind: OwnKind, id: string = newId('s')): Form {
  const next = renameUsual(form, kind)
  return withStates(next, [...next.requestStates!, { id, kind, label: '' }])
}

export const changeState = (
  form: Form,
  id: string,
  changes: { label?: string; meaning?: string | undefined },
): Form =>
  withStates(
    form,
    (form.requestStates ?? []).map((state) => {
      if (state.id !== id) return state
      const { meaning, ...rest } = { ...state, ...changes }
      return { ...rest, ...(meaning && { meaning }) }
    }),
  )

/** The last one of its kind leaves its place to the usual one. What is in it is still called as it was. */
export function removeState(form: Form, id: string): Form {
  const states = (form.requestStates ?? []).filter((state) => state.id !== id)
  const next = withStates(form, states)
  const isStill = statesOf({ ...next, request: true }).some((state) => state.id === id)
  return removeTranslations(isStill ? next : withoutState(next, id), (key) =>
    key.startsWith(`requestStates.${id}.`),
  )
}

/** Nothing is needed any more to put it there, nor is written for who is in it. */
function withoutState(from: Form, id: string): Form {
  const form = withoutStateInLetters(from, id)
  const { team } = form
  if (!teamQuestionsOf(form).some(({ forStates }) => forStates?.includes(id))) return form
  return {
    ...form,
    team: {
      ...team!,
      blocks: team!.blocks.map((block) => ({
        ...block,
        questions: block.questions.map((question) => {
          return without(question, id)
        }),
      })),
    },
  }
}

const without = <Each extends { forStates?: string[] | undefined }>(part: Each, id: string): Each => {
  const { forStates, ...rest } = part
  const left = forStates?.filter((state) => state !== id) ?? []
  return { ...rest, ...(left.length > 0 && { forStates: left }) } as Each
}

const withoutStateInLetters = (form: Form, id: string): Form =>
  form.letters ? { ...form, letters: form.letters.map((letter) => without(letter, id)) } : form
