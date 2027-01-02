import type { Form } from '@kaduforms/core'
import { attempts, draftsAfter, seeds, taken } from './kept.ts'
import { withoutAccepted, type Written } from './written.ts'

// What somebody has written, to go on later. It only leaves the browser when it is sent.

export interface Draft {
  written: Written
  /** Nobody has written anything here yet. */
  isUntouched?: boolean
  /** Nothing if it is not saved. */
  savedAt?: Date | undefined
  /** The one of the form that was being answered. */
  version?: number | undefined
  /** The one of a submission that failed: it could have arrived. If something is written after that, it is another one. */
  key?: string | undefined
}

/** Where it is saved. With an account, each person has its own one: the browser can be of several. */
export const placeOf = (slug: string, personId?: string) => (personId ? `${slug}.${personId}` : slug)

const keyOf = (place: string) => `kaduforms.draft.${place}`

/** When each one was opened, before writing anything: it is kept with the rest from the first time that it is saved. */
const beginnings = new Map<string, number>()
/** How long ago it was. Nothing if it is not known. */
export function secondsSinceBegun(place: string, now = Date.now()): number | undefined {
  const seconds = Math.round((now - (beginnings.get(place) ?? Number.NaN)) / 1000)
  // Somebody has moved the clock.
  return seconds >= 0 && seconds < 1_000_000_000 ? seconds : undefined
}

export function readDraft(place: string): Draft {
  try {
    const { written, savedAt, begunAt, key, version } = JSON.parse(
      localStorage.getItem(keyOf(place)) ?? 'null',
    ) as Record<keyof Draft | 'begunAt', unknown>
    const date = new Date(savedAt as string)
    if (written && typeof written === 'object' && !Number.isNaN(date.getTime())) {
      // It can be from before this was kept.
      beginnings.set(place, Number(begunAt ?? Number.NaN))
      return {
        written: written as Written,
        savedAt: date,
        ...(typeof key === 'string' && { key }),
        ...(typeof version === 'number' && { version }),
      }
    }
  } catch {
    // There is nothing, it is not ours or the browser does not let us look: the form starts blank.
  }
  beginnings.set(place, Date.now())
  return { written: {}, isUntouched: true }
}

/** Whether somebody has written something there, and has not sent it. */
export function isBegun(place: string): boolean {
  try {
    const { written } = JSON.parse(localStorage.getItem(keyOf(place)) ?? '{}') as { written?: Written }
    return Object.keys(written ?? {}).length > 0
  } catch {
    return false
  }
}

/** With when it was saved. Without it if the browser does not let us, as in some private windows. */
export function saveDraft(place: string, written: Written, key?: string, version?: number): Draft {
  const savedAt = new Date()
  try {
    localStorage.setItem(
      keyOf(place),
      JSON.stringify({ written, savedAt, begunAt: beginnings.get(place), key, version }),
    )
    return { written, savedAt, key, version }
  } catch {
    return { written, key, version }
  }
}

/**
 * Where what is answered to a version of a form is kept. What was accepted in another one is no longer: its text can have
 * changed, and nobody would see it. Of several in which only the help is different, it is always the first one.
 */
export const keptIn = (place: string, { form, version }: { form: Form; version: number }) => ({
  read(): Draft {
    const draft = readDraft(place)
    return draft.version === version ? draft : { ...draft, written: withoutAccepted(form, draft.written) }
  },
  save: (written: Written, key?: string) => saveDraft(place, written, key, version),
  clear: () => clearDraft(place),
})

/** The form has another address now, or it asks for the account since then. */
export function moveDraft(from: string, to: string): void {
  attempts.move(from, to)
  seeds.move(from, to)
  taken.move(from, to)
  draftsAfter.move(from, to)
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
