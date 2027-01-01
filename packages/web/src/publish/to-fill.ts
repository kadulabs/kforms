import { blanksOf, everyPage, type Form } from '@kaduforms/core'
import { letterOf, theRequest } from '../edit/history.ts'
import { nameOfLetter } from '../edit/names.ts'
import { fieldOf } from '../edit/text-places.ts'
import { messages } from '../messages.ts'
import { whereInPage } from './mistakes.ts'

/** What was left to be written in a part of the form, such as a question. */
export interface ToFill {
  /** Each one with its brackets. */
  blanks: string[]
  where: string
  /** The identifier of the part. Without it, it is in the data of the form. */
  part?: string
}

/** By parts, in the order in which they are read. */
export function toFill(form: Form): ToFill[] {
  const places = new Map<string | undefined, ToFill>()
  for (const { key, text } of blanksOf(form)) {
    const { part } = fieldOf(key)
    const known = places.get(part)
    if (known) known.blanks.push(text)
    else places.set(part, { where: whereIs(form, part), ...(part !== undefined && { part }), blanks: [text] })
  }
  return [...places.values()]
}

function whereIs(form: Form, part: string | undefined): string {
  const { formData, look, request } = messages.edit
  if (part === undefined) return formData
  const letter = form.letters?.find(({ id }) => id === letterOf(part))
  if (letter) return messages.publish.mistakes.ofLetters.letter(nameOfLetter(letter))
  for (const page of everyPage(form)) {
    if (page.id === part) return whereInPage(form, page)
    for (const block of page.blocks) {
      const question = block.questions.find(({ id }) => id === part)
      if (question || block.id === part) return whereInPage(form, page, block, question)
    }
  }
  return part === theRequest ? request.title : look.title
}
