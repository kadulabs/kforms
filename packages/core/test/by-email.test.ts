import { expect, test } from 'vitest'
import { answersOfEmail, knownEmailAnswers, questionsForEmail, usualEmailAnswers } from '../src/by-email.ts'
import type { Form } from '../src/form.ts'

const form: Pick<Form, 'pages'> = {
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          questions: [
            { id: 'name', type: 'text', label: 'Tu nombre' },
            { id: 'email', type: 'email', label: 'Tu correo' },
            { id: 'subject', type: 'text', label: 'Asunto', maxLength: 20 },
            { id: 'what', type: 'text', label: 'Qué ha pasado', multiline: true },
            { id: 'more', type: 'text', label: 'Algo más', multiline: true, maxLength: 3 },
            { id: 'papers', type: 'file', label: 'Documentos' },
            { id: 'centre', type: 'choice', label: 'Centro', options: [{ id: 'a', label: 'A' }] },
          ],
        },
      ],
    },
  ],
}
const idsFor = (part: Parameters<typeof questionsForEmail>[1]) =>
  questionsForEmail(form, part).map(({ id }) => id)

test('each part of an email can go to some questions', () => {
  // What somebody writes does not fit in a line.
  expect(idsFor('text')).toEqual(['what', 'more'])
  expect(idsFor('subject')).toEqual(['name', 'subject', 'what', 'more'])
  expect(idsFor('address')).toEqual(['email'])
  expect(idsFor('files')).toEqual(['papers'])
})

test('while nobody chooses it, it goes to the first ones of its type', () => {
  expect(usualEmailAnswers(form)).toEqual({ text: 'what', address: 'email', files: 'papers' })
  expect(usualEmailAnswers({ pages: [] })).toEqual({})
})

test('what is no longer there, or cannot be, is not chosen, and to each question only goes one thing', () => {
  expect(
    knownEmailAnswers(form, {
      text: 'what',
      subject: 'what',
      name: 'gone',
      address: 'centre',
      files: 'papers',
    }),
  ).toEqual({ text: 'what', files: 'papers' })
})

test('what an email says is the answer of its questions, and what does not fit is cut', () => {
  const chosen = { text: 'what', subject: 'subject', name: 'name', address: 'email' }
  const said = {
    text: 'No funciona.',
    subject: 'No puedo entrar en el edificio',
    address: 'vega@example.org',
  }
  expect(answersOfEmail(form, chosen, said)).toEqual({
    what: 'No funciona.',
    subject: 'No puedo entrar […]',
    email: 'vega@example.org',
  })
  expect(answersOfEmail(form, { text: 'more' }, said)).toEqual({ more: 'No' })
})
