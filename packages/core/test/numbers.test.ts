import { expect, test } from 'vitest'
import { type Form, newForm, questionsOf, readForm, withNumbers } from '../src/index.ts'

const question = (id: string) => ({ id, type: 'text', label: `¿${id}?` }) as const
const form: Form = {
  ...newForm('Prueba'),
  numbered: true,
  hideSteps: true,
  pages: [
    { id: 'first', title: 'Una', blocks: [{ id: 'one', questions: [question('a'), question('b')] }] },
    { id: 'empty', title: 'Nada', blocks: [] },
    {
      id: 'last',
      title: 'Otra',
      blocks: [
        { id: 'two', questions: [question('c')] },
        { id: 'three', questions: [question('d')] },
      ],
    },
  ],
}
const labelsOf = ({ pages }: Form) => questionsOf(pages).map(({ label }) => label)

test('the numbers go on from one page to the next one', () => {
  expect(readForm(form)).toEqual({ form })
  expect(labelsOf(withNumbers(form))).toEqual(['1. ¿a?', '2. ¿b?', '3. ¿c?', '4. ¿d?'])
})

test('without asking for them there are none', () => {
  const { numbered, ...plain } = form
  expect(numbered).toBe(true)
  expect(withNumbers(plain)).toBe(plain)
})

test('the form that is kept does not change', () => {
  withNumbers(form)
  expect(labelsOf(form)).toEqual(['¿a?', '¿b?', '¿c?', '¿d?'])
})
