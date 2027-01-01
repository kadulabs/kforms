import type { AnsweredForm } from '@kaduforms/api'
import { type Answers, type Form, questionsOf, readPrefill } from '@kaduforms/core'
import { clearDraft, type Draft, isBegun, keptIn, placeOf } from './draft.ts'
import { copies, links, taken } from './kept.ts'
import { fromValues, toWritten, type Written } from './written.ts'

// What there is already answered when a form is opened: what its link brings, or what was sent another time. The link has it after
// `#`, so that it does not arrive to the server nor to its log.

const inAddress = () => {
  const link = location.hash.slice(1)
  return link.includes('=') ? link : undefined
}

/** `asked` is what the address of the page says while it is being opened, that can be another one of the same form. */
export function takeLink(asked: string, slug: string): void {
  // From another page of the application, the address is still the one of that page.
  if (location.pathname.replace(/\/$/, '') !== asked) return
  const link = inAddress()
  if (!link) return
  links.keep(slug, link)
  copies.forget(slug)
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

interface Prefilled {
  given: Written
  /** It was sent before, by the same person. */
  isCopy?: boolean
  read: () => Draft
  save: (written: Written, key?: string) => Draft
  clear: () => void
}

/** What the link of the form brings, of what there is in it now. */
export const givenIn = (form: Form, slug: string): Written =>
  fromValues(readPrefill(form, [...new URLSearchParams(links.find(slug))]))

type Again = NonNullable<AnsweredForm['again']>

/** Where somebody can have begun another one: also from before its form asked for the account. */
const placesOf = ({ slug, personId }: Again) => [slug, placeOf(slug, personId)]
export const hasBegunAnother = (again: Again): boolean => placesOf(again).some(isBegun)

/** The form is going to begin with what was answered another time, and not with what was half done. */
export function beginWith(answers: Answers, again: Again): void {
  for (const place of placesOf(again)) clearDraft(place)
  copies.keep(again.slug, JSON.stringify(answers))
}

/**
 * Only what the form still admits. Neither its files, that are of the one that was sent, nor what was accepted: it has to be
 * accepted each time.
 */
export function copiedIn(form: Form, answers: Answers): Written {
  const apart = new Set(
    questionsOf(form.pages)
      .filter(({ type }) => type === 'file' || type === 'consent')
      .map(({ id }) => id),
  )
  return toWritten(form, Object.fromEntries(Object.entries(answers).filter(([id]) => !apart.has(id))))
}

/** Nothing once it has been sent, or if its person prefers to begin with a blank one. */
function findCopy(form: Form, slug: string): Written | undefined {
  const kept = copies.find(slug)
  return kept === undefined ? undefined : copiedIn(form, JSON.parse(kept) as Answers)
}

/** What there is in this browser to go on with, and what it begins with. */
export function prefilled(
  slug: string,
  place: string,
  published: { form: Form; version: number },
): Prefilled {
  const kept = keptIn(place, published)
  const copy = findCopy(published.form, slug)
  if (copy)
    return {
      given: copy,
      isCopy: true,
      read() {
        const draft = kept.read()
        const written = draft.isUntouched && findCopy(published.form, slug)
        return written ? { ...draft, written } : draft
      },
      save: kept.save,
      clear() {
        copies.forget(slug)
        kept.clear()
      },
    }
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
