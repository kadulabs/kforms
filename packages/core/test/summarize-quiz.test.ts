import { describe, expect, test } from 'vitest'
import {
  type Answers,
  countHits,
  type Form,
  gatherAnswers,
  newForm,
  type Question,
  saidIn,
  type Score,
  scoreOf,
  summarizeScores,
} from '../src/index.ts'

// What all the scores of a questionnaire say together.

const formOf = (...questions: object[]): Form => {
  const form = { ...newForm('Seguridad'), quiz: true }
  form.pages[0]!.blocks[0]!.questions = questions as Question[]
  return form
}
const score = (points: number, of = 10): Score => ({ points, of })
const pending = { ...score(4, 9), pending: { questions: 1, points: 1 } }
const heights = (scores: Score[]) => summarizeScores(scores)!.groups.map(({ from, count }) => [from, count])

describe('the scores', () => {
  test('on average, the one in the middle, and how many there are of each', () => {
    const summary = summarizeScores([3.5, 7, 7.5, 7.99, 10].map((points) => score(points)))!
    expect(summary).toMatchObject({ most: 10, average: 7.198, median: 7.5, min: 3.5, max: 10 })
    expect(summary).not.toHaveProperty('isShare')
    expect(summary.groups).toHaveLength(11)
    expect(summary.groups.map(({ count }) => count)).toEqual([0, 0, 0, 1, 0, 0, 0, 3, 0, 0, 1])
    expect(summary.groups[7]).toEqual({ from: 7, to: 7.99, count: 3 })
    expect(summary.groups[10]).toEqual({ from: 10, to: 10, count: 1 })
  })

  test('the ones with something to be corrected do not count', () => {
    expect(summarizeScores([pending, score(8)])).toMatchObject({ average: 8, min: 8 })
    expect(summarizeScores([pending])).toBeUndefined()
    expect(summarizeScores([])).toBeUndefined()
  })

  test.each([
    [1, 11, 0.1],
    [3, 7, 0.5],
    [8, 9, 1],
    [12, 7, 2],
    [100, 11, 10],
    [1000, 11, 100],
  ])('of %s points, in %s columns', (most, columns, second) => {
    const groups = heights([score(0, most), score(most, most)])
    expect(groups).toHaveLength(columns)
    expect(groups[0]).toEqual([0, 1])
    expect(groups[1]).toEqual([second, 0])
    expect(groups.at(-1)).toEqual([most, 1])
  })

  test('with other questions for each one, they are percentages', () => {
    const summary = summarizeScores([score(3, 4), score(5, 10)])!
    expect(summary).toMatchObject({ isShare: true, most: 100, average: 62.5, max: 75 })
    expect(summary.groups[7]).toEqual({ from: 70, to: 79.99, count: 1 })
  })

  test('without points there is no score', () => {
    expect(summarizeScores([score(0, 0)])).toBeUndefined()
  })
})

describe('how many have each question right', () => {
  const one = { id: 'one', type: 'choice', label: 'Una', points: 1, answerKey: { right: ['a'] } }
  const options = [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ]
  const essay = { id: 'essay', type: 'text', label: 'Cuenta', multiline: true, points: 2 }
  const form = formOf({ ...one, options }, essay, { id: 'free', type: 'text', label: 'Libre' })
  const all = (...answers: Answers[]) => answers.map((each) => scoreOf(form, each))

  test('only of the ones with points, and without what is still to be corrected', () => {
    const scores = [
      ...all({ one: { option: 'a' }, essay: 'Agua' }, { one: { option: 'b' } }, {}),
      scoreOf(form, { one: { option: 'a' }, essay: 'Hielo' }, { essay: 1 }),
    ]
    expect(countHits([form], scores)).toEqual([
      { id: 'one', label: 'Una', right: 2, partly: 0, wrong: 1, blank: 1, pending: 0 },
      { id: 'essay', label: 'Cuenta', right: 0, partly: 1, wrong: 0, blank: 2, pending: 1 },
    ])
  })

  test('the ones of other versions go at the end, if somebody answered them', () => {
    const before = formOf(
      { ...one, options, label: 'Antes' },
      { ...one, options, id: 'gone', label: 'Quitada' },
    )
    expect(countHits([form, before], [scoreOf(before, { gone: { option: 'a' } })])).toMatchObject([
      { id: 'one', label: 'Una', blank: 1 },
      { id: 'essay' },
      { id: 'gone', isGone: true, right: 1 },
    ])
    expect(countHits([form, before], [])).toHaveLength(2)
  })
})

const said = (question: object, ...answers: (string | number)[]) =>
  saidIn(
    gatherAnswers(
      new Map([[1, formOf({ id: 'one', label: 'Una', points: 1, ...question })]]),
      answers.map((one) => ({ version: 1, answers: { one } })),
    )[0]!,
  )

describe('what people say in the ones that do not have options', () => {
  const sheet = { type: 'text', answerKey: { right: ['Ficha'] } }

  test('the ones that say the same, together, and the right ones first', () => {
    expect(said(sheet, 'hoja', 'Hoja.', 'hoja', 'FICHA', 'ficha', 'etiqueta')).toEqual({
      options: [
        { id: 'ficha', label: 'FICHA', count: 2, isRight: true },
        { id: 'hoja', label: 'hoja', count: 3 },
        { id: 'etiqueta', label: 'etiqueta', count: 1 },
      ],
      others: 0,
    })
  })

  test('also the numbers', () => {
    const acid = { type: 'number', decimals: 1, answerKey: { right: 4.2, margin: 0.1 } }
    expect(said(acid, 42, 4.1, 42, 4.3)!.options).toEqual([
      { id: '4.1', label: '4.1', count: 1, isRight: true },
      { id: '4.3', label: '4.3', count: 1, isRight: true },
      { id: '42', label: '42', count: 2 },
    ])
  })

  test('only some of them, and how many others there are', () => {
    const { options, others } = said(sheet, ...Array.from({ length: 20 }, (_, index) => `hoja ${index}`))!
    expect([options.length, others]).toEqual([8, 12])
  })

  test('not in the ones that a person corrects, nor in the ones without points', () => {
    expect(said({ type: 'text' }, 'Agua')).toBeUndefined()
    expect(said({ ...sheet, points: 0 }, 'Ficha')).toBeUndefined()
    expect(said({ type: 'yes-no', answerKey: { right: ['yes'] } })).toBeUndefined()
  })
})
