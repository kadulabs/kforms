import { newForm, type WordLanguage, wordLanguages } from '@kaduforms/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { asTyped, asWritten, toValues } from '../src/fill/written.ts'
import { es as ofPaper } from '../src/paper/words/es.ts'
import { loadPaperWords, paperWordsIn } from '../src/paper/words/load.ts'
import { es as ofResults } from '../src/results/words/es.ts'
import { loadResultWords, resultWordsIn } from '../src/results/words/load.ts'
import { atTime, deadline, endsOf, longDate, shortDate, shortDeadline } from '../src/when.ts'
import { es } from '../src/words/es.ts'
import { loadWords, wordsIn } from '../src/words/load.ts'

/** All that is said, with its place. What has something inside is said with some examples. */
function said(value: unknown, place = ''): [string, string][] {
  if (typeof value === 'string') return [[place, value]]
  if (typeof value === 'function') {
    const examples = place.endsWith('ends')
      ? [
          [
            [1, 'low'],
            [5, 'high'],
          ],
        ]
      : place.includes('arrivals.questions')
        ? [[['A']], [['A', 'B', 'C']]]
        : place.endsWith('rows.name')
          ? [['gasto', 1]]
          : place.startsWith('.when.')
            ? []
            : place === '.month'
              ? [[new Date('2027-01-30')]]
              : [
                  [1, 1],
                  [2, 3],
                ]
    return examples.map((each, index) => [`${place}(${index})`, `${value(...each)}`])
  }
  return Object.entries(value as object).flatMap(([name, inside]) => said(inside, `${place}.${name}`))
}

/** The ones of who answers, the ones of who reads some results, and the ones of a form on paper. */
const sets = {
  answering: {
    es: said(es),
    read: async (language: WordLanguage) => {
      await loadWords(language)
      return said(wordsIn(language))
    },
  },
  results: {
    es: said(ofResults),
    read: async (language: WordLanguage) => {
      await loadResultWords(language)
      return said(resultWordsIn(language))
    },
  },
  paper: {
    es: said(ofPaper),
    read: async (language: WordLanguage) => {
      await loadPaperWords(language)
      return said(paperWordsIn(language))
    },
  },
}
const others = wordLanguages.filter((language) => language !== 'es')

const places = (all: [string, string][]) => all.map(([place]) => place).toSorted()

const january = (day: number) => new Date(2027, 0, day)

describe.each(others)('the words in %s', (language) => {
  const words = async () => {
    await loadWords(language)
    return wordsIn(language)
  }

  test.each([
    // In Basque the sign goes at the beginning of the sentence.
    ['answering', language === 'eu' ? ['.fill.requiredNoteStart'] : []],
    ['results', []],
    // The number of the sheet can be at the beginning or at the end.
    ['paper', language === 'eu' ? ['.sheet.0'] : ['.sheet.2']],
  ] as const)('are all there for %s, and none of them is blank', async (name, blank) => {
    const set = sets[name]
    const found = await set.read(language)
    expect(places(found)).toEqual(places(set.es))
    expect(places(found.filter(([, text]) => text.trim() === ''))).toEqual(blank)
  })

  test.each(['answering', 'results', 'paper'] as const)(
    'none of the long ones for %s has been left in Spanish',
    async (name) => {
      const inSpanish = new Map(sets[name].es)
      const same = (await sets[name].read(language)).filter(
        ([place, text]) => text.length > 24 && text === inSpanish.get(place),
      )
      expect(same).toEqual([])
    },
  )

  test('write the dates', async () => {
    const reader = await words()
    const now = new Date(2027, 0, 1, 9, 30)
    const dates = [new Date(2027, 0, 29, 1, 5), new Date(2030, 4, 11, 14, 0), new Date(2027, 0, 1, 14, 0)]
    expect({
      long: longDate(dates[1]!, reader),
      times: dates.map((date) => atTime(date, reader, now)),
      deadlines: dates.map((date) => deadline(date, reader, now)),
      ends: [
        endsOf(january(4), january(29), reader),
        endsOf(january(4), january(4), reader),
        endsOf(new Date(2026, 10, 3), january(29), reader),
      ],
      short: [
        new Date(2027, 0, 1, 8, 5),
        new Date(2026, 11, 31, 8, 5),
        january(4),
        new Date(2025, 11, 28),
      ].map((date) => shortDate(date, reader, now)),
      until: [dates[2]!, january(2), dates[0]!, dates[1]!].map((date) => shortDeadline(date, reader, now)),
      lasts: [reader.when.lasts(0, 1), reader.when.lasts(1, 0), reader.when.lasts(2, 30)],
    }).toMatchSnapshot()
  })
})

describe('a number', () => {
  const form = newForm('Números')
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'whole', type: 'number', label: '' },
    { id: 'part', type: 'number', label: '', decimals: 3 },
  ]
  const valueOf = (typed: string, sign: string, id = 'part') =>
    toValues(form, { [id]: asWritten(typed, sign) })[id]

  test.each([
    ['1,500', 1500],
    ['1.5', 1.5],
    ['1,234.5', 1234.5],
    ['1234.5', 1234.5],
    ['1.125', 1.125],
    ['1,234,567', 1_234_567],
    ['-3', -3],
  ])('%s in English is %d', (typed, value) => {
    expect(valueOf(typed, '.')).toBe(value)
    // It is seen as it has been typed.
    expect(asTyped(asWritten(typed, '.'), 3, '.')).toBe(typed)
  })

  test.each(['1.2.3', '1,23,456', 'three', '1.234,5'])('%s in English is not one', (typed) => {
    expect(valueOf(typed, '.')).toBeTypeOf('string')
    expect(asTyped(asWritten(typed, '.'), 3, '.')).toBe(typed)
  })

  test('is the same one if the language is changed after writing it', () => {
    // It was typed in Spanish.
    expect(asTyped('1.500', 0, '.')).toBe('1500')
    expect(asTyped('1.234,5', 1, '.')).toBe('1234.5')
    expect(asTyped('2,5', 1, '.')).toBe('2.5')
    // And now in English.
    expect(valueOf('1,500', '.', 'whole')).toBe(1500)
    expect(toValues(form, { whole: asWritten('1,500', '.') })).toEqual({ whole: 1500 })
    expect(asTyped(asWritten('2.5', '.'), 1, ',')).toBe('2,5')
  })
})

/** As when the page is opened again. */
const load = async () => {
  vi.resetModules()
  return import('../src/words/choice.ts')
}

describe('the language of who reads', () => {
  const form = {
    ...newForm('Jornadas'),
    translations: {
      en: { offered: true, texts: { title: { text: 'Open days' } } },
      ca: { offered: true, texts: {} },
      fr: { texts: {} },
    },
  }
  const kept = new Map<string, string>()
  beforeEach(() => {
    kept.clear()
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => kept.get(name) ?? null,
      setItem: (name: string, value: string) => void kept.set(name, value),
    })
    vi.stubGlobal('navigator', { languages: ['de', 'en-US', 'es'] })
  })
  afterEach(() => vi.unstubAllGlobals())

  test('is the first one of its browser that the form has', async () => {
    const { languageOf, languageToSend } = await load()
    expect(languageOf(form)).toBe('en')
    expect(languageToSend(form)).toBe('en')
    // A form that only has one does not need to say it.
    expect(languageOf(newForm('Jornadas'))).toBe('es')
    expect(languageToSend(newForm('Jornadas'))).toBeUndefined()
  })

  test('is the one in which it answered, and before that, the one that it has chosen', async () => {
    const { chooseLanguage, languageOf } = await load()
    expect(languageOf(form, { before: 'ca' })).toBe('ca')
    await chooseLanguage(form, 'es', false)
    expect(languageOf(form, { before: 'ca' })).toBe('es')
    // Also the next time, and in the other forms.
    expect((await load()).languageOf(form)).toBe('es')
  })

  test('can come in the address, that then no longer has it', async () => {
    const { languageOf, takeLanguage } = await load()
    takeLanguage({ url: 'https://forms.example.org/jornadas?step=2' })
    let thrown: unknown
    try {
      takeLanguage({ url: 'https://forms.example.org/jornadas?lang=ca&step=2' })
    } catch (error) {
      thrown = error
    }
    expect((thrown as Response).headers.get('location')).toBe('/jornadas?step=2')
    expect(languageOf(form)).toBe('ca')
  })

  test('to try a form, it begins as it was written, and what is chosen is forgotten', async () => {
    const { chooseLanguage, languageOf } = await load()
    expect(languageOf(form, { isTrial: true })).toBe('es')
    await chooseLanguage(form, 'ca', true)
    expect(languageOf(form, { isTrial: true })).toBe('ca')
    expect(languageOf(form)).toBe('en')
    expect(kept.size).toBe(0)
  })

  test('without a place to keep it, it is for that page', async () => {
    vi.stubGlobal('localStorage', undefined)
    const { chooseLanguage, languageOf } = await load()
    await chooseLanguage(form, 'ca', false)
    expect(languageOf(form)).toBe('ca')
  })
})
