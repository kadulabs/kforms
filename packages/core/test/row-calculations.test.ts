import { describe, expect, test } from 'vitest'
import {
  type Answers,
  checkAnswers,
  duplicate,
  type Form,
  type Mistake,
  onDay,
  type Question,
  questionsOf,
  readForm,
  reviewForm,
  seenWith,
  type TableColumn,
  usedToCalculate,
} from '../src/index.ts'

type Table = Extract<Question, { type: 'table' }>

const calculated = (id: string, formula: string, rest: object = {}) =>
  ({ id, type: 'number', label: id, decimals: 2, calculation: { formula }, ...rest }) as TableColumn
const columns: TableColumn[] = [
  { id: 'what', type: 'text', label: 'Motivo' },
  {
    id: 'transport',
    type: 'choice',
    label: 'Transporte',
    required: true,
    options: [
      { id: 'car', label: 'Coche' },
      { id: 'train', label: 'Tren' },
    ],
  },
  { id: 'distance', type: 'number', label: 'Kilómetros', min: 0 },
  calculated('amount', 'if({transport:car}, {distance} * {rate}, 0)', { max: 100 }),
  calculated('tax', '{amount} * 21%'),
]
const formWith = (table: Partial<Table>, ...after: Question[]): Form => ({
  schemaVersion: 1,
  language: 'es',
  title: 'Liquidación',
  pages: [
    {
      id: 'page',
      title: 'Viajes',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'rate', type: 'number', label: 'Precio por kilómetro', decimals: 2 },
            { id: 'trips', type: 'table', label: 'Viajes', columns, ...table },
            ...after,
          ],
        },
      ],
    },
  ],
})
const form = formWith({})
const [car, train] = [{ option: 'car' }, { option: 'train' }]
const tripsOf = (answers: Answers) => answers['trips'] as Record<string, unknown>[]
const said = (mistakes: Mistake[]) =>
  mistakes.map(({ path, code }) => [path.replace(/^.*\]\.columns/, 'columns'), code])
const pathsIn = (wrong: Form) => said(reviewForm(wrong))
/** With another column after the first one. */
function mistakesWith(column: object) {
  const other = { id: 'other', label: 'Otra', ...column } as TableColumn
  const read = readForm(formWith({ columns: [columns[0]!, other] }))
  return 'mistakes' in read ? said(read.mistakes) : []
}

describe('a column that is calculated', () => {
  test('has in each row what comes out with the ones that go before, and with other questions', () => {
    const { answers, problems } = checkAnswers(form, {
      rate: 0.26,
      trips: [
        { what: 'Reunión', transport: car, distance: 120 },
        { transport: train, distance: 500 },
      ],
    })
    expect(problems).toEqual([])
    expect(tripsOf(answers)).toEqual([
      { what: 'Reunión', transport: car, distance: 120, amount: 31.2, tax: 6.55 },
      { transport: train, distance: 500, amount: 0, tax: 0 },
    ])
  })

  test('nobody can say another thing', () => {
    const { answers } = checkAnswers(form, {
      rate: 0.5,
      trips: [{ transport: car, distance: 10, amount: 90, tax: 'mucho' }],
    })
    expect(tripsOf(answers)).toEqual([{ transport: car, distance: 10, amount: 5, tax: 1.05 }])
  })

  test('is blank while something is missing, and nobody has to answer it', () => {
    const { answers, problems } = checkAnswers(
      formWith({ columns: columns.with(3, { ...columns[3]!, required: true }) }),
      { trips: [{ transport: car, distance: 10 }] },
    )
    expect(problems).toEqual([])
    expect(tripsOf(answers)).toEqual([{ transport: car, distance: 10 }])
  })

  test('a row that nobody has used is still blank', () => {
    const always = formWith({ columns: [columns[0]!, calculated('amount', '40')] })
    const { answers } = checkAnswers(always, { trips: [{}, { what: 'Cena' }, { amount: 40 }, { what: ' ' }] })
    expect(tripsOf(answers)).toEqual([{ what: 'Cena', amount: 40 }])
    expect(checkAnswers(always, { trips: [{}] }).answers).toEqual({})
  })

  test('its limits are for who answers, in its row', () => {
    const { problems } = checkAnswers(form, {
      rate: 1,
      trips: [{ transport: car, distance: 100 }, {}, { transport: car, distance: 101 }],
    })
    expect(problems).toEqual([
      {
        question: 'trips',
        code: 'wrong-rows',
        cells: [{ row: 2, column: 'amount', code: 'too-big', limit: 100 }],
      },
    ])
  })

  test('can be added up, and other things can depend on that', () => {
    const total = { id: 'total', type: 'number', label: 'Total', decimals: 2 } as const
    const { answers } = checkAnswers(
      formWith({}, { ...total, calculation: { formula: 'sum({trips:amount})' } }),
      {
        rate: 0.5,
        trips: [
          { transport: car, distance: 10 },
          { transport: car, distance: 21 },
        ],
      },
    )
    expect(answers['total']).toBe(15.5)
  })

  test('with the day when it is answered, and then it does not change', () => {
    const byDay = formWith({
      columns: [
        { id: 'from', type: 'date', label: 'Desde' },
        calculated('days', 'daysBetween({from}, today())', { decimals: 0 }),
        calculated('double', '{days} * 2', { decimals: 0 }),
      ],
    })
    const given = { trips: [{ from: '2027-03-10' }] }
    const { answers } = checkAnswers(onDay(byDay, '2027-03-15'), given)
    expect(tripsOf(answers)).toEqual([{ from: '2027-03-10', days: 5, double: 10 }])
    // A month later, without the day.
    expect(checkAnswers(byDay, answers).answers).toEqual(answers)
    expect(tripsOf(checkAnswers(onDay(byDay, '2027-04-15'), answers).answers)[0]).toMatchObject({ days: 36 })
  })

  test('who answers reads each one in its row, also with blank rows between them', () => {
    const [, trips] = questionsOf(
      seenWith(form, { rate: 1, trips: [{}, { transport: car, distance: 7 }] }).pages,
    ) as [Question, Table]
    expect(trips.columns[3]).toMatchObject({ calculation: { results: [{}, { answer: 7 }] } })
  })
})

describe('how it is written', () => {
  test('only a number, a date, a time or a text can be calculated, and nobody can change it', () => {
    const calculation = { formula: '{what}' }
    for (const type of ['number', 'date', 'time', 'text'])
      expect(mistakesWith({ type, calculation }), type).toEqual([])
    expect(mistakesWith({ type: 'email', calculation })).toEqual([
      ['columns[1].calculation', 'unknown-property'],
    ])
    expect(mistakesWith({ type: 'text', calculation: { ...calculation, canChange: true } })).toEqual([
      ['columns[1].calculation.canChange', 'unknown-property'],
    ])
  })

  test.each([
    ['a column that goes after it', '{tax} * 2', 'source-not-before'],
    ['itself', '{amount} + 1', 'source-not-before'],
    ['its own table', 'sum({trips:distance})', 'source-not-before'],
    ['a question that goes after the table', '{later} + 1', 'source-not-before'],
    ['what is not there', '{gone} + 1', 'no-source'],
    ['an option that is not there', 'if({transport:plane}, 1, 0)', 'wrong-formula'],
    ['a text as if it was a number', '{what} * 2', 'wrong-formula'],
    ['another thing than its column', '{what}', 'wrong-formula'],
    ['nothing', ' ', 'no-formula'],
  ])('it cannot use %s', (_, formula, code) => {
    const wrong = formWith(
      { columns: columns.with(3, calculated('amount', formula)) },
      { id: 'later', type: 'number', label: 'Después' },
    )
    expect(pathsIn(wrong)).toEqual([['columns[3].calculation.formula', code]])
  })

  test('something has to be filled in', () => {
    expect(pathsIn(formWith({ columns: [calculated('amount', '{rate} * 2')] }))).toEqual([
      ['columns', 'only-calculated'],
    ])
    expect(reviewForm(form)).toEqual([])
  })

  test('with a column and a question that are called the same, it is the column', () => {
    const same = formWith({
      columns: [{ id: 'rate', type: 'number', label: 'Otro precio' }, calculated('amount', '{rate} * 2')],
    })
    expect(tripsOf(checkAnswers(same, { rate: 100, trips: [{ rate: 3 }] }).answers)).toEqual([
      { rate: 3, amount: 6 },
    ])
    expect(usedToCalculate(questionsOf(same.pages)[1]!)).toEqual([])
  })

  test('the copy of a page is calculated with its own questions, and with its own columns', () => {
    expect(usedToCalculate(questionsOf(form.pages)[1]!)).toEqual(['rate'])
    const [, , rate, trips] = questionsOf(duplicate(form, 'page').pages)
    expect(usedToCalculate(trips!)).toEqual([rate!.id])
    expect((trips as Table).columns[4]).toEqual(columns[4])
  })
})
