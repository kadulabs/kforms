import { describe, expect, test } from 'vitest'
import {
  asOffered,
  change,
  changeKey,
  compareForms,
  correctorOf,
  duplicate,
  type Form,
  languagesOf,
  merge,
  newForm,
  newQuestion,
  type Question,
  type QuestionTypeName,
  questionsOf,
  questionTypes,
  readForm,
  reviewForm,
  rightText,
  scoredIn,
  textsOf,
  totalOf,
  touchedIn,
  translated,
  writeForm,
} from '../src/index.ts'

const secret = 'DECIDE'
const options = [
  { id: 'coat', label: 'Bata' },
  { id: 'glasses', label: 'Gafas' },
  { id: 'sandals', label: 'Sandalias' },
]
const said = { explanation: secret }
/** One of each type that can be worth points, with all that can be said of its right answer. */
const questions: Question[] = [
  {
    id: 'spill',
    type: 'choice',
    label: '¿Qué haces?',
    options,
    points: 1,
    answerKey: { right: ['glasses'], messages: { coat: secret }, ...said },
  },
  {
    id: 'wear',
    type: 'choices',
    label: '¿Qué te pones?',
    options,
    points: 2,
    answerKey: { right: ['coat', 'glasses'], whole: true, messages: { sandals: secret }, ...said },
  },
  {
    id: 'drink',
    type: 'yes-no',
    label: '¿Se puede beber?',
    points: 0.5,
    answerKey: { right: ['no'], messages: { yes: secret }, ...said },
  },
  {
    id: 'sheet',
    type: 'text',
    label: '¿Qué papel es?',
    points: 1,
    answerKey: { right: [secret, 'FDS'], inside: true, guide: secret, ...said },
  },
  {
    id: 'burn',
    type: 'text',
    label: 'Cuenta qué harías',
    multiline: true,
    points: 1,
    answerKey: { guide: secret },
  },
  {
    id: 'acid',
    type: 'number',
    label: '¿Cuántos mililitros?',
    decimals: 1,
    points: 1,
    answerKey: { right: 4.2, margin: 0.1, ...said },
  },
  {
    id: 'rule',
    type: 'date',
    label: '¿De cuándo es la norma?',
    points: 0.1,
    answerKey: { right: '1995-11-08' },
  },
  {
    id: 'bins',
    type: 'matrix',
    label: '¿Dónde va cada cosa?',
    rows: [
      { id: 'cup', label: 'Un vaso roto' },
      { id: 'gloves', label: 'Unos guantes' },
    ],
    options: [
      { id: 'glass', label: 'Vidrio' },
      { id: 'other', label: 'Contaminado' },
    ],
    points: 1.5,
    answerKey: { right: { cup: 'glass', gloves: 'other' }, whole: true, ...said },
  },
  {
    id: 'alarm',
    type: 'ranking',
    label: 'Suena la alarma',
    options: ['Dejarlo todo', 'Cerrar el gas', 'Salir', 'Ir al patio'].map((label, index) => ({
      id: `o-${label.length}${index}`,
      label,
    })),
    points: 1,
    answerKey: { whole: true, ...said },
  },
  { id: 'photo', type: 'file', label: 'Una foto', points: 1, answerKey: { guide: secret, ...said } },
]
const quizOf = (all: Question[]): Form => ({
  ...newForm('Seguridad'),
  quiz: true,
  pages: [{ id: 'p', title: '', blocks: [{ id: 'b', questions: all }] }],
})
const quiz = quizOf(questions)
const find = (form: Form, id: string) => questionsOf(form.pages).find((each) => each.id === id)!
/** Its key, whatever its type is. */
const keyOf = (form: Form, id: string) =>
  (find(form, id) as { answerKey?: Record<string, unknown> }).answerKey

const allRight = (language?: string) =>
  Object.fromEntries(questions.map((question) => [question.id, rightText(question, language)]))
const correctorWith = (type: QuestionTypeName, changes: object) =>
  correctorOf({ ...newQuestion(type), points: 1, ...changes } as Question)
const codesOf = (form: Form) => reviewForm(form).map(({ path, code }) => [path.split('.').at(-1), code])
const offeredOrder = (question: Question) => {
  const [{ options: list = [], shuffleOptions } = {}] = questionsOf(asOffered(quizOf([question])).pages) as {
    options?: { id: string }[]
    shuffleOptions?: boolean
  }[]
  expect(shuffleOptions).toBe(true)
  return list.map(({ id }) => id)
}

describe('a questionnaire', () => {
  test('is a form, and its file says the same thing', () => {
    expect(readForm(quiz)).toEqual({ form: quiz })
    expect(reviewForm(quiz)).toEqual([])
    expect(JSON.parse(writeForm(quiz))).toEqual(quiz)
  })

  test('has the points of its questions', () => {
    expect(scoredIn(quiz)).toHaveLength(questions.length)
    // And not 10.099999999999998.
    expect(totalOf(scoredIn(quiz))).toBe(10.1)
    expect(scoredIn({ ...quiz, quiz: false })).toEqual([])
    const without = change(quiz, 'photo', { points: 0 })
    expect(totalOf(scoredIn(without))).toBe(9.1)
  })

  test('says which one is right, as a person reads it', () => {
    expect(allRight()).toEqual({
      spill: 'Gafas',
      wear: 'Bata y Gafas',
      drink: 'No',
      sheet: 'DECIDE o FDS',
      burn: undefined,
      acid: 'de 4,1 a 4,3',
      rule: '08/11/1995',
      bins: 'Un vaso roto: Vidrio y Unos guantes: Contaminado',
      alarm: '1. Dejarlo todo, 2. Cerrar el gas, 3. Salir y 4. Ir al patio',
      photo: undefined,
    })
    expect(allRight('en')).toMatchObject({ acid: 'from 4.1 to 4.3', sheet: 'DECIDE or FDS' })
    expect(allRight('eu')).toMatchObject({ drink: 'Ez', acid: '4,1 eta 4,3 artean' })
  })

  test('says who corrects each question', () => {
    expect(correctorOf(find(quiz, 'spill'))).toBe('itself')
    expect(correctorWith('choice', { options })).toBe('missing')
    // What is said of an option that is not there does not count.
    expect(correctorWith('choice', { options, answerKey: { right: ['gone'] } })).toBe('missing')
    expect(correctorWith('number', { answerKey: { margin: 1 } })).toBe('missing')
    expect(correctorWith('text', {})).toBe('person')
    expect(correctorWith('text', { answerKey: { right: [] } })).toBe('missing')
    expect(correctorWith('text', { answerKey: { right: ['  '] } })).toBe('missing')
    expect(correctorWith('text', { multiline: true, answerKey: { right: ['FDS'] } })).toBe('person')
    expect(correctorWith('ranking', {})).toBe('itself')
    expect(correctorWith('file', {})).toBe('person')
    const bins = find(quiz, 'bins')
    expect(correctorOf({ ...bins, answerKey: { right: { cup: 'glass' } } } as Question)).toBe('missing')
  })

  test('cannot be published without points, nor with an answer that nobody can give', () => {
    expect(codesOf(quizOf([{ ...newQuestion('text'), label: 'Aula' }]))).toEqual([['quiz', 'no-points']])
    expect(codesOf(quizOf([]))).toEqual([['pages', 'no-questions']])
    const notPossible = [['right', 'right-not-possible']]
    const number = (changes: object) => codesOf(quizOf([{ ...find(quiz, 'acid'), ...changes } as Question]))
    expect(number({ max: 4 })).toEqual(notPossible)
    expect(number({ max: 4.1 })).toEqual([])
    expect(number({ min: 5 })).toEqual(notPossible)
    // From 4.1 to 4.3 there is no whole number.
    expect(number({ decimals: 0 })).toEqual(notPossible)
    expect(number({ decimals: 0, answerKey: { right: 4.2, margin: 0.2 } })).toEqual([])
    const day = (changes: object) => codesOf(quizOf([{ ...find(quiz, 'rule'), ...changes } as Question]))
    expect(day({ min: '1995-11-08' })).toEqual([])
    expect(day({ min: '1995-11-09' })).toEqual(notPossible)
    // If it is not a questionnaire, nobody is asked for it.
    expect(reviewForm({ ...quizOf([{ ...find(quiz, 'acid'), max: 4 } as Question]), quiz: false })).toEqual(
      [],
    )
  })
})

describe('who answers a questionnaire', () => {
  test('receives nothing of what is right', () => {
    const inEnglish = Object.fromEntries(textsOf(quiz).map(({ key, text }) => [key, { text, from: text }]))
    const offered = asOffered({ ...quiz, translations: { en: { offered: true, texts: inEnglish } } })
    const sent = JSON.stringify(offered)
    expect(sent).not.toContain(secret)
    expect(sent).not.toMatch(/answerKey|right|whole|margin|1995/)
    expect(languagesOf(offered)).toEqual(['es', 'en'])
    // Its points, yes.
    expect(totalOf(scoredIn(offered))).toBe(10.1)
  })

  test('has every type here', () => {
    const scored = Object.entries(questionTypes).filter(([, { schema }]) => 'answerKey' in schema.properties)
    expect(new Set(questions.map(({ type }) => type))).toEqual(new Set(scored.map(([type]) => type)))
  })

  test('receives what has to be put in order in an order that does not depend on the right one', () => {
    const alarm = find(quiz, 'alarm') as Extract<Question, { type: 'ranking' }>
    const one = offeredOrder(alarm)
    expect(offeredOrder({ ...alarm, options: alarm.options.toReversed() })).toEqual(one)
    expect(one.toSorted()).toEqual(alarm.options.map(({ id }) => id).toSorted())
  })

  test('receives nothing of the points when it is not a questionnaire', () => {
    const { quiz: _, ...rest } = quiz
    const sent = asOffered(rest)
    expect(JSON.stringify(sent)).not.toMatch(/answerKey|points|DECIDE/)
    expect(questionsOf(sent.pages).at(-2)).toMatchObject({ options: [{ label: 'Dejarlo todo' }, {}, {}, {}] })
  })
})

describe('to change a questionnaire', () => {
  test('without an option, nothing is said of it', () => {
    const [, ...rest] = options
    const next = change(quiz, 'wear', { options: rest })
    expect(keyOf(next, 'wear')).toEqual({
      right: ['glasses'],
      whole: true,
      messages: { sandals: secret },
      ...said,
    })
    const last = change(next, 'wear', { options: [rest[0]!] })
    expect(keyOf(last, 'wear')).not.toHaveProperty('messages')
    const bins = change(quiz, 'bins', { rows: [{ id: 'cup', label: 'Un vaso roto' }] })
    expect(keyOf(bins, 'bins')).toMatchObject({ right: { cup: 'glass' } })
    expect(keyOf(change(bins, 'bins', { options: [] }), 'bins')).toEqual({ whole: true, ...said })
  })

  test('what an option says in other languages goes away with it', () => {
    const texts = {
      'wear.answerKey.messages.sandals': { text: 'Not these' },
      'wear.answerKey.explanation': { text: 'Because' },
      // It only begins in the same way.
      'wear.answerKey.messages.sandals-2': { text: 'Those' },
    }
    const next = change({ ...quiz, translations: { en: { texts } } }, 'wear', {
      options: options.slice(0, 2),
    })
    expect(Object.keys(next.translations!['en']!.texts)).toEqual([
      'wear.answerKey.explanation',
      'wear.answerKey.messages.sandals-2',
    ])
  })

  test('changes one thing at a time', () => {
    const next = changeKey(quiz, 'spill', { right: undefined })
    expect(find(next, 'spill')).toMatchObject({ answerKey: { messages: { coat: secret }, ...said } })
    expect(find(next, 'spill')).not.toHaveProperty('answerKey.right')
    const all = changeKey(next, 'spill', { messages: undefined, explanation: undefined })
    expect(find(all, 'spill')).not.toHaveProperty('answerKey')
    expect(touchedIn(quiz, next)).toEqual(['spill'])
    expect(touchedIn(quiz, { ...quiz, quiz: false })).toEqual(['/quiz'])
  })

  test('a copy of a question has its key', () => {
    const next = duplicate(quiz, 'spill')
    const [, copy] = questionsOf(next.pages)
    expect(copy).toMatchObject({ points: 1, answerKey: keyOf(quiz, 'spill') })
  })

  test('its texts are translated only while it is a questionnaire', () => {
    const keys = textsOf(quiz).map(({ key }) => key)
    expect(keys).toContain('spill.answerKey.explanation')
    expect(keys).toContain('spill.answerKey.messages.coat')
    // Who corrects reads it as it was written.
    expect(keys.filter((key) => /guide|right/.test(key))).toEqual([])
    expect(textsOf({ ...quiz, quiz: false }).filter(({ key }) => key.includes('answerKey'))).toEqual([])
    const texts = { 'spill.answerKey.messages.coat': { text: 'Not yet' } }
    const inEnglish = translated({ ...quiz, translations: { en: { texts } } }, 'en')
    expect(keyOf(inEnglish, 'spill')).toEqual({ right: ['glasses'], messages: { coat: 'Not yet' }, ...said })
  })

  test('two people can say different things of the same answer', () => {
    const base = change(quiz, 'spill', { answerKey: undefined })
    const mine = change(base, 'spill', { answerKey: { right: ['coat'], messages: { coat: 'Sí' } } })
    const theirs = change(base, 'spill', {
      answerKey: { explanation: 'Por esto', messages: { coat: 'Bien' } },
    })
    const { form, clashes } = merge(base, mine, theirs)
    expect(keyOf(form, 'spill')).toEqual({
      right: ['coat'],
      messages: { coat: 'Sí' },
      explanation: 'Por esto',
    })
    expect(clashes).toEqual([{ place: 'spill.answerKey.messages.coat', theirs: { text: 'Bien' } }])
    expect(merge(base, base, theirs).form).toEqual(theirs)
    expect(merge(mine, base, mine).form).toEqual(base)
    // Each one, a row.
    const row = (right: Record<string, string>) => change(quiz, 'bins', { answerKey: { right } })
    const both = merge(row({}), row({ cup: 'glass' }), row({ gloves: 'other' })).form
    expect(keyOf(both, 'bins')).toEqual({ right: { gloves: 'other', cup: 'glass' } })
  })

  test('what is different is said once', () => {
    const { quiz: _, ...plain } = quiz
    expect(compareForms(plain, quiz)).toEqual({ added: [], removed: [], changed: [], different: ['quiz'] })
    expect(compareForms(plain, change(plain, 'spill', { points: 3 })).changed).toEqual([])
    const whatOf = (changes: Parameters<typeof change>[2]) =>
      compareForms(quiz, change(quiz, 'spill', changes)).changed.map(({ different }) => different)
    expect(whatOf({ points: 3 })).toEqual([['points']])
    expect(whatOf({ answerKey: { right: ['coat'] } })).toEqual([['key']])
    const inEnglish = (text: string): Form => ({
      ...quiz,
      translations: { en: { offered: true, texts: { 'spill.answerKey.explanation': { text } } } },
    })
    expect(compareForms(inEnglish('One'), inEnglish('Other')).different).toEqual(['languages'])
  })
})
