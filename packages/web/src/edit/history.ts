import { everyPage, findPart, type Form, merge, type Page } from '@kaduforms/core'

/** What is selected while the look of the form is chosen. It cannot be the identifier of a part. */
export const theLook = '/look'
/** The same, while the points of a questionnaire are given. */
export const theQuiz = '/quiz'
/** The same, while it is said whether it is a request. */
export const theRequest = '/request'
/** The same, while what is written with each submission is seen, or one of them. */
export const theLetters = '/letters'
export const placeOfLetter = (id: string) => `${theLetters}/${id}`
export const letterOf = (place: string | undefined) =>
  place?.startsWith(`${theLetters}/`) ? place.slice(theLetters.length + 1) : undefined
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
  /** What others have done, already together with `from`. It is not a step: nobody undoes what others do. */
  | { type: 'receive'; from: Form; form: Form }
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
    case 'receive': {
      // Something can have been changed here in the meantime.
      const next = form === action.from ? action.form : merge(action.from, form, action.form).form
      return { ...at(state, { form: next, selected: stillIn(next, form, selected) }), done, undone }
    }
    case 'undo': {
      const step = done.at(-1)
      if (!step) return state
      const before = again(step.after.form, step.before, form)
      return { ...at(state, before), done: done.slice(0, -1), undone: [...undone, step] }
    }
    case 'redo': {
      const step = undone.at(-1)
      if (!step) return state
      const after = again(step.before.form, step.after, form)
      return { ...at(state, after), done: [...done, step], undone: undone.slice(0, -1) }
    }
  }
}

/** To go from one moment to another. If others have changed something since then, that stays. */
const again = (from: Form, to: Moment, now: Form): Moment =>
  now === from ? to : { ...to, form: merge(from, to.form, now, 'theirs').form }

/** What is selected, or where it was if it is not there any more. */
function stillIn(form: Form, before: Form, selected: string | undefined): string | undefined {
  const found = selected === undefined ? undefined : findPart(before, selected)
  if (!found) return selected
  const places = [selected, 'block' in found ? found.block.id : undefined, found.page.id]
  return places.find((id) => id !== undefined && findPart(form, id))
}

const at = ({ pageId }: Pick<Editing, 'pageId'>, { form, selected }: Moment) => {
  const found = selected === undefined ? undefined : findPart(form, selected)
  return {
    form,
    // Without the one that was being written, the others.
    selected: found || isPlace(form, selected) ? selected : letterOf(selected) ? theLetters : undefined,
    pageId: found?.page.id ?? pageId,
  }
}

const isPlace = ({ translations = {}, letters = [] }: Form, selected: string | undefined) =>
  selected === theLook ||
  selected === theQuiz ||
  selected === theRequest ||
  selected === theLetters ||
  letters.some(({ id }) => selected === placeOfLetter(id)) ||
  selected === theLanguages ||
  Object.keys(translations).some((language) => selected === placeOfLanguage(language))

/** The page that is seen. */
export const pageOf = ({ form, pageId }: Editing): Page =>
  everyPage(form).find(({ id }) => id === pageId) ?? form.pages[0]!
