import { readFileSync } from 'node:fs'
import { checkAnswers, type Form, newQuestion, type Question, questionsOf, seenWith } from '@kaduforms/core'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { clearDraft, readDraft, saveDraft, secondsSinceBegun } from '../src/fill/draft.ts'
import { stepOf, wayOf } from '../src/fill/steps.ts'
import {
  isBlankRow,
  proposedIn,
  rowKey,
  rowsIn,
  type Schedule,
  scheduleIn,
  type Table,
  toValues,
  toWritten,
} from '../src/fill/written.ts'

const form = JSON.parse(
  readFileSync(new URL('../../../examples/material-audiovisual.json', import.meta.url), 'utf8'),
) as Form
const first = { name: 'Inés Robledo', email: 'ines@example.org', role: { option: 'student' } }
const second = {
  'activity-name': 'Muestra de cortos',
  people: '25',
  items: [{ option: 'camera' }],
  'off-campus': false,
  day: '2027-03-15',
  time: { option: 'morning' },
  desk: { option: 'central' },
}
const third = { accepted: [{ option: 'yes' }] }

const pick = (option: string) => ({ option })

const people = (written: string) => toValues(form, { people: written }).people

describe('from what is written to an answer', () => {
  test.each([
    ['25', 25],
    [' 25 ', 25],
    ['2,5', 2.5],
    ['2.5', 2.5],
    ['-3', -3],
    ['', ''],
    ['25 o 30', '25 o 30'],
    ['1e3', '1e3'],
    // The thousands, with a dot or with a space.
    ['1.000', 1000],
    ['-12.500', -12_500],
    ['1 500', 1500],
    ['1\u00a0234\u00a0567', 1_234_567],
    ['1.234,5', 1234.5],
    ['0.125', 0.125],
    ['1,250', 1.25],
    // Nobody knows what they are.
    ['1.23.456', '1.23.456'],
    ['1.234 567', '1.234 567'],
    ['1,234.5', '1,234.5'],
  ])('a number written as %j is %j', (written, value) => {
    expect(people(written)).toBe(value)
  })

  test('where three decimals are accepted, a dot can be for them', () => {
    const weighed = structuredClone(form)
    for (const question of questionsOf(weighed.pages)) if (question.type === 'number') question.decimals = 3
    const weight = (written: string) => toValues(weighed, { people: written }).people
    expect(weight('1.125')).toBe(1.125)
    expect(weight('1.125,5')).toBe(1125.5)
    expect(weight('1.250.000')).toBe(1_250_000)
  })

  test('its unit can be written also', () => {
    const paid = structuredClone(form)
    for (const question of questionsOf(paid.pages)) if (question.type === 'number') question.unit = 'Horas'
    const paidWith = (written: string) => toValues(paid, { people: written }).people
    expect(['1.500 horas', '3horas', '3', '3 h', 'horas'].map(paidWith)).toEqual([1500, 3, 3, '3 h', ''])
  })

  test('the rest is as it is, and what is not of the form is left out', () => {
    expect(toValues(form, { ...first, 'old-question': 'x' })).toEqual(first)
    expect(checkAnswers(form, toValues(form, { ...first, ...second, ...third })).problems).toEqual([])
  })
})

describe('from what was answered to what is written', () => {
  const { answers } = checkAnswers(form, toValues(form, { ...first, ...second, ...third }))

  test('it is the same thing, also the numbers', () => {
    expect(toWritten(form, answers)).toEqual({ ...first, ...second, ...third })
    expect(toWritten(form, { people: 2 }).people).toBe('2')
  })

  test('what can no longer be answered is left out, and the rest is there', () => {
    const later = structuredClone(form)
    for (const question of later.pages.flatMap(({ blocks }) => blocks.flatMap(({ questions }) => questions)))
      if (question.id === 'items' && 'options' in question)
        question.options = question.options.filter(({ id }) => id !== 'camera')
    const { items, ...rest } = { ...first, ...second, ...third }
    expect(items).toBeDefined()
    expect(toWritten(later, { ...answers, 'old-question': 'x' })).toEqual(rest)
  })

  test.each([
    ['181.5', { decimals: 2, unit: '€' }, '181,50'],
    ['181.505', { decimals: 3, unit: '€' }, '181,505'],
    ['120', { decimals: 2, unit: '€' }, '120'],
    ['1.5', { decimals: 1, unit: 'horas' }, '1,5'],
    ['', {}, ''],
  ])('a proposal of %s with %o is %j', (formula, more, written) => {
    const question = { ...newQuestion('number'), ...more, calculation: { formula, canChange: true } }
    const proposed = structuredClone(form)
    proposed.pages[0]!.blocks[0]!.questions = [question as Question]
    expect(proposedIn(questionsOf(seenWith(proposed, {}).pages)[0]!)).toBe(written)
  })

  test('what was proposed is proposed again, unless somebody changed it', () => {
    const proposed = structuredClone(form)
    for (const question of questionsOf(proposed.pages))
      if (question.id === 'people')
        Object.assign(question, { calculation: { formula: '6 * 7', canChange: true } })
    expect(toWritten(proposed, { ...answers, people: 42 })).not.toHaveProperty('people')
    expect(toWritten(proposed, { ...answers, people: 40 })).toMatchObject({ people: '40' })
    // Nobody could change it then.
    for (const question of questionsOf(proposed.pages))
      if (question.id === 'people') Object.assign(question, { calculation: { formula: '6 * 7' } })
    expect(toValues(proposed, toWritten(proposed, { ...answers, people: 42 }))).toMatchObject({ people: 42 })
  })
})

test('a level comes back as it was chosen', () => {
  const survey: Form = {
    ...form,
    pages: [
      {
        id: 'page',
        title: '',
        blocks: [
          {
            id: 'block',
            questions: [
              { id: 'food', type: 'rating', label: '¿Qué tal?' },
              { id: 'again', type: 'nps', label: '¿Volverías?' },
            ],
          },
        ],
      },
    ],
  }
  const answers = { food: 4, again: 0 }
  expect(toValues(survey, answers)).toEqual(answers)
  expect(toValues(survey, toWritten(survey, answers))).toEqual(answers)
})

test('what the form no longer has is left out of a scale, and of an order', () => {
  const options = ['a', 'b'].map((id) => ({ id, label: id }))
  const survey = structuredClone(form)
  survey.pages = [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            {
              id: 'room',
              type: 'matrix',
              label: 'El aula',
              rows: [...options, { id: 'c', label: 'c' }],
              options,
            },
            { id: 'order', type: 'ranking', label: '¿Qué va antes?', options },
          ],
        },
      ],
    },
  ]
  const answers = { room: { a: 'b', c: 'a' }, order: ['b', 'a'] }
  expect(toValues(survey, toWritten(survey, answers))).toEqual(answers)
  const older = { room: { a: 'b', b: 'z', old: 'a' }, order: ['b', 'a', 'old'] }
  expect(toValues(survey, older)).toEqual({ room: { a: 'b' }, order: undefined })
  // Without a mark in any row, it is blank.
  expect(checkAnswers(survey, toValues(survey, { room: { old: 'a' } }))).toEqual({
    answers: {},
    problems: [],
  })
})

describe('the rows of a table', () => {
  const costs = {
    ...newQuestion('table'),
    id: 'costs',
    columns: [
      { id: 'what', type: 'text', label: 'Concepto' },
      { id: 'amount', type: 'number', label: 'Importe', decimals: 2, unit: '€' },
      { id: 'kind', type: 'choice', label: 'Tipo', options: [{ id: 'train', label: 'Tren' }] },
    ],
  } as Table
  const withTable = structuredClone(form)
  withTable.pages[0]!.blocks[0]!.questions.push(costs)

  test('there is always one to write in, and as many as are asked for', () => {
    expect(rowsIn(costs, undefined)).toEqual([{ [rowKey]: 1 }])
    const two = [
      { what: 'Tren', [rowKey]: 4 },
      { what: 'Hotel', [rowKey]: 2 },
    ]
    expect(rowsIn({ ...costs, minRows: 3 }, two)).toEqual([...two, { [rowKey]: 5 }])
  })

  test('are an answer without what is blank, and each one is still in its place', () => {
    expect(
      toValues(withTable, {
        costs: [
          { what: 'Tren', amount: '45,5 €', kind: { option: 'train' }, [rowKey]: 1 },
          { what: ' ', amount: '', [rowKey]: 2 },
          { amount: 'cien', [rowKey]: 3 },
        ],
      }).costs,
    ).toEqual([{ what: 'Tren', amount: 45.5, kind: { option: 'train' } }, {}, { amount: 'cien' }])
  })

  test('come back as they were written', () => {
    const answers = { costs: [{ what: 'Tren', amount: 45.5, kind: { option: 'train' } }, { amount: 3 }] }
    const written = toWritten(withTable, answers)
    expect(rowsIn(costs, written.costs)).toEqual([
      { what: 'Tren', amount: '45,5', kind: { option: 'train' }, [rowKey]: 1 },
      { amount: '3', [rowKey]: 2 },
    ])
    expect(toValues(withTable, written).costs).toEqual(answers.costs)
  })

  test('what was calculated is not written by anybody', () => {
    const tax = { id: 'tax', type: 'number', label: 'IVA', calculation: { formula: '{amount} * 21%' } }
    const taxed = { ...costs, columns: [...costs.columns, tax] } as Table
    const withTax = structuredClone(form)
    withTax.pages[0]!.blocks[0]!.questions.push(taxed)
    const written = toWritten(withTax, { costs: [{ amount: 100, tax: 21 }] })
    expect(toValues(withTax, written).costs).toEqual([{ amount: 100 }])
    expect(isBlankRow(taxed, { [rowKey]: 1, tax: '21' })).toBe(true)
  })
})

describe('the hours of each week', () => {
  const weeks: Schedule = { id: 'weeks', type: 'schedule', label: 'Cuándo' }
  const withWeeks = structuredClone(form)
  withWeeks.pages[0]!.blocks[0]!.questions.push(weeks)

  test('nothing is written yet', () => {
    expect(scheduleIn(undefined)).toEqual({ from: '', to: '', slots: [] })
    const written = { from: '', to: '', slots: [{ [rowKey]: 1 }] }
    const { answers, problems } = checkAnswers(withWeeks, toValues(withWeeks, { weeks: written }))
    expect(answers.weeks).toBeUndefined()
    expect(problems.filter(({ question }) => question === 'weeks')).toEqual([])
  })

  test('are an answer with the number of each day, and come back as they were written', () => {
    const written = {
      from: '2027-02-01',
      to: '2027-05-28',
      slots: [
        { day: { option: '1' }, start: '10:00', end: '12:00', [rowKey]: 1 },
        // It is being written.
        { start: '16:00', [rowKey]: 3 },
      ],
    }
    const answer = {
      from: '2027-02-01',
      to: '2027-05-28',
      slots: [
        { day: 1, start: '10:00', end: '12:00' },
        { start: '16:00', end: '' },
      ],
    }
    expect(toValues(withWeeks, { weeks: written }).weeks).toEqual(answer)
    expect(scheduleIn(written)).toEqual(written)
    const whole = { ...answer, slots: answer.slots.slice(0, 1) }
    expect(scheduleIn(toWritten(withWeeks, { weeks: whole }).weeks)).toEqual({
      ...written,
      slots: written.slots.slice(0, 1),
    })
  })
})

describe('the steps', () => {
  test('one cannot go further than the first page with something wrong', () => {
    expect(wayOf(form, {}).furthest).toBe(1)
    expect(wayOf(form, first).furthest).toBe(2)
    expect(wayOf(form, { ...first, ...third }).furthest).toBe(2)
    expect(wayOf(form, { ...first, ...second }).furthest).toBe(3)
    expect(wayOf(form, { ...first, ...second, ...third }).furthest).toBe(4)
  })

  test('with only one page, there is nothing after it', () => {
    const short = { ...form, pages: form.pages.slice(0, 1) }
    expect([wayOf(short, {}).furthest, wayOf(short, first).furthest]).toEqual([1, 1])
  })

  test.each([
    [null, 1],
    ['2', 2],
    ['4', 2],
    ['0', 1],
    ['-1', 1],
    ['1.5', 1],
    ['x', 1],
  ])('the address asks for %j, and the step is %i', (asked, step) => {
    expect(stepOf(asked, wayOf(form, first).furthest)).toBe(step)
  })
})

describe('the draft', () => {
  let store: Map<string, string>
  beforeEach(() => {
    store = new Map()
    globalThis.localStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    } as Storage
  })

  test('it is as it was left, and each form has its own', () => {
    const draft = saveDraft('one', { people: '25 o' }, 'the-key')
    expect(draft).toEqual({ written: { people: '25 o' }, savedAt: expect.any(Date), key: 'the-key' })
    expect(readDraft('one')).toEqual(draft)
    expect(readDraft('two')).toEqual({ written: {}, isUntouched: true })
    // After writing something, it is no longer the same submission.
    saveDraft('one', { people: '25' })
    expect(readDraft('one').key).toBeUndefined()
    clearDraft('one')
    expect(store.size).toBe(0)
  })

  test.each(['{', 'null', '[]', '{"written":3}', '{"written":{"a":"b"},"savedAt":"yesterday"}'])(
    'something that is not a draft is a blank form: %s',
    (content) => {
      saveDraft('one', {})
      store.set([...store.keys()][0]!, content)
      expect(readDraft('one')).toEqual({ written: {}, isUntouched: true })
    },
  )

  test('since when it is being answered, also if it is left and opened again', () => {
    vi.useFakeTimers({ now: new Date('2027-03-15T10:00:00Z') })
    readDraft('one')
    vi.advanceTimersByTime(60_000)
    saveDraft('one', { people: '25' })
    vi.advanceTimersByTime(30_000)
    readDraft('one')
    expect(secondsSinceBegun('one')).toBe(90)
    // All is erased, or it is another one.
    clearDraft('one')
    readDraft('one')
    expect(secondsSinceBegun('one')).toBe(0)
    // Somebody has moved the clock, or it was being answered before this was known.
    expect(secondsSinceBegun('one', 0)).toBeUndefined()
    store.set('kaduforms.draft.one', '{"written":{"a":"b"},"savedAt":"2027-03-14T10:00:00Z"}')
    expect(readDraft('one').isUntouched).toBeUndefined()
    expect(secondsSinceBegun('one')).toBeUndefined()
    vi.useRealTimers()
  })

  test('a browser that saves nothing does not break the form, and it is known', () => {
    globalThis.localStorage = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('full')
      },
      removeItem: () => {
        throw new Error('denied')
      },
    } as unknown as Storage
    expect(readDraft('one')).toEqual({ written: {}, isUntouched: true })
    expect(saveDraft('one', { a: 'b' }).savedAt).toBeUndefined()
    expect(() => clearDraft('one')).not.toThrow()
  })
})

describe('an option that is only offered with an answer to another question', () => {
  const booking = structuredClone(form)
  booking.pages = booking.pages.slice(0, 1)
  booking.pages[0]!.blocks = [
    {
      id: 'room',
      questions: [
        {
          id: 'campus',
          type: 'choice',
          label: 'Campus',
          options: ['north', 'south'].map((id) => ({ id, label: id })),
        },
        {
          id: 'building',
          type: 'choice',
          label: 'Edificio',
          required: true,
          optionsBy: 'campus',
          options: [
            { id: 'online', label: 'En línea' },
            { id: 'lab', label: 'Laboratorio', onlyWith: ['north'] },
          ],
        },
      ],
    },
  ]
  const inLab = (campus: string) => {
    const written = { campus: pick(campus), building: pick('lab') }
    return toValues(wayOf(booking, written).form, written)
  }

  test('is blank if it is not there any more, and comes back with the answer', () => {
    expect(inLab('north')).toMatchObject({ building: pick('lab') })
    expect(checkAnswers(booking, inLab('north')).problems).toEqual([])
    expect(inLab('south').building).toBeNull()
    expect(checkAnswers(booking, inLab('south')).problems).toMatchObject([
      { question: 'building', code: 'missing' },
    ])
  })
})
