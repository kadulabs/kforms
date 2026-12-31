import { type Form, newForm, newPage, type Question } from '@kaduforms/core'
import { expect, test } from 'vitest'
import { askedIn, choicesOf, isShown, nextOf, previousOf, search } from '../src/present/questions.ts'

const questions: Question[] = [
  { id: 'email', type: 'email', label: 'Tu correo' },
  { id: 'comes', type: 'yes-no', label: '¿Vendrás?' },
  { id: 'letter', type: 'file', label: 'La carta' },
  { id: 'colour', type: 'choice', label: 'El menú', options: [{ id: 'fish', label: 'Pescado' }] },
  { id: 'why', type: 'text', label: '¿Por qué?' },
  { id: 'phone', type: 'phone', label: 'Tu teléfono' },
]
const form: Form = { ...newForm('Prueba'), pages: [] }
for (const [index, question] of questions.entries())
  form.pages.push({ ...newPage(), id: `p${index}`, blocks: [{ id: `b${index}`, questions: [question] }] })
const asked = askedIn(form, {
  questions: [
    { id: 'comes', label: '¿Vendrás?', answered: 3 },
    // It was answered in another way before.
    { id: 'colour', label: 'El menú', answered: 9, isGone: true },
  ],
})
const numbers = (found: typeof asked) => found.map(({ number }) => number)

test('each question has its results, or none yet', () => {
  expect(asked.map(({ number, results }) => [number, results.id, results.answered])).toEqual([
    [1, 'email', 0],
    [2, 'comes', 3],
    [3, 'letter', 0],
    [4, 'colour', 0],
    [5, 'why', 0],
    [6, 'phone', 0],
  ])
})

test('what would say whose it is, is not projected', () => {
  expect(numbers(asked.filter(isShown))).toEqual([2, 4, 5])
  expect(nextOf(asked, 0)?.number).toBe(2)
  expect(nextOf(asked, 2)?.number).toBe(4)
  expect(nextOf(asked, 5)).toBeUndefined()
  expect(previousOf(asked, 4)?.number).toBe(2)
  expect(previousOf(asked, 2)).toBeUndefined()
})

test('a question is found by its number, or by its words', () => {
  expect(numbers(search(asked, ' 4 '))).toEqual([4])
  expect(numbers(search(asked, 'vendras'))).toEqual([2])
  expect(numbers(search(asked, 'por que'))).toEqual([5])
  expect(numbers(search(asked, ''))).toEqual([1, 2, 3, 4, 5, 6])
  expect(search(asked, 'nada')).toEqual([])
})

test('what there is to choose is seen before the results', () => {
  expect(asked.map(({ question }) => choicesOf(question).map(({ label }) => label))).toEqual([
    [],
    ['Sí', 'No'],
    [],
    ['Pescado'],
    [],
    [],
  ])
})

test('of a questionnaire, which one is right, and nothing says it before', () => {
  const steps = ['Parar', 'Cerrar el gas', 'Salir', 'Ir al punto de encuentro']
  const order: Question = {
    id: 'order',
    type: 'ranking',
    label: 'Suena la alarma',
    options: steps.map((label) => ({ id: label, label })),
    points: 1,
  }
  const opinion: Question = { id: 'opinion', type: 'text', label: '¿Qué te parece?', points: 1 }
  const quiz = { ...form, quiz: true, pages: [newPage()] }
  quiz.pages[0]!.blocks[0]!.questions = [order, opinion]
  const [first, second] = askedIn(quiz, { questions: [] })
  expect(first!.right).toContain('1. Parar')
  // A person corrects it.
  expect(second!.right).toBeUndefined()
  // They are written in the order that is right.
  const seen = choicesOf(first!.question).map(({ label }) => label)
  expect(seen).not.toEqual(steps)
  expect(seen.toSorted()).toEqual(steps.toSorted())
  expect(askedIn({ ...quiz, quiz: false }, { questions: [] })[0]!.right).toBeUndefined()
})
