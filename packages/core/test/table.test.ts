import { describe, expect, test } from 'vitest'
import {
  answerLines,
  cellProblemText,
  cellsOf,
  change,
  checkAnswer,
  compareForms,
  type Form,
  isOfSomebody,
  isToBeShown,
  merge,
  newQuestion,
  problemText,
  type Question,
  readForm,
  reviewForm,
  rowNameOf,
  type TableColumn,
  textsOf,
  translated,
  writeForm,
} from '../src/index.ts'

type Table = Extract<Question, { type: 'table' }>

const rows = (count: number) => Array.from({ length: count }, (_, index) => ({ what: `Gasto ${index}` }))
const columns: TableColumn[] = [
  { id: 'what', type: 'text', label: 'Concepto', required: true },
  { id: 'day', type: 'date', label: 'Fecha', max: '2027-12-31' },
  { id: 'amount', type: 'number', label: 'Importe', decimals: 2, unit: '€', min: 0 },
  {
    id: 'kind',
    type: 'choice',
    label: 'Tipo',
    options: [
      { id: 'train', label: 'Tren' },
      { id: 'hotel', label: 'Hotel' },
    ],
  },
]
const costs: Table = { id: 'costs', type: 'table', label: 'Gastos', columns, rowName: 'gasto' }
const formWith = (question: Question): Form => ({
  schemaVersion: 1,
  language: 'es',
  title: 'Liquidación',
  pages: [{ id: 'page', title: 'Gastos', blocks: [{ id: 'block', questions: [question] }] }],
})

describe('the rows that somebody has written', () => {
  test('are kept one after another, each thing as its column says', () => {
    const { answer, problem } = checkAnswer(costs, [
      { what: '  Billete de ida ', day: '2027-03-15', amount: 45.5, kind: { option: 'train' } },
      { what: 'Cena' },
    ])
    expect(problem).toBeUndefined()
    expect(answer).toEqual([
      { what: 'Billete de ida', day: '2027-03-15', amount: 45.5, kind: { option: 'train' } },
      { what: 'Cena' },
    ])
  })

  test('the ones that are blank are not there', () => {
    expect(checkAnswer(costs, [{}, { what: ' ', amount: '' }, { what: 'Cena' }, {}]).answer).toEqual([
      { what: 'Cena' },
    ])
    expect(checkAnswer(costs, [{}, { what: '' }])).toEqual({})
    expect(checkAnswer({ ...costs, required: true }, [{}])).toEqual({ problem: { code: 'missing' } })
  })

  test('what is wrong says in which row and in which column, and the rest is still there', () => {
    const { answer, problem } = checkAnswer(costs, [
      { what: 'Cena', amount: -1 },
      {},
      { day: '2028-01-01', amount: 20 },
    ])
    expect(problem).toEqual({
      code: 'wrong-rows',
      cells: [
        { row: 0, column: 'amount', code: 'too-small', limit: 0 },
        { row: 2, column: 'what', code: 'missing' },
        { row: 2, column: 'day', code: 'too-late', limit: '2027-12-31' },
      ],
    })
    expect(answer).toEqual([{ what: 'Cena' }, { amount: 20 }])
  })

  test('a row with only something wrong is not blank', () => {
    expect(checkAnswer(costs, [{ amount: 'mucho' }])).toEqual({
      problem: {
        code: 'wrong-rows',
        cells: [
          { row: 0, column: 'what', code: 'missing' },
          { row: 0, column: 'amount', code: 'not-a-number' },
        ],
      },
    })
  })

  test('there can be a minimum, only for who uses it, and a maximum', () => {
    const few = { ...costs, minRows: 2, maxRows: 3 }
    expect(checkAnswer(few, [])).toEqual({})
    expect(checkAnswer(few, [...rows(1), {}])).toEqual({
      problem: { code: 'too-few-rows', limit: 2 },
      answer: rows(1),
    })
    expect(checkAnswer(few, rows(2)).problem).toBeUndefined()
    expect(checkAnswer(few, rows(4))).toEqual({
      problem: { code: 'too-many-rows', limit: 3 },
      answer: rows(3),
    })
    expect(checkAnswer(costs, rows(100)).problem).toBeUndefined()
    expect(checkAnswer(costs, rows(101)).problem).toEqual({ code: 'too-many-rows', limit: 100 })
  })

  test('what is not a table is not an answer', () => {
    for (const value of [
      'Cena',
      { what: 'Cena' },
      [['Cena']],
      [null],
      [{ who: 'Ana' }],
      [{ constructor: 1 }],
    ])
      expect(checkAnswer(costs, value)).toEqual({ problem: { code: 'wrong-kind' } })
    expect(checkAnswer(costs, [{ what: 'Cena', kind: { option: 'plane' } }]).problem?.cells).toEqual([
      { row: 0, column: 'kind', code: 'not-an-option' },
    ])
    expect(checkAnswer(costs, [{ what: 'a'.repeat(501) }]).problem?.cells).toEqual([
      { row: 0, column: 'what', code: 'too-long', limit: 500 },
    ])
  })
})

describe('what is read', () => {
  const answer = checkAnswer(costs, [
    { what: 'Billete', day: '2027-03-15', amount: 45.5, kind: { option: 'train' } },
    { what: 'Cena', amount: 20 },
  ]).answer!

  test('each row is a line, with the names of its columns', () => {
    expect(answerLines(costs, answer)).toEqual([
      'Concepto: Billete · Fecha: 15/03/2027 · Importe: 45,50\u00a0€ · Tipo: Tren',
      'Concepto: Cena · Importe: 20\u00a0€',
    ])
    expect(cellsOf(costs, answer)).toEqual([
      'Concepto: Billete · Fecha: 15/03/2027 · Importe: 45,50\u00a0€ · Tipo: Tren; Concepto: Cena · Importe: 20\u00a0€',
    ])
  })

  test('each thing that is wrong has its words, and the table says how many there are', () => {
    const { problem } = checkAnswer(costs, [{ amount: -1 }])
    expect(problemText(problem!, costs)).toBe('Hay 2 casillas por corregir.')
    expect(
      problem!.cells!.map((cell) =>
        cellProblemText(
          cell,
          columns.find(({ id }) => id === cell.column)!,
        ),
      ),
    ).toEqual(['Falta rellenarlo.', 'El mínimo es 0\u00a0€.'])
    expect(problemText({ code: 'too-few-rows', limit: 2 }, costs)).toBe('Rellena al menos 2 filas.')
  })

  test('each row has a name, or it is a row', () => {
    expect(rowNameOf(costs)).toBe('gasto')
    expect(rowNameOf({ rowName: ' ' })).toBe('fila')
    expect(rowNameOf({}, 'en')).toBe('row')
  })

  test('what they say together is for nobody else, and it can be of somebody', () => {
    expect(isToBeShown(costs)).toBe(false)
    expect(isOfSomebody(costs)).toBe(false)
    const people: Table = { ...costs, columns: [...columns, { id: 'mail', type: 'email', label: 'Correo' }] }
    expect(isOfSomebody(people)).toBe(true)
  })
})

const mistakesOf = (question: unknown) => {
  const read = readForm(formWith(question as Question))
  return 'mistakes' in read
    ? read.mistakes.map(({ path, code }) => [path.replace(/^.*questions\[0\]\./, ''), code])
    : []
}

describe('how it is written', () => {
  test('each column is checked with its type', () => {
    expect(mistakesOf(costs)).toEqual([])
    expect(
      mistakesOf({
        ...costs,
        columns: [
          { id: 'what', type: 'text', label: 'Concepto', decimals: 2 },
          { id: 'score', type: 'rating', label: 'Nota' },
          { id: 'day', type: 'date', label: 'Fecha', min: 'hoy' },
          { id: 'none', label: 'Nada' },
          { id: 'kind', type: 'choice', label: 'Tipo' },
        ],
      }),
    ).toEqual([
      ['columns[0].decimals', 'unknown-property'],
      ['columns[1].type', 'unknown-column'],
      ['columns[2].min', 'wrong-value'],
      ['columns[3].type', 'missing-property'],
      ['columns[4].options', 'missing-property'],
    ])
    expect(mistakesOf({ ...costs, columns: 'dos' })).toEqual([['columns', 'wrong-value']])
    expect(mistakesOf({ ...costs, maxRows: 101 })).toEqual([['maxRows', 'above-maximum']])
  })

  test('two columns, or two options of one, cannot have the same identifier', () => {
    const option = { id: 'same', label: 'Tren' }
    expect(mistakesOf({ ...costs, columns: [columns[0], { ...columns[1], id: 'what' }] })).toEqual([
      ['columns[1].id', 'repeated-id'],
    ])
    expect(
      mistakesOf({
        ...costs,
        columns: [
          { id: 'kind', type: 'choice', label: 'Tipo', options: [option, { ...option, label: 'Bus' }] },
        ],
      }),
    ).toEqual([['columns[0].options[1].id', 'repeated-id']])
  })

  test('a new one can be answered as it is, and a blank column cannot be published', () => {
    const fresh = { ...newQuestion('table'), label: 'Gastos' } as Table
    expect(reviewForm(formWith(fresh))).toEqual([])
    const wrong = (changes: Partial<Table>) =>
      reviewForm(formWith({ ...costs, ...changes })).map(({ path, code }) => [
        path.replace(/^.*questions\[0\]\./, ''),
        code,
      ])
    expect(wrong({ columns: [] })).toEqual([['columns', 'no-columns']])
    expect(
      wrong({
        columns: [
          { id: 'one', type: 'text', label: 'Concepto' },
          { id: 'two', type: 'number', label: ' concepto', min: 5, max: 2 },
          { id: 'three', type: 'choice', label: '', options: [] },
        ],
        minRows: 4,
        maxRows: 2,
      }),
    ).toEqual([
      ['columns[1].label', 'repeated-label'],
      ['columns[2].label', 'no-text'],
      ['columns[1].min', 'greater-than'],
      ['columns[2].options', 'no-options'],
      ['minRows', 'greater-than'],
    ])
    const many = Array.from({ length: 11 }, (_, index): TableColumn => ({
      id: `c${index}`,
      type: 'text',
      label: `${index}`,
    }))
    expect(wrong({ columns: many })).toEqual([['columns', 'too-many-columns']])
  })

  test('its properties are written in their order', () => {
    const [, , amount] = columns
    const shuffled = { unit: '€', label: 'Importe', decimals: 2, type: 'number', min: 0, id: 'amount' }
    expect(writeForm(formWith({ ...costs, columns: [shuffled as TableColumn] }))).toBe(
      writeForm(formWith({ ...costs, columns: [amount!] })),
    )
  })
})

describe('its texts', () => {
  const english = {
    'costs.rowName': { text: 'expense' },
    'costs.columns.what.label': { text: 'What for' },
    'costs.columns.amount.unit': { text: 'euros' },
    'costs.columns.kind.options.train.label': { text: 'Train' },
  }
  const form: Form = { ...formWith(costs), translations: { en: { offered: true, texts: english } } }

  test('the ones of its columns can be in other languages', () => {
    expect(
      textsOf(form)
        .filter(({ key }) => key.startsWith('costs.'))
        .map(({ key, kind }) => [key, kind]),
    ).toEqual([
      ['costs.label', 'question'],
      ['costs.columns.what.label', 'column'],
      ['costs.columns.day.label', 'column'],
      ['costs.columns.amount.label', 'column'],
      ['costs.columns.amount.unit', 'unit'],
      ['costs.columns.kind.label', 'column'],
      ['costs.columns.kind.options.train.label', 'option'],
      ['costs.columns.kind.options.hotel.label', 'option'],
      ['costs.rowName', 'rowName'],
    ])
    const [question] = translated(form, 'en').pages[0]!.blocks[0]!.questions as [Table]
    expect(question.rowName).toBe('expense')
    expect(question.columns.map(({ label }) => label)).toEqual(['What for', 'Fecha', 'Importe', 'Tipo'])
  })

  test('the ones of a column that goes away go with it', () => {
    const next = change(form, 'costs', { columns: columns.slice(0, 2) } as never)
    expect(Object.keys(next.translations!['en']!.texts)).toEqual([
      'costs.rowName',
      'costs.columns.what.label',
    ])
  })

  test('two people can change different columns at the same time', () => {
    const withColumns = (next: TableColumn[]) => formWith({ ...costs, columns: next })
    const [what, day, amount, kind] = columns as [TableColumn, TableColumn, TableColumn, TableColumn]
    const mine = withColumns([{ ...what, label: 'Qué es' }, day, amount, kind])
    const theirs = withColumns([what, { ...amount, label: 'Cuánto' } as TableColumn, kind])
    const { form: both, clashes } = merge(formWith(costs), mine, theirs)
    expect(clashes).toEqual([])
    const [question] = both.pages[0]!.blocks[0]!.questions as [Table]
    expect(question.columns.map(({ label }) => label)).toEqual(['Qué es', 'Cuánto', 'Tipo'])
  })

  test('another column is another thing to answer', () => {
    const { changed } = compareForms(formWith(costs), formWith({ ...costs, columns: columns.slice(1) }))
    expect(changed.map(({ different }) => different)).toEqual([['columns']])
  })
})
