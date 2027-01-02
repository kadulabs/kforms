import { signOut } from './api.ts'
import { forgetBegun, forgetTab } from './fill/kept.ts'

// The computer can be of many, as in a library: once somebody has signed out, nobody finds there what they were reading.

const key = 'kaduforms.signed-out'

/** The last time that somebody signed out in this browser, whatever its clock says. */
const lastTime = () => {
  try {
    return localStorage.getItem(key)
  } catch {
    // It does not let us keep anything.
    return null
  }
}

/** To sign out, also of the identity service. `to` is where to come back with another account: to the same form. */
export async function leave(to?: string): Promise<void> {
  const next = await signOut(to).catch(() => to ?? '/')
  if (to === undefined) forgetTab()
  else forgetBegun()
  try {
    localStorage.setItem(key, crypto.randomUUID())
  } catch {
    // Then the other pages are not loaded again, but this one is already blank.
  }
  // To go back is to see this page as it was left.
  document.body.replaceChildren()
  location.assign(next)
}

/** To go back to a page that was left, the browser can keep it whole. If somebody has signed out since then, it is loaded again. */
export function loadAgainIfSignedOut(): void {
  const before = lastTime()
  addEventListener('pageshow', ({ persisted }) => {
    if (persisted && lastTime() !== before) location.reload()
  })
}
