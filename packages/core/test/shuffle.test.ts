import { expect, test } from 'vitest'
import { type Form, isShuffled, newForm, questionsOf, readForm, shuffled } from '../src/index.ts'

const question = (id: string, fixed = false) =>
  ({ id, type: 'text', label: id, ...(fixed && { fixed }) }) as const
const form: Form = {
  ...newForm('Prueba'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        { id: 'who', questions: ['name', 'email', 'group'].map((id) => question(id)) },
        {
          id: 'exam',
          shuffle: true,
          questions: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => question(id, id === 'a' || id === 'd')),
        },
      ],
    },
  ],
}
const orderWith = (seed: string) =>
  questionsOf(shuffled(form, seed).pages)
    .map(({ id }) => id)
    .join(' ')
const seeds = Array.from({ length: 600 }, (_, index) => `seed-${index}`)

test('it is a form as any other, and the ones of before have no order', () => {
  expect(readForm(form)).toEqual({ form })
  expect(isShuffled(form)).toBe(true)
  expect(isShuffled(newForm('Otro'))).toBe(false)
  const plain = newForm('Otro')
  expect(shuffled(plain, 'x')).toEqual(plain)
})

test('only the free ones of its block change their place', () => {
  for (const seed of seeds.slice(0, 50)) {
    expect(orderWith(seed)).toMatch(/^name email group a [bcef] [bcef] d [bcef] [bcef]$/)
    expect(new Set(orderWith(seed).split(' ')).size).toBe(9)
  }
})

test('it is the same one with the same seed', () => {
  expect(orderWith('one')).toBe(orderWith('one'))
})

test('all the orders come out, and none much more than the others', () => {
  const counts = new Map<string, number>()
  for (const seed of seeds) counts.set(orderWith(seed), (counts.get(orderWith(seed)) ?? 0) + 1)
  expect(counts.size).toBe(24)
  expect(Math.max(...counts.values())).toBeLessThan(50)
})
