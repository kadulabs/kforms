import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { readForms } from '../src/form-files.ts'

function directoryWith(files: Record<string, unknown>) {
  const directory = mkdtempSync(join(tmpdir(), 'kforms-forms-'))
  for (const [name, content] of Object.entries(files))
    writeFileSync(join(directory, name), typeof content === 'string' ? content : JSON.stringify(content))
  return directory
}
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
    expect([...readForms(directoryWith({ 'one.json': form, 'notes.txt': 'x' }))]).toEqual([['one', form]])
  })

  test.each([
    ['is not JSON', 'one.json', '{', 'one.json'],
    ['is not a form', 'one.json', { ...form, title: 3 }, 'one.json: title: tiene que ser un texto.'],
    [
      'nobody can answer',
      'one.json',
      { ...form, pages: [] },
      'one.json: pages: hace falta al menos una pregunta.',
    ],
    ['has an address of the application', 'api.json', form, 'api.json'],
  ])('one that %s is refused, and it says which one', (_, name, content, message) => {
    expect(() => readForms(directoryWith({ [name]: content }))).toThrow(message)
  })
})
