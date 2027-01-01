import { type Form, readPrefill } from '@kaduforms/core'
import { type Draft, keptIn } from './draft.ts'
import { links, taken } from './kept.ts'
import { fromValues, type Written } from './written.ts'

// What the link of a form brings already answered. It goes after `#`, so that it does not arrive to the server nor to its log.

const inAddress = () => {
  const link = location.hash.slice(1)
  return link.includes('=') ? link : undefined
}

/** `asked` is what the address of the page says while it is being opened, that can be another one of the same form. */
export function takeLink(asked: string, slug: string): void {
  // From another page of the application, the address is still the one of that page.
  if (location.pathname.replace(/\/$/, '') !== asked) return
  const link = inAddress()
  if (link) links.keep(slug, link)
}

/**
 * Another link of the same form, opened where this one is: the browser does not load the page again, because only what goes
 * after `#` is different. Going back to the first page also changes it, and that is not another link.
 */
export function onAnotherLink(slug: string, react: () => void): () => void {
  const check = () => {
    const link = inAddress()
    if (link && link !== links.find(slug)) react()
  }
  addEventListener('hashchange', check)
  return () => removeEventListener('hashchange', check)
}

/** What the link of the form brings, of what there is in it now. */
export const givenIn = (form: Form, slug: string): Written =>
  fromValues(readPrefill(form, [...new URLSearchParams(links.find(slug))]))

/** What there is in this browser to go on with, and what the link brings. */
export function prefilled(slug: string, place: string, published: { form: Form; version: number }) {
  const kept = keptIn(place, published)
  const link = links.find(slug)
  const given = givenIn(published.form, slug)
  const take = () => link && taken.keep(place, link)
  return {
    given,
    read(): Draft {
      const draft = kept.read()
      if (!link) return draft
      if (draft.isUntouched) return { ...draft, written: given }
      if (taken.find(place) === link) return draft
      // It was begun with another one, such as the one of another classroom. The last one that was opened is the right one.
      take()
      return kept.save({ ...draft.written, ...given })
    },
    save(written: Written, key?: string): Draft {
      take()
      return kept.save(written, key)
    },
    clear(): void {
      taken.forget(place)
      kept.clear()
    },
  }
}
