import { describe, expect, test } from 'vitest'
import {
  type Answers,
  type Form,
  gatherAnswers,
  newForm,
  type Question,
  summaryOf,
  writtenIn,
} from '../src/index.ts'

const formOf = (...questions: Question[]): Form => {
  const form = newForm('Encuesta')
  form.pages[0]!.blocks[0]!.questions = questions
  return form
}
/** Of the last version. */
const given = (...all: Answers[]) => all.map((answers) => ({ version: 1, answers }))
const summary = (question: Question, ...answers: unknown[]) =>
  summaryOf(
    gatherAnswers(
      new Map([[1, formOf(question)]]),
      given(...answers.map((answer) => ({ [question.id]: answer }) as Answers)),
    )[0]!,
  )

const options = [
  { id: 'yes', label: 'Sí' },
  { id: 'no', label: 'No' },
  { id: 'other', label: 'Otro', asksWhich: true },
]
const fruit: Question = { id: 'fruit', type: 'choice', label: '¿Más fruta?', options }

const file = (size: number) => ({ id: crypto.randomUUID(), name: 'a.pdf', size })
/** From the last one to the first one. */
const versions = (...forms: Form[]) =>
  new Map(forms.map((form, index) => [forms.length - index, form] as const))
const rating = (levels: number): Question => ({ id: 'food', type: 'rating', label: 'La comida', levels })

describe('what the answers to a question say together', () => {
  test('one option, and several', () => {
    const [yes, no, other] = [{ option: 'yes' }, { option: 'no' }, { option: 'other', text: 'A veces' }]
    expect(summary(fruit, yes, no, yes, other)).toEqual({
      kind: 'options',
      isSeveral: false,
      options: [
        { id: 'yes', label: 'Sí', count: 2 },
        { id: 'no', label: 'No', count: 1 },
        { id: 'other', label: 'Otro', count: 1 },
      ],
    })
    const several: Question = { ...fruit, type: 'choices' }
    expect(summary(several, [yes, no], [yes])).toMatchObject({
      isSeveral: true,
      options: [{ count: 2 }, { count: 1 }, { count: 0 }],
    })
  })

  test('yes or no', () => {
    expect(summary({ id: 'more', type: 'yes-no', label: '¿Más?' }, true, false, true)).toMatchObject({
      options: [
        { label: 'Sí', count: 2 },
        { label: 'No', count: 1 },
      ],
    })
  })

  test('a rating, and how much it is recommended', () => {
    expect(summary({ id: 'food', type: 'rating', label: 'La comida', levels: 3 }, 3, 2, 3)).toEqual({
      kind: 'levels',
      average: 8 / 3,
      levels: [
        { level: 1, count: 0 },
        { level: 2, count: 1 },
        { level: 3, count: 2 },
      ],
    })
    const nps: Question = { id: 'nps', type: 'nps', label: '¿Lo recomiendas?' }
    const found = summary(nps, 10, 9, 8, 7, 6, 0, 10, 9)
    expect(found).toMatchObject({ score: 25, promoters: 4, passives: 2, detractors: 2 })
    expect(found).toHaveProperty('levels.length', 11)
    expect(summary(nps, 0, 0)).toMatchObject({ score: -100 })
    expect(summary(nps, 10, 0)).toMatchObject({ score: 0 })
  })

  test('an order: first, the one that is liked the most', () => {
    const order: Question = {
      id: 'order',
      type: 'ranking',
      label: 'Ordénalos',
      options: ['a', 'b', 'c'].map((id) => ({ id, label: id.toUpperCase() })),
    }
    expect(summary(order, ['b', 'a', 'c'], ['b', 'c', 'a'], ['a', 'b', 'c'])).toEqual({
      kind: 'order',
      last: 3,
      options: [
        { id: 'b', label: 'B', count: 3, average: 4 / 3 },
        { id: 'a', label: 'A', count: 3, average: 2 },
        { id: 'c', label: 'C', count: 3, average: 8 / 3 },
      ],
    })
  })

  test('a scale: each row, with how many chose each option', () => {
    const scale: Question = {
      id: 'scale',
      type: 'matrix',
      label: 'Di si estás de acuerdo',
      rows: [
        { id: 'clear', label: 'Está claro' },
        { id: 'short', label: 'Es corto' },
      ],
      options: options.slice(0, 2),
    }
    expect(summary(scale, { clear: 'yes', short: 'no' }, { clear: 'yes' })).toEqual({
      kind: 'rows',
      options: [
        { id: 'yes', label: 'Sí', count: 2 },
        { id: 'no', label: 'No', count: 1 },
      ],
      rows: [
        { id: 'clear', label: 'Está claro', count: 2, counts: [2, 0] },
        { id: 'short', label: 'Es corto', count: 1, counts: [0, 1] },
      ],
    })
  })

  test('files, and what is only read one by one', () => {
    expect(summary({ id: 'cv', type: 'file', label: 'El CV' }, [file(10), file(20)], [file(5)])).toEqual({
      kind: 'files',
      files: 3,
      size: 35,
    })
    expect(summary({ id: 'why', type: 'text', label: '¿Por qué?' }, 'Porque sí')).toEqual({ kind: 'texts' })
  })

  test('nothing, if nobody has answered it', () => {
    expect(summary(fruit)).toBeUndefined()
  })
})

describe('numbers', () => {
  const people: Question = { id: 'people', type: 'number', label: '¿Cuántos sois?' }
  const groups = (...answers: number[]) => {
    const found = summary(people, ...answers)
    return found?.kind === 'numbers' ? found.groups.map(({ from, to, count }) => [from, to, count]) : []
  }

  test('its average, and the one in the middle', () => {
    expect(summary(people, 3, 1, 2, 10)).toMatchObject({ average: 4, median: 2.5, min: 1, max: 10 })
    expect(summary(people, 7)).toMatchObject({ average: 7, median: 7, min: 7, max: 7 })
    expect(summary(people, 0.1, 0.2)).toMatchObject({ average: 0.15, median: 0.15 })
  })

  test('one by one if there are only a few, also the ones that nobody has said', () => {
    expect(groups(2, 4, 4)).toEqual([
      [2, 2, 1],
      [3, 3, 0],
      [4, 4, 2],
    ])
    expect(groups(0.1, 0.3)).toEqual([
      [0.1, 0.1, 1],
      [0.2, 0.2, 0],
      [0.3, 0.3, 1],
    ])
  })

  test('if not, in groups as people would do', () => {
    expect(groups(18, 19, 25, 67)).toEqual([
      [15, 19, 2],
      [20, 24, 0],
      [25, 29, 1],
      [30, 34, 0],
      [35, 39, 0],
      [40, 44, 0],
      [45, 49, 0],
      [50, 54, 0],
      [55, 59, 0],
      [60, 64, 0],
      [65, 69, 1],
    ])
    expect(groups(0.5, 100)[0]).toEqual([0, 9.9, 1])
    expect(groups(-30, 30)[0]).toEqual([-30, -21, 1])
  })

  test('with any of them there are a few, and all are counted', () => {
    const some = [0, 1, 0.01, 12, 99, 100, 1234.56, 1e6, 1e15, 1e300, 1.7e308, -1, -0.5, -1.7e308]
    for (const one of some)
      for (const other of some) {
        const found = groups(one, other, other)
        expect(found.length).toBeLessThanOrEqual(12)
        expect(found.reduce((total, [, , count]) => total + count!, 0)).toBe(3)
        const { average, median } = summary(people, one, other) as { average: number; median: number }
        expect([average, median].every(Number.isFinite)).toBe(true)
      }
  })
})

describe('days', () => {
  const born: Question = { id: 'born', type: 'date', label: '¿Cuándo naciste?' }
  const groups = (...answers: string[]) => {
    const found = summary(born, ...answers)
    return found?.kind === 'days'
      ? { unit: found.unit, groups: found.groups.map(({ from, to, count }) => [from, to, count]) }
      : undefined
  }

  test('by days', () => {
    expect(groups('2027-03-02', '2027-02-28', '2027-02-28')).toEqual({
      unit: 'day',
      groups: [
        ['2027-02-28', '2027-02-28', 2],
        ['2027-03-01', '2027-03-01', 0],
        ['2027-03-02', '2027-03-02', 1],
      ],
    })
  })

  test('by weeks, that begin on Monday', () => {
    expect(groups('2026-12-31', '2027-01-04', '2027-01-17')).toEqual({
      unit: 'week',
      groups: [
        ['2026-12-28', '2027-01-03', 1],
        ['2027-01-04', '2027-01-10', 1],
        ['2027-01-11', '2027-01-17', 1],
      ],
    })
    expect(groups('1969-12-01', '1969-12-28', '1969-12-29')?.groups.map(([from]) => from)).toEqual([
      '1969-12-01',
      '1969-12-08',
      '1969-12-15',
      '1969-12-22',
      '1969-12-29',
    ])
    expect(groups('9999-12-01', '9999-12-31')?.groups.at(-1)).toEqual(['9999-12-27', '9999-12-31', 1])
  })

  test('by months', () => {
    const found = groups('2027-12-31', '2028-04-30')!
    expect(found.unit).toBe('month')
    expect(found.groups).toEqual([
      ['2027-12-01', '2027-12-31', 1],
      ['2028-01-01', '2028-01-31', 0],
      ['2028-02-01', '2028-02-29', 0],
      ['2028-03-01', '2028-03-31', 0],
      ['2028-04-01', '2028-04-30', 1],
    ])
  })

  test('by years, or by several', () => {
    expect(groups('2020-05-01', '2027-01-01')?.groups[0]).toEqual(['2020-01-01', '2020-12-31', 1])
    const all = groups('1948-05-01', '2009-01-01')!
    expect(all.unit).toBe('year')
    expect(all.groups[0]).toEqual(['1945-01-01', '1949-12-31', 1])
    expect(all.groups.at(-1)).toEqual(['2005-01-01', '2009-12-31', 1])
    expect(groups('1000-01-01', '9999-12-31')?.groups.at(-1)).toEqual(['9000-01-01', '9999-12-31', 1])
    expect(groups('9999-12-30', '9999-12-31')?.groups.at(-1)).toEqual(['9999-12-31', '9999-12-31', 1])
  })
})

describe('with several versions', () => {
  const before: Question = {
    ...fruit,
    label: '¿Fruta?',
    options: [
      { id: 'no', label: 'Nada' },
      { id: 'old', label: 'Quizá' },
      { id: 'unused', label: 'Nadie la eligió' },
    ],
  }

  test('it counts them all, with the options as they are now, and then the ones that are gone', () => {
    const [found] = gatherAnswers(versions(formOf(fruit), formOf(before)), [
      { version: 1, answers: { fruit: { option: 'old' } } },
      { version: 1, answers: { fruit: { option: 'no' } } },
      { version: 2, answers: { fruit: { option: 'no' } } },
    ])
    expect(found).toMatchObject({ isGone: false, question: { label: '¿Más fruta?' } })
    expect(summaryOf(found!)).toMatchObject({
      options: [
        { id: 'yes', count: 0 },
        { id: 'no', label: 'No', count: 2 },
        { id: 'other', count: 0 },
        { id: 'old', label: 'Quizá', count: 1, isGone: true },
      ],
    })
  })

  test('the ones that are gone are at the end, if somebody answered them', () => {
    const text: Question = { id: 'why', type: 'text', label: '¿Por qué?' }
    const nobody: Question = { id: 'nobody', type: 'text', label: 'Nada' }
    const found = gatherAnswers(versions(formOf(fruit), formOf(text, nobody, fruit)), [
      { version: 1, answers: { why: 'Porque sí' } },
    ])
    expect(found.map(({ question, isGone }) => [question.id, isGone])).toEqual([
      ['fruit', false],
      ['why', true],
    ])
  })

  test('what is answered in another way is not mixed', () => {
    const found = gatherAnswers(versions(formOf(rating(10)), formOf(rating(5)), formOf(rating(10))), [
      { version: 1, answers: { food: 10 } },
      { version: 2, answers: { food: 5 } },
      { version: 3, answers: { food: 8 } },
    ])
    expect(found.map((each) => [each.isGone, summaryOf(each)])).toMatchObject([
      [false, { average: 9 }],
      [true, { average: 5 }],
    ])
  })
})

test('what people write with their own words, and who', () => {
  const text: Question = { id: 'why', type: 'text', label: '¿Por qué?' }
  const several: Question = { ...fruit, id: 'several', type: 'choices' }
  const submissions = given(
    { why: 'Porque sí', fruit: { option: 'other', text: 'A veces' } },
    { fruit: { option: 'yes' }, several: [{ option: 'yes' }, { option: 'other', text: 'Peras' }] },
  )
  const all = gatherAnswers(new Map([[1, formOf(text, fruit, several)]]), submissions).map(writtenIn)
  expect(all).toEqual([
    [{ text: 'Porque sí', from: submissions[0] }],
    [{ text: 'A veces', from: submissions[0] }],
    [{ text: 'Peras', from: submissions[1] }],
  ])
})

describe('times', () => {
  const time: Question = { id: 'time', type: 'time', label: 'La hora' }
  const groups = (...answers: string[]) => {
    const found = summary(time, ...answers)
    return found?.kind === 'times' ? found.groups.map(({ from, to, count }) => [from, to, count]) : []
  }

  test('one by one, as they are rounded', () => {
    expect(summary(time, '10:30', '09:30', '10:30')).toEqual({
      kind: 'times',
      min: '09:30',
      max: '10:30',
      groups: [
        { from: '09:30', to: '09:30', count: 1 },
        { from: '10:00', to: '10:00', count: 0 },
        { from: '10:30', to: '10:30', count: 2 },
      ],
    })
    expect(groups('23:00')).toEqual([['23:00', '23:00', 1]])
    expect(groups('09:12', '09:14')).toEqual([
      ['09:12', '09:12', 1],
      ['09:13', '09:13', 0],
      ['09:14', '09:14', 1],
    ])
  })
  test('in groups, if they are many', () => {
    // From 09:00 to 13:00 there are nine half hours, and seventeen quarters.
    expect(groups('09:15', '13:00').slice(0, 2)).toEqual([
      ['09:00', '09:15', 1],
      ['09:30', '09:45', 0],
    ])
    expect(groups('09:01', '17:59').at(-1)).toEqual(['17:00', '17:59', 1])
    const allDay = groups('00:00', '23:59')
    expect(allDay).toHaveLength(12)
    expect(allDay.at(-1)).toEqual(['22:00', '23:59', 1])
  })
})
