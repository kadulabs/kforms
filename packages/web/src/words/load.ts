import { type WordLanguage } from '@kforms/core'
import { es } from './es.ts'
import type { Words } from './words.ts'

// The words in Spanish are always there, also for who creates forms. The others are only downloaded by who reads them.

const files: Record<WordLanguage, () => Promise<Words>> = {
  es: async () => es,
  ca: async () => (await import('./ca.ts')).ca,
  en: async () => (await import('./en.ts')).en,
  eu: async () => (await import('./eu.ts')).eu,
  gl: async () => (await import('./gl.ts')).gl,
}
const loaded = new Map<WordLanguage, Words>([['es', es]])

/** To have them before they are needed. */
export async function loadWords(language: WordLanguage): Promise<void> {
  try {
    if (!loaded.has(language)) loaded.set(language, await files[language]())
  } catch {
    // The form can be answered with the ones that there are.
  }
}

/** The ones that have been loaded, or in Spanish. */
export const wordsIn = (language: WordLanguage): Words => loaded.get(language) ?? es
