// What this browser keeps of what is being answered, besides the draft and in the same places.

/** The browser may not let us keep anything, as in some private windows. Then it is only until the page is closed. */
export function keptAs(name: string, storage = () => localStorage) {
  const here = new Map<string, string>()
  const keyOf = (place: string) => `kaduforms.${name}.${place}`
  const find = (place: string): string | undefined => {
    try {
      return storage().getItem(keyOf(place)) ?? here.get(place)
    } catch {
      return here.get(place)
    }
  }
  const keep = (place: string, value: string): void => {
    here.set(place, value)
    try {
      storage().setItem(keyOf(place), value)
    } catch {
      // It is only in the page.
    }
  }
  const forget = (place: string): void => {
    here.delete(place)
    try {
      storage().removeItem(keyOf(place))
    } catch {
      // Then there was nothing kept.
    }
  }
  return {
    find,
    keep,
    forget,
    /** The form has another address now, or it asks for the account since then. */
    move(from: string, to: string): void {
      const value = find(from)
      if (value && !find(to)) keep(to, value)
      forget(from)
    },
  }
}

/** The attempts that have begun. Without a name, nobody else knows which one is of whom. */
export const attempts = keptAs('attempt')
/** What the order of the questions comes from, if it is not the same one for all. */
export const seeds = keptAs('seed')
/**
 * What the link of each form brings already answered, only in this tab. To sign in is to leave the page and to come back, and it
 * is still here.
 */
export const links = keptAs('link', () => sessionStorage)
/** What each form begins with, if it is another one like one that was sent before. */
export const copies = keptAs('copy', () => sessionStorage)
/** After which submission each form was begun: in this tab, and with its draft from the first time that it is saved. */
export const begunAfter = keptAs('begun-after', () => sessionStorage)
export const draftsAfter = keptAs('draft-after')
/** What the link of who has been invited to each form has, for the same reason. */
export const invitationCodes = keptAs('invitation', () => sessionStorage)
/** What has been told of each form, and when: see `report-page.tsx`. */
export const told = keptAs('report')
/** The link that each draft already has. */
export const taken = keptAs('taken-link')
