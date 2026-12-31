import { addLanguage, languagePattern, newForm } from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import {
  languagesToAdd,
  originals,
  titleOfLanguage,
  translatedTo,
  wordsIn,
} from '../src/edit/language-names.ts'

const form = newForm('Título')

describe('the languages of the editor', () => {
  test('the ones that can be added are not the ones that there are', () => {
    const { withWords, frequent, others } = languagesToAdd(form)
    expect(withWords).toEqual(['ca', 'eu', 'gl', 'en', 'ca-valencia'])
    expect(frequent.map(titleOfLanguage)).toEqual([
      'Alemán',
      'Árabe',
      'Chino',
      'Francés',
      'Italiano',
      'Portugués',
      'Rumano',
      'Ucraniano',
    ])
    const translated = addLanguage(addLanguage(form, 'en'), 'fr')
    expect(languagesToAdd(translated).withWords).not.toContain('en')
    expect(languagesToAdd(translated).frequent).not.toContain('fr')
    expect(translatedTo(translated)).toEqual(['fr', 'en'])
    expect(originals(translated)).toEqual(['es', 'ca', 'eu', 'gl', 'ca-valencia'])

    // Each one once, that a form can have and with a name that is not its code.
    const all = [...withWords, ...frequent, ...others]
    expect(new Set(all).size).toBe(all.length)
    for (const language of all) {
      expect(language).toMatch(new RegExp(languagePattern))
      expect(titleOfLanguage(language).toLowerCase()).not.toBe(language.toLowerCase())
    }
  })

  test('in which one are the buttons', () => {
    expect(wordsIn(form, 'en')).toEqual({ name: 'inglés', are: 'also' })
    expect(wordsIn(form, 'ca-valencia')).toEqual({ name: 'catalán', are: 'similar' })
    expect(wordsIn(form, 'pt')).toEqual({ name: 'castellano', are: 'original' })
    expect(wordsIn({ ...form, language: 'en' }, 'pt')).toEqual({ name: 'inglés', are: 'original' })
  })
})
