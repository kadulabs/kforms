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
  /** Of all the places. */
  const forgetAll = (): void => {
    here.clear()
    try {
      for (const key of Object.keys(storage())) if (key.startsWith(keyOf(''))) storage().removeItem(key)
    } catch {
      // Then there was nothing kept.
    }
  }
  return {
    find,
    keep,
    forget,
    forgetAll,
    /** The form has another address now, or it asks for the account since then. */
    move(from: string, to: string): void {
      const value = find(from)
      if (value && !find(to)) keep(to, value)
      forget(from)
    },
  }
}

/**
 * What somebody takes to a form from what they have already sent, only in this tab. It is kept with the place that its draft is going
 * to have, that is another one for each account: who sits there later does not find it. As with the drafts, what was begun without
 * an account is of who signs in to go on.
 */
function ofSomebody(name: string) {
  const kept = keptAs(name, () => sessionStorage)
  return {
    /** What there is for who is in `place`. */
    find(slug: string, place: string): unknown {
      const { of, what } = JSON.parse(kept.find(slug) ?? '{}') as { of?: string; what?: unknown }
      return of === place || of === slug ? what : undefined
    },
    keep: (slug: string, place: string, what: unknown) =>
      kept.keep(slug, JSON.stringify({ of: place, what })),
    forget: kept.forget,
    forgetAll: kept.forgetAll,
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
export const copies = ofSomebody('copy')
/** After which submission each form was begun: in this tab, and with its draft from the first time that it is saved. */
export const begunAfter = ofSomebody('begun-after')
export const draftsAfter = keptAs('draft-after')
/** What the link of who has been invited to each form has, for the same reason. */
export const invitationCodes = keptAs('invitation', () => sessionStorage)
/** What has been told of each form, and when: see `report-page.tsx`. */
export const told = keptAs('report')
/** The link that each draft already has. */
export const taken = keptAs('taken-link')

/** What the link of the form brings is still for who opens it with another account. */
export function forgetBegun(): void {
  copies.forgetAll()
  begunAfter.forgetAll()
}
/** Nothing of who was in this tab. */
export function forgetTab(): void {
  forgetBegun()
  links.forgetAll()
  invitationCodes.forgetAll()
}
