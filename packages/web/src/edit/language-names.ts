import { type Form, languageName, primaryOf, wordLanguageOf, wordLanguages } from '@kaduforms/core'

// The languages that the editor offers. In a file with a definition there can be any other.

/** At hand: the ones that are asked for the most. */
const frequent = ['de', 'ar', 'zh', 'fr', 'it', 'pt', 'ro', 'uk']
/** The buttons are in Catalan. */
const withWords = [...wordLanguages, 'ca-valencia']
const others =
  'af am an ast az be bg bn bs cs cy da el eo et fa fi fil ga gn he hi hr ht hu hy id is ja ka kk km ko ku ky lb lo lt lv mk mn mr ms mt my nb ne nl oc pa pl ps pt-BR qu ru si sk sl so sq sr sv sw ta te th ti tr ur uz vi wo yo zu'.split(
    ' ',
  )

export const byName = (one: string, other: string) =>
  languageName(one).localeCompare(languageName(other), 'es')

/** To begin a line with it. */
export function titleOfLanguage(language: string): string {
  const name = languageName(language)
  return `${name.charAt(0).toLocaleUpperCase('es')}${name.slice(1)}`
}

/** The ones to which a form is translated. */
export const translatedTo = ({ translations = {} }: Pick<Form, 'translations'>): string[] =>
  Object.keys(translations).toSorted(byName)

/** The ones that can be added: with the buttons in them, only the texts of the form, and all the rest. */
export function languagesToAdd(form: Form) {
  const isNew = (language: string) => language !== form.language && !form.translations?.[language]
  return {
    withWords: withWords.filter(isNew).toSorted(byName),
    frequent: frequent.filter(isNew).toSorted(byName),
    others: others.filter(isNew).toSorted(byName),
  }
}

/** The ones in which a form can be said to be written. What it is translated to is not one of them. */
export const originals = (form: Form): string[] =>
  [...new Set<string>([form.language, ...withWords.filter((each) => !form.translations?.[each])])].toSorted(
    byName,
  )

/** In which one are the buttons, for who reads the form in another. */
export function wordsIn(
  form: Form,
  language: string,
): { name: string; are: 'also' | 'similar' | 'original' } {
  const words = wordLanguageOf(language, form.language)
  return {
    name: languageName(words),
    are: words === language ? 'also' : words === primaryOf(language) ? 'similar' : 'original',
  }
}
