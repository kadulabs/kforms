import { readdirSync, readFileSync } from 'node:fs'
import {
  checkAnswers,
  type Form,
  newForm,
  onDay,
  questionsOf,
  readFormFile,
  seenWith,
  teamWith,
} from '@kaduforms/core'
import { describe, expect, test } from 'vitest'
import { madeUp, madeUpByTeam } from '../src/edit/made-up.ts'
import { templates } from '../src/templates/index.ts'

// The answers of nobody, with which a letter is seen before anybody has answered.

const day = '2027-01-01'
const examples = new URL('../../../examples/', import.meta.url)
const forms: [string, Form][] = [
  ...readdirSync(examples)
    .filter((name) => name.endsWith('.json'))
    .map((name): [string, Form] => {
      const read = readFormFile(JSON.parse(readFileSync(new URL(name, examples), 'utf8')))
      if ('mistakes' in read) throw new Error(`${name} is not right`)
      return [name, read.form]
    }),
  ...templates.map(({ name, form }): [string, Form] => [name, form]),
]

describe.each(forms)('of %s', (_name, form) => {
  const answers = madeUp(form, day)

  test('there is one for each question that is seen, and they can be sent', () => {
    const checked = checkAnswers(onDay(form, day), answers)
    expect(checked).toEqual({ answers, problems: [] })
    const seen = questionsOf(seenWith(form, answers).pages)
    const blank = seen.filter(({ id }) => answers[id] === undefined).map(({ type }) => type)
    expect(blank).toEqual([])
  })

  test('and for each one of the unit', () => {
    const sent = { form, answers }
    const filled = madeUpByTeam(form, sent, day)
    const page = teamWith(onDay(form, day), sent, filled)
    expect(Object.keys(filled).toSorted()).toEqual(
      (page ? questionsOf([page]) : []).map(({ id }) => id).toSorted(),
    )
  })
})

const answerTo = (question: object) => {
  const form = newForm('Prueba')
  form.pages[0]!.blocks[0]!.questions = [{ id: 'one', label: 'Una', ...question } as never]
  return madeUp(form, day)['one']
}

test('each one is as its question asks for it', () => {
  const text = { type: 'text' }
  expect(answerTo({ ...text, pattern: { rule: 'digits' }, maxLength: 5 })).toBe('12345')
  expect(answerTo({ ...text, pattern: { rule: 'digits' }, minLength: 10 })).toMatch(/^\d{10,}$/)
  expect(answerTo({ ...text, pattern: { rule: 'starts', texts: ['EXP-'] } })).toBe('EXP-Texto de ejemplo')
  expect(answerTo({ ...text, pattern: { rule: 'ends', texts: ['/27'] }, maxLength: 8 })).toBe('Texto/27')
  expect(answerTo({ ...text, multiline: true, minLength: 400 })).toMatch(/^.{400,}$/)
  expect(answerTo({ type: 'email', pattern: { rule: 'ends', texts: ['@example.com'] } })).toBe(
    'ana.garcia@example.com',
  )
  expect(answerTo({ type: 'email', pattern: { rule: 'ends', texts: ['.example.com'] } })).toBe(
    'ana.garcia@www.example.com',
  )
  expect(answerTo({ type: 'number', max: 10 })).toBe(10)
  expect(answerTo({ type: 'number', decimals: 2 })).toBe(1234.5)
  expect(answerTo({ type: 'date', max: { today: true, plus: -30 } })).toBe('2026-12-02')
  expect(answerTo({ type: 'time', min: '16:30' })).toBe('16:30')
  expect(answerTo({ type: 'schedule', max: '2027-01-20', days: [2, 4, 5], latest: '11:30' })).toEqual({
    from: '2027-01-01',
    to: '2027-01-20',
    slots: [
      { day: 2, start: '10:00', end: '11:30' },
      { day: 4, start: '10:00', end: '11:30' },
    ],
  })
})

test('a trip does not finish on the day when it begins', () => {
  const form = newForm('Viaje')
  form.pages[0]!.blocks[0]!.questions = [
    { id: 'from', type: 'date', label: 'Primer día' },
    { id: 'to', type: 'date', label: 'Último día', min: { question: 'from', plus: 10 } },
  ]
  expect(madeUp(form, day)).toEqual({ from: '2027-01-01', to: '2027-01-11' })
})
