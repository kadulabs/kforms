import type { WordLanguage } from '@kaduforms/core'

/** Some words in each language. The ones in Spanish are always there, and the others are only downloaded by who reads them. */
export function loaderOf<Words>(es: Words, files: Record<Exclude<WordLanguage, 'es'>, () => Promise<Words>>) {
  const loaded = new Map<WordLanguage, Words>([['es', es]])
  return {
    /** To have them before they are needed. */
    async load(language: WordLanguage): Promise<void> {
      if (language === 'es' || loaded.has(language)) return
      try {
        loaded.set(language, await files[language]())
      } catch {
        // The form can be answered with the ones that there are.
      }
    },
    /** The ones that have been loaded, or in Spanish. */
    wordsIn: (language: WordLanguage): Words => loaded.get(language) ?? es,
  }
}
