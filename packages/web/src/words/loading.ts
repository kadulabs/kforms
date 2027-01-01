import { languageFor, type WordLanguage, wordLanguageOf, wordLanguages } from '@kaduforms/core'

/** It is seen before the other words arrive. */
const loading: Record<WordLanguage, string> = {
  es: 'Cargando…',
  ca: 'S’està carregant…',
  en: 'Loading…',
  eu: 'Kargatzen…',
  gl: 'Cargando…',
}

export function loadingWords(): { lang: string; text: string } {
  const lang = wordLanguageOf(languageFor(wordLanguages, navigator.languages))
  return { lang, text: loading[lang] }
}
