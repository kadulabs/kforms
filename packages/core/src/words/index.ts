import { ca } from './ca.ts'
import { en } from './en.ts'
import { es } from './es.ts'
import { eu } from './eu.ts'
import { gl } from './gl.ts'
import type { Words } from './words.ts'

export type { Words }

const all = { es, ca, en, eu, gl }

/** The languages of the buttons and the messages for who answers. The texts of a form can be in any other one. */
export type WordLanguage = keyof typeof all
export const wordLanguages = Object.keys(all) as WordLanguage[]

/** `ca` for `ca-valencia`, and `en` for `en-US`. */
export const primaryOf = (language: string): string => language.split('-')[0]!.toLowerCase()

/** The one that is used with the texts in that language. Without its own words, the ones of the other, or in Spanish. */
export const wordLanguageOf = (language: string, other = 'es'): WordLanguage =>
  [language, other].map(primaryOf).find((each): each is WordLanguage => Object.hasOwn(all, each)) ?? 'es'

export const wordsOf = (language?: string): Words => all[wordLanguageOf(language ?? 'es')]
