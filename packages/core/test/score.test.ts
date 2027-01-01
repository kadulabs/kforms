import { describe, expect, test } from 'vitest'
import {
  type Answer,
  type Answers,
  canBeGiven,
  type Form,
  type GivenPoints,
  newForm,
  offeredScore,
  type Question,
  questionsOf,
  readForm,
  resultOf,
  rightText,
  scoreOf,
  translated,
  tryAnswer,
} from '../src/index.ts'

const formOf = (questions: unknown[], rest: object = {}): Form => {
  const reading = readForm({
    schemaVersion: 1,
    language: 'es',
    title: 'Seguridad',
    quiz: true,
    pages: [{ id: 'page', title: '', blocks: [{ id: 'block', title: '', questions }] }],
    ...rest,
  })
  if (!('form' in reading)) throw new Error(JSON.stringify(reading.mistakes))
  return reading.form
}
const all = (...names: string[]) => names.map((id) => ({ id, label: id }))
/** The verdict and the points of only one question. */
const mark = (question: object, answer: Answer | undefined) => {
  const form = formOf([{ id: 'one', label: 'Una', points: 3, ...question }])
  const [{ verdict, points } = {}] = scoreOf(form, answer === undefined ? {} : { one: answer }).questions
  return [verdict, points]
}

const chosen = (...ids: string[]) => ids.map((option) => ({ option }))
const text = (right: string[], rest = {}) => ({ type: 'text', answerKey: { right, ...rest } })

describe('one option, or yes or no', () => {
  const choice = { type: 'choice', options: all('a', 'b', 'c'), answerKey: { right: ['a', 'b'] } }
  test('any of the ones that are right is enough, and nothing is taken away', () => {
    expect(mark(choice, { option: 'a' })).toEqual(['right', 3])
    expect(mark(choice, { option: 'b' })).toEqual(['right', 3])
    expect(mark(choice, { option: 'c' })).toEqual(['wrong', 0])
    expect(mark(choice, undefined)).toEqual(['blank', 0])
  })
  test('a no is also an answer', () => {
    const drink = { type: 'yes-no', answerKey: { right: ['no'] } }
    expect(mark(drink, false)).toEqual(['right', 3])
    expect(mark(drink, true)).toEqual(['wrong', 0])
  })
})

describe('several options', () => {
  const choices = { type: 'choices', options: all('a', 'b', 'c', 'd'), answerKey: { right: ['a', 'b', 'c'] } }
  test.each([
    [['a', 'b', 'c'], 'right', 3],
    [['a', 'b'], 'partly', 2],
    [['a', 'b', 'd'], 'partly', 1],
    [['a', 'b', 'c', 'd'], 'partly', 2],
    [['a', 'd'], 'wrong', 0],
    [['d'], 'wrong', 0],
  ])('with %j it is %s: %d points', (ids, verdict, points) => {
    expect(mark(choices, chosen(...ids))).toEqual([verdict, points])
  })
  test('or all of them, or nothing', () => {
    const whole = { ...choices, answerKey: { ...choices.answerKey, whole: true } }
    expect(mark(whole, chosen('a', 'b', 'c'))).toEqual(['right', 3])
    expect(mark(whole, chosen('a', 'b'))).toEqual(['wrong', 0])
    expect(mark(whole, chosen('a', 'b', 'c', 'd'))).toEqual(['wrong', 0])
  })
  test('one that is no longer there is not missed', () => {
    const gone = { ...choices, answerKey: { right: ['a', 'gone'] } }
    expect(mark(gone, chosen('a'))).toEqual(['right', 3])
  })
})

describe('a text', () => {
  test.each([
    ['ficha de datos', 'Ficha  de datos.'],
    ['Ébano', 'ebano'],
    ['pingüino', 'PINGUINO'],
    ["l'Hospitalet", 'l’hospitalet'],
    ['«Rojo»', 'rojo'],
    ['vis-à-vis', 'vis–a–vis'],
    ['C++', 'c++'],
    ['?', '?'],
  ])('«%s» is the same as «%s»', (right, answer) => {
    expect(mark(text([right]), answer)).toEqual(['right', 3])
  })
  test.each([
    ['año', 'ano'],
    ['caça', 'caca'],
    ['?', '!'],
    ['3,5', '35'],
    ['ficha de datos', 'la ficha de datos'],
  ])('«%s» is not «%s»', (right, answer) => {
    expect(mark(text([right]), answer)).toEqual(['wrong', 0])
  })
  test('any of the ways to write it', () => {
    expect(mark(text(['ficha de datos de seguridad', 'FDS']), 'fds')).toEqual(['right', 3])
  })
  test('inside what is written, but as whole words', () => {
    const inside = text(['sal', 'agua salada'], { inside: true })
    expect(mark(inside, 'Creo que es sal, o algo así')).toEqual(['right', 3])
    expect(mark(inside, 'Hay que salir de la sal')).toEqual(['right', 3])
    expect(mark(inside, 'AGUA SALADA')).toEqual(['right', 3])
    expect(mark(inside, 'Hay que salir')).toEqual(['wrong', 0])
    expect(mark(inside, 'universal')).toEqual(['wrong', 0])
  })
  test('one that a person has to read is pending, unless it is blank', () => {
    expect(mark({ type: 'text', multiline: true }, 'Avisar')).toEqual(['pending', undefined])
    expect(mark({ type: 'text' }, 'Avisar')).toEqual(['pending', undefined])
    // Nobody has written which one is right.
    expect(mark(text([' ']), 'Avisar')).toEqual(['pending', undefined])
    expect(mark({ type: 'text' }, undefined)).toEqual(['blank', 0])
  })
})

describe('a number or a date', () => {
  test('with its margin, that is counted as a person does it', () => {
    const number = { type: 'number', decimals: 2, answerKey: { right: 4.2, margin: 0.1 } }
    expect([4.1, 4.2, 4.3].map((answer) => mark(number, answer))).toEqual(
      Array.from({ length: 3 }, () => ['right', 3]),
    )
    expect(mark(number, 4.09)).toEqual(['wrong', 0])
    expect(mark(number, 4.31)).toEqual(['wrong', 0])
    expect(mark({ type: 'number', answerKey: { right: 0 } }, 0)).toEqual(['right', 3])
  })
  test('what is right is read with its unit', () => {
    const height = { id: 'q', type: 'number', label: 'La altura', unit: 'm', decimals: 1 } as const
    expect(rightText({ ...height, answerKey: { right: 4.2 } })).toBe('4,2\u00a0m')
    expect(rightText({ ...height, answerKey: { right: 4.2, margin: 0.1 } })).toBe('de 4,1 a 4,3\u00a0m')
  })
  test('the same day', () => {
    const date = { type: 'date', answerKey: { right: '1812-03-19' } }
    expect(mark(date, '1812-03-19')).toEqual(['right', 3])
    expect(mark(date, '1812-03-20')).toEqual(['wrong', 0])
  })
})

describe('in rows, or in order', () => {
  const matrix = {
    type: 'matrix',
    rows: all('glass', 'gloves', 'acid'),
    options: all('bin', 'box'),
    answerKey: { right: { glass: 'box', gloves: 'bin', acid: 'box' } },
  }
  test('each row has its part, also the ones without an answer', () => {
    const answer = { glass: 'box', gloves: 'box' }
    expect(mark(matrix, answer)).toEqual(['partly', 1])
    const form = formOf([{ id: 'one', label: 'Una', points: 1, ...matrix }])
    expect(scoreOf(form, { one: { glass: 'box', gloves: 'bin' } }).questions).toEqual([
      {
        id: 'one',
        verdict: 'partly',
        points: 0.67,
        of: 1,
        parts: { glass: true, gloves: true, acid: false },
      },
    ])
    expect(mark({ ...matrix, answerKey: { ...matrix.answerKey, whole: true } }, answer)).toEqual(['wrong', 0])
  })
  test('if a row does not have its right one, a person corrects it', () => {
    expect(mark({ ...matrix, answerKey: { right: { glass: 'box' } } }, { glass: 'box' })).toEqual([
      'pending',
      undefined,
    ])
  })
  test('each one in its place', () => {
    const ranking = { type: 'ranking', options: all('a', 'b', 'c') }
    expect(mark(ranking, ['a', 'b', 'c'])).toEqual(['right', 3])
    expect(mark(ranking, ['a', 'c', 'b'])).toEqual(['partly', 1])
    expect(mark({ ...ranking, answerKey: { whole: true } }, ['a', 'c', 'b'])).toEqual(['wrong', 0])
  })
})

/** One that corrects itself, one that has a person, one that has no points, and one that not everybody sees. */
const exam = formOf(
  [
    { id: 'group', type: 'choice', label: 'Grupo', options: all('a', 'b') },
    {
      id: 'spill',
      type: 'choice',
      label: 'Se derrama',
      options: all('tell', 'paper', 'water'),
      points: 0.1,
      answerKey: {
        right: ['tell'],
        messages: { tell: 'Eso es', paper: 'Con papel no', water: 'Con agua no' },
        explanation: 'Alguien sabe recogerlo',
      },
    },
    {
      id: 'how',
      type: 'text',
      label: 'Cuenta cómo',
      points: 0.2,
      answerKey: { guide: 'Que avise', explanation: 'Se avisa siempre' },
      showIf: { question: 'spill', answers: ['tell'] },
    },
    { id: 'order', type: 'ranking', label: 'Ordena', options: all('one', 'two', 'three'), points: 0.2 },
  ],
  {
    translations: {
      en: {
        offered: true,
        texts: {
          'spill.answerKey.messages.paper': { text: 'Not with paper' },
          'spill.answerKey.messages.water': { text: 'Not with water' },
          'spill.answerKey.explanation': { text: 'Somebody knows how to do it' },
        },
      },
    },
  },
)
const answers: Answers = {
  group: { option: 'a' },
  spill: { option: 'paper' },
  order: ['one', 'two', 'three'],
}
const question = (form: Form | undefined, id: string) =>
  questionsOf(form?.pages ?? []).find((each) => each.id === id) as Question & { answerKey?: object }

describe('the score', () => {
  test('it only counts what each person has been asked', () => {
    expect(scoreOf(exam, answers)).toMatchObject({ points: 0.2, of: 0.3 })
    const told = scoreOf(exam, { ...answers, spill: { option: 'tell' }, how: 'Con la voz' })
    // For a computer, 0.1 + 0.2 is not 0.3.
    expect(told).toMatchObject({ points: 0.3, of: 0.3, pending: { questions: 1, points: 0.2 } })
    expect(told.questions.map(({ id }) => id)).toEqual(['spill', 'how', 'order'])
  })
  test('without a questionnaire there is none', () => {
    const { quiz: _quiz, ...form } = exam
    expect(scoreOf(form, answers).questions).toEqual([])
    expect(resultOf(form, answers, 'everything')).toBeUndefined()
    expect(offeredScore(form, 'score')).toBeUndefined()
  })
  test('how many points there are is only said if it is the same for everybody', () => {
    expect(offeredScore(exam, 'marks')).toEqual({ told: 'marks' })
    const [group, spill, , order] = questionsOf(exam.pages)
    expect(offeredScore(formOf([group, spill, order]), 'score')).toEqual({ total: 0.3, told: 'score' })
    const jump = { ...group!, goTo: { a: 'end' } }
    expect(offeredScore(formOf([jump, spill, order]), 'score')).toEqual({ told: 'score' })
  })
})

describe('what is told of it', () => {
  test('nothing, or only the points', () => {
    expect(resultOf(exam, answers, 'nothing')).toBeUndefined()
    expect(resultOf(exam, answers, 'score')).toEqual({ score: { points: 0.2, of: 0.3 } })
  })
  test('which ones are right, with what is said to who has chosen them and nothing else', () => {
    const { score, form } = resultOf(exam, answers, 'marks')!
    expect(score.questions?.map(({ verdict }) => verdict)).toEqual(['wrong', 'right'])
    expect(question(form, 'spill').answerKey).toEqual({ messages: { paper: 'Con papel no' } })
    expect(JSON.stringify(form)).not.toMatch(/agua|with water|Eso es|sabe recogerlo|knows|"right"|Que avise/)
    // Neither its right order.
    expect(question(form, 'order')).not.toHaveProperty('options', all('one', 'two', 'three'))
    expect(question(translated(form!, 'en'), 'spill').answerKey).toEqual({
      messages: { paper: 'Not with paper' },
    })
  })
  test('also the right ones and why, but not what is for who corrects', () => {
    const { form } = resultOf(exam, answers, 'everything')!
    expect(question(form, 'spill').answerKey).toEqual({
      right: ['tell'],
      explanation: 'Alguien sabe recogerlo',
      messages: { paper: 'Con papel no' },
    })
    expect(question(form, 'order')).toHaveProperty('options', all('one', 'two', 'three'))
    // It has not been asked.
    expect(question(form, 'how')).not.toHaveProperty('answerKey')
    expect(JSON.stringify(form)).not.toMatch(/agua|with water|Eso es|Que avise/)
  })
  test('nothing of what a person has not read yet', () => {
    const told = resultOf(exam, { spill: { option: 'tell' }, how: 'Con la voz' }, 'everything')!
    expect(question(told.form, 'how')).not.toHaveProperty('answerKey')
    const blank = resultOf(exam, { spill: { option: 'tell' } }, 'everything')!
    expect(question(blank.form, 'how').answerKey).toEqual({ explanation: 'Se avisa siempre' })
  })
})

describe('the points that a person gives', () => {
  const form = formOf([
    { id: 'read', type: 'text', label: 'Una', multiline: true, points: 2 },
    { id: 'drink', type: 'yes-no', label: 'Otra', points: 1, answerKey: { right: ['no'] } },
  ])
  const verdicts = (sent: Answers, given: GivenPoints) =>
    scoreOf(form, sent, given).questions.map(({ verdict, points }) => [verdict, points])

  test('count instead of the ones that it has by itself, and nothing is left to correct', () => {
    const sent = { read: 'Algo', drink: true }
    expect(scoreOf(form, sent)).toMatchObject({ points: 0, of: 1, pending: { questions: 1, points: 2 } })
    const score = scoreOf(form, sent, { read: 1.5, drink: 1 })
    expect(score).toMatchObject({ points: 2.5, of: 3 })
    expect(score).not.toHaveProperty('pending')
    expect(verdicts(sent, { read: 1.5, drink: 1 })).toEqual([
      ['partly', 1.5],
      ['right', 1],
    ])
    expect(verdicts(sent, { read: 0 })).toEqual([
      ['wrong', 0],
      ['wrong', 0],
    ])
  })

  test('also to what has not been answered, and never more than what it is worth', () => {
    expect(verdicts({}, { read: 0, drink: 0.5 })).toEqual([
      ['blank', 0],
      ['partly', 0.5],
    ])
    expect(verdicts({}, { read: 5 })[0]).toEqual(['right', 2])
  })

  test('with two decimals at most', () => {
    expect([0, 0.25, 0.29, 2].map((points) => canBeGiven(points, 2))).toEqual([true, true, true, true])
    expect([-1, 0.333, 2.01].map((points) => canBeGiven(points, 2))).toEqual([false, false, false])
  })
})

describe('to practise', () => {
  const water = {
    id: 'water',
    type: 'choice',
    label: 'Agua',
    options: [
      { id: 'liquid', label: 'Líquida' },
      { id: 'solid', label: 'Sólida' },
    ],
    points: 1,
    answerKey: { right: ['liquid'], messages: { solid: 'Eso es el hielo' }, explanation: 'A 20 grados' },
  } as const
  const form = {
    ...newForm('Física'),
    quiz: true,
    translations: {
      en: {
        offered: true,
        texts: {
          title: { text: 'Physics' },
          'water.answerKey.messages.solid': { text: 'That is ice' },
        },
      },
    },
    pages: [
      {
        id: 'page',
        title: 'Los estados',
        blocks: [
          {
            id: 'block',
            questions: [
              { id: 'sure', type: 'yes-no', label: '¿Seguro?' },
              { ...water, showIf: { question: 'sure', answers: ['yes'] } },
              { id: 'why', type: 'text', label: '¿Por qué?', points: 1, multiline: true },
            ],
          },
        ],
      },
    ],
  } as unknown as Form

  test('one answer is enough, also of a question that depends on others', () => {
    const { mark: found, form: said } = tryAnswer(form, 'water', { option: 'solid' })!
    expect(found).toEqual({ id: 'water', verdict: 'wrong', points: 0, of: 1 })
    expect(questionsOf(said.pages)).toEqual([water])
    // Nothing of the rest of the form, in no language.
    expect(said.translations!['en']!.texts).toEqual({
      title: { text: 'Physics' },
      'water.answerKey.messages.solid': { text: 'That is ice' },
    })
  })

  test.each([
    ['blank', 'water', undefined],
    ['that is not one of its options', 'water', { option: 'gas' }],
    ['that a person corrects', 'why', 'Porque sí'],
    ['without points', 'sure', true],
    ['of another form', 'fire', true],
  ])('nothing is said of one %s', (_name, id, value) => {
    expect(tryAnswer(form, id, value)).toBeUndefined()
  })

  test('which ones cannot be checked is known from the beginning, and only if everything is told', () => {
    expect(offeredScore(form, 'everything', { isPractice: true })?.practice).toEqual({ byPerson: ['why'] })
    expect(offeredScore(form, 'marks', { isPractice: true })?.practice).toBeUndefined()
    const later = offeredScore(form, 'everything', { isPractice: true, isToldLater: true })
    expect(later).toMatchObject({ isLater: true })
    expect(later?.practice).toBeUndefined()
    expect(offeredScore(form, 'nothing', { isToldLater: true })?.isLater).toBeUndefined()
    expect(offeredScore(form, 'everything')?.practice).toBeUndefined()
  })
})
