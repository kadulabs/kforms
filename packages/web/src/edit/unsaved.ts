import { readForm } from '@kaduforms/core'
import type { Unsaved } from './saver.ts'

// What could not be sent, in this browser, for when there is a connection again. Each person has its own: the browser can be of
// several.

export interface UnsavedPlace {
  /** It does not change, and the address can. */
  formId: string
  email: string
}
const keyOf = ({ formId, email }: UnsavedPlace) => `kaduforms.editing.${formId}.${email}`

export function readUnsaved(place: UnsavedPlace): Unsaved | undefined {
  try {
    const kept = JSON.parse(localStorage.getItem(keyOf(place)) ?? 'null') as Unsaved | null
    // It can be from another version of this program.
    const isGood =
      kept !== null &&
      [kept.base, kept.form, ...(kept.sent ? [kept.sent] : [])].every((form) => 'form' in readForm(form)) &&
      Number.isInteger(kept.revision) &&
      Array.isArray(kept.undecided)
    return isGood ? kept : undefined
  } catch {
    // There is nothing, or the browser does not let us look.
    return undefined
  }
}

/** It returns whether it could be kept: in some private windows it cannot. */
export function keepUnsaved(place: UnsavedPlace, unsaved: Unsaved | undefined): boolean {
  try {
    if (unsaved) localStorage.setItem(keyOf(place), JSON.stringify(unsaved))
    else localStorage.removeItem(keyOf(place))
    return true
  } catch {
    return !unsaved
  }
}
