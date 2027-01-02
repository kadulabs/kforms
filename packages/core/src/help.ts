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

/** Which ones are help. Who has accepted a text has to accept another one again. */
export const helpIn = ({ isToAccept }: Pick<FormPart, 'isToAccept'>): ('help' | 'moreHelp')[] =>
  isToAccept ? ['moreHelp'] : ['help', 'moreHelp']

const partsWithHelp = (form: Form) => partsIn({ pages: everyPage(form) })
/** All the ones of a form, in the language in which it was written. */
const placesIn = (form: Form): string[] =>
  partsWithHelp(form).flatMap((part) => helpIn(part).map((name) => helpPlaces(part)[name]))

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

/** What the help of a part of a form says now, and what it said before. Without `text`, it is not there. */
export interface ChangedHelp {
  part: FormPart
  place: string
  /** Nothing if it is the one in which the form was written. */
  language?: string
  /** It is the one that is closed. */
  isMore: boolean
  before: Written
  after: Written
}

/** What is different in the help of what there is in the last of two forms. */
export function helpChangesOf(one: Form, other: Form): ChangedHelp[] {
  const languages = new Set([one, other].flatMap(({ translations = {} }) => Object.keys(translations)))
  const inOne = (part: FormPart, language?: string) =>
    helpIn(part).flatMap((name): ChangedHelp[] => {
      const place = `${language ? `${language}/` : ''}${helpPlaces(part)[name]}`
      if (saysTheSame(one, other, place)) return []
      const [before, after] = [readText(one, place) ?? {}, readText(other, place) ?? {}]
      return [{ part, place, ...(language && { language }), isMore: name === 'moreHelp', before, after }]
    })
  return partsWithHelp(other).flatMap((part) =>
    [undefined, ...languages].flatMap((language) => inOne(part, language)),
  )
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
