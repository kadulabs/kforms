import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import {
  asOffered,
  directionOf,
  type Form,
  languageFor,
  languageName,
  languagesOf,
  ownLanguageName,
  readForm,
  readFormFile,
  textsOf,
  translated,
  type Translations,
  untranslatedIn,
  writeForm,
} from '../src/index.ts'

const folder = new URL('../../../examples/', import.meta.url)
const examples = readdirSync(folder)
  .filter((name) => name.endsWith('.json'))
  .map((name) => {
    const read = readFormFile(JSON.parse(readFileSync(new URL(name, folder), 'utf8')))
    if ('mistakes' in read) throw new Error(name)
    return { name, form: read.form }
  })

const form: Form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Jornadas',
  description: 'Trae la entrada en el móvil.',
  format: { description: [{ from: 21, to: 26, bold: true }] },
  contact: 'jornadas@example.org',
  pages: [
    {
      id: 'visit',
      title: 'La visita',
      blocks: [
        {
          id: 'who',
          questions: [
            {
              id: 'day',
              type: 'choice',
              label: '¿Qué día?',
              options: [
                { id: 'first', label: 'Sábado' },
                { id: 'second', label: 'Domingo' },
              ],
            },
          ],
        },
      ],
    },
  ],
}
const inEnglish = (texts: Translations[string]['texts'], offered = true): Form => ({
  ...form,
  translations: { en: { offered, texts } },
})

describe('the texts of a form', () => {
  // What a program reads and not a person, a day or an hour, the texts in the other languages, what who answers never
  // reads, and the name of a file.
  const notTexts = new Set(
    'id type kind name language translations sha256 url link ink size math as passage theme color backdrop cover focus symbol above question answers goTo min max kinds right guide formula forStates from to earliest latest'.split(
      ' ',
    ),
  )
  const written = (value: unknown): string[] =>
    typeof value === 'string'
      ? [value]
      : Object.entries(Object(value) as object).flatMap(([name, inside]) =>
          notTexts.has(name) ? [] : written(inside),
        )

  test.each(examples)('nothing that is read in $name is missing', ({ form: example }) => {
    const all = written({ ...example, contact: '' }).filter((text) => text.trim())
    const found = textsOf({ ...example, contact: '' }).map(({ text }) => text)
    expect(found.toSorted()).toEqual(all.toSorted())
    const keys = textsOf(example).map(({ key }) => key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  test('the help that is closed is also one of them, with its format', () => {
    const [page] = form.pages
    const [block] = page!.blocks
    const [question] = block!.questions
    const withMore: Form = {
      ...form,
      pages: [
        {
          ...page!,
          moreHelp: 'De la página',
          blocks: [
            {
              ...block!,
              moreHelp: 'Del bloque',
              questions: [
                {
                  ...question!,
                  moreHelp: 'De la pregunta',
                  format: { moreHelp: [{ from: 0, to: 2, bold: true }] },
                },
              ],
            },
          ],
        },
      ],
      translations: {
        en: { offered: true, texts: { 'day.moreHelp': { text: 'Of the question' } } },
      },
    }
    expect(
      textsOf(withMore)
        .filter(({ kind }) => kind === 'moreHelp')
        .map(({ key }) => key),
    ).toEqual(['visit.moreHelp', 'who.moreHelp', 'day.moreHelp'])
    expect(translated(withMore, 'en').pages[0]!.blocks[0]!.questions[0]).toMatchObject({
      moreHelp: 'Of the question',
    })
  })

  test('they have their place, and an address of mail is the same in all the languages', () => {
    expect(textsOf(form).map(({ key, kind }) => [key, kind])).toEqual([
      ['title', 'title'],
      ['description', 'description'],
      ['visit.title', 'page'],
      ['day.label', 'question'],
      ['day.options.first.label', 'option'],
      ['day.options.second.label', 'option'],
    ])
    expect(textsOf({ ...form, contact: 'Secretaría, despacho 12' }).at(1)?.kind).toBe('description')
    expect(textsOf({ ...form, contact: 'Secretaría, despacho 12' }).at(2)?.kind).toBe('contact')
  })
})

describe('a form in another language', () => {
  const texts = {
    title: { text: 'Open days' },
    description: { text: 'Bring your ticket.', format: [{ from: 11, to: 17, italic: true }] },
    'day.options.first.label': {
      text: 'Saturday',
      format: [{ from: 0, to: 8, bold: true, link: 'https://example.org', size: 'large' as const }],
    },
  }

  test('what is translated takes the place of the original, with its own format', () => {
    const read = translated(inEnglish(texts), 'en')
    expect(read).toMatchObject({
      language: 'en',
      title: 'Open days',
      contact: 'jornadas@example.org',
      description: 'Bring your ticket.',
      format: { description: [{ from: 11, to: 17, italic: true }] },
    })
    expect(read).not.toHaveProperty('translations')
    const [question] = read.pages[0]!.blocks[0]!.questions
    expect(question).toEqual({
      id: 'day',
      type: 'choice',
      label: '¿Qué día?',
      options: [
        // Nothing that can be pressed goes inside what is pressed.
        { id: 'first', label: 'Saturday', format: { label: [{ from: 0, to: 8, bold: true }] } },
        { id: 'second', label: 'Domingo' },
      ],
    })
    expect(untranslatedIn(inEnglish(texts), 'en')).toEqual(['La visita', '¿Qué día?', 'Domingo'])
  })

  test('a translation without format does not keep the one of the original', () => {
    const read = translated(inEnglish({ description: { text: 'Bring your ticket.' } }), 'en')
    expect(read).not.toHaveProperty('format')
  })

  test('in its own language, or in one that it does not have, it is as it was written', () => {
    expect(translated(inEnglish(texts), 'es')).toEqual(form)
    expect(translated({ ...inEnglish(texts) }, 'fr').title).toBe('Jornadas')
    expect(untranslatedIn(inEnglish(texts), 'es')).toEqual([])
  })

  test('who answers only receives what is offered, and what is of the form', () => {
    const several: Form = {
      ...form,
      translations: {
        en: {
          offered: true,
          texts: { title: { text: 'Open days', from: 'Jornadas' }, 'gone.label': { text: 'x' } },
        },
        de: { texts: { title: { text: 'Tage' } } },
        ca: { offered: true, texts: {} },
      },
    }
    expect(languagesOf(several)).toEqual(['es', 'ca', 'en'])
    expect(asOffered(several).translations).toEqual({
      ca: { offered: true, texts: {} },
      en: { offered: true, texts: { title: { text: 'Open days' } } },
    })
    expect(asOffered(inEnglish(texts, false))).toEqual(form)
    expect(asOffered(form)).toEqual(form)
  })
})

describe('in a file', () => {
  test('the texts go as they are in the form, and it is read again', () => {
    const written = writeForm(
      inEnglish({
        'gone.label': { text: 'Old' },
        'day.label': { from: '¿Qué día?', text: 'Which day?' },
        title: { text: 'Open days' },
      }),
    )
    const texts = [...written.matchAll(/^ {8}"([^"]+)": \{$/gm)].map(([, key]) => key)
    expect(texts).toEqual(['title', 'day.label', 'gone.label'])
    expect(written.indexOf('"translations"')).toBeGreaterThan(written.indexOf('"pages"'))
    const read = readForm(JSON.parse(written))
    expect(read).toHaveProperty('form')
    expect(writeForm((read as { form: Form }).form)).toBe(written)
  })

  test('what is wrong is said with its place', () => {
    const wrong = {
      ...form,
      translations: { English: { texts: {} }, en: { texts: { title: { text: '' } } } },
    }
    const read = readForm(wrong) as { mistakes: { path: string; code: string }[] }
    expect(read.mistakes.map(({ path, code }) => `${path} ${code}`).toSorted()).toEqual([
      'translations.English unknown-property',
      'translations.en.texts.title.text wrong-value',
    ])
  })
})

describe('the languages', () => {
  test.each([
    ['es', 'castellano', 'Castellano'],
    ['en', 'inglés', 'English'],
    ['ca', 'catalán', 'Català'],
    ['ca-valencia', 'valenciano', 'Valencià'],
    ['eu', 'euskera', 'Euskara'],
    ['gl', 'gallego', 'Galego'],
    ['ar', 'árabe', 'العربية'],
  ])('%s is %s, and who speaks it says %s', (language, name, own) => {
    expect(languageName(language)).toBe(name)
    expect(ownLanguageName(language)).toBe(own)
  })

  test('the one of somebody is the first of its own that there is', () => {
    const languages = ['es', 'en', 'ca-valencia', 'pt']
    expect(languageFor(languages, ['en-US', 'es'])).toBe('en')
    expect(languageFor(languages, ['de', 'fr', 'pt-BR', 'en'])).toBe('pt')
    expect(languageFor(languages, ['ca-ES'])).toBe('ca-valencia')
    expect(languageFor(languages, ['de'])).toBe('es')
    expect(languageFor(languages, [])).toBe('es')
    // The exact one goes before a similar one.
    expect(languageFor(['es', 'pt', 'pt-BR'], ['pt-BR'])).toBe('pt-BR')
  })

  test('some of them are written from the right', () => {
    expect(['ar', 'he', 'fa-IR', 'es', 'zh-Hant'].map(directionOf)).toEqual([
      'rtl',
      'rtl',
      'rtl',
      'ltr',
      'ltr',
    ])
  })
})
