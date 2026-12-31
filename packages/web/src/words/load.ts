import { es } from './es.ts'
import { loaderOf } from './loader.ts'
import type { Words } from './words.ts'

export const { load: loadWords, wordsIn } = loaderOf<Words>(es, {
  ca: async () => (await import('./ca.ts')).ca,
  en: async () => (await import('./en.ts')).en,
  eu: async () => (await import('./eu.ts')).eu,
  gl: async () => (await import('./gl.ts')).gl,
})
