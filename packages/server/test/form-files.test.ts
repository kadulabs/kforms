import { describe, expect, test } from 'vitest'
import { readForms } from '../src/form-files.ts'
import { directoryWith } from './directory.ts'

const directoryOf = (files: Record<string, unknown>) =>
  directoryWith(
    Object.fromEntries(
      Object.entries(files).map(([name, content]) => [
        name,
        typeof content === 'string' ? content : JSON.stringify(content),
      ]),
    ),
  )
const form = {
  schemaVersion: 1,
  language: 'es',
  title: 'Título',
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [{ id: 'block', questions: [{ id: 'q', type: 'text', label: 'Pregunta' }] }],
    },
  ],
}

describe('the forms of a directory', () => {
  test('the name of each file is its address', () => {
    expect([...readForms(directoryOf({ 'one.json': form, 'notes.txt': 'x' }))]).toEqual([
      ['one', { form, images: {}, documents: {} }],
    ])
  })

  test.each([
    ['is not JSON', 'one.json', '{', 'one.json'],
    ['is not a form', 'one.json', { ...form, title: 3 }, 'one.json: title: tiene que ser un texto.'],
    ['nobody can answer', 'one.json', { ...form, title: '' }, 'one.json: title: falta el texto.'],
    ['has an address of the application', 'api.json', form, 'api.json'],
  ])('one that %s is refused, and it says which one', (_, name, content, message) => {
    expect(() => readForms(directoryOf({ [name]: content }))).toThrow(message)
  })
})
