import { describe, expect, test } from 'vitest'
import {
  checkAnswers,
  dayIn,
  duplicate,
  type Form,
  newForm,
  onDay,
  type Question,
  questionsOf,
  readForm,
  reviewForm,
  routeOf,
  seenWith,
  writeForm,
} from '../src/index.ts'

// A limit that is what is answered to a question of before.

const ask = (type: string, id: string, more: object = {}) => ({ id, type, label: id, ...more }) as Question
const formOf = (...questions: Question[]): Form => ({
  ...newForm('Prueba'),
  pages: [{ id: 'one', title: 'One', blocks: [{ id: 'block', questions }] }],
})
const problemsOf = (form: Form, values: Record<string, unknown>) => checkAnswers(form, values).problems
const mistakesOf = (form: Form) =>
  reviewForm(form).map(({ path, code }) => `${path.replace('pages[0].blocks[0].', '')} ${code}`)
const limitOf = (form: Form, values: Record<string, unknown>) => {
  const { min, max } = questionsOf(seenWith(form, values).pages).at(-1) as { min?: unknown; max?: unknown }
  return { min, max }
}

const trip = (more: object) => formOf(ask('date', 'leaves'), ask('date', 'returns', more))
const meeting = (more: object) => formOf(ask('time', 'from'), ask('time', 'to', more))

describe('a day', () => {
  test('it cannot be before another one, and the same one is good', () => {
    const form = trip({ min: { question: 'leaves' } })
    expect(readForm(form)).toEqual({ form })
    expect(reviewForm(form)).toEqual([])
    expect(problemsOf(form, { leaves: '2027-03-10', returns: '2027-03-10' })).toEqual([])
    expect(problemsOf(form, { leaves: '2027-03-10', returns: '2027-03-09' })).toEqual([
      { question: 'returns', code: 'too-early', limit: '2027-03-10' },
    ])
  })

  test.each([
    ['2027-02-27', 2, '2027-03-01'],
    ['2028-02-27', 2, '2028-02-29'],
    ['2027-01-10', -15, '2026-12-26'],
    // The night when the clocks change has an hour less.
    ['2027-03-27', 2, '2027-03-29'],
  ])('from %s, %i days', (leaves, plus, min) => {
    expect(limitOf(trip({ min: { question: 'leaves', plus } }), { leaves }).min).toBe(min)
  })

  test('between two days from it', () => {
    const form = trip({ min: { question: 'leaves', plus: 1 }, max: { question: 'leaves', plus: 90 } })
    expect(limitOf(form, { leaves: '2027-03-10' })).toEqual({ min: '2027-03-11', max: '2027-06-08' })
    expect(problemsOf(form, { leaves: '2027-03-10', returns: '2027-06-09' })).toEqual([
      { question: 'returns', code: 'too-late', limit: '2027-06-08' },
    ])
  })

  test('without the other one, or if it is not right, there is no limit', () => {
    const form = trip({ min: { question: 'leaves' }, max: '2027-12-31' })
    expect(limitOf(form, {})).toEqual({ max: '2027-12-31' })
    expect(problemsOf(form, { returns: '2027-01-01' })).toEqual([])
    expect(problemsOf(form, { leaves: '2027-02-30', returns: '2027-01-01' })).toEqual([
      { question: 'leaves', code: 'not-a-date' },
    ])
  })

  test('after the last day that can be written there is no limit', () => {
    expect(
      limitOf(trip({ max: { question: 'leaves', plus: 30 } }), { leaves: '9999-12-31' }).max,
    ).toBeUndefined()
  })
})

describe('a time and a number', () => {
  test('a time, with minutes', () => {
    const form = meeting({ min: { question: 'from', plus: 30 } })
    expect(problemsOf(form, { from: '9:45', to: '10:00' })).toEqual([
      { question: 'to', code: 'before-time', limit: '10:15' },
    ])
    expect(problemsOf(form, { from: '9:45', to: '10:15' })).toEqual([])
  })

  test('a day ends when it ends', () => {
    expect(limitOf(meeting({ min: { question: 'from', plus: 30 } }), { from: '23:45' }).min).toBe('23:59')
    expect(limitOf(meeting({ max: { question: 'from', plus: -30 } }), { from: '00:10' }).max).toBe('00:00')
  })

  test('a number', () => {
    const form = formOf(
      ask('number', 'people'),
      ask('number', 'children', { min: 0, max: { question: 'people' } }),
    )
    expect(problemsOf(form, { people: 4, children: 5 })).toEqual([
      { question: 'children', code: 'too-big', limit: 4 },
    ])
    expect(problemsOf(form, { people: 4, children: 4 })).toEqual([])
    expect(problemsOf(form, { people: 0, children: 1 })).toHaveLength(1)
  })
})

test('one after another: what is wrong in the second one puts no limit to the third one', () => {
  const form = formOf(
    ask('number', 'a'),
    ask('number', 'b', { max: { question: 'a' } }),
    ask('number', 'c', { max: { question: 'b' } }),
  )
  expect(problemsOf(form, { a: 5, b: 4, c: 5 }).map(({ question }) => question)).toEqual(['c'])
  expect(problemsOf(form, { a: 5, b: 6, c: 9 }).map(({ question }) => question)).toEqual(['b'])
})

test('of a question that is not seen, there is no limit', () => {
  const form = formOf(
    ask('yes-no', 'travels'),
    ask('date', 'leaves', { showIf: { question: 'travels', answers: ['yes'] } }),
    ask('date', 'ends', { min: { question: 'leaves' } }),
  )
  const values = { leaves: '2027-03-10', ends: '2027-03-01' }
  expect(problemsOf(form, { travels: true, ...values })).toHaveLength(1)
  expect(problemsOf(form, { travels: false, ...values })).toEqual([])
})

test('what depends on an answer that passes its limit does not appear', () => {
  const form = formOf(
    ask('number', 'people'),
    ask('number', 'children', { max: { question: 'people' } }),
    ask('text', 'ages', { showIf: { question: 'children', min: 1 } }),
  )
  const ids = (values: object) => questionsOf(seenWith(form, { ...values }).pages).map(({ id }) => id)
  expect(ids({ people: 2, children: 1 })).toContain('ages')
  expect(ids({ people: 2, children: 3 })).not.toContain('ages')
  expect(routeOf(form, {}, 'one')).toEqual(['one'])
})

describe('the day when it is answered', () => {
  const trip15 = formOf(ask('date', 'leaves', { min: { today: true, plus: 15 }, max: '2027-12-31' }))

  test('it is a limit as any other, from that day', () => {
    expect(readForm(trip15)).toEqual({ form: trip15 })
    expect(reviewForm(trip15)).toEqual([])
    const today = onDay(trip15, '2027-03-10')
    expect(problemsOf(today, { leaves: '2027-03-24' })).toEqual([
      { question: 'leaves', code: 'too-early', limit: '2027-03-25' },
    ])
    expect(problemsOf(today, { leaves: '2027-03-25' })).toEqual([])
    expect(problemsOf(today, { leaves: '2028-01-01' })).toHaveLength(1)
  })

  test('without knowing which day it is there is no limit: what was sent is still right later', () => {
    expect(problemsOf(trip15, { leaves: '2020-01-01' })).toEqual([])
    const after = formOf(
      ...questionsOf(trip15.pages),
      ask('date', 'returns', { min: { question: 'leaves' } }),
    )
    expect(limitOf(after, { leaves: '2020-01-01' }).min).toBe('2020-01-01')
  })

  test('nobody is born tomorrow', () => {
    const form = onDay(formOf(ask('date', 'birth', { max: { today: true } })), '2027-03-10')
    expect(problemsOf(form, { birth: '2027-03-11' })).toHaveLength(1)
    expect(problemsOf(form, { birth: '2027-03-10' })).toEqual([])
  })

  test('it does not change the form that there was', () => {
    onDay(trip15, '2027-03-10')
    expect(questionsOf(trip15.pages)[0]).toMatchObject({ min: { today: true, plus: 15 } })
  })

  test('which day it is depends on where', () => {
    const moment = new Date('2027-03-10T23:30:00Z')
    expect(dayIn('Europe/Madrid', moment)).toBe('2027-03-11')
    expect(dayIn('Atlantic/Canary', moment)).toBe('2027-03-10')
    expect(dayIn('America/Bogota', moment)).toBe('2027-03-10')
  })
})

describe('what cannot be', () => {
  const first = ask('date', 'first')
  const last = (min: object, more: object = {}) => ask('date', 'last', { min, ...more })

  test.each([
    ['a question that is not there', formOf(first, last({ question: 'gone' })), 'questions[1].min no-source'],
    [
      'one that goes after',
      formOf(ask('date', 'early', { max: { question: 'first' } }), first),
      'questions[0].max source-not-before',
    ],
    ['itself', formOf(last({ question: 'last' })), 'questions[0].min source-not-before'],
    [
      'one of another type',
      formOf(ask('time', 'hour'), last({ question: 'hour' })),
      'questions[1].min source-of-other-type',
    ],
    [
      'two limits that contradict each other',
      formOf(first, last({ question: 'first', plus: 3 }, { max: { question: 'first', plus: 2 } })),
      'questions[1].min greater-than',
    ],
  ])('%s', (_, form, mistake) => {
    expect(readForm(form)).toEqual({ form })
    expect(mistakesOf(form)).toEqual([mistake])
    // A draft can still be tried.
    expect(checkAnswers(form, { first: '2027-03-10', last: '2027-03-12' }).problems.length).toBeLessThan(2)
  })

  test('two limits from the same day that contradict each other', () => {
    const form = formOf(last({ today: true, plus: 3 }, { max: { today: true } }))
    expect(mistakesOf(form)).toEqual(['questions[0].min greater-than'])
  })

  test('of two limits that depend on something different, nothing is known', () => {
    expect(mistakesOf(formOf(first, last({ question: 'first' }, { max: '2020-01-01' })))).toEqual([])
  })

  test('one that can be seen after, in a block that is shuffled', () => {
    const form = formOf(first, last({ question: 'first' }))
    form.pages[0]!.blocks[0]!.shuffle = true
    expect(mistakesOf(form)).toEqual(['questions[1].min source-moves'])
  })

  test.each([
    [{ min: { question: 'my id' } }, 'min.question wrong-value'],
    [{ min: { plus: 1 } }, 'min.question missing-property'],
    [{ max: { question: 'first', plus: 1.5 } }, 'max.plus wrong-value'],
    [{ max: { question: 'first', plus: 40_000 } }, 'max.plus above-maximum'],
    [{ max: { question: 'first', days: 2 } }, 'max.days unknown-property'],
    [{ min: ['first'] }, 'min wrong-value'],
    [{ min: { today: false } }, 'min.today wrong-value'],
    [{ min: { today: true, question: 'first' } }, 'min.question unknown-property'],
  ])('badly written: %j', (limits, mistake) => {
    const read = readForm(formOf(first, ask('date', 'last', limits)))
    expect('mistakes' in read && read.mistakes.map(({ path, code }) => `${path} ${code}`)).toEqual([
      `pages[0].blocks[0].questions[1].${mistake}`,
    ])
  })

  test('a number has no margin, and a text has no limits', () => {
    const plus = ask('number', 'b', { min: { question: 'a', plus: 1 } })
    const text = ask('text', 'c', { min: { question: 'a' } })
    const read = readForm(formOf(ask('number', 'a'), plus, text))
    expect('mistakes' in read && read.mistakes.map(({ path, code }) => `${path} ${code}`)).toEqual([
      'pages[0].blocks[0].questions[1].min.plus unknown-property',
      'pages[0].blocks[0].questions[2].min unknown-property',
    ])
  })

  test('only a day can depend on the day', () => {
    const read = readForm(formOf(ask('time', 'hour', { min: { today: true } })))
    expect('mistakes' in read && read.mistakes.map(({ path, code }) => `${path} ${code}`)).toEqual([
      'pages[0].blocks[0].questions[0].min.question missing-property',
      'pages[0].blocks[0].questions[0].min.today unknown-property',
    ])
  })
})

test('a copy of the two of them compares the two copies', () => {
  const form = formOf(ask('date', 'first'), ask('date', 'last', { min: { question: 'first', plus: 1 } }))
  const [, copy] = duplicate(form, 'block').pages[0]!.blocks
  const [first, last] = copy!.questions
  expect(last).toMatchObject({ min: { question: first!.id, plus: 1 } })
  const { questions } = duplicate(form, 'last').pages[0]!.blocks[0]!
  expect(questions[2]).toMatchObject({ min: { question: 'first', plus: 1 } })
})

test('in a file, the question goes first', () => {
  const form = formOf(ask('date', 'first'), ask('date', 'last', { min: { plus: 1, question: 'first' } }))
  expect(writeForm(form)).toMatch(/"min": \{\s+"question": "first",\s+"plus": 1/)
})
