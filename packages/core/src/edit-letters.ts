import { changeForm } from './edit.ts'
import type { Form } from './form.ts'
import type { Letter, Passage } from './letter.ts'
import type { Condition } from './questions/branches.ts'
import { newId } from './questions/id.ts'
import { removeTranslations } from './translate.ts'

// What is written with each submission. As in `edit.ts`, each function returns another form.

const withLetters = (form: Form, letters: Letter[]): Form =>
  changeForm(form, { letters: letters.length > 0 ? letters : undefined })

/** One more, after the others. */
export const addLetter = (form: Form, id: string = newId('l'), letter: Partial<Letter> = {}): Form =>
  withLetters(form, [...(form.letters ?? []), { title: '', ...letter, id }])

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
