import { attempts, seeds } from './kept.ts'
import type { Written } from './written.ts'

// What somebody has written, to go on later. It only leaves the browser when it is sent.

export interface Draft {
  written: Written
  /** Nobody has written anything here yet. */
  isUntouched?: boolean
  /** Nothing if it is not saved. */
  savedAt?: Date | undefined
  /** The one of a submission that failed: it could have arrived. If something is written after that, it is another one. */
  key?: string | undefined
}

/** Where it is saved. With an account, each person has its own one: the browser can be of several. */
export const placeOf = (slug: string, personId?: string) => (personId ? `${slug}.${personId}` : slug)

const keyOf = (place: string) => `kforms.draft.${place}`

export function readDraft(place: string): Draft {
  try {
    const { written, savedAt, key } = JSON.parse(localStorage.getItem(keyOf(place)) ?? 'null') as Record<
      keyof Draft,
      unknown
    >
    const date = new Date(savedAt as string)
    if (written && typeof written === 'object' && !Number.isNaN(date.getTime()))
      return { written: written as Written, savedAt: date, ...(typeof key === 'string' && { key }) }
  } catch {
    // There is nothing, it is not ours or the browser does not let us look: the form starts blank.
  }
  return { written: {}, isUntouched: true }
}

/** With when it was saved. Without it if the browser does not let us, as in some private windows. */
export function saveDraft(place: string, written: Written, key?: string): Draft {
  const savedAt = new Date()
  try {
    localStorage.setItem(keyOf(place), JSON.stringify({ written, savedAt, key }))
    return { written, savedAt, key }
  } catch {
    return { written, key }
  }
}

/** The form has another address now, or it asks for the account since then. */
export function moveDraft(from: string, to: string): void {
  attempts.move(from, to)
  seeds.move(from, to)
  try {
    const kept = localStorage.getItem(keyOf(from))
    if (kept && !localStorage.getItem(keyOf(to))) localStorage.setItem(keyOf(to), kept)
    localStorage.removeItem(keyOf(from))
  } catch {
    // Then there was nothing saved.
  }
}

export function clearDraft(place: string): void {
  try {
    localStorage.removeItem(keyOf(place))
  } catch {
    // Then there was nothing saved.
  }
}
