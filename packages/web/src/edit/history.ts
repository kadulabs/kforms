import { findPart, type Form, type Page } from '@kforms/core'

/** What is selected while the look of the form is chosen. It cannot be the identifier of a part. */
export const theLook = '/look'
/** The same, while its languages are seen, or one of them. */
export const theLanguages = '/languages'
export const placeOfLanguage = (language: string) => `${theLanguages}/${language}`
export const languageOf = (place: string | undefined) =>
  place?.startsWith(`${theLanguages}/`) ? place.slice(theLanguages.length + 1) : undefined

/** What is seen in the editor at a moment. */
interface Moment {
  form: Form
  /** The identifier of a page, a block or a question, or one of the places of above. Nothing for the data of the form. */
  selected: string | undefined
}

/** A change. What was selected then is kept, so that what comes back, or goes away again, is seen. */
interface Step {
  before: Moment
  after: Moment
}

export interface Editing extends Moment {
  /** The page that was seen last, for when nothing in a page is selected. */
  pageId: string
  done: Step[]
  undone: Step[]
  /** Where somebody is writing: what is written there without doing another thing in between is one step. */
  field?: string | undefined
}

export type Action =
  | { type: 'select'; part: string | undefined }
  /** Without `select`, what was selected still is. */
  | { type: 'change'; form: Form; select?: string; field?: string | undefined }
  /** With what comes later, when the form can already be another one. */
  | { type: 'update'; next: (form: Form) => Form }
  | { type: 'undo' }
  | { type: 'redo' }

const longest = 200

/** With a part of it already selected, if there is such a part. */
export const startEditing = (form: Form, part?: string): Editing => ({
  ...at({ pageId: form.pages[0]!.id }, { form, selected: part }),
  done: [],
  undone: [],
})

export function edit(state: Editing, action: Action): Editing {
  const { form, selected, done, undone } = state
  switch (action.type) {
    case 'select':
      return { ...at(state, { form, selected: action.part }), done, undone }
    case 'change': {
      const { field } = action
      const last = done.at(-1)
      const isSameStep = field !== undefined && field === state.field && last !== undefined
      const after: Moment = { form: action.form, selected: action.select ?? selected }
      const step: Step = { before: isSameStep ? last.before : { form, selected }, after }
      const steps = [...(isSameStep ? done.slice(0, -1) : done), step].slice(-longest)
      return { ...at(state, after), done: steps, undone: [], field }
    }
    case 'update':
      return edit(state, { type: 'change', form: action.next(form) })
    case 'undo': {
      const step = done.at(-1)
      if (!step) return state
      return { ...at(state, step.before), done: done.slice(0, -1), undone: [...undone, step] }
    }
    case 'redo': {
      const step = undone.at(-1)
      if (!step) return state
      return { ...at(state, step.after), done: [...done, step], undone: undone.slice(0, -1) }
    }
  }
}

const at = ({ pageId }: Pick<Editing, 'pageId'>, { form, selected }: Moment) => {
  const found = selected === undefined ? undefined : findPart(form, selected)
  return {
    form,
    selected: found || isPlace(form, selected) ? selected : undefined,
    pageId: found?.page.id ?? pageId,
  }
}

const isPlace = ({ translations = {} }: Form, selected: string | undefined) =>
  selected === theLook ||
  selected === theLanguages ||
  Object.keys(translations).some((language) => selected === placeOfLanguage(language))

/** The page that is seen. */
export const pageOf = ({ form, pageId }: Editing): Page =>
  form.pages.find(({ id }) => id === pageId) ?? form.pages[0]!
