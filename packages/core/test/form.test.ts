import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import {
  type Form,
  isSlug,
  mistakeText,
  newForm,
  questionsOf,
  questionTypes,
  readForm,
  readFormFile,
  reviewForm,
} from '../src/index.ts'

const examples = new URL('../../../examples/', import.meta.url)
const example = (name = 'material-audiovisual.json'): Form => {
  const read = readFormFile(JSON.parse(readFileSync(new URL(name, examples), 'utf8')))
  if ('mistakes' in read) throw new Error(read.mistakes.map(mistakeText).join('\n'))
  return read.form
}

/** A form with one question, to change only what each test needs. */
const withQuestion = (question: object) => ({
  schemaVersion: 1,
  language: 'es',
  title: 'Título',
  pages: [{ id: 'page', title: '', blocks: [{ id: 'block', questions: [question] }] }],
})
const options = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' },
]

const mistakesOf = (value: unknown) => {
  const result = readForm(value)
  return 'mistakes' in result ? result.mistakes.map(mistakeText) : []
}
const formOf = (value: unknown) => {
  const result = readForm(value)
  if ('mistakes' in result) throw new Error(result.mistakes.map(mistakeText).join('\n'))
  return result.form
}
const reviewOf = (value: unknown) => reviewForm(formOf(value)).map(mistakeText)
const place = 'pages[0].blocks[0].questions[0]'

describe('a form is a document', () => {
  test('it is read as it is written, with every type of question', () => {
    const form = formOf(example())
    expect(form).toEqual(example())
    expect(reviewForm(form)).toEqual([])
    const inTheExamples = readdirSync(examples).flatMap((name) => questionsOf(example(name).pages))
    expect(new Set(inTheExamples.map(({ type }) => type))).toEqual(new Set(Object.keys(questionTypes)))
  })

  test('a newer format is not guessed', () => {
    expect(mistakesOf({ ...example(), schemaVersion: 2, newThing: true })).toEqual([
      'Está escrito con la versión 2 del formato, y esta instalación llega hasta la 1. Hace falta una versión más nueva de Kadu Forms.',
    ])
  })

  test.each([null, 3, 'text', [], {}])('%j is not a form', (value) => {
    expect(mistakesOf(value)).not.toEqual([])
  })
})

test.each(readdirSync(examples))('the example %s can be answered, and its name is its address', (name) => {
  const form = formOf(example(name))
  expect(reviewForm(form)).toEqual([])
  expect(isSlug(name.replace('.json', ''))).toBe(true)
  // It is what is read in the list.
  expect(form.summary).toBeTruthy()
})

test('an address has only what can be said on the phone, and is not one of the application', () => {
  for (const slug of ['a', '2027', 'material-audiovisual', 'x'.repeat(64)])
    expect(isSlug(slug), slug).toBe(true)
  for (const slug of [
    '',
    'Material',
    'año',
    'a b',
    '-a',
    'a-',
    'a/b',
    'a.json',
    'x'.repeat(65),
    'api',
    'assets',
    'healthz',
  ])
    expect(isSlug(slug), slug).toBe(false)
})

describe('a document with errors says where they are', () => {
  test.each([
    ['a property that does not exist', { requiered: true }, `${place}.requiered: esa propiedad no existe.`],
    ['one of another type', { minLength: 3, max: 5 }, `${place}.max: esa propiedad no existe.`],
    ['a value of another kind', { required: 'yes' }, `${place}.required: tiene que ser true o false.`],
    ['one that is missing', { label: undefined }, `${place}.label: falta.`],
    [
      'an identifier with spaces',
      { id: 'my id' },
      `${place}.id: tiene que ser minúsculas, números y guiones`,
    ],
    ['a limit below what is possible', { maxLength: 0 }, `${place}.maxLength: el mínimo es 1.`],
    [
      'a type that does not exist',
      { type: 'colour' },
      `${place}.type: ese tipo de pregunta no existe. Los que hay son: text,`,
    ],
  ])('%s', (_, change, text) => {
    const question = { id: 'q', type: 'text', label: 'Pregunta', ...change }
    // As it comes from a file, where nothing is `undefined`.
    expect(mistakesOf(JSON.parse(JSON.stringify(withQuestion(question))))).toEqual([
      expect.stringContaining(text),
    ])
  })

  test('a limit that is not a time', () => {
    const question = { id: 'q', type: 'time', label: 'Hora', max: '25:00' }
    expect(mistakesOf(withQuestion(question))).toEqual([`${place}.max: tiene que ser una hora, como 09:30.`])
  })

  test('a limit that is not a date', () => {
    const question = { id: 'q', type: 'date', label: 'Día', min: '15/03/2027' }
    expect(mistakesOf(withQuestion(question))).toEqual([
      `${place}.min: tiene que ser una fecha, como 2027-03-15.`,
    ])
  })

  test('it says all of them, and not only the first one', () => {
    const form = example()
    Object.assign(form.pages[0]!.blocks[0]!.questions[0]!, { size: 3 })
    Object.assign(form.pages[1]!.blocks[2]!, { colour: 'red' })
    expect(mistakesOf(form)).toEqual([
      'pages[1].blocks[2].colour: esa propiedad no existe.',
      'pages[0].blocks[0].questions[0].size: esa propiedad no existe.',
    ])
  })
})

describe('identifiers', () => {
  test('one cannot be repeated in the form', () => {
    const form = example()
    form.pages[1]!.blocks[0]!.questions[0]!.id = 'email'
    expect(mistakesOf(form)).toEqual([
      'pages[1].blocks[0].questions[0].id: «email» ya está en pages[0].blocks[0].questions[1].',
    ])
  })

  test('two questions can have the same options, and one question cannot', () => {
    const choice = { id: 'q', type: 'choice', label: 'Pregunta', options }
    const form = withQuestion(choice)
    form.pages[0]!.blocks[0]!.questions.push({ ...choice, id: 'r' })
    expect(mistakesOf(form)).toEqual([])
    const repeated = { ...choice, options: [...options, { id: 'a', label: 'C' }] }
    expect(mistakesOf(withQuestion(repeated))).toEqual([
      `${place}.options[2].id: «a» ya está en ${place}.options[0].`,
    ])
    const scale = { id: 'q', type: 'matrix', label: 'Pregunta', rows: options, options }
    expect(mistakesOf(withQuestion(scale))).toEqual([])
    expect(mistakesOf(withQuestion({ ...scale, rows: [...options, { id: 'b', label: 'C' }] }))).toEqual([
      `${place}.rows[2].id: «b» ya está en ${place}.rows[1].`,
    ])
  })
})

describe('what nobody could answer', () => {
  const text = { id: 'q', type: 'text', label: 'Pregunta' }

  test.each([
    ['a title', { ...withQuestion(text), title: ' ' }, 'title: falta el texto.'],
    ['a question without text', withQuestion({ ...text, label: '' }), `${place}.label: falta el texto.`],
    ['no questions', newForm('Título'), 'pages: hace falta al menos una pregunta.'],
    [
      'limits that contradict each other',
      withQuestion({ id: 'q', type: 'number', label: 'Pregunta', min: 10, max: 5 }),
      `${place}.min: es mayor que max.`,
    ],
    [
      'the same with dates',
      withQuestion({ id: 'q', type: 'date', label: 'Día', min: '2027-03-15', max: '2027-03-14' }),
      `${place}.min: es mayor que max.`,
    ],
    [
      'the same with a text',
      withQuestion({ ...text, minLength: 6, maxLength: 5 }),
      `${place}.minLength: es mayor que maxLength.`,
    ],
    [
      'nothing to choose',
      withQuestion({ id: 'q', type: 'choice', label: 'Pregunta', options: [] }),
      `${place}.options: hace falta al menos una.`,
    ],
    [
      'an option without text',
      withQuestion({ id: 'q', type: 'choice', label: 'Pregunta', options: [{ id: 'a', label: '' }] }),
      `${place}.options[0].label: falta el texto.`,
    ],
    [
      'two options that say the same',
      withQuestion({ id: 'q', type: 'choice', label: 'P', options: [...options, { id: 'c', label: 'a ' }] }),
      `${place}.options[2].label: dice lo mismo que otra.`,
    ],
    [
      'more choices than options',
      withQuestion({ id: 'q', type: 'choices', label: 'Pregunta', options, minChoices: 3 }),
      `${place}.minChoices: es mayor que el número de opciones.`,
    ],
    [
      'more choices than the ones that can go together',
      withQuestion({
        id: 'q',
        type: 'choices',
        label: 'Pregunta',
        options: [...options, { id: 'none', label: 'Ninguna', above: 'none' }],
        minChoices: 3,
      }),
      `${place}.minChoices: es mayor que el número de opciones.`,
    ],
    [
      'a scale without rows',
      withQuestion({ id: 'q', type: 'matrix', label: 'Pregunta', rows: [], options }),
      `${place}.rows: hace falta al menos una.`,
    ],
    [
      'a row without text',
      withQuestion({ id: 'q', type: 'matrix', label: 'Pregunta', rows: [{ id: 'a', label: '' }], options }),
      `${place}.rows[0].label: falta el texto.`,
    ],
    [
      'more columns than the ones that fit',
      withQuestion({
        id: 'q',
        type: 'matrix',
        label: 'Pregunta',
        rows: options,
        options: [1, 2, 3, 4, 5, 6, 7, 8].map((each) => ({ id: `${each}`, label: `${each}` })),
      }),
      `${place}.options: el máximo es de 7.`,
    ],
    [
      'nothing to put in order',
      withQuestion({ id: 'q', type: 'ranking', label: 'Pregunta', options: [] }),
      `${place}.options: hace falta al menos una.`,
    ],
  ])('%s', (_, form, mistake) => {
    expect(reviewOf(form)).toEqual([mistake])
  })

  test('the pages need a title when there are several, and something inside', () => {
    const form = withQuestion(text)
    form.pages.push({ id: 'empty', title: '', blocks: [] })
    expect(reviewOf(form)).toEqual([
      'pages[0].title: falta el texto.',
      'pages[1].title: falta el texto.',
      'pages[1].blocks: la página está vacía.',
    ])
  })
})
