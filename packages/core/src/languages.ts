import { primaryOf } from './words/index.ts'

/** Such as `en`, `es-MX`, `zh-Hant` or `ca-valencia`: https://www.rfc-editor.org/info/bcp47 */
export const languagePattern = '^[a-z]{2,3}(-[A-Z][a-z]{3})?(-[A-Z]{2})?(-[a-z]{5,8})?$'

/** What it is called in its place is not always what the browsers say. */
const spanishNames: Record<string, string> = { es: 'castellano', 'ca-valencia': 'valenciano' }
/** Also the ones that many browsers do not know how to say in themselves. */
const ownNames: Record<string, string> = {
  es: 'Castellano',
  'ca-valencia': 'Valencià',
  eu: 'Euskara',
  gl: 'Galego',
  ast: 'Asturianu',
  an: 'Aragonés',
  oc: 'Occitan',
}

const nameIn = (reader: string, language: string): string => {
  try {
    return new Intl.DisplayNames([reader, 'es'], { type: 'language' }).of(language) ?? language
  } catch {
    return language
  }
}

/** In Spanish, to say it inside a sentence: `inglés`. */
export const languageName = (language: string): string =>
  spanishNames[language] ?? nameIn('es', language).toLowerCase()

/** As the ones who speak it say it, that is how they look for it: `English`. */
export function ownLanguageName(language: string): string {
  const name = ownNames[language] ?? nameIn(language, language)
  return name.charAt(0).toLocaleUpperCase(language) + name.slice(1)
}

const fromRight = new Set(['ar', 'arc', 'ckb', 'dv', 'fa', 'he', 'ps', 'sd', 'ug', 'ur', 'yi'])
/** From where it is written. */
export const directionOf = (language: string): 'ltr' | 'rtl' =>
  fromRight.has(primaryOf(language)) ? 'rtl' : 'ltr'

const same = (one: string, other: string) => one.toLowerCase() === other.toLowerCase()

/**
 * The first one that somebody reads, of the ones that there are. `wanted` goes from the one that is preferred to the last one,
 * as the browser has them. Without any of them, the first one that there is.
 */
export function languageFor(languages: readonly string[], wanted: readonly string[]): string {
  for (const each of wanted) {
    const found =
      languages.find((language) => same(language, each)) ??
      languages.find((language) => primaryOf(language) === primaryOf(each))
    if (found) return found
  }
  return languages[0]!
}
