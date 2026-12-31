import { describe, expect, test } from 'vitest'
import {
  type Form,
  formOfResults,
  type Hits,
  newForm,
  type Question,
  safeHitsOf,
  safeScoresOf,
  type SafeSummary,
  type Score,
  summarizeScores,
} from '../src/index.ts'

// What is told to anybody of a questionnaire does not say which score somebody has.

const finished = { complete: 12, pending: 0 }
const summaryOf = (...points: number[]) =>
  summarizeScores(points.map((each): Score => ({ points: each, of: 10 })))
const usual = [2, 3, 4, 5, 5, 5, 6, 6, 6, 8, 9, 10]

describe('the scores', () => {
  test('the first ones and the last ones are together, so that nobody is alone', () => {
    const safe = safeScoresOf(summaryOf(...usual), finished)!
    expect(safe).toMatchObject({ most: 10, median: 5.5, complete: 12 })
    expect(safe.groups).toEqual([
      { to: 4.99, count: 3 },
      { from: 5, to: 5.99, count: 3 },
      { from: 6, to: 6.99, count: 3 },
      { from: 7, to: 7.99, count: 'few' },
      { from: 8, count: 3 },
    ])
    // Neither the lowest one nor the highest one: each of them is of one person.
    expect(safe).not.toHaveProperty('min')
    expect(safe).not.toHaveProperty('max')
    expect(safe).not.toHaveProperty('average')
  })

  test('nothing if there are few, if some are not finished, or if all of them are the same', () => {
    expect(safeScoresOf(summaryOf(...usual), { complete: 9, pending: 0 })).toBeUndefined()
    expect(safeScoresOf(summaryOf(...usual), { complete: 12, pending: 1 })).toBeUndefined()
    expect(safeScoresOf(summaryOf(...usual.map(() => 5)), finished)).toBeUndefined()
    expect(safeScoresOf(undefined, finished)).toBeUndefined()
  })
})

const choice = {
  id: 'spill',
  type: 'choice',
  label: '¿Qué haces?',
  points: 1,
  options: [
    { id: 'tell', label: 'Avisar' },
    { id: 'water', label: 'Echar agua' },
  ],
  answerKey: { right: ['tell'], messages: { water: 'Salpica' }, explanation: 'Lo primero, avisar' },
} as Question
const hits = (right: number, wrong: number, pending = 0): Hits => ({
  id: 'spill',
  label: '¿Qué haces?',
  right,
  partly: 0,
  wrong,
  blank: 0,
  pending,
})
const told = (tell: number | 'kept', water: number | 'few'): SafeSummary => ({
  kind: 'options',
  isSeveral: false,
  options: [
    { id: 'tell', label: 'Avisar', count: tell },
    { id: 'water', label: 'Echar agua', count: water },
  ],
})

const numbers = (count: number): SafeSummary => ({
  kind: 'numbers',
  median: 4,
  groups: [
    { to: 4.99, count },
    { from: 5, count: 5 },
  ],
})

describe('how many people have a question right', () => {
  test('it is told if there are enough on both sides', () => {
    expect(safeHitsOf(hits(20, 4), choice, told(20, 4))).toEqual({
      id: 'spill',
      label: '¿Qué haces?',
      answered: 24,
      right: 20,
    })
    expect(safeHitsOf(hits(2, 22), choice, undefined)?.right).toBe('few')
    // All of them have it right, so anybody would know what each one has answered.
    expect(safeHitsOf(hits(24, 0), choice, undefined)?.right).toBe('kept')
  })

  test('nothing if there are few, or if somebody still has to correct some', () => {
    expect(safeHitsOf(hits(2, 2), choice, undefined)).toBeUndefined()
    expect(safeHitsOf(hits(20, 4, 1), choice, undefined)).toBeUndefined()
  })

  test('what is not told of its answers cannot be found out with it', () => {
    expect(safeHitsOf(hits(20, 4), choice, told('kept', 'few'))?.right).toBe('kept')
    expect(safeHitsOf(hits(2, 22), choice, told('kept', 'few'))?.right).toBe('few')
    // It is another option the one that is not told, and with this it is not known better.
    expect(safeHitsOf(hits(20, 4), choice, told(20, 'few'))?.right).toBe(20)
    const acid = {
      id: 'spill',
      type: 'number',
      label: '¿Cuánto?',
      points: 1,
      answerKey: { right: 4 },
    } as Question
    expect(safeHitsOf(hits(18, 6), acid, numbers(19))?.right).toBe('kept')
    expect(safeHitsOf(hits(18, 6), acid, numbers(18))?.right).toBe(18)
  })
})

test('which one is right is only in the form if somebody wants to tell it, and nothing else of its key', () => {
  const steps = ['Parar', 'Cerrar el gas', 'Salir', 'Ir al punto de encuentro'].map((label) => ({
    id: label,
    label,
  }))
  const order = { id: 'order', type: 'ranking', label: 'Ordena', points: 1, options: steps } as Question
  const form: Form = { ...newForm('Seguridad'), quiz: true }
  form.pages[0]!.blocks[0]!.questions = [choice, order]
  const [closed, open] = [false, true].map((showsRight) => {
    const seen = formOfResults(form, ['spill', 'order'], showsRight)
    return { seen, text: JSON.stringify(seen), questions: seen.pages[0]!.blocks[0]!.questions }
  })
  expect(closed!.text).not.toContain('answerKey')
  expect(closed!.seen).not.toHaveProperty('quiz')
  expect(closed!.questions[1]).not.toMatchObject({ options: steps })
  expect(open!.seen.quiz).toBe(true)
  expect(open!.questions[0]).toMatchObject({ points: 1, answerKey: { right: ['tell'] } })
  expect(open!.questions[1]).toMatchObject({ options: steps })
  expect(open!.text).not.toContain('Salpica')
  expect(open!.text).not.toContain('Lo primero')
})
