import {
  answeredIn,
  languageFor,
  languagesOf,
  type Translatable,
  type WordLanguage,
  wordLanguageOf,
} from '@kaduforms/core'
import { useSyncExternalStore } from 'react'
import { replace } from 'react-router'
import { loadWords } from './load.ts'

// The language in which somebody reads the forms. What it chooses in one is for all of them, in this browser.

const place = 'kaduforms.language'

/** Who tries its own form begins with it as it was written, and what it chooses there is only for that page. */
let tried: string | undefined
let chosen: string | undefined
let isRead = false
const watchers = new Set<() => void>()

/** The browser may not let us look, as in some private windows. */
function kept(): string | undefined {
  if (isRead) return chosen
  isRead = true
  try {
    chosen = localStorage.getItem(place) ?? undefined
  } catch {
    // Then it is the one of the browser.
  }
  return chosen
}

export interface Reader {
  isTrial?: boolean | undefined
  /** The one in which it answered before. */
  before?: string | undefined
}

/** The one in which a form is read now. */
export function languageOf(form: Translatable, { isTrial, before }: Reader = {}): string {
  const wanted = isTrial ? [tried] : [kept(), before, ...navigator.languages]
  return languageFor(
    languagesOf(form),
    wanted.filter((each) => each !== undefined),
  )
}

/** The same, to say it with the answers. Nothing if there is only one. */
export const languageToSend = (form: Translatable, reader?: Reader): string | undefined =>
  answeredIn(form, languageOf(form, reader))

/** The one of the buttons and the messages, for a form that is read in that one. */
export const wordLanguageIn = (form: Translatable, language: string): WordLanguage =>
  wordLanguageOf(language, form.language)

/** All that is needed to see it, before it is seen. */
export const prepareLanguage = (form: Translatable, reader?: Reader): Promise<void> =>
  loadWords(wordLanguageIn(form, languageOf(form, reader)))

function keep(language: string, isTrial: boolean): void {
  if (isTrial) tried = language
  else {
    isRead = true
    chosen = language
    try {
      localStorage.setItem(place, language)
    } catch {
      // It is only until the page is closed.
    }
  }
  for (const each of watchers) each()
}

export async function chooseLanguage(form: Translatable, language: string, isTrial: boolean): Promise<void> {
  await loadWords(wordLanguageIn(form, language))
  keep(language, isTrial)
}

/** A link can say in which one: `/jornadas?lang=en`. It is only for the first time, so then it goes away from the address. */
export function takeLanguage({ url }: Pick<Request, 'url'>, isTrial = false): void {
  const { pathname, searchParams } = new URL(url)
  const language = searchParams.get('lang')
  if (language === null) return
  keep(language, isTrial)
  searchParams.delete('lang')
  // oxlint-disable-next-line typescript/only-throw-error -- It is how a page is left before it is seen.
  throw replace(`${pathname}${searchParams.size > 0 ? `?${searchParams}` : ''}`)
}

const watch = (watcher: () => void) => {
  watchers.add(watcher)
  return () => void watchers.delete(watcher)
}
export const useLanguageOf = (form: Translatable, reader: Reader): string =>
  useSyncExternalStore(watch, () => languageOf(form, reader))
