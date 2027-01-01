import { describe, expect, test } from 'vitest'
import {
  type Answers,
  canBeAmended,
  changedBetween,
  checkAmended,
  checkWrittenFor,
  type Form,
  statesOf,
} from '../src/index.ts'

const form = (questions: object[], ...others: object[]): Form =>
  ({
    schemaVersion: 1,
    language: 'es',
    title: 'Ayudas de viaje',
    request: true,
    pages: [{ id: 'trip', title: '', blocks: [{ id: 'what', questions }, ...others] }],
  }) as unknown as Form
const invoice = [{ id: '0198c0de-0000-7000-8000-000000000001', name: 'factura.pdf', size: 1200 }]

describe('what has changed', () => {
  test('is only what is another thing, with what there was and what there is', () => {
    const before: Answers = { why: 'Un congreso', nights: 2, where: 'Roma', rows: [{ a: 1, b: 2 }] }
    const after: Answers = { why: 'Un congreso', nights: 1, email: 'ana@example.org', rows: [{ b: 2, a: 1 }] }
    expect(changedBetween(before, after)).toEqual({
      nights: { before: 2, after: 1 },
      where: { before: 'Roma' },
      email: { after: 'ana@example.org' },
    })
  })
})

describe('what was sent can be corrected', () => {
  test('unless its person has to do it, or no longer wants it', () => {
    const states = statesOf({ request: true }).filter(canBeAmended)
    expect(states.map(({ id }) => id)).toEqual(['received', 'reviewing', 'accepted', 'denied'])
  })

  test('with the same limits that it had', () => {
    const trip = form([
      { id: 'why', type: 'text', label: 'Para qué', required: true },
      { id: 'nights', type: 'number', label: 'Noches', max: 30 },
    ])
    const sent = { why: 'Un congreso', nights: 2 }
    expect(checkAmended(trip, sent, { ...sent, nights: 3 })).toEqual({
      answers: { why: 'Un congreso', nights: 3 },
      problems: [],
    })
    expect(checkAmended(trip, sent, { nights: 40 }).problems).toMatchObject([
      { question: 'why', code: 'missing' },
      { question: 'nights', code: 'too-big' },
    ])
    expect(checkAmended(trip, sent, { ...sent, other: 1 }).problems).toEqual([{ code: 'unknown-question' }])
  })

  test('although something else was already wrong, while nobody touches it', () => {
    const trip = form([
      { id: 'why', type: 'text', label: 'Para qué', required: true },
      { id: 'nights', type: 'number', label: 'Noches', max: 30 },
      { id: 'where', type: 'text', label: 'Dónde' },
    ])
    // The time was over, or what was right was not the same.
    const sent = { nights: 45, where: 'Rma' }
    expect(checkAmended(trip, sent, { nights: 45, where: 'Roma' })).toEqual({
      answers: { nights: 45, where: 'Roma' },
      problems: [],
    })
    expect(checkAmended(trip, sent, { nights: 50, where: 'Roma' }).problems).toMatchObject([
      { question: 'nights', code: 'too-big' },
    ])
  })

  test('but not what was attached, nor what was accepted', () => {
    const trip = form([
      { id: 'nights', type: 'number', label: 'Noches' },
      { id: 'invoice', type: 'file', label: 'Factura' },
      { id: 'rules', type: 'consent', label: 'Acepto las bases', required: true },
    ])
    const sent = { nights: 2, invoice, rules: true }
    expect(checkAmended(trip, sent, { nights: 1 })).toEqual({
      answers: { nights: 1, invoice, rules: true },
      problems: [],
    })
    // Nobody can do it in its name: that it is missing stops nobody.
    expect(checkAmended(trip, { nights: 2 }, { nights: 1, rules: true })).toEqual({
      answers: { nights: 1 },
      problems: [],
    })
  })

  test('with what depends on it: what is asked now, what is no longer, and what is calculated', () => {
    const trip = form([
      {
        id: 'place',
        type: 'choice',
        label: 'Dónde',
        options: [
          { id: 'spain', label: 'En España' },
          { id: 'abroad', label: 'Fuera' },
        ],
      },
      { id: 'city', type: 'text', label: 'Ciudad', showIf: { question: 'place', answers: ['spain'] } },
      {
        id: 'country',
        type: 'text',
        label: 'País',
        required: true,
        showIf: { question: 'place', answers: ['abroad'] },
      },
      { id: 'nights', type: 'number', label: 'Noches' },
      { id: 'total', type: 'number', label: 'Total', calculation: { formula: '{nights} * 50' } },
    ])
    const sent = { place: { option: 'spain' }, city: 'Vigo', nights: 2, total: 100 }
    const moved = { ...sent, place: { option: 'abroad' }, nights: 3 }
    expect(checkAmended(trip, sent, moved).problems).toEqual([{ question: 'country', code: 'missing' }])
    expect(checkAmended(trip, sent, { ...moved, country: 'Italia' })).toEqual({
      answers: { place: { option: 'abroad' }, country: 'Italia', nights: 3, total: 150 },
      problems: [],
    })
  })

  test('also if its person could not have sent it like that', () => {
    const trip = form([{ id: 'student', type: 'yes-no', label: 'Estudias aquí' }], {
      id: 'sorry',
      title: 'Sólo para estudiantes',
      notice: 'stop',
      showIf: { question: 'student', answers: ['no'] },
      questions: [],
    })
    expect(checkAmended(trip, { student: true }, { student: false })).toEqual({
      answers: { student: false },
      problems: [],
    })
  })
})

test('what the unit writes for somebody has to be right, without what only its person can put', () => {
  const course = form([
    { id: 'name', type: 'text', label: 'Nombre', required: true },
    { id: 'hours', type: 'number', label: 'Horas', max: 100 },
    { id: 'rules', type: 'consent', label: 'Las normas', required: true },
    { id: 'invoice', type: 'file', label: 'La factura', required: true },
  ])
  expect(checkWrittenFor(course, { name: 'Eva', hours: 20, rules: true, invoice })).toEqual({
    answers: { name: 'Eva', hours: 20 },
    problems: [],
  })
  expect(checkWrittenFor(course, { hours: 200 }).problems).toMatchObject([
    { question: 'name', code: 'missing' },
    { question: 'hours', code: 'too-big' },
  ])
})
