import { type Block, everyPage, type Form, type Page, questionsOf } from './form.ts'
import type { Mark } from './questions/format.ts'
import type { Question } from './questions/index.ts'
import {
  type FormText,
  type InLanguage,
  textsOf,
  type TextKind,
  type Translation,
  translationOf,
  type Translations,
} from './translations.ts'

// How a form is translated. As in `edit.ts`, each function returns another form.

/** `old`: the original says something else since it was translated. */
export type TranslationState = 'missing' | 'old' | 'done'

export const stateOf = ({ text }: Pick<FormText, 'text'>, translation: Translation | undefined) =>
  (!translation ? 'missing' : (translation.from ?? text) === text ? 'done' : 'old') satisfies TranslationState

/** Of an answer that the unit gives, what who has sent the form reads. */
const readInAnAnswer = new Set<TextKind>(['question', 'option', 'row', 'column', 'dayOff', 'unit'])

/** What is read by who answers, also in its letters. Of what the unit fills in, only the answers that are for them: the rest is not for anybody else. */
export function textsToTranslate(form: Form): FormText[] {
  const { team, letters = [] } = form
  const ofTeam = new Set(team ? idsIn(team) : [])
  const told = new Set(
    team ? questionsOf([team]).flatMap(({ id, told: isTold }) => (isTold ? [id] : [])) : [],
  )
  const hidden = letters.filter(({ onlyTeam }) => onlyTeam).map(({ id }) => `letters.${id}.`)
  return textsOf(form).filter(({ key, kind }) => {
    if (hidden.some((place) => key.startsWith(place))) return false
    const owner = ownerOf(key)
    return !ofTeam.has(owner) || (told.has(owner) && readInAnAnswer.has(kind))
  })
}

/** How much of a form there is in one of its languages. */
export interface Progress {
  total: number
  missing: number
  old: number
}
export function progressOf(form: Form, language: string): Progress {
  const states = textsToTranslate(form).map((text) => stateOf(text, translationOf(form, language, text.key)))
  const count = (state: TranslationState) => states.filter((each) => each === state).length
  return { total: states.length, missing: count('missing'), old: count('old') }
}

const inOne = (form: Form, language: string, change: (inLanguage: InLanguage) => InLanguage): Form => ({
  ...form,
  translations: {
    ...form.translations,
    [language]: change(form.translations?.[language] ?? { texts: {} }),
  },
})

/** Nobody can choose it yet. */
export const addLanguage = (form: Form, language: string): Form =>
  inOne(form, language, (inLanguage) => inLanguage)

export function removeLanguage(form: Form, language: string): Form {
  const { translations, ...original } = form
  const { [language]: _, ...others } = translations ?? {}
  return Object.keys(others).length > 0 ? { ...original, translations: others } : original
}

export const offerLanguage = (form: Form, language: string, isOffered: boolean): Form =>
  inOne(form, language, ({ texts }) => ({ ...(isOffered && { offered: true }), texts }))

/** What is written for a text. */
export interface Said {
  text: string
  marks?: Mark[] | undefined
}

/** Blank, it is not translated. */
export const translate = (form: Form, language: string, { key, text: from }: FormText, said: Said): Form =>
  inOne(form, language, (inLanguage) => {
    const { [key]: _, ...others } = inLanguage.texts
    const { text, marks = [] } = said
    const texts =
      text.trim() === ''
        ? others
        : // In its place, so that the others do not move.
          { ...inLanguage.texts, [key]: { text, ...(marks.length > 0 && { format: marks }), from } }
    return { ...inLanguage, texts }
  })

/** What the original says now is also said by what there is. */
export function confirmTranslation(form: Form, language: string, text: FormText): Form {
  const { text: said, format } = translationOf(form, language, text.key) ?? {}
  return said === undefined ? form : translate(form, language, text, { text: said, marks: format })
}

/**
 * The other texts that say the same thing, such as the options of several questions, and still are not translated or say what
 * this one said `before`.
 */
export function repeatedOf(form: Form, language: string, one: FormText, before?: Said): FormText[] {
  const isSame = (said: Said, other: Said | undefined) =>
    said.text === other?.text && JSON.stringify(said.marks ?? []) === JSON.stringify(other.marks ?? [])
  return textsToTranslate(form).filter((text) => {
    if (text.key === one.key || !isSame(text, one)) return false
    const there = translationOf(form, language, text.key)
    return !there || isSame({ text: there.text, marks: there.format }, before)
  })
}

/** What goes with a part of the form when it is copied or removed: the texts of `ids`, that are pages, blocks or questions. */
const inEachLanguage = (form: Form, change: (texts: InLanguage['texts']) => InLanguage['texts']): Form =>
  form.translations
    ? {
        ...form,
        translations: Object.fromEntries(
          Object.entries(form.translations).map(([language, { texts, ...rest }]) => [
            language,
            { ...rest, texts: change(texts) },
          ]),
        ) satisfies Translations,
      }
    : form

/** The part of the form where a text is. Nothing if it is of the form itself, as the ones of its look, of its states and of its letters are. */
export const ownerOf = (key: string) =>
  /^(look\.(banner|logo)|requestStates|letters)\./.test(key)
    ? ''
    : key.slice(0, Math.max(key.indexOf('.'), 0))

/** A text with the name of the block or the question where it is, unless it is that name or it is not in any of them. */
export interface PlacedText extends FormText {
  heading?: FormText | undefined
}

/** The texts of a form by where they are: the ones of the form itself, without a page, the ones of each page, and then what is written with each submission. */
export function textsByPage(form: Form): { page?: Page; isOfLetters?: true; texts: PlacedText[] }[] {
  const texts = textsToTranslate(form)
  const pages = new Map(everyPage(form).flatMap((page) => idsIn(page).map((id) => [id, page] as const)))
  const names = new Map(
    texts
      .filter(({ kind }) => kind === 'block' || kind === 'question' || kind === 'letter')
      .map((text) => [placeIn(text.key), text]),
  )
  const placed = texts.map((text) => {
    const heading = names.get(placeIn(text.key))
    return { page: pages.get(ownerOf(text.key)), text: heading === text ? text : { ...text, heading } }
  })
  const ofLetters = placed.flatMap(({ text }) => (isOfLetter(text.key) ? [text] : []))
  const inPages = [undefined, ...everyPage(form)]
    .map((page) => ({
      ...(page && { page }),
      texts: placed.flatMap((each) => (each.page === page && !isOfLetter(each.text.key) ? [each.text] : [])),
    }))
    .filter(({ page, texts: inPage }) => page === undefined || page !== form.team || inPage.length > 0)
  return ofLetters.length > 0 ? [...inPages, { isOfLetters: true, texts: ofLetters }] : inPages
}
const isOfLetter = (key: string) => key.startsWith('letters.')
/** Each letter is a place, although it is not a part of the form. */
const placeIn = (key: string) => (isOfLetter(key) ? key.slice(0, key.lastIndexOf('.')) : ownerOf(key))

/** `copies` says the identifier of the copy of each part. */
export const copyTranslations = (form: Form, copies: ReadonlyMap<string, string>): Form =>
  inEachLanguage(form, (texts) => ({
    ...texts,
    ...Object.fromEntries(
      Object.entries(texts).flatMap(([key, translation]) => {
        const copy = copies.get(ownerOf(key))
        return copy ? [[`${copy}${key.slice(ownerOf(key).length)}`, translation]] : []
      }),
    ),
  }))

/** Without the ones of something that is not in the form any more. */
export const removeTranslations = (form: Form, isGone: (key: string) => boolean): Form =>
  inEachLanguage(form, (texts) => Object.fromEntries(Object.entries(texts).filter(([key]) => !isGone(key))))

/** Of a part and of everything that is inside. */
export function idsIn(part: Page | Block | Question): string[] {
  const inside = 'blocks' in part ? part.blocks : 'questions' in part ? part.questions : []
  return [part.id, ...inside.flatMap(idsIn)]
}
/** Such as `q.options.a`, `q.rows.b` and `q.answerKey.messages.a`. */
export const placesInside = (question: Question): string[] => [
  ...('options' in question
    ? question.options.flatMap(({ id }) => [
        `${question.id}.options.${id}`,
        `${question.id}.answerKey.messages.${id}`,
      ])
    : []),
  ...('rows' in question ? question.rows.map(({ id }) => `${question.id}.rows.${id}`) : []),
  ...(question.type === 'schedule'
    ? (question.daysOff ?? []).map(({ id }) => `${question.id}.daysOff.${id}`)
    : []),
  ...(question.type === 'table'
    ? question.columns.flatMap((column) => {
        const place = `${question.id}.columns.${column.id}`
        return [
          place,
          ...('options' in column ? column.options.map(({ id }) => `${place}.options.${id}`) : []),
        ]
      })
    : []),
]
export const isOfPart = (ids: string[]) => {
  const gone = new Set(ids)
  return (key: string) => gone.has(ownerOf(key))
}
