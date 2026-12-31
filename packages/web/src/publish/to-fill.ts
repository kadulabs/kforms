import { blanksOf, type Form } from '@kaduforms/core'
import { theLook } from '../edit/history.ts'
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
    const [first, ...rest] = key.split('.')
    const place = rest.length > 0 ? placeOf(form, first!) : { where: messages.edit.formData }
    const known = places.get(place.part)
    if (known) known.blanks.push(text)
    else places.set(place.part, { ...place, blanks: [text] })
  }
  return [...places.values()]
}

function placeOf(form: Form, part: string): Omit<ToFill, 'blanks'> {
  for (const page of form.pages) {
    if (page.id === part) return { where: whereInPage(form, page), part }
    for (const block of page.blocks) {
      const question = block.questions.find(({ id }) => id === part)
      if (question || block.id === part) return { where: whereInPage(form, page, block, question), part }
    }
  }
  return { where: messages.edit.look.title, part: theLook }
}
