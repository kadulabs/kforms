import {
  directionOf,
  languagesOf,
  primaryOf,
  type Translatable,
  translated,
  untranslatedIn,
} from '@kaduforms/core'
import { createContext, type ReactNode, use, useLayoutEffect, useMemo } from 'react'
import { chooseLanguage, type Reader, useLanguageOf, wordLanguageIn } from './choice.ts'
import { es } from './es.ts'
import { wordsIn } from './load.ts'
import type { Words } from './words.ts'

interface ReadingIn {
  words: Words
  /** The one of the texts of the form. */
  language: string
  /** The one of the page: what is in it says nothing about its language. */
  ofPage: string
  /** All the ones that can be chosen. */
  languages: string[]
  /** The one in which it was written, and what is still only in it. */
  original: string
  untranslated: ReadonlySet<string>
  choose: (language: string) => void
}

/** Without a form around, as in the editor, all is in Spanish. */
const Context = createContext<ReadingIn>({
  words: es,
  language: 'es',
  ofPage: 'es',
  languages: ['es'],
  original: 'es',
  untranslated: new Set(),
  choose: () => undefined,
})

interface Props extends Reader {
  form: Translatable
  /** Only a part of a page is in it, and always in this one. */
  only?: string | undefined
  children: ReactNode
}

/** All that is inside is read in the language that its reader has chosen, or in the one of its browser. */
export function InLanguage({ form, only, isTrial = false, before, children }: Props) {
  const found = useLanguageOf(form, { isTrial, before })
  const language = only ?? found
  const wordLanguage = wordLanguageIn(form, language)
  // The one of the words, but with all its name: `ca-valencia`, and not only `ca`.
  const ofPage = primaryOf(language) === wordLanguage ? language : wordLanguage
  const direction = directionOf(language)
  const isPage = only === undefined
  useLayoutEffect(() => {
    if (!isPage) return undefined
    const root = document.documentElement
    root.lang = ofPage
    if (direction === 'rtl') root.dir = direction
    return () => {
      root.lang = 'es'
      root.removeAttribute('dir')
    }
  }, [isPage, ofPage, direction])
  const value = useMemo(
    () => ({
      words: wordsIn(wordLanguage),
      language,
      ofPage,
      languages: languagesOf(form),
      original: form.language,
      untranslated: new Set(untranslatedIn(form, language)),
      choose: (next: string) => void chooseLanguage(form, next, isTrial),
    }),
    [form, wordLanguage, language, ofPage, isTrial],
  )
  return <Context value={value}>{children}</Context>
}

export const useReadingIn = (): ReadingIn => use(Context)

/** What who answers reads, besides what the form says. */
export const useWords = (): Words => use(Context).words

/** The form in the language in which it is read. */
export function useTranslated<Each extends Translatable>(form: Each): Each {
  const { language } = use(Context)
  return useMemo(() => translated(form, language), [form, language])
}

/** The language of a text of the form, if it is not the one of the page. */
export function useLang(): (text: string | undefined) => string | undefined {
  const { language, ofPage, original, untranslated } = use(Context)
  return (text = '') => {
    // The number of a question is not of its text.
    const isOriginal = untranslated.has(text) || untranslated.has(text.replace(/^\d+\. /, ''))
    const own = isOriginal ? original : language
    return own === ofPage ? undefined : own
  }
}
