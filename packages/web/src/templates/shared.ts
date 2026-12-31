import type { Form } from '@kaduforms/core'
import { messages } from '../messages.ts'

const { responsible, contact } = messages.templates.toWrite
/** What is written instead of who the original says that it is of, in all its languages. */
const ofItsOwner = { responsible, contact }

/** A copy of the form of somebody else. Who answers it has to write to another person, so that is left to be written. */
export function copyOf({ translations, ...form }: Form, title: string): Form {
  const isSaid = (name: string) => Boolean(form[name as keyof typeof ofItsOwner]?.trim())
  const ofOthers = Object.fromEntries(Object.entries(ofItsOwner).filter(([name]) => isSaid(name)))
  const inOthers =
    translations &&
    Object.fromEntries(
      Object.entries(translations).map(([language, { texts, ...rest }]) => [
        language,
        { ...rest, texts: Object.fromEntries(Object.entries(texts).filter(([key]) => !(key in ofItsOwner))) },
      ]),
    )
  return { ...form, ...ofOthers, title, ...(inOthers && { translations: inOthers }) }
}
