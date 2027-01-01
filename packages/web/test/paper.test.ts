import { type Condition, neededFor, newForm, type Question, wordLanguages } from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import { instructionsOf, isShort, linesOf } from '../src/paper/instructions.ts'
import { needsText } from '../src/paper/needs.ts'
import { loadPaperWords, paperWordsIn } from '../src/paper/words/load.ts'
import { loadWords, wordsIn } from '../src/words/load.ts'

const ask = (type: string, more: object = {}) => ({ id: 'q', type, label: 'Pregunta', ...more }) as Question
const options = (...labels: string[]) => ({ options: labels.map((label) => ({ id: label, label })) })
const said = (type: string, more: object = {}) =>
  instructionsOf(ask(type, more), 7, paperWordsIn('es'), wordsIn('es')).join(' ')

describe('what a screen would not let anybody do', () => {
  const days = options('Lunes', 'Martes', 'Jueves', 'Viernes')

  test.each([
    [{}, ''],
    [{ minChoices: 1 }, ''],
    [{ minChoices: 2 }, 'Marca 2 como mínimo.'],
    [{ maxChoices: 3 }, 'Marca 3 como mucho.'],
    [{ minChoices: 1, maxChoices: 1 }, 'Marca 1 como mucho.'],
    [{ minChoices: 2, maxChoices: 3 }, 'Marca entre 2 y 3.'],
    [{ minChoices: 2, maxChoices: 2 }, 'Marca 2.'],
    // There are no more to mark.
    [{ maxChoices: 4 }, ''],
    [{ minChoices: 2, maxChoices: 9 }, 'Marca 2 como mínimo.'],
    [{ minChoices: 4, maxChoices: 9 }, 'Marca 4.'],
  ])('how many to choose: %j', (limits, sentence) => {
    expect(said('choices', { ...days, ...limits })).toBe(sentence)
  })

  test('the ones that cannot go with another one', () => {
    const none = { id: 'none', label: 'Ninguna de las anteriores', above: 'none' }
    expect(said('choices', { options: [...days.options, none], maxChoices: 4 })).toBe(
      'Si marcas «Ninguna de las anteriores», no marques más.',
    )
  })

  test('a number and a day', () => {
    expect(said('number')).toBe('')
    expect(said('number', { min: 1, max: 6 })).toBe('Un número del 1 al 6.')
    expect(said('number', { min: 18, decimals: 1 })).toBe('Un número, 18 o más. Con 1 decimal como mucho.')
    expect(said('number', { max: 12_000.5 })).toBe('Un número, 12.000,5 o menos.')
    expect(said('number', { min: 1, max: 6, unit: 'km' })).toBe('Un número del 1\u00a0km al 6\u00a0km.')
    expect(said('time', { min: '09:00', max: '18:30' })).toBe('De 09:00 a 18:30.')
    expect(said('time', { min: '09:00' })).toBe('09:00 o más tarde.')
    expect(said('time', { max: '18:30' })).toBe('18:30 o más temprano.')
    expect(said('date', { min: '2027-03-01', max: '2027-04-30' })).toBe(
      'Del 1 de marzo de 2027 al 30 de abril de 2027.',
    )
    expect(said('date', { min: '2027-03-01' })).toBe('El 1 de marzo de 2027 o después.')
    expect(said('date', { max: '2027-04-30' })).toBe('El 30 de abril de 2027 o antes.')
  })

  test('what is put in order, and what is attached', () => {
    expect(said('ranking', options('A'))).toBe('')
    expect(said('ranking', options('A', 'B'))).toBe('Escribe un 1 en la primera y un 2 en la segunda.')
    expect(said('ranking', days)).toBe('Escribe un 1 en la primera, un 2 en la segunda, y así hasta el 4.')
    expect(said('file')).toBe('Adjúntalo a estas hojas y escribe en él «Pregunta 7».')
    expect(said('file', { maxFiles: 3 })).toContain('3 como mucho, y escribe en cada uno «Pregunta 7».')
  })

  test('in the language of the form', async () => {
    await Promise.all([loadWords('eu'), loadPaperWords('eu')])
    expect(instructionsOf(ask('date', { min: '2027-03-01' }), 7, paperWordsIn('eu'), wordsIn('eu')))
      .toMatchInlineSnapshot(`
      [
        "Data hau edo geroagokoa: 2027ko martxoaren 1a.",
      ]
    `)
  })
})

describe('what has been answered before', () => {
  const form = newForm('Prueba')
  form.pages[0]!.blocks[0]!.questions = [
    ask('choice', { ...options('A', 'B'), id: 'one' }),
    ask('number', { id: 'cost', unit: '€' }),
    ask('date', { id: 'day' }),
    ask('time', { id: 'hour' }),
  ]
  const cases: Condition[] = [
    { question: 'one', answers: ['A', 'B'] },
    { question: 'cost', min: 300 },
    { question: 'cost', max: 300 },
    { question: 'cost', min: 20, max: 30 },
    { question: 'cost', min: 20, max: 20 },
    { question: 'day', min: '2027-03-01' },
    { question: 'day', max: '2027-03-01' },
    { question: 'day', min: '2027-03-01', max: '2027-04-30' },
    { question: 'hour', min: '09:30' },
    { question: 'hour', max: '09:30' },
    { question: 'hour', min: '09:30', max: '14:00' },
    { question: 'one', answered: true },
    {
      all: [
        { question: 'one', answers: ['A'] },
        { question: 'cost', answered: false },
      ],
    },
    {
      any: [
        { question: 'one', answers: ['A'] },
        { question: 'cost', min: 300 },
      ],
    },
  ]

  test.each(wordLanguages)('is said in %s', async (language) => {
    await Promise.all([loadWords(language), loadPaperWords(language)])
    const [text, words] = [paperWordsIn(language), wordsIn(language)]
    const sentences = cases.map((condition) => {
      const { needed, isAnyEnough } = neededFor(form.pages, condition)!
      return text.onlyIf(needsText(needed, isAnyEnough, (_, id) => words.quoted(id), text, words))
    })
    expect(sentences).toMatchSnapshot()
  })
})

describe('the room to write', () => {
  test('is what the answer needs', () => {
    expect(linesOf(ask('text'))).toBe(1)
    expect(linesOf(ask('text', { multiline: true }))).toBe(5)
    expect(
      [50, 300, 10_000].map((maxLength) => linesOf(ask('text', { multiline: true, maxLength }))),
    ).toEqual([3, 5, 12])
  })

  test('the short ones go two in a line, if nothing else is in them', () => {
    expect(
      ['number', 'date', 'yes-no', 'text', 'email', 'rating'].filter((type) => isShort(ask(type))),
    ).toEqual(['number', 'date', 'yes-no'])
    expect(isShort(ask('text', { maxLength: 9 }))).toBe(true)
    expect(isShort(ask('number', { showIf: { question: 'other', answers: ['yes'] } }))).toBe(false)
    const formula = [{ from: 0, to: 8, math: 'x^2', ownLine: true }]
    expect(isShort(ask('number', { format: { label: formula } }))).toBe(false)
  })
})
