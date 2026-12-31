import { loaderOf } from '../../words/loader.ts'
import { es, type ResultWords } from './es.ts'

export const { load: loadResultWords, wordsIn: resultWordsIn } = loaderOf<ResultWords>(es, {
  ca: async () => (await import('./ca.ts')).ca,
  en: async () => (await import('./en.ts')).en,
  eu: async () => (await import('./eu.ts')).eu,
  gl: async () => (await import('./gl.ts')).gl,
})
