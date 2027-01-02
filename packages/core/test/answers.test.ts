import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import {
  type Form,
  type Question,
  answerLines,
  cellsOf,
  checkAnswer,
  checkAnswers,
  checkPage,
  columnsOf,
  problemText,
  questionsOf,
  questionTypes,
} from '../src/index.ts'

const form = JSON.parse(
  readFileSync(new URL('../../../examples/material-audiovisual.json', import.meta.url), 'utf8'),
) as Form
const complete = {
  name: 'Inés Robledo',
  email: 'ines@example.org',
  role: { option: 'student' },
  'activity-name': 'Muestra de cortos',
  people: 25,
  items: [{ option: 'camera' }, { option: 'other', text: 'Un trípode' }],
  'off-campus': false,
  day: '2027-03-15',
  time: { option: 'morning' },
  desk: { option: 'central' },
  accepted: [{ option: 'yes' }],
}

const base = { id: 'q', label: 'Pregunta' }
const text: Question = { ...base, type: 'text' }
const long: Question = { ...base, type: 'text', multiline: true }
const number: Question = { ...base, type: 'number' }
const date: Question = { ...base, type: 'date' }
const time: Question = { ...base, type: 'time' }
const cost: Question = { ...base, type: 'number', decimals: 2, unit: '€' }
const email: Question = { ...base, type: 'email' }
const options = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' },
  { id: 'c', label: 'Otro', asksWhich: true },
]
const choice: Question = { ...base, type: 'choice', options }
const choices: Question = { ...base, type: 'choices', options }
const withNone: Question = {
  ...choices,
  options: [...options, { id: 'none', label: 'Ninguna', above: 'none' }],
}
const yesNo: Question = { ...base, type: 'yes-no' }
const rating: Question = { ...base, type: 'rating' }
const nps: Question = { ...base, type: 'nps' }
const matrix: Question = {
  ...base,
  type: 'matrix',
  rows: [
    { id: 'clear', label: 'Se entiende' },
    { id: 'constructor', label: 'Da tiempo' },
  ],
  options: options.slice(0, 2),
}
const ranking: Question = {
  ...base,
  type: 'ranking',
  options: options.map(({ id, label }) => ({ id, label })),
}

const file: Question = { ...base, type: 'file' }

const limited = (question: Question, limits: object) => ({ ...question, ...limits }) as Question

describe('what is kept', () => {
  test.each<[string, Question, unknown, unknown]>([
    ['a text without the spaces around', text, '  Muestra de cortos  ', 'Muestra de cortos'],
    ['a short text in one line', text, 'uno\r\n  dos', 'uno dos'],
    ['a long text with its lines', long, 'uno\r\n\r\ndos\n', 'uno\n\ndos'],
    ['an accent, always written in the same way', text, 'Mari\u0301a', 'María'],
    ['a text without what a database refuses', text, 'a\u0000b\ud800c', 'ab\ufffdc'],
    ['a number', number, -3, -3],
    ['minus zero, that JSON does not have', number, -0, 0],
    ['decimals, if it has them', limited(number, { decimals: 2 }), 0.29, 0.29],
    ['a date', date, '2028-02-29', '2028-02-29'],
    ['a time', time, '23:59', '23:59'],
    ['a time, as some people write it', time, '9.05', '09:05'],
    ['the first one of all that are possible', limited(time, { min: '09:00' }), '9:00', '09:00'],
    ['an email', email, ' ana.lopez+forms@mail.example.org ', 'ana.lopez+forms@mail.example.org'],
    ['an option', choice, { option: 'a' }, { option: 'a' }],
    ['another one, with its text', choice, { option: 'c', text: ' rojo ' }, { option: 'c', text: 'rojo' }],
    [
      'several options, in the order of the question and only once',
      choices,
      [{ option: 'b' }, { option: 'a' }, { option: 'b' }],
      [{ option: 'a' }, { option: 'b' }],
    ],
    ['«none of the above»', withNone, [{ option: 'none' }], [{ option: 'none' }]],
    [
      'the same, when several are asked for',
      limited(withNone, { minChoices: 2 }),
      [{ option: 'none' }],
      [{ option: 'none' }],
    ],
    ['a no', yesNo, false, false],
    ['the best rating', rating, 5, 5],
    ['the best one of ten', limited(rating, { levels: 10 }), 10, 10],
    ['a zero, that is also an answer', nps, 0, 0],
    ['an option in each row', matrix, { constructor: 'b', clear: 'a' }, { clear: 'a', constructor: 'b' }],
    ['only in some rows, if it is not required', matrix, { clear: 'a' }, { clear: 'a' }],
    ['all of them, in order', ranking, ['c', 'a', 'b'], ['c', 'a', 'b']],
    ['the same, with something that is not seen in the middle', text, 'Mari\u0000\u0301a', 'María'],
  ])('%s', (_, question, value, answer) => {
    expect(checkAnswer(question, value)).toEqual({ answer })
    // The server checks what the browser has already checked.
    expect(checkAnswer(question, answer)).toEqual({ answer })
  })
})

describe('what is refused', () => {
  test.each<[string, Question, unknown, string]>([
    ['a short text', limited(text, { minLength: 3 }), 'ab', 'Escribe al menos 3 caracteres.'],
    ['a long text', limited(text, { maxLength: 3 }), 'abcd', 'El máximo es de 3 caracteres.'],
    ['a text that nobody has limited', long, 'a'.repeat(10_001), 'El máximo es de 10.000 caracteres.'],
    ['a number with letters', number, '25 o 30', 'Escribe un número.'],
    ['a number that is not one', number, Number.NaN, 'Escribe un número.'],
    ['a small number', limited(number, { min: 1 }), 0, 'El mínimo es 1.'],
    ['a big number', limited(number, { max: 200 }), 250, 'El máximo es 200.'],
    ['decimals', number, 2.5, 'Escribe un número sin decimales.'],
    ['many decimals', limited(number, { decimals: 1 }), 2.55, 'Escribe como mucho 1 decimal.'],
    ['a date that does not exist', date, '2027-02-30', 'Esa fecha no existe.'],
    ['a date of a year with two digits', date, '0027-03-15', 'Esa fecha no existe.'],
    ['a date with hours', date, '2027-03-15T10:00', 'Esa fecha no existe.'],
    ['a time that does not exist', time, '24:00', 'Escribe una hora, como 09:30.'],
    ['a time without minutes', time, '9', 'Escribe una hora, como 09:30.'],
    ['an early time', limited(time, { min: '09:00' }), '8:59', 'La hora mínima es 09:00.'],
    ['a late time', limited(time, { max: '18:30' }), '18:31', 'La hora máxima es 18:30.'],
    ['a small amount', limited(cost, { min: 1.5 }), 1, 'El mínimo es 1,50\u00a0€.'],
    ['an amount with many decimals', cost, 1.005, 'Escribe como mucho 2 decimales.'],
    [
      'an early date',
      limited(date, { min: '2027-03-15' }),
      '2027-03-14',
      'La primera fecha posible es el 15/03/2027.',
    ],
    [
      'a late date',
      limited(date, { max: '2027-03-15' }),
      '2027-03-16',
      'La última fecha posible es el 15/03/2027.',
    ],
    ['an email without @', email, 'ana.example.org', 'Escribe un correo completo, como nombre@example.org.'],
    [
      'an email without the end',
      email,
      'ana@example',
      'Escribe un correo completo, como nombre@example.org.',
    ],
    ['an option that is not there', choice, { option: 'z' }, 'Elige una de las opciones.'],
    ['one that every object has', choice, { option: 'constructor' }, 'Elige una de las opciones.'],
    ['another one, without its text', choice, { option: 'c', text: ' ' }, 'Escribe cuál.'],
    ['the same, among several', choices, [{ option: 'a' }, { option: 'c' }], 'Escribe cuál.'],
    ['few options', limited(choices, { minChoices: 2 }), [{ option: 'a' }], 'Elige al menos 2.'],
    [
      'many options',
      limited(choices, { maxChoices: 1 }),
      [{ option: 'a' }, { option: 'b' }],
      'Elige como mucho 1.',
    ],
    ['a rating without stars', rating, 0, 'Elige una de las opciones.'],
    ['one over the last level', limited(rating, { levels: 3 }), 4, 'Elige una de las opciones.'],
    ['half a star', rating, 2.5, 'Elige una de las opciones.'],
    ['more than ten', nps, 11, 'Elige una de las opciones.'],
    ['a row with an option that is not there', matrix, { clear: 'z' }, 'Elige una de las opciones.'],
    [
      'a row that is not there',
      matrix,
      { clear: 'a', toString: 'a' },
      'Esta respuesta no vale para esta pregunta.',
    ],
    ['only some of them in order', ranking, ['c', 'a'], 'Esta respuesta no vale para esta pregunta.'],
    ['one of them twice', ranking, ['c', 'a', 'a'], 'Esta respuesta no vale para esta pregunta.'],
    [
      '«none of the above» with another one',
      withNone,
      [{ option: 'a' }, { option: 'none' }],
      'Has marcado dos opciones que no pueden ir juntas.',
    ],
  ])('%s', (_, question, value, message) => {
    const result = checkAnswer(question, value)
    expect(result.answer).toBeUndefined()
    expect(problemText(result.problem!, question)).toBe(message)
  })

  test('rows without an answer, if it is required: what there is is not lost', () => {
    const required = limited(matrix, { required: true })
    const result = checkAnswer(required, { clear: 'a' })
    expect(result).toEqual({ problem: { code: 'missing-rows' }, answer: { clear: 'a' } })
    expect(problemText(result.problem!, required)).toBe('Falta responder alguna fila.')
    expect(checkAnswer(required, { clear: 'a', constructor: 'b' })).not.toHaveProperty('problem')
  })

  test('an answer of another kind, in every type', () => {
    const questions = [
      text,
      long,
      number,
      date,
      time,
      email,
      ...(['phone', 'web', 'identity', 'postcode', 'iban'] as const).map((type) => ({ ...base, type })),
      choice,
      choices,
      yesNo,
      { ...base, type: 'consent' } as const,
      rating,
      nps,
      matrix,
      ranking,
      { ...base, type: 'table', columns: [{ id: 'what', type: 'text', label: 'Qué' }] } as const,
      { ...base, type: 'schedule' } as const,
      file,
    ]
    expect(new Set(questions.map(({ type }) => type))).toEqual(new Set(Object.keys(questionTypes)))
    for (const question of questions)
      // In a scale, `{}` is to answer no row, and in a schedule, nothing is written yet.
      for (const value of [
        ...(question.type === 'matrix' || question.type === 'schedule' ? [] : [{}]),
        { option: 3 },
        [3],
        [null],
        () => 0,
        Symbol('x'),
      ])
        expect(checkAnswer(question, value), question.type).toHaveProperty('problem')
  })

  test('a text that is not accepted, in the language of who answers', () => {
    const rules: Question = { ...base, type: 'consent', required: true }
    expect(checkAnswer(rules, true)).toEqual({ answer: true })
    const { problem } = checkAnswer(rules, false)
    expect(problem).toEqual({ code: 'missing' })
    expect(problemText(problem!, rules)).toBe('Para enviar el formulario, marca esta casilla.')
    expect(problemText(problem!, rules, 'en')).toBe('To send the form, tick this box.')
    expect(checkAnswer({ ...rules, required: false }, false)).toEqual({})
    expect(checkAnswer(rules, 'yes')).toEqual({ problem: { code: 'wrong-kind' } })
    expect(answerLines(rules, true)).toEqual(['Aceptado'])
  })

  test('the text of an option that does not ask for it', () => {
    expect(checkAnswer(choice, { option: 'a', text: 'más' })).toHaveProperty('problem')
  })
})

describe('as a person reads it', () => {
  test.each<[Question, unknown, string[]]>([
    [text, 'Muestra de cortos', ['Muestra de cortos']],
    [long, 'uno\n\ndos', ['uno\n\ndos']],
    [limited(number, { decimals: 2 }), 12345.5, ['12.345,5']],
    [cost, 1200.5, ['1200,50\u00a0€']],
    [date, '2027-03-15', ['15/03/2027']],
    [time, '9:30', ['09:30']],
    [email, 'ana@example.org', ['ana@example.org']],
    [choice, { option: 'a' }, ['A']],
    [choices, [{ option: 'a' }, { option: 'c', text: 'rojo' }], ['A', 'Otro: rojo']],
    [yesNo, true, ['Sí']],
    [yesNo, false, ['No']],
    [rating, 4, ['4 de 5']],
    [limited(rating, { levels: 10 }), 4, ['4 de 10']],
    [nps, 0, ['0 de 10']],
    [matrix, { constructor: 'b', clear: 'a' }, ['Se entiende: A', 'Da tiempo: B']],
    [matrix, { clear: 'b' }, ['Se entiende: B']],
    [ranking, ['c', 'a', 'b'], ['1. Otro', '2. A', '3. B']],
  ])('%j', (question, value, lines) => {
    const { answer } = checkAnswer(question, value)
    expect(answerLines(question, answer!)).toEqual(lines)
  })
})

describe('in a table', () => {
  test('almost every question is a column', () => {
    expect(columnsOf(date)).toEqual([{ id: 'q', label: 'Pregunta', kind: 'day' }])
    expect(cellsOf(choices, [{ option: 'a' }, { option: 'b' }])).toEqual(['A, B'])
    expect(columnsOf(cost)).toEqual([{ id: 'q', label: 'Pregunta', kind: 'number', unit: '€' }])
  })

  test('each row of a scale is another one', () => {
    expect(columnsOf(matrix)).toEqual([
      { id: 'q.clear', label: 'Se entiende · Pregunta', kind: 'text' },
      { id: 'q.constructor', label: 'Da tiempo · Pregunta', kind: 'text' },
    ])
    expect(cellsOf(matrix, { constructor: 'b' })).toEqual(['', 'B'])
  })
})

describe('without an answer', () => {
  test.each<[Question, unknown]>([
    [text, '  \n '],
    [number, undefined],
    [number, ''],
    [date, ''],
    [email, null],
    [choice, null],
    [choices, []],
    [yesNo, undefined],
    [rating, ''],
    [nps, null],
    [matrix, {}],
    [ranking, []],
  ])('%j with %j: it is only a problem if it is required', (question, value) => {
    expect(checkAnswer(question, value)).toEqual({})
    const required = { ...question, required: true }
    const result = checkAnswer(required, value)
    expect(result).toEqual({ problem: { code: 'missing' } })
  })

  test('the limits only count when there is an answer', () => {
    expect(checkAnswer(limited(choices, { minChoices: 2 }), [])).toEqual({})
  })
})

describe('the message of a question', () => {
  const question: Question = { ...base, type: 'number', required: true, max: 200, message: 'Escríbenos.' }

  test('it is said when a limit is passed, and not in the other cases', () => {
    expect(problemText({ code: 'too-big', limit: 200 }, question)).toBe('Escríbenos.')
    expect(problemText({ code: 'missing' }, question)).toBe('Falta responder esta pregunta.')
    expect(problemText({ code: 'not-a-number' }, question)).toBe('Escribe un número.')
  })
})

describe('the whole form', () => {
  test('complete, there are no problems', () => {
    expect(checkAnswers(form, complete)).toEqual({ answers: complete, problems: [] })
  })

  test('the problems are in the order of the questions, and what is right is kept', () => {
    const { answers, problems } = checkAnswers(form, { ...complete, people: 250, name: '' })
    expect(problems).toEqual([
      { question: 'name', code: 'missing' },
      { question: 'people', code: 'too-big', limit: 200 },
    ])
    const { name: _name, people: _people, ...right } = complete
    expect(answers).toEqual(right)
  })

  test('what is half done is kept, and it is a problem', () => {
    const scale = { ...form, pages: [{ id: 'p', title: '', blocks: [{ id: 'b', questions: [matrix] }] }] }
    scale.pages[0]!.blocks[0]!.questions = [limited(matrix, { required: true })]
    expect(checkAnswers(scale, { q: { clear: 'a' } })).toEqual({
      answers: { q: { clear: 'a' } },
      problems: [{ question: 'q', code: 'missing-rows' }],
    })
  })

  test('a page is checked without the others', () => {
    expect(checkPage(form.pages[0]!, { email: complete.email, role: complete.role }).problems).toEqual([
      { question: 'name', code: 'missing' },
    ])
  })

  test('a question that is not in the form is refused, and its name is not repeated', () => {
    const { answers, problems } = checkAnswers(form, { ...complete, 'Inés Robledo': 'x', constructor: 'x' })
    expect(problems).toEqual([{ code: 'unknown-question' }])
    expect(answers).toEqual(complete)
  })

  test('a question called like something that every object has is not answered', () => {
    const tricky = structuredClone(form)
    tricky.pages[0]!.blocks[0]!.questions[0]!.id = 'constructor'
    expect(checkPage(tricky.pages[0]!, { email: complete.email, role: complete.role }).problems).toEqual([
      { question: 'constructor', code: 'missing' },
    ])
  })

  test('no problem repeats what the person has written', () => {
    const secret = 'zz-secret-zz'
    const { problems } = checkAnswers(form, {
      ...complete,
      name: `${secret}${'a'.repeat(200)}`,
      email: secret,
      people: secret,
      about: secret.repeat(100),
      items: [{ option: secret }],
      'off-campus': secret,
      day: secret,
      desk: { option: secret, text: secret },
    })
    expect(problems).toHaveLength(8)
    expect(JSON.stringify(problems)).not.toContain(secret)
    const questions = questionsOf(form.pages)
    for (const problem of problems)
      expect(
        problemText(
          problem,
          questions.find(({ id }) => id === problem.question)!,
        ),
      ).not.toContain(secret)
  })
})
