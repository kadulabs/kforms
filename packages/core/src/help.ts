import { everyPage, type Form } from './form.ts'
import { type FormPart, partsIn } from './form-parts.ts'
import { isSame } from './nodes.ts'
import type { Mark } from './questions/format.ts'
import { readText, type Written, writeText } from './merge.ts'

// What a form explains, that can say something else without asking anything else. As in `edit.ts`, each function returns another form.

/** A text of the help, and what it says now. Blank, it is not there any more. */
export interface HelpText {
  /** The key of the text, such as `people.help`, with its language before if it is a translation: `en/people.help`. */
  place: string
  text: string
  marks?: Mark[] | undefined
}

/** Where the help of a page, a block or a question is: what is always read under it, and what is closed until somebody asks for it. */
export const helpPlaces = ({ id, kind }: Pick<FormPart, 'id' | 'kind'>) => ({
  help: `${id}.${kind === 'question' ? 'help' : 'description'}`,
  moreHelp: `${id}.moreHelp`,
})

/** All the ones of a form, in the language in which it was written. Who has accepted a text has to accept another one again. */
const placesIn = (form: Form): string[] =>
  partsIn({ pages: everyPage(form) }).flatMap((part) => {
    const { help, moreHelp } = helpPlaces(part)
    return part.isToAccept ? [moreHelp] : [help, moreHelp]
  })

/** Whether all of them are of the help of a form, in one of its languages. */
export function areHelp(form: Form, places: string[]): boolean {
  const all = new Set(placesIn(form))
  return places.every((place) => {
    const [key, language] = place.split('/').toReversed()
    return all.has(key!) && (language === undefined || form.translations?.[language] !== undefined)
  })
}

const said = ({ text, marks }: Written = {}) => [text ?? '', marks ?? []]

/** Whether a text says the same in two forms. */
export const saysTheSame = (one: Form, other: Form, place: string): boolean =>
  isSame(said(readText(one, place)), said(readText(other, place)))

/** With another help. A translation is of what the original says then. */
export function withHelp(form: Form, texts: HelpText[]): Form {
  const write = (next: Form, { place, text, marks }: HelpText) => {
    const [key, language] = place.split('/').toReversed()
    const from = language === undefined ? undefined : readText(next, key!)?.text
    return writeText(next, place, text.trim() ? { text, marks, from } : {})
  }
  const isOriginal = ({ place }: HelpText) => !place.includes('/')
  return [...texts.filter(isOriginal), ...texts.filter((each) => !isOriginal(each))].reduce(write, form)
}

const withoutHelp = (form: Form): Form =>
  placesIn(form)
    .flatMap((place) => [
      place,
      ...Object.keys(form.translations ?? {}).map((language) => `${language}/${place}`),
    ])
    .reduce((next, place) => writeText(next, place, {}), form)

/** Whether there is nothing else different in two forms: who was answering one of them can go on with the other. */
export const isOnlyHelp = (one: Form, other: Form): boolean => isSame(withoutHelp(one), withoutHelp(other))
