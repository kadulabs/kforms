import { describe, expect, test } from 'vitest'
import { type Form, keyChangesOf, type Question, questionsOf, regraded, scoreOf } from '../src/index.ts'

// Something else is right in a questionnaire that somebody has already answered.

const option = (id: string) => ({ id, label: id.toUpperCase() })
const formWith = (question: object, rest: Partial<Form> = {}): Form => ({
  title: 'Seguridad en el laboratorio',
  language: 'es',
  quiz: true,
  pages: [
    {
      id: 'p',
      title: 'Página',
      blocks: [{ id: 'b', questions: [{ id: 'q', label: 'Pregunta', points: 1, ...question } as Question] }],
    },
  ],
  ...rest,
})
const again = (before: Form, after: Form) => regraded(before, after, ['q'])
const pointsOf = (form: Form, answer: unknown) => scoreOf(form, { q: answer } as never).points
const questionIn = (form: Form) => questionsOf(form.pages)[0]! as { answerKey?: unknown; options?: unknown }

const options = ['a', 'b', 'c'].map(option)
const matrix = { type: 'matrix', rows: ['r', 's'].map(option), options }
const text = { type: 'text' }

describe.each([
  [
    'one of a list',
    { type: 'choice', options, answerKey: { right: ['a'] } },
    { right: ['b'] },
    { option: 'b' },
    1,
  ],
  [
    'several of a list',
    { type: 'choices', options, answerKey: { right: ['a'] } },
    { right: ['a', 'b'] },
    [{ option: 'a' }, { option: 'b' }],
    1,
  ],
  [
    'all or nothing',
    { type: 'choices', options, answerKey: { right: ['a', 'b'], whole: true } },
    { right: ['a', 'b'] },
    [{ option: 'a' }],
    0.5,
  ],
  ['yes or no', { type: 'yes-no', answerKey: { right: ['no'] } }, { right: ['yes'] }, true, 1],
  [
    'a scale',
    { ...matrix, answerKey: { right: { r: 'a', s: 'b' } } },
    { right: { r: 'a', s: 'c' } },
    { r: 'a', s: 'c' },
    1,
  ],
  ['a number', { type: 'number', answerKey: { right: 4 } }, { right: 4, margin: 1 }, 5, 1],
  ['a day', { type: 'date', answerKey: { right: '2026-05-01' } }, { right: '2026-05-02' }, '2026-05-02', 1],
  ['a text', { ...text, answerKey: { right: ['FDS'] } }, { right: ['Ficha'] }, 'ficha', 1],
  [
    'the right words inside a text',
    { ...text, answerKey: { right: ['FDS'] } },
    { right: ['FDS'], inside: true },
    'la fds',
    1,
  ],
])('%s', (_what, was, answerKey, answer, points) => {
  const before = formWith(was)
  const after = formWith({ ...was, answerKey })

  test('is corrected again with what is right now', () => {
    expect(keyChangesOf(before, after)).toEqual([
      { before: questionIn(before), after: { ...questionIn(after), answerKey } },
    ])
    expect(pointsOf(before, answer)).not.toBe(points)
    expect(pointsOf(again(before, after), answer)).toBe(points)
  })

  test('is the same form without anything else that is right', () => {
    const same = formWith({ ...was, label: 'De otra manera' })
    expect(keyChangesOf(before, same)).toEqual([])
    expect(again(before, same)).toBe(before)
  })
})

const inOrder = (...ids: string[]) => formWith({ type: 'ranking', options: ids.map(option) })
describe('what is put in order', () => {
  test('is right in the order in which it is written now', () => {
    const [before, after] = [inOrder('a', 'b', 'c'), inOrder('b', 'a', 'c')]
    expect(keyChangesOf(before, after)).toHaveLength(1)
    expect(pointsOf(again(before, after), ['b', 'a', 'c'])).toBe(1)
  })

  test('cannot be corrected again with other things', () => {
    const [before, after] = [inOrder('a', 'b', 'c'), inOrder('a', 'b', 'c', 'd')]
    expect(keyChangesOf(before, after)).toEqual([])
    expect(again(before, after)).toBe(before)
  })
})

describe('with an option that who answered did not have', () => {
  const before = formWith({ type: 'choice', options, answerKey: { right: ['a'] } })
  const more = [...options, option('d')]

  test('nobody could have chosen it, and what they were asked is not corrected again', () => {
    const after = formWith({ type: 'choice', options: more, answerKey: { right: ['d'] } })
    expect(keyChangesOf(before, after)).toEqual([])
    expect(again(before, after)).toBe(before)
  })

  test('the others that are right also count', () => {
    const after = formWith({ type: 'choice', options: more, answerKey: { right: ['b', 'd'] } })
    expect(questionIn(again(before, after))).toMatchObject({ options, answerKey: { right: ['b'] } })
  })

  test('a new row does not change the ones that there were', () => {
    const was = { ...matrix, answerKey: { right: { r: 'a', s: 'b' } } }
    const after = formWith({
      ...was,
      rows: ['r', 's', 't'].map(option),
      answerKey: { right: { r: 'a', s: 'b', t: 'c' } },
    })
    expect(keyChangesOf(formWith(was), after)).toEqual([])
  })
})

describe('who corrects it', () => {
  const byPerson = formWith(text)
  const alone = formWith({ ...text, answerKey: { right: ['FDS'] } })

  test('from a person to nobody, what is still to be corrected can be corrected', () => {
    expect(keyChangesOf(byPerson, alone)).toHaveLength(1)
    expect(scoreOf(again(byPerson, alone), { q: 'fds' })).toMatchObject({ points: 1, of: 1 })
  })

  test('from nobody to a person, what is already corrected stays as it was', () => {
    expect(keyChangesOf(alone, byPerson)).toEqual([])
    expect(again(alone, byPerson)).toBe(alone)
  })
})

test.each([
  ['it is not worth points', formWith({ type: 'yes-no', points: 0, answerKey: { right: ['no'] } })],
  ['it was not a questionnaire', formWith({ type: 'yes-no', answerKey: { right: ['no'] } }, { quiz: false })],
  ['it was of another type', formWith({ type: 'number', answerKey: { right: 4 } })],
])('nothing is corrected again if %s', (_why, before) => {
  const after = formWith({ type: 'yes-no', answerKey: { right: ['yes'] } })
  expect(keyChangesOf(before, after)).toEqual([])
  expect(again(before, after)).toBe(before)
})

test('only the questions that are asked for are corrected again', () => {
  const [before, after] = ['no', 'yes'].map((id) => formWith({ type: 'yes-no', answerKey: { right: [id] } }))
  expect(regraded(before!, after!, ['other'])).toBe(before)
})

test('what is said of what is right is the one of now, also in the other languages, and the question is the one of then', () => {
  const key = 'q.answerKey.explanation'
  const [before, after] = (
    [
      ['Antes', 'no', 'Porque no', 'Because not'],
      ['Ahora', 'yes', 'Porque sí', 'Because yes'],
    ] as const
  ).map(([label, right, explanation, other]) =>
    formWith(
      { type: 'yes-no', label, answerKey: { right: [right], explanation } },
      {
        translations: {
          en: { offered: true, texts: { 'q.label': { text: label }, [key]: { text: other } } },
        },
      },
    ),
  )
  const next = again(before!, after!)
  expect(questionIn(next)).toMatchObject({
    label: 'Antes',
    answerKey: { right: ['yes'], explanation: 'Porque sí' },
  })
  expect(next.translations!['en']).toEqual({
    offered: true,
    texts: { 'q.label': { text: 'Antes' }, [key]: { text: 'Because yes' } },
  })
})
