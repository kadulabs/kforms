import { changeForm } from './edit.ts'
import type { Form } from './form.ts'
import { newId } from './questions/id.ts'
import type { OwnKind, OwnState } from './request.ts'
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
export const removeState = (form: Form, id: string): Form =>
  removeTranslations(
    withStates(
      form,
      (form.requestStates ?? []).filter((state) => state.id !== id),
    ),
    (key) => key.startsWith(`requestStates.${id}.`),
  )
