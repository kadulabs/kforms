import { describe, expect, test } from 'vitest'
import {
  type Answer,
  answerLines,
  canPrefill,
  cellProblemText,
  cellsOf,
  change,
  checkAnswer,
  compareForms,
  duplicate,
  type Form,
  merge,
  newQuestion,
  onDay,
  problemText,
  type Question,
  questionsOf,
  readForm,
  reviewForm,
  seenWith,
  sessionsOf,
  type TableColumn,
  textsOf,
  type Timetable,
  translated,
  weekdayOf,
  writeForm,
} from '../src/index.ts'

type Schedule = Extract<Question, { type: 'schedule' }>

const room: Schedule = {
  id: 'room',
  type: 'schedule',
  label: 'Cuándo la necesitas',
  min: '2027-02-01',
  max: '2027-05-31',
  days: [1, 2, 3, 4, 5],
  earliest: '08:00',
  latest: '21:00',
  daysOff: [
    { id: 'easter', label: 'Semana Santa', from: '2027-03-22', to: '2027-03-28' },
    { id: 'labour', label: 'Día del Trabajo', from: '2027-05-01' },
  ],
}
const mondays: Timetable = {
  from: '2027-03-01',
  to: '2027-04-04',
  slots: [{ day: 1, start: '10:00', end: '12:00' }],
}
const formWith = (...questions: Question[]): Form => ({
  schemaVersion: 1,
  language: 'es',
  title: 'Reserva de aulas',
  pages: [{ id: 'page', title: 'El aula', blocks: [{ id: 'block', questions }] }],
})
/** What is wrong in each field, such as `to ends-before` and `1.start overlap`. */
const wrongIn = (value: unknown, question: Schedule = room) =>
  checkAnswer(question, value).problem?.cells?.map(
    ({ row, column, code }) => `${row === undefined ? '' : `${row}.`}${column} ${code}`,
  )

const at = (day: number, start: string, end: string) => ({ day, start, end })
/** What is wrong in the question itself. */
const mistakesWith = (changes: Partial<Schedule>) => {
  const { max: _max, ...free } = room
  const base = 'max' in changes ? room : free
  return reviewForm(formWith({ ...base, ...changes })).map(
    ({ path, code }) => `${path.replace('pages[0].blocks[0].questions[0].', '')} ${code}`,
  )
}

describe('the hours of each week', () => {
  test('are kept from Monday to Sunday, without the lines that are blank', () => {
    const slots = [
      { day: 3, start: '9:00', end: '10:30' },
      { start: '', end: '' },
      { day: 1, start: '16:00', end: '18:00' },
      { day: 1, start: '10:00', end: '12:00' },
    ]
    expect(checkAnswer(room, { ...mondays, slots })).toEqual({
      answer: {
        from: '2027-03-01',
        to: '2027-04-04',
        slots: [
          { day: 1, start: '10:00', end: '12:00' },
          { day: 1, start: '16:00', end: '18:00' },
          { day: 3, start: '09:00', end: '10:30' },
        ],
      },
    })
  })

  test('with nothing written there is no answer', () => {
    for (const blank of [undefined, null, {}, { from: '', to: '', slots: [{ start: '', end: '' }] }]) {
      expect(checkAnswer(room, blank)).toEqual({})
      expect(checkAnswer({ ...room, required: true }, blank).problem).toEqual({ code: 'missing' })
    }
  })

  test('say what is missing in each place', () => {
    expect(wrongIn({ from: '2027-03-01' })).toEqual(['to missing', '0.day missing'])
    expect(
      wrongIn({
        slots: [
          { start: '', end: '' },
          { day: 2, start: '', end: '10:00' },
        ],
      }),
    ).toEqual(['from missing', 'to missing', '1.start missing'])
  })

  test('cannot end before they start', () => {
    const slots = [
      { day: 1, start: '12:00', end: '10:00' },
      { day: 2, start: '10:00', end: '10:00' },
    ]
    expect(wrongIn({ from: '2027-03-31', to: '2027-03-01', slots })).toEqual([
      'to ends-before',
      '0.end ends-before',
      '1.end ends-before',
    ])
  })

  test('cannot be at the same time on the same day, but one can begin when another one ends', () => {
    const slots = [
      at(1, '10:00', '12:00'),
      at(1, '12:00', '13:00'),
      at(2, '10:00', '12:00'),
      at(1, '11:00', '12:30'),
    ]
    expect(wrongIn({ ...mondays, slots })).toEqual(['3.start overlap'])
  })

  test('are inside what the form offers, and what is out is still there to change it', () => {
    const value = {
      from: '2027-01-11',
      to: '2027-06-30',
      slots: [
        { day: 6, start: '10:00', end: '12:00' },
        { day: 1, start: '07:30', end: '22:00' },
      ],
    }
    expect(wrongIn(value)).toEqual([
      'from too-early',
      'to too-late',
      '0.day not-an-option',
      '1.start before-time',
      '1.end after-time',
    ])
    expect(checkAnswer(room, value).answer).toEqual({ ...value, slots: value.slots.toReversed() })
  })

  test('cannot last more than a year', () => {
    const { min: _min, max: _max, ...free } = room
    expect(wrongIn({ ...mondays, from: '2027-03-01', to: '2028-02-29' }, free)).toBeUndefined()
    expect(wrongIn({ ...mondays, from: '2027-03-01', to: '2028-03-01' }, free)).toEqual([
      'to longer-than-a-year',
    ])
  })

  test('need at least one date', () => {
    const inEaster = { ...mondays, from: '2027-03-22', to: '2027-03-26' }
    expect(checkAnswer(room, inEaster)).toEqual({ problem: { code: 'no-sessions' }, answer: inEaster })
    expect(checkAnswer(room, { ...mondays, from: '2027-03-02', to: '2027-03-03' }).problem).toEqual({
      code: 'no-sessions',
    })
  })

  test('what is not a schedule is not an answer', () => {
    const slot = { day: 1, start: '10:00', end: '12:00' }
    const wrong: unknown[] = [
      'lunes',
      [mondays],
      { ...mondays, room: 'A1' },
      { ...mondays, from: 20270301 },
      { ...mondays, slots: slot },
      { ...mondays, slots: ['lunes'] },
      { ...mondays, slots: [{ ...slot, day: 8 }] },
      { ...mondays, slots: [{ ...slot, day: '1' }] },
      { ...mondays, slots: [{ ...slot, room: 'A1' }] },
      { ...mondays, slots: [{ ...slot, start: 10 }] },
      { ...mondays, slots: Array.from({ length: 31 }, () => slot) },
    ]
    for (const value of wrong) expect(checkAnswer(room, value)).toEqual({ problem: { code: 'wrong-kind' } })
    expect(wrongIn({ ...mondays, from: '2027-02-30', slots: [{ ...slot, end: '25:00' }] })).toEqual([
      'from not-a-date',
      '0.end not-a-time',
    ])
  })
})

describe('the dates that come out', () => {
  test('are all the ones of the period, without the days off', () => {
    const slots = [...mondays.slots, { day: 1, start: '16:00', end: '17:30' }]
    const { sessions, off } = sessionsOf(room, { ...mondays, slots })
    expect(sessions).toHaveLength(8)
    expect(sessions.slice(0, 3)).toEqual([
      { day: '2027-03-01', start: '10:00', end: '12:00' },
      { day: '2027-03-01', start: '16:00', end: '17:30' },
      { day: '2027-03-08', start: '10:00', end: '12:00' },
    ])
    expect(off).toEqual([{ day: '2027-03-22', why: 'Semana Santa' }])
  })

  test('the first day and the last one count', () => {
    const week = [1, 2, 3, 4, 5, 6, 7].map((day) => ({ day, start: '10:00', end: '11:00' }))
    const { sessions } = sessionsOf({}, { from: '2028-02-28', to: '2028-03-01', slots: week })
    expect(sessions.map(({ day }) => day)).toEqual(['2028-02-28', '2028-02-29', '2028-03-01'])
    expect(sessions.map(({ day }) => weekdayOf(day))).toEqual([1, 2, 3])
  })

  test('a day off without its date yet takes nothing away', () => {
    expect(sessionsOf({ daysOff: [{ id: 'local', label: 'Fiesta local' }] }, mondays).sessions).toHaveLength(
      5,
    )
  })
})

describe('what a person reads', () => {
  const answer = {
    ...mondays,
    slots: [...mondays.slots, { day: 3, start: '09:00', end: '09:45' }],
  } as Answer

  test('is the period, each day with its hours and how much it is', () => {
    expect(answerLines(room, answer)).toEqual([
      '01/03/2027 – 04/04/2027',
      'Lunes, 10:00–12:00',
      'Miércoles, 09:00–09:45',
      '8 sesiones, 11\u00a0h',
    ])
    expect(cellsOf(room, answer)).toEqual([
      '01/03/2027 – 04/04/2027; Lunes, 10:00–12:00; Miércoles, 09:00–09:45; 8 sesiones, 11\u00a0h',
    ])
  })

  test('is in its language', () => {
    const one = { from: '2027-03-01', to: '2027-03-02', slots: [{ day: 1, start: '10:00', end: '10:45' }] }
    const lines = Object.fromEntries(
      ['ca', 'en', 'eu', 'gl'].map((language) => [
        language,
        answerLines(room, one as Answer, language).slice(1),
      ]),
    )
    expect(lines).toEqual({
      ca: ['Dilluns, 10:00–10:45', '1 sessió, 45\u00a0min'],
      en: ['Monday, 10:00–10:45', '1 session, 45\u00a0min'],
      eu: ['Astelehena, 10:00–10:45', '1 saio, 45\u00a0min'],
      gl: ['Luns, 10:00–10:45', '1 sesión, 45\u00a0min'],
    })
  })

  test('says what is wrong in all of it, and in each place', () => {
    const { problem } = checkAnswer(room, { from: '2027-01-11', to: '2027-03-01', slots: [] })
    expect(problemText(problem!, room)).toBe('Hay 2 casillas por corregir.')
    const day: TableColumn = { id: 'from', type: 'date', label: 'Primer día' }
    expect(problem!.cells!.map((each) => cellProblemText(each, day))).toEqual([
      'La primera fecha posible es el 01/02/2027.',
      'Falta rellenarlo.',
    ])
    expect(problemText({ code: 'no-sessions' }, room)).toBe(
      'Con esas fechas no sale ninguna sesión. Cambia las fechas o los días.',
    )
  })
})

describe('in a form', () => {
  test('a new one is from Monday to Friday', () => {
    const question = { ...newQuestion('schedule'), label: 'Cuándo' } as Question
    expect(question).toMatchObject({ type: 'schedule', days: [1, 2, 3, 4, 5] })
    expect(reviewForm(formWith(question))).toEqual([])
  })

  test('it says what cannot be', () => {
    expect(mistakesWith({ min: '2027-06-01', max: '2027-05-31' })).toEqual(['min greater-than'])
    expect(mistakesWith({ days: [] })).toEqual(['days no-options'])
    expect(mistakesWith({ earliest: '21:00', latest: '08:00' })).toEqual(['earliest greater-than'])
    expect(
      mistakesWith({
        daysOff: [
          { id: 'a', label: ' ', from: '2027-03-22' },
          { id: 'b', label: 'Semana Santa' },
          { id: 'c', label: 'Semana Santa', from: '2027-03-28', to: '2027-03-22' },
        ],
      }),
    ).toEqual(['daysOff[0].label no-text', 'daysOff[1].from no-day', 'daysOff[2].from greater-than'])
  })

  test('what is written in it is checked', () => {
    const read = (changes: object) => {
      const result = readForm(formWith({ ...room, ...changes } as Question))
      return 'mistakes' in result ? result.mistakes.map(({ code }) => code) : []
    }
    expect(read({})).toEqual([])
    expect(read({ days: [0] })).toEqual(['below-minimum'])
    expect(read({ earliest: '8' })).not.toEqual([])
    expect(read({ daysOff: [room.daysOff![0], room.daysOff![0]] })).toEqual(['repeated-id'])
    expect(read({ min: { today: true, plus: 7 } })).toEqual([])
    expect(readForm(JSON.parse(writeForm(formWith(room))))).toEqual({ form: formWith(room) })
  })

  test('its limits can depend on the day when it is answered, and on a date of before', () => {
    const start: Question = { id: 'start', type: 'date', label: 'Empieza el curso' }
    const question: Schedule = {
      ...room,
      min: { today: true, plus: 7 },
      max: { question: 'start', plus: 30 },
    }
    const form = formWith(start, question)
    expect(readForm(form)).toEqual({ form })
    expect(reviewForm(form)).toEqual([])
    const seen = questionsOf(seenWith(onDay(form, '2027-03-15'), { start: '2027-04-01' }).pages)
    expect(seen[1]).toMatchObject({ min: '2027-03-22', max: '2027-05-01' })
    const number: Question = { id: 'start', type: 'number', label: 'Semana' }
    expect(reviewForm(formWith(number, question)).map(({ code }) => code)).toEqual(['source-of-other-type'])
  })

  test('the name of each day off is translated, and goes away with it', () => {
    const form = formWith(room)
    const key = 'room.daysOff.easter.label'
    expect(textsOf(form).map((text) => text.key)).toContain(key)
    const both: Form = {
      ...form,
      translations: {
        en: { offered: true, texts: { [key]: { text: 'Easter week', from: 'Semana Santa' } } },
      },
    }
    const inEnglish = questionsOf(translated(both, 'en').pages)[0] as Schedule
    expect(inEnglish.daysOff![0]!.label).toBe('Easter week')
    const without = change(both, 'room', { daysOff: [room.daysOff![1]!] })
    expect(without.translations!['en']!.texts).toEqual({})
  })

  test('two people can add days off at the same time', () => {
    const base = formWith(room)
    const local = { id: 'local', label: 'Fiesta local', from: '2027-02-15' }
    const patron = { id: 'patron', label: 'Patrón', from: '2027-04-26' }
    const mine = change(base, 'room', { daysOff: [...room.daysOff!, local] })
    const theirs = change(base, 'room', { daysOff: [...room.daysOff!, patron] })
    const { form } = merge(base, mine, theirs)
    const ids = (questionsOf(form.pages)[0] as Schedule).daysOff!.map(({ id }) => id)
    expect(ids.toSorted()).toEqual(['easter', 'labour', 'local', 'patron'])
  })

  test('another day off is a change, and a copy depends on what it did', () => {
    const question: Schedule = { ...room, min: { today: true } }
    const copy = questionsOf(duplicate(formWith(question), 'room').pages)[1] as Schedule
    expect(copy).toMatchObject({ min: { today: true }, daysOff: room.daysOff })
    const changes = compareForms(formWith(room), formWith({ ...room, daysOff: [] }))
    expect(JSON.stringify(changes)).toContain('room')
    expect(canPrefill(room)).toBe(false)
  })
})
