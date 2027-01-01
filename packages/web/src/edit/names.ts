import {
  calculationOf,
  type Form,
  type Letter,
  type Found,
  isOwnKind,
  type Page,
  type Question,
  type RequestState,
  stateName,
  statesToPut,
} from '@kaduforms/core'
import { messages } from '../messages.ts'

const text = messages.edit.untitled

/** What something is called, also when it has no text yet. */
export function nameOf({ kind, part }: Pick<Found, 'kind' | 'part'>): string {
  const written = 'label' in part ? part.label : part.title
  return written?.trim() || text[kind]
}
export const nameOfPage = (part: Page) => nameOf({ kind: 'page', part })
const nameOfTeam = (part: Page) => nameOf({ kind: 'team', part })

/** With its number, as it is on the left. What the unit fills in has none: it is not one more of the pages. */
export function placeName({ pages, team }: Form, page: Page): string {
  const index = pages.findIndex(({ id }) => id === page.id)
  return page.id === team?.id
    ? nameOfTeam(page)
    : messages.edit.properties.pageNumber(index + 1, nameOfPage(page))
}

/** A state of a request, also while it has no name: then, it is what it is as. */
export function nameOfState(form: Form, state: RequestState): string {
  const { ofKind, state: placed } = messages.edit.request
  const { id, kind, label } = state
  if (!isOwnKind(kind) || label === undefined || label.trim()) return stateName(state)
  const alike = statesToPut(form).filter((each) => each.kind === kind)
  return placed(ofKind[kind], alike.findIndex((each) => each.id === id) + 1)
}
/** What is written with each submission. */
export const nameOfLetter = ({ title }: Letter): string => title.trim() || messages.edit.untitled.letter

/** The ones for which is a question that the unit fills in, or a letter. None if the form is not a request. */
export const statesFor = (form: Form, { forStates = [] }: { forStates?: string[] | undefined }): string[] =>
  statesToPut(form)
    .filter(({ id }) => forStates.includes(id))
    .map((state) => nameOfState(form, state))

/** What it is for who writes the form. What is calculated is not any more what it was to be answered. */
export const kindOfQuestion = (question: Question) =>
  calculationOf(question) ? 'calculation' : question.type

/** `untitled` changes how it is seen. */
export const untitled = (written: string | undefined) => (written?.trim() ? '' : 'untitled')

/** The ones of the name and the first surname: `MV`, of Marcos Vidal. */
export function initialsOf(name: string): string {
  const words = name.split(/[\s-]+/).filter((word) => /^\p{L}/u.test(word))
  // Without «de», «la»…
  const main = words.filter((word) => !/^\p{Ll}/u.test(word))
  const [first = '', second] = main.length > 0 ? main : words
  const letters = second ? [first, second].map((word) => [...word][0]!) : [...first].slice(0, 2)
  return letters.join('').toLocaleUpperCase('es')
}
