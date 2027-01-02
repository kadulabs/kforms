import { type Condition, neededFor, newForm, type Question, wordLanguages } from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import { instructionsOf, isShort, linesOf } from '../src/paper/instructions.ts'
import { needsText } from '../src/paper/needs.ts'
import { loadPaperWords, paperWordsIn } from '../src/paper/words/load.ts'
import { loadWords, wordsIn } from '../src/words/load.ts'

const ask = (type: string, more: object = {}) => ({ id: 'q', type, label: 'Pregunta', ...more }) as Question
const options = (...labels: string[]) => ({ options: labels.map((label) => ({ id: label, label })) })
const said = (type: string, more: object = {}) =>
  instructionsOf(ask(type, more), 7, () => 3, paperWordsIn('es'), wordsIn('es')).join(' ')
const than = (plus?: number) => ({ question: 'other', ...(plus !== undefined && { plus }) })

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

  test('what a text has to be like', () => {
    expect(said('text')).toBe('')
    expect(said('text', { pattern: { rule: 'digits' } })).toBe('Escribe sólo cifras.')
    expect(said('email', { pattern: { rule: 'ends', texts: ['@example.org', '@example.com'] } })).toBe(
      'Tiene que acabar en «@example.org» o «@example.com».',
    )
  })

  test('what is answered to another question', () => {
    expect(said('date', { min: than() })).toBe('Como pronto, el día de la 3.')
    expect(said('date', { min: than(1), max: '2027-04-30' })).toBe(
      'El 30 de abril de 2027 o antes. Como pronto, 1 día después del día de la 3.',
    )
    expect(said('date', { max: than(-15) })).toBe('Como tarde, 15 días antes del día de la 3.')
    expect(said('date', { min: { today: true, plus: 15 } })).toBe(
      'Como pronto, 15 días después del día en que rellenas esta hoja.',
    )
    expect(said('date', { max: { today: true } })).toBe('Como tarde, el día en que rellenas esta hoja.')
    expect(said('time', { min: than(30) })).toBe('Como pronto, 30 minutos después de la hora de la 3.')
    expect(said('time', { max: than() })).toBe('Como tarde, la hora de la 3.')
    expect(said('number', { min: 0, max: than() })).toBe(
      'Un número, 0 o más. Como máximo, lo que pongas en la 3.',
    )
  })

  test('what is calculated can be left blank, whatever it is', () => {
    const calculation = { formula: '{other} * 2' }
    expect(said('number', { calculation, max: 100, unit: '€' })).toBe(
      'Se calcula con lo demás: la puedes dejar en blanco.',
    )
    // If another thing can be written, also how.
    expect(said('number', { calculation: { ...calculation, canChange: true }, max: 100, unit: '€' })).toBe(
      'Un número, 100\u00a0€ o menos. Si la dejas en blanco, se calcula con lo demás.',
    )
  })

  test('how many rows, and what is written in the ones of a table', () => {
    const kind = { id: 'kind', type: 'choice', label: 'Tipo', ...options('Tren', 'Hotel') }
    const name = { id: 'name', type: 'text', label: 'Nombre' }
    const another = 'Si te faltan filas, sigue en otra hoja.'
    expect(said('table', { columns: [name] })).toBe(another)
    expect(said('table', { columns: [name], maxRows: 4 })).toBe('Rellena 4 filas como mucho.')
    expect(said('table', { columns: [name, kind], minRows: 2, maxRows: 30 })).toBe(
      `Rellena entre 2 y 30 filas. En «Tipo», escribe Tren u Hotel. ${another}`,
    )
    const [half, double] = ['Mitad', 'Doble'].map((label, index) => ({
      id: `result-${index}`,
      type: 'number',
      label,
      calculation: { formula: '1' },
    }))
    expect(said('table', { columns: [name, half, double] })).toBe(
      `Esto se calcula con lo demás, y lo puedes dejar en blanco: «Mitad» y «Doble». ${another}`,
    )
  })

  test('which days and hours, and when there is nothing', () => {
    expect(said('schedule')).toBe('Si te faltan filas, sigue en otra hoja.')
    const daysOff = [
      { id: 'one', label: 'Semana Santa', from: '2027-03-22', to: '2027-03-29' },
      { id: 'two', label: 'Día del Libro', from: '2027-04-23' },
    ]
    const limits = { min: { ...than(1) }, max: '2027-05-31', days: [1, 3], earliest: '09:00', daysOff }
    expect(said('schedule', limits)).toBe(
      'El 31 de mayo de 2027 o antes. Como pronto, 1 día después del día de la 3. En «Día», escribe lunes o miércoles. 09:00 o más tarde. No se cuentan: Semana Santa: 22 de marzo de 2027 – 29 de marzo de 2027; Día del Libro: 23 de abril de 2027. Si te faltan filas, sigue en otra hoja.',
    )
  })

  test('what is put in order, and what is attached', () => {
    expect(said('ranking', options('A'))).toBe('')
    expect(said('ranking', options('A', 'B'))).toBe('Escribe un 1 en la primera y un 2 en la segunda.')
    expect(said('ranking', days)).toBe('Escribe un 1 en la primera, un 2 en la segunda, y así hasta el 4.')
    expect(said('file')).toBe('Adjúntalo a estas hojas y escribe en él «Pregunta 7».')
    expect(said('file', { maxFiles: 3 })).toContain('3 como mucho, y escribe en cada uno «Pregunta 7».')
  })

  test.each([
    ['ca', 'Com a molt aviat, 2 dies després del dia de la 3.', 'Com a molt tard, l’hora de la 3.'],
    ['gl', 'Como moi cedo, 2 días despois do día da 3.', 'Como moi tarde, a hora da 3.'],
    ['eu', 'Goizenez: 3. galderako eguna baino 2 egun geroago.', 'Beranduenez: 3. galderako ordua.'],
    ['en', 'At the earliest, 2 days after the day in question 3.', 'At the latest, the time in question 3.'],
  ] as const)('what is answered to another question, in %s', async (language, day, hour) => {
    await Promise.all([loadWords(language), loadPaperWords(language)])
    const own = (question: Question) =>
      instructionsOf(question, 7, () => 3, paperWordsIn(language), wordsIn(language))
    expect(own(ask('date', { min: { question: 'other', plus: 2 } }))).toEqual([day])
    expect(own(ask('time', { max: { question: 'other' } }))).toEqual([hour])
  })

  test('in the language of the form', async () => {
    await Promise.all([loadWords('eu'), loadPaperWords('eu')])
    expect(instructionsOf(ask('date', { min: '2027-03-01' }), 7, () => 3, paperWordsIn('eu'), wordsIn('eu')))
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
    const { needed } = neededFor(form.pages, cases[0])!
    const needs = needsText(needed, false, (_, id) => words.quoted(id), text, words)
    expect([...sentences, text.requiredIf(needs), text.optionsIf(needs)]).toMatchSnapshot()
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
