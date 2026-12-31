// The attempts that this browser has begun, in the same places as the drafts. Without a name, nobody else knows which one is of whom.

const keyOf = (place: string) => `kforms.attempt.${place}`
/** The browser may not let us keep anything, as in some private windows. Then it is only until the page is closed. */
const here = new Map<string, string>()

export function findAttempt(place: string): string | undefined {
  try {
    return localStorage.getItem(keyOf(place)) ?? here.get(place)
  } catch {
    return here.get(place)
  }
}

export function keepAttempt(place: string, id: string): void {
  here.set(place, id)
  try {
    localStorage.setItem(keyOf(place), id)
  } catch {
    // It is only in the page.
  }
}

export function forgetAttempt(place: string): void {
  here.delete(place)
  try {
    localStorage.removeItem(keyOf(place))
  } catch {
    // Then there was nothing kept.
  }
}

/** The form has another address now. */
export function moveAttempt(from: string, to: string): void {
  const id = findAttempt(from)
  if (id) keepAttempt(to, id)
  forgetAttempt(from)
}
