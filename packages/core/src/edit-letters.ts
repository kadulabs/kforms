import { changeForm } from './edit.ts'
import type { Form } from './form.ts'
import { type Letter, type Passage, type SubmissionDatum, writeDatum } from './letter.ts'
import type { Condition } from './questions/branches.ts'
import { newId } from './questions/id.ts'
import { removeTranslations, translate } from './translate.ts'
import { textsOf } from './translations.ts'
import { primaryOf, wordLanguages, wordsOf } from './words/index.ts'

// What is written with each submission. As in `edit.ts`, each function returns another form.

const withLetters = (form: Form, letters: Letter[]): Form =>
  changeForm(form, { letters: letters.length > 0 ? letters : undefined })

/** One more, after the others. */
export const addLetter = (form: Form, id: string = newId('l'), letter: Partial<Letter> = {}): Form =>
  withLetters(form, [...(form.letters ?? []), { title: '', ...letter, id }])

/** One that is already written, with all that has been answered. `isNamed`: it is known who has sent it. */
export function addReceipt(form: Form, isNamed: boolean): Form {
  const id = newId('l')
  let next = addLetter(form, id, receiptIn(form.language, isNamed))
  // In any other language, somebody translates it as the rest of the form.
  const known = Object.keys(form.translations ?? {}).filter((language) => {
    const words: string[] = wordLanguages
    return words.includes(primaryOf(language))
  })
  for (const language of known) {
    const receipt = receiptIn(language, isNamed)
    for (const one of textsOf(next).filter(({ key }) => key.startsWith(`letters.${id}.`)))
      next = translate(next, language, one, { text: one.kind === 'letter' ? receipt.title : receipt.text })
  }
  return next
}

const line = (name: string, submission: SubmissionDatum) => `${name}: ${writeDatum({ submission })}`
function receiptIn(language: string, isNamed: boolean): { title: string; text: string } {
  const { receipt, sent } = wordsOf(language)
  const data = [
    line(sent.number, 'number'),
    line(sent.at, 'sent'),
    ...(isNamed ? [line(receipt.person, 'person'), line(receipt.email, 'email')] : []),
  ]
  const all = [receipt.says, data.join('\n'), writeDatum({ submission: 'answers' })]
  return { title: receipt.title, text: all.join('\n\n') }
}

type Changes = { [Name in keyof Omit<Letter, 'id'>]?: Letter[Name] | undefined }
/** What is `undefined` is not there any more. */
export const changeLetter = (form: Form, id: string, changes: Changes): Form =>
  withLetters(
    form,
    (form.letters ?? []).map((letter) =>
      letter.id === id
        ? (Object.fromEntries(
            Object.entries({ ...letter, ...changes }).filter(([, value]) => value !== undefined),
          ) as Letter)
        : letter,
    ),
  )

export const removeLetter = (form: Form, id: string): Form =>
  removeTranslations(
    withLetters(
      form,
      (form.letters ?? []).filter((letter) => letter.id !== id),
    ),
    (key) => key.startsWith(`letters.${id}.`),
  )

/** Something of its text that is only written with a condition. */
export const newPassage = (showIf: Condition): Passage => ({ id: newId('s'), showIf })
