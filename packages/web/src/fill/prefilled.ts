import type { AnsweredForm, NextForm } from '@kaduforms/api'
import { type Answers, type Form, questionsOf, readPrefill } from '@kaduforms/core'
import { clearDraft, type Draft, isBegun, keptIn, placeOf } from './draft.ts'
import { begunAfter, copies, draftsAfter, links, taken } from './kept.ts'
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
  begunAfter.forget(slug)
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

/** What was sent before a form that goes after it. */
export interface Before {
  title: string
  number: string
  /** What is said when it is sent, if both can be linked. */
  after?: string
}

interface Prefilled {
  given: Written
  /** It was sent before, by the same person. */
  isCopy?: boolean
  before?: Before
  read: () => Draft
  save: (written: Written, key?: string) => Draft
  clear: () => void
}

/** What the link of the form brings, of what there is in it now. */
export const givenIn = (form: Form, slug: string): Written =>
  fromValues(readPrefill(form, [...new URLSearchParams(links.find(slug))]))

/** Once something is written, it is of what is written: also in another tab, or another day. */
export function beforeOf(slug: string, place: string): Before | undefined {
  const begun = begunAfter.find(slug, place)
  if (begun) return begun as Before
  const kept = isBegun(place) ? draftsAfter.find(place) : undefined
  return kept === undefined ? undefined : (JSON.parse(kept) as Before)
}

type Again = NonNullable<AnsweredForm['again']>

/** Where somebody can have begun another one: also from before its form asked for the account. */
const placesOf = ({ slug, personId }: Again) => [slug, placeOf(slug, personId)]
export const hasBegunAnother = (again: Again): boolean => placesOf(again).some(isBegun)

/** The form is going to begin with what was answered another time, and not with what was half done. */
export function beginWith(answers: Answers, again: Again): void {
  forgetWhatWasBegun(again)
  copies.keep(again.slug, placeOf(again.slug, again.personId), answers)
}

function forgetWhatWasBegun(again: Again): void {
  for (const place of placesOf(again)) {
    clearDraft(place)
    draftsAfter.forget(place)
  }
  begunAfter.forget(again.slug)
}

/** It is already being answered, after the same one. */
export const isOnAfter = ({ after, ...next }: NextForm): boolean =>
  after !== undefined && placesOf(next).some((place) => beforeOf(next.slug, place)?.after === after)

/** A form that goes after another one is going to begin with what it brings from it. */
export function beginNext({ answers, after, ...next }: NextForm, before: Omit<Before, 'after'>): void {
  beginWith(answers as Answers, next)
  const place = placeOf(next.slug, next.personId)
  begunAfter.keep(next.slug, place, { ...before, ...(after !== undefined && { after }) })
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
function findCopy(form: Form, slug: string, place: string): Written | undefined {
  const kept = copies.find(slug, place)
  return kept === undefined ? undefined : copiedIn(form, kept as Answers)
}

/** What there is in this browser to go on with, and what it begins with. */
export function prefilled(
  slug: string,
  place: string,
  published: { form: Form; version: number },
): Prefilled {
  const kept = keptIn(place, published)
  const before = beforeOf(slug, place)
  const save = (written: Written, key?: string) => {
    const from = begunAfter.find(slug, place)
    if (from) draftsAfter.keep(place, JSON.stringify(from))
    return kept.save(written, key)
  }
  const clear = () => {
    begunAfter.forget(slug)
    draftsAfter.forget(place)
    kept.clear()
  }
  const copy = findCopy(published.form, slug, place)
  if (copy)
    return {
      given: copy,
      isCopy: true,
      ...(before && { before }),
      read() {
        const draft = kept.read()
        const written = draft.isUntouched && findCopy(published.form, slug, place)
        return written ? { ...draft, written } : draft
      },
      save,
      clear() {
        copies.forget(slug)
        clear()
      },
    }
  const link = links.find(slug)
  const given = givenIn(published.form, slug)
  const take = () => link && taken.keep(place, link)
  return {
    given,
    ...(before && { before }),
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
      return save(written, key)
    },
    clear(): void {
      taken.forget(place)
      clear()
    },
  }
}
