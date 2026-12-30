import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { readForms } from '../src/forms.ts'
import { buildApp } from '../src/http/app.ts'

const examples = new URL('../../../examples/', import.meta.url).pathname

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

describe('the routes', () => {
  let app: ReturnType<typeof buildApp>
  beforeEach(() => {
    app = buildApp({
      institution: 'Universidad de Ejemplo',
      web: directoryWith({ 'index.html': '<!doctype html>' }),
      forms: readForms(examples),
      log: { write: () => undefined },
    })
  })
  afterEach(() => app.close())

  test('the list has what is needed to choose one, in the order of the alphabet', async () => {
    const { forms } = (await app.inject('/api/forms')).json()
    expect(forms.map(({ title }: { title: string }) => title)).toEqual([
      'Encuesta sobre el comedor',
      'Inscripción en la carrera popular',
      'Préstamo de material audiovisual',
    ])
    expect(Object.keys(forms[0])).toEqual(['slug', 'title', 'summary'])
  })

  test.each([...readForms(examples)])(
    '%s arrives as it is written, with nothing lost',
    async (slug, example) => {
      const response = await app.inject(`/api/forms/${slug}`)
      expect(response.statusCode).toBe(200)
      expect(response.json()).toEqual({ slug, form: example })
    },
  )

  test.each(['does-not-exist', 'constructor', '..%2Fapi', '%00'])('%s is a 404', async (slug) => {
    const response = await app.inject(`/api/forms/${slug}`)
    expect(response.statusCode).toBe(404)
    expect(response.json()).toEqual({ error: 'not_found' })
  })
})
