import type { Written } from './written.ts'

// What somebody has written, to go on later. It never leaves the browser.

export interface Draft {
  written: Written
  /** Nothing if it is not saved. */
  savedAt: Date | undefined
}

const keyOf = (slug: string) => `kforms.draft.${slug}`

export function readDraft(slug: string): Draft {
  try {
    const { written, savedAt } = JSON.parse(localStorage.getItem(keyOf(slug)) ?? 'null') as {
      written: Written
      savedAt: string
    }
    const date = new Date(savedAt)
    if (written && typeof written === 'object' && !Number.isNaN(date.getTime()))
      return { written, savedAt: date }
  } catch {
    // There is nothing, it is not ours or the browser does not let us look: the form starts blank.
  }
  return { written: {}, savedAt: undefined }
}

/** When it was saved. Nothing if the browser does not let us, as in some private windows. */
export function saveDraft(slug: string, written: Written): Date | undefined {
  const savedAt = new Date()
  try {
    localStorage.setItem(keyOf(slug), JSON.stringify({ written, savedAt }))
    return savedAt
  } catch {
    return undefined
  }
}

export function clearDraft(slug: string): void {
  try {
    localStorage.removeItem(keyOf(slug))
  } catch {
    // Then there was nothing saved.
  }
}
